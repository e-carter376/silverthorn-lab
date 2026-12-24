import { DirectionalLight, Group, MathUtils, NeutralToneMapping, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import type { Card } from "../data/cards.ts";
import { loadCardModel } from "./cardModel.ts";
import { createPacing } from "./pacing.ts";
import { createStudio } from "./studio.ts";

const { damp } = MathUtils;

/** One card, large, that wears down as the visitor moves a slider. */
export function createWearStage(canvas: HTMLCanvasElement, card: Card) {
  const gl = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  gl.toneMapping = NeutralToneMapping;
  const camera = new PerspectiveCamera(26, 1, 0.5, 60);
  camera.position.z = 11;
  const scene = new Scene();
  const light = new DirectionalLight("#ffffff", 1.6);
  light.position.set(2.5, 5, 6);
  const holder = new Group();
  scene.add(light, holder);
  scene.environment = createStudio(gl, card.type);
  const pacing = createPacing(gl, () => resize());

  const pointer = { x: 0, y: 0 };
  let model: Awaited<ReturnType<typeof loadCardModel>> | null = null;
  let wear = 0;
  let still = false;
  let running = false;
  let frame = 0;
  let last = 0;
  let time = 0;

  loadCardModel(card).then((loaded) => {
    model = loaded;
    holder.add(loaded.group);
    render(0);
  });

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    gl.setPixelRatio(pacing.pixelRatio());
    gl.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const seen = 2 * 11 * Math.tan(MathUtils.degToRad(13));
    holder.scale.setScalar(Math.min((seen * camera.aspect) / 3, seen / 4.1));
    render(0);
  }

  function render(delta: number) {
    time += delta;
    const sway = still ? 0 : 1;
    if (model) {
      const { uWear, uTime } = model.face.foil;
      uWear.value = still ? wear : damp(uWear.value, wear, 7, delta);
      uTime.value = time;
    }
    holder.rotation.set(
      -0.1 + sway * (pointer.y * 0.16 + Math.cos(time * 0.5) * 0.04),
      // At rest the strip lights just miss the card. Their streaks cross it as it sways.
      -0.14 + sway * (pointer.x * 0.24 + Math.sin(time * 0.45) * 0.1),
      0.05,
    );
    gl.render(scene, camera);
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const elapsed = (now - last) / 1000;
    last = now;
    render(Math.min(elapsed, 0.05));
    if (pacing.sample(elapsed) === "struggling") api.setStill(true);
  }

  function schedule() {
    cancelAnimationFrame(frame);
    if (!running) return;
    if (still) {
      render(0);
      return;
    }
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  const follow = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    pointer.x = (event.clientX / innerWidth) * 2 - 1;
    pointer.y = (event.clientY / innerHeight) * 2 - 1;
  };
  addEventListener("pointermove", follow, { passive: true });

  const api = {
    setWear(value: number) {
      wear = value;
      if (still && running) render(0);
    },
    setRunning(value: boolean) {
      running = value;
      schedule();
    },
    setStill(value: boolean) {
      still = value;
      schedule();
    },
    dispose() {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      removeEventListener("pointermove", follow);
      model?.dispose();
      gl.dispose();
    },
  };
  return api;
}
