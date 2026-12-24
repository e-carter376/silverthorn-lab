import {
  DirectionalLight,
  Group,
  MathUtils,
  NeutralToneMapping,
  PerspectiveCamera,
  Scene,
  type Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Card } from "../data/cards.ts";
import { type EnergyType, energyTypes } from "../data/types.ts";
import { CARD } from "./cardGeometry.ts";
import { type CardModel, createHalo, loadCardModel } from "./cardModel.ts";
import { createPacing } from "./pacing.ts";
import { createSpin } from "./spin.ts";
import { createStudio } from "./studio.ts";
import { type Region, createWipe, limitTo } from "./wipe.ts";
import { CAMERA_Z } from "./world/atmosphere.ts";
import { worldBuilders } from "./world/index.ts";
import { type Title, createTitle } from "./world/title.ts";
import type { World } from "./world/world.ts";

const TAN = Math.tan(MathUtils.degToRad(13));
/** Screens wider than this zoom in instead of showing the ends of the land. */
const WIDEST = 2.3;
/** The moment shown to visitors who prefer less motion. */
const STILL_TIME = 6;
const MODELS_KEPT = 9;

const { damp, clamp, lerp } = MathUtils;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** A place on the page where the stage can appear. */
export interface StageView {
  host: HTMLElement;
  /** Holds the card's place. The scene lines up with it, so CSS decides the layout. */
  slot: HTMLElement;
  /** Holds the place of the giant name. */
  name?: HTMLElement | null;
  /** Text over the bottom of the picture. The landscape melts into the page behind it. */
  panel?: HTMLElement | null;
  /** Lets the card rest on its back. */
  twoSided?: boolean;
  /** The picture on the page that the card is lifted from, and later returned to. */
  origin?: (card: Card) => HTMLElement | null | undefined;
  onReady?: () => void;
  /** Called when a card cannot be shown, for example because its photo is missing. */
  onFail?: () => void;
  onTurn?: (showsBack: boolean) => void;
}

interface Pose {
  x: number;
  y: number;
  z: number;
  scale: number;
  yaw: number;
  pitch: number;
  roll: number;
}

interface Flight {
  from: Pose;
  time: number;
  duration: number;
  /** Extra full turns on the way. */
  turns: number;
  /** How far it swings towards the camera. */
  swing: number;
}

interface Actor {
  card: Card;
  model: CardModel;
  halo: ReturnType<typeof createHalo>;
  holder: Group;
  pivot: Group;
  pose: Pose;
  flight: Flight | null;
  /** Set once the card is on its way out. */
  exit?: { home: HTMLElement | null };
}

interface Place {
  type: EnergyType;
  world: World;
  /** Where the world puts its sun, and the size of it. */
  sun: Vector3;
}

interface Sign {
  name: string;
  place: Place;
  title: Title;
  level: number;
  shown: boolean;
}

const rest: Pose = { x: 0, y: 0, z: 0, scale: 1, yaw: 0, pitch: 0, roll: 0 };
const onScreen = (element: Element) => {
  const box = element.getBoundingClientRect();
  return box.bottom > 0 && box.top < innerHeight && box.width > 0;
};

export type Stage = ReturnType<typeof createStage>;

/**
 * One canvas for the whole shop. It moves between the top of the page and the card viewer, so a
 * card and its landscape carry on without a cut, and nothing has to be loaded twice.
 */
export function createStage() {
  const canvas = document.createElement("canvas");
  canvas.className = "stage";
  canvas.setAttribute("aria-hidden", "true");
  const gl = new WebGLRenderer({ canvas, alpha: true, antialias: true, stencil: true, powerPreference: "high-performance" });
  gl.toneMapping = NeutralToneMapping;
  const camera = new PerspectiveCamera(26, 1, 0.5, 140);
  const scene = new Scene();
  const sun = new DirectionalLight("#ffffff", 1.6);
  sun.position.set(2.5, 5, 6);
  const wipe = createWipe();
  scene.add(sun, ...wipe.objects);

  const views: StageView[] = [];
  const spin = createSpin();
  const pacing = createPacing(gl, () => resize());
  const size = { width: 1, height: 1 };
  /** The card's middle and height in canvas pixels, and where they are heading. */
  const layout = { x: 0, y: 0, height: 1 };
  const target = { x: 0, y: 0, height: 1 };
  const speed = { x: 0, y: 0, height: 0 };
  const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };

  let view: StageView | null = null;
  let still = false;
  let time = 0;
  /** The heights between which the landscape melts into the page, as shares of the picture. */
  const melt = new Vector2();
  let request = 0;
  let frame = 0;
  let last = 0;
  let stale = true;
  let screenRatio = devicePixelRatio;
  let actor: Actor | null = null;
  let leaving: Actor[] = [];
  let signs: Sign[] = [];
  let here: Place | null = null;
  let change: { from: Place | null; to: Place | null; time: number; duration: number } | null = null;
  let closing: (() => void) | null = null;
  let visible = false;

  // Loading

  const models = new Map<string, Promise<CardModel>>();
  const places = new Map<EnergyType, Promise<Place>>();
  const studios = new Map<EnergyType, Texture>();

  function studioFor(type: EnergyType) {
    let studio = studios.get(type);
    if (!studio) {
      studio = createStudio(gl, type);
      studios.set(type, studio);
    }
    return studio;
  }

  function modelFor(card: Card) {
    let model = models.get(card.slug);
    if (model) models.delete(card.slug);
    else {
      model = loadCardModel(card).then((loaded) => {
        for (const texture of loaded.textures) gl.initTexture(texture);
        return loaded;
      });
      model.catch(() => models.delete(card.slug));
    }
    // The most recent card goes to the back of the queue, and the oldest one is let go.
    models.set(card.slug, model);
    for (const [slug, oldest] of models) {
      if (models.size <= MODELS_KEPT) break;
      if (slug === actor?.card.slug || leaving.some((item) => item.card.slug === slug)) continue;
      models.delete(slug);
      oldest.then((loaded) => loaded.dispose());
    }
    return model;
  }

  function placeFor(type: EnergyType) {
    let place = places.get(type);
    if (!place) {
      place = (async () => {
        const world = worldBuilders[type]();
        world.group.visible = false;
        scene.add(world.group);
        await gl.compileAsync(world.group, camera, scene);
        return { type, world, sun: new Vector3().copy(world.atmosphere.uSun.value) };
      })();
      places.set(type, place);
    }
    return place;
  }

  async function prepare(card: Card) {
    scene.environment ??= studioFor(card.type);
    const [model, place] = await Promise.all([modelFor(card), placeFor(card.type)]);
    await gl.compileAsync(model.group, camera, scene);
    return { model, place };
  }

  // Layout

  const isUpright = () => size.width < size.height;
  const unitsPerPixel = () => (2 * CAMERA_Z * Math.tan(MathUtils.degToRad(camera.fov / 2))) / size.height;

  function measure() {
    if (!view) return;
    const frameBox = canvas.getBoundingClientRect();
    const slot = view.slot.getBoundingClientRect();
    target.x = slot.left + slot.width / 2 - frameBox.left;
    target.y = slot.top + slot.height / 2 - frameBox.top;
    target.height = Math.max(slot.height, 1);
    const panel = view.panel?.getBoundingClientRect();
    const covered = panel ? (frameBox.bottom - panel.top) / size.height : 0;
    // On upright screens the text runs from edge to edge, so it needs calmer ground.
    melt.set(Math.max(0.02, covered * (isUpright() ? 0.7 : 0.45)), clamp(covered + 0.13, 0.2, 0.7));
    stale = true;
  }

  function settleLayout() {
    Object.assign(layout, target);
    speed.x = speed.y = speed.height = 0;
  }

  function resize() {
    if (!view) return;
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    size.width = clientWidth;
    size.height = clientHeight;
    gl.setPixelRatio(pacing.pixelRatio());
    gl.setSize(size.width, size.height, false);
    const aspect = size.width / size.height;
    camera.aspect = aspect;
    camera.fov = MathUtils.radToDeg(2 * Math.atan(TAN * Math.min(1, WIDEST / aspect)));
    measure();
    settleLayout();
    for (const place of [here, change?.from]) if (place) fitWorld(place);
    for (const sign of signs) fitSign(sign);
    // Resizing empties the canvas, so it is painted again before the browser shows it.
    if (here || actor) render(0);
  }

  /** On upright screens the sun shrinks to the width, which leaves a darker sky behind the name. */
  function fitWorld({ world, sun }: Place) {
    world.atmosphere.uSun.value.copy(sun).multiplyScalar(Math.min(1, 0.36 + camera.aspect * 0.66));
    world.arrange?.(camera.aspect);
  }

  function fitSign({ title }: Sign) {
    if (!view?.name) return;
    const frameBox = canvas.getBoundingClientRect();
    const box = view.name.getBoundingClientRect();
    // Small letters stand in front of the landmarks, where nothing can cover them.
    const z = isUpright() ? -14 : title.z;
    const scale = (unitsPerPixel() * (CAMERA_Z - z)) / CAMERA_Z;
    title.arrange(
      {
        left: (box.left - frameBox.left - target.x) * scale,
        right: (box.right - frameBox.left - target.x) * scale,
        top: (target.y - (box.top - frameBox.top)) * scale,
        bottom: (target.y - (box.bottom - frameBox.top)) * scale,
        z,
      },
      isUpright() ? 2.3 : 1.25,
    );
  }

  /** Where a picture on the page sits in the scene, as a pose for the card. */
  function poseOf(element: HTMLElement): Pose {
    const frameBox = canvas.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    const { rotate, scale } = getComputedStyle(element);
    // The box of a turned picture is larger than the picture itself.
    const height = element.offsetHeight * (Number.parseFloat(scale) || 1);
    const units = unitsPerPixel();
    return {
      ...rest,
      x: (box.left + box.width / 2 - frameBox.left - layout.x) * units,
      y: (layout.y - (box.top + box.height / 2 - frameBox.top)) * units,
      scale: height / layout.height,
      roll: rotate.endsWith("deg") ? -MathUtils.degToRad(Number.parseFloat(rotate)) : 0,
    };
  }

  // Changing what is on stage

  const regionOf = (place: Place): Region => {
    if (!change) return "everywhere";
    return place === change.to ? "inside" : change.to ? "outside" : "inside";
  };

  function endChange() {
    if (!change) return;
    const { from, to } = change;
    change = null;
    wipe.hide();
    if (from && from !== here) {
      from.world.group.visible = false;
      signs = signs.filter((sign) => {
        if (sign.place !== from) return true;
        dropSign(sign);
        return false;
      });
    }
    if (to) limitTo(to.world.group, "everywhere");
  }

  function goTo(place: Place | null, instant: boolean) {
    if (place === here) return;
    endChange();
    const from = here;
    here = place;
    if (place) {
      fitWorld(place);
      place.world.group.visible = true;
    }
    change = { from, to: place, time: 0, duration: place ? (from ? 1.3 : 1.2) : 0.75 };
    if (instant) endChange();
    else {
      if (place) limitTo(place.world.group, "inside");
      if (from) limitTo(from.world.group, place ? "outside" : "inside");
    }
  }

  function dropSign({ title }: Sign) {
    title.group.removeFromParent();
    title.dispose();
  }

  function updateSigns(instant: boolean) {
    const name = view?.name && here && actor ? actor.card.name : null;
    for (const sign of signs) sign.shown = sign.name === name && sign.place === here;
    if (name && here && !signs.some((sign) => sign.shown)) {
      const title = createTitle(here.world.atmosphere, name, here.world.title);
      const sign: Sign = { name, place: here, title, level: -0.22, shown: true };
      here.world.group.add(title.group);
      limitTo(title.group, regionOf(here));
      signs.push(sign);
    }
    for (const sign of signs) {
      fitSign(sign);
      if (instant) sign.level = sign.shown ? 1 : 0;
      sign.title.rise(Math.max(sign.level, 0));
    }
  }

  function takeOff(item: Actor) {
    const home = view?.origin?.(item.card);
    if (home) home.dataset.away = "";
  }

  function land(card: Card) {
    for (const each of views) {
      const home = each.origin?.(card);
      if (home) delete home.dataset.away;
    }
  }

  function removeActor(item: Actor) {
    item.holder.removeFromParent();
    item.halo.dispose();
    leaving = leaving.filter((other) => other !== item);
    if (actor?.card !== item.card) land(item.card);
  }

  function sendHome(item: Actor, duration = 0.8) {
    const home = view?.origin?.(item.card) ?? null;
    item.exit = { home: home && onScreen(home) ? home : null };
    item.flight = { from: { ...item.pose }, time: 0, duration, turns: 1, swing: 0.6 };
    leaving.push(item);
  }

  function bringOn(card: Card, model: CardModel, instant: boolean) {
    if (actor?.card === card) return;
    const before = actor;
    const first = !before && !leaving.length && !here;
    actor = null;
    if (before) {
      if (instant) removeActor(before);
      else sendHome(before);
    }
    const same = leaving.find((item) => item.card === card);
    if (same) removeActor(same);

    const holder = new Group();
    const pivot = new Group();
    const halo = createHalo(card);
    pivot.add(model.group);
    holder.add(halo, pivot);
    scene.add(holder);
    actor = { card, model, halo, holder, pivot, pose: { ...rest }, flight: null };
    spin.reset();
    if (!instant) {
      const home = view?.origin?.(card);
      const lifted = home && onScreen(home) && !(first && view?.name);
      const from = lifted ? poseOf(home) : { ...rest, y: first ? 0 : -5, scale: first ? 1 : 0.7 };
      actor.flight = { from, time: 0, duration: first ? 1.5 : 1.05, turns: 1, swing: first ? 1.3 : 0.9 };
    }
    takeOff(actor);
  }

  /** Puts a card on stage in a view, along with its landscape and name. */
  async function show(next: StageView, card: Card) {
    shown.set(next, card);
    if (next !== view) return;
    const turn = ++request;
    const loaded = await prepare(card).catch(() => null);
    if (turn !== request || next !== view) return;
    if (!loaded) {
      next.onFail?.();
      return;
    }
    const { model, place } = loaded;
    const instant = still || !onScreen(next.host);
    closing?.();
    scene.environment = studioFor(card.type);
    bringOn(card, model, instant);
    goTo(place, instant);
    updateSigns(instant);
    wake();
    render(0);
    next.onReady?.();
  }
  const shown = new Map<StageView, Card>();

  /** Empties the stage, so a view opened from further down the page starts with a clear one. */
  function clear() {
    endChange();
    leaving.forEach(removeActor);
    if (actor) {
      const { holder, halo } = actor;
      holder.removeFromParent();
      halo.dispose();
      actor = null;
    }
    for (const sign of signs) dropSign(sign);
    signs = [];
    if (here) here.world.group.visible = false;
    here = null;
  }

  function activate(next: StageView | null) {
    const before = view && canvas.isConnected && onScreen(canvas) ? canvas.getBoundingClientRect() : null;
    if (!before) clear();
    view = next;
    request++;
    watcher.disconnect();
    lookout.disconnect();
    if (!view) {
      sleep();
      canvas.remove();
      return;
    }
    spin.twoSided = Boolean(view.twoSided);
    if (!spin.twoSided && spin.side % 2) spin.turn(0.5);
    view.host.prepend(canvas);
    const now = { ...layout };
    resize();
    if (before && !still) {
      // The card stays where it was on the screen and glides to its new place from there.
      const after = canvas.getBoundingClientRect();
      layout.x = now.x + before.left - after.left;
      layout.y = now.y + before.top - after.top;
      layout.height = now.height;
    }
    for (const element of [view.host, view.slot, view.name, view.panel]) if (element) watcher.observe(element);
    visible = onScreen(view.host);
    lookout.observe(view.host);
    updateSigns(still);
    const card = shown.get(view);
    if (card) show(view, card);
    if (here || actor) render(0);
  }

  /** Moves the stage into a view. Call the result to hand it back to the one before. */
  function attach(next: StageView) {
    views.push(next);
    activate(next);
    return () => {
      const card = shown.get(next);
      const home = card && next.origin?.(card);
      if (home) delete home.dataset.away;
      views.splice(views.indexOf(next), 1);
      shown.delete(next);
      if (view === next) activate(views.at(-1) ?? null);
    };
  }

  /** Plays the way out of a view: the card returns to its picture and the landscape closes. */
  function leave(from: StageView) {
    if (still || from !== view || !actor) return Promise.resolve();
    const beneath = views[views.indexOf(from) - 1];
    // The scene carries on in the view beneath, once the text over it has faded.
    if (beneath && onScreen(beneath.host)) return new Promise<void>((resolve) => setTimeout(resolve, 180));
    request++;
    closing?.();
    return new Promise<void>((resolve) => {
      closing = () => {
        closing = null;
        leaving.forEach(removeActor);
        endChange();
        resolve();
      };
      if (actor) sendHome(actor, 0.72);
      actor = null;
      goTo(null, false);
      wake();
    });
  }

  // Every frame

  function glide(key: "x" | "y" | "height", delta: number) {
    const steps = Math.ceil(delta / 0.012);
    const dt = delta / steps;
    for (let i = 0; i < steps; i++) {
      speed[key] += ((target[key] - layout[key]) * 60 - speed[key] * 15) * dt;
      layout[key] += speed[key] * dt;
    }
  }

  function pose(item: Actor, delta: number, scrolled: number) {
    const { flight, exit } = item;
    const sway = still ? 0 : 1;
    let to: Pose;
    if (exit) {
      to = exit.home ? poseOf(exit.home) : { ...rest, y: -5.4, scale: 0.6 };
    } else {
      to = {
        ...rest,
        y: Math.sin(time * 0.8) * 0.045 * sway,
        yaw: spin.yaw + sway * (Math.sin(time * 0.62) * 0.17 + pointer.easedX * 0.36) + scrolled * 1.1,
        pitch: spin.pitch + sway * (Math.cos(time * 0.5) * 0.06 + pointer.easedY * 0.2),
        roll: sway * Math.sin(time * 0.37) * 0.014,
      };
    }
    if (!flight) return to;
    flight.time += delta;
    const t = Math.min(1, flight.time / flight.duration);
    const move = exit ? easeInOut(t) : easeOut(t) * 0.55 + easeInOut(t) * 0.45;
    const { from } = flight;
    const turn = flight.turns * Math.PI * 2;
    const at: Pose = {
      x: lerp(from.x, to.x, move),
      y: lerp(from.y, to.y, move),
      z: lerp(from.z, to.z, move) + Math.sin(Math.PI * move) * flight.swing,
      scale: lerp(from.scale, to.scale, move),
      yaw: lerp(from.yaw, to.yaw + turn, move),
      pitch: lerp(from.pitch, to.pitch, move) + Math.sin(Math.PI * move) * 0.24,
      roll: lerp(from.roll, to.roll, move),
    };
    if (t === 1) {
      item.flight = null;
      if (exit) removeActor(item);
    }
    return at;
  }

  function render(delta: number) {
    if (!view) return;
    if (devicePixelRatio !== screenRatio) {
      // The page was zoomed or moved to another screen.
      screenRatio = devicePixelRatio;
      gl.setPixelRatio(pacing.pixelRatio());
      gl.setSize(size.width, size.height, false);
    }
    if (!still) time += delta;
    const now = still ? STILL_TIME : time;
    const ratio = gl.getPixelRatio();
    if (delta) for (const key of ["x", "y", "height"] as const) glide(key, delta);

    pointer.easedX = still ? 0 : damp(pointer.easedX, pointer.x, 5, delta);
    pointer.easedY = still ? 0 : damp(pointer.easedY, pointer.y, 5, delta);
    const scrolled = still ? 0 : clamp(-canvas.getBoundingClientRect().top / size.height, 0, 1);
    camera.position.set(pointer.easedX * 0.5, pointer.easedY * -0.26 + scrolled * 1.5, CAMERA_Z);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(size.width, size.height, size.width / 2 - layout.x, size.height / 2 - layout.y, size.width, size.height);

    if (change) {
      change.time += delta;
      const t = Math.min(1, change.time / change.duration);
      const reach = Math.hypot(Math.max(layout.x, size.width - layout.x), Math.max(layout.y, size.height - layout.y));
      const grown = change.to ? easeInOut(t) : 1 - easeInOut(t);
      const type = (change.to ?? change.from)?.type ?? "colorless";
      wipe.set(
        { x: layout.x * ratio, y: (size.height - layout.y) * ratio },
        reach * ratio,
        grown,
        clamp(size.height * 0.026, 14, 26) * ratio,
        energyTypes[type].accent,
      );
      if (t === 1) {
        if (closing) closing();
        else endChange();
      }
    }

    for (const place of [here, change?.from]) {
      if (!place) continue;
      const { atmosphere, update } = place.world;
      atmosphere.uTime.value = now;
      atmosphere.uMelt.value.copy(melt);
      atmosphere.uResolution.value.set(size.width * ratio, size.height * ratio);
      atmosphere.uDot.value = clamp(size.height * 0.0068, 4.2, 9) * ratio;
      update?.(now, delta);
    }

    signs = signs.filter((sign) => {
      if (delta) {
        const step = sign.shown ? delta / 1.25 : -delta / 0.5;
        sign.level = clamp(sign.level + step, -0.22, 1);
      }
      sign.title.rise(Math.max(sign.level, 0));
      if (sign.shown || sign.level > 0) return true;
      dropSign(sign);
      return false;
    });

    spin.step(delta, still);
    const unit = (layout.height * unitsPerPixel()) / CARD.height;
    for (const item of actor ? [...leaving, actor] : leaving) {
      const at = pose(item, delta, scrolled);
      item.pose = at;
      item.holder.position.set(at.x, at.y, at.z);
      item.holder.scale.setScalar(unit * at.scale);
      item.pivot.rotation.set(at.pitch, at.yaw, at.roll);
      item.halo.material.uniforms.uSquash.value = Math.max(0.12, Math.abs(Math.cos(at.yaw)));
      item.model.face.foil.uTime.value = now;
      item.model.reverse.foil.uTime.value = now;
    }
    gl.render(scene, camera);
    stale = false;
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const elapsed = (now - last) / 1000;
    last = now;
    if (still && !stale && !spin.held) return;
    render(Math.min(elapsed, 0.05));
    if (pacing.sample(elapsed) === "struggling") setStill(true);
  }

  function wake() {
    stale = true;
    if (frame || !view || !visible) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function sleep() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function setStill(value: boolean) {
    if (still === value) return;
    still = value;
    if (still) {
      closing?.();
      endChange();
      leaving.forEach(removeActor);
      if (actor) actor.flight = null;
      settleLayout();
      updateSigns(true);
    }
    wake();
  }

  // Phones may take the graphics memory back while the page is in the background.
  canvas.addEventListener("webglcontextrestored", () => {
    studios.clear();
    if (actor) scene.environment = studioFor(actor.card.type);
    wake();
  });

  /** Nothing is drawn while the view is scrolled away. */
  const lookout = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) wake();
    else sleep();
  });
  const watcher = new ResizeObserver(() => {
    if (canvas.clientWidth !== size.width || canvas.clientHeight !== size.height) resize();
    else {
      measure();
      for (const sign of signs) fitSign(sign);
      wake();
    }
  });

  addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      pointer.x = (event.clientX / innerWidth) * 2 - 1;
      pointer.y = (event.clientY / innerHeight) * 2 - 1;
    },
    { passive: true },
  );

  // Phones that share their tilt let the card catch the light as the phone moves in the hand.
  let level: { beta: number; gamma: number } | null = null;
  addEventListener("deviceorientation", ({ beta, gamma }) => {
    if (beta === null || gamma === null) return;
    level ??= { beta, gamma };
    level.beta = lerp(level.beta, beta, 0.02);
    level.gamma = lerp(level.gamma, gamma, 0.02);
    pointer.x = clamp((gamma - level.gamma) / 18, -1, 1);
    pointer.y = clamp((beta - level.beta) / 18, -1, 1);
  });

  return {
    canvas,
    spin,
    attach,
    show,
    leave,
    setStill,
    /** Loads a card and its landscape ahead of time. */
    prepare: (card: Card) => prepare(card).then(() => undefined),
    /** Turns the card over and reports which side it will show. */
    turn(halfTurns: number) {
      spin.turn(halfTurns);
      view?.onTurn?.(spin.side % 2 !== 0);
      wake();
    },
    grab: () => spin.grab(),
    drag(dx: number, dy: number) {
      spin.drag(dx, dy, performance.now());
    },
    release() {
      spin.release(performance.now());
      view?.onTurn?.(spin.side % 2 !== 0);
      wake();
    },
  };
}
