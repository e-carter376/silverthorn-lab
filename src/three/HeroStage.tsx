import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, Suspense, useMemo, useRef } from "react";
import { CanvasTexture, Color, type Group, MathUtils, NeutralToneMapping } from "three";
import type { Card } from "../data/cards.ts";
import { energyTypes } from "../data/types.ts";
import { AdaptiveResolution } from "./AdaptiveResolution.tsx";
import { CARD } from "./cardGeometry.ts";
import { CardModel } from "./CardModel.tsx";
import type { FoilMaterial } from "./foilMaterial.ts";
import { Studio } from "./Studio.tsx";
import { Toys } from "./Toys.tsx";

/** Shared between the page, which writes `target`, and the scene, which eases towards it. */
export interface CarouselMotion {
  position: number;
  target: number;
}

interface HeroStageProps {
  cards: Card[];
  active: number;
  motion: RefObject<CarouselMotion>;
  running: boolean;
  still: boolean;
  onSelect: (index: number) => void;
  onReady: () => void;
}

/** Signed distance from the centre of the ring, taking the short way round. */
export function ringOffset(index: number, position: number, count: number) {
  const raw = (((index - position) % count) + count) % count;
  return raw > count / 2 ? raw - count : raw;
}

function createShadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 160;
  const context = canvas.getContext("2d")!;
  // The shape is drawn off the canvas so only its blur lands on it. Safari has no blur filter.
  context.shadowColor = "#fff";
  context.shadowBlur = 24;
  context.shadowOffsetX = 200;
  context.roundRect(30 - 200, 30, 68, 100, 8);
  context.fill();
  return new CanvasTexture(canvas);
}

/** Falls on the page behind the card, name included, so it is tinted with the page's colour. */
function Shadow({ flood }: { flood: string }) {
  const texture = useMemo(createShadowTexture, []);
  const color = useMemo(() => new Color(flood).multiplyScalar(0.22), [flood]);
  return (
    <mesh position={[0.16, -0.26, -0.6]} scale={[CARD.width * 1.75, CARD.height * 1.5, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={texture} color={color} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Ring({ cards, active, motion, still, onSelect, onReady }: Omit<HeroStageProps, "running">) {
  const root = useRef<Group>(null);
  const shadow = useRef<Group>(null);
  const slots = useRef<(Group | null)[]>([]);
  const fronts = useRef<(FoilMaterial | undefined)[]>([]);
  const intro = useRef(still ? 1 : 0);
  const viewport = useThree((state) => state.viewport);
  const portrait = viewport.aspect < 0.9;
  const types = useMemo(() => [...new Set(cards.map((card) => card.type))], [cards]);

  // The card fills a set share of the stage without ever getting wider than a phone allows.
  const unit = Math.min(
    (viewport.height * (portrait ? 0.52 : 0.6)) / CARD.height,
    (viewport.width * 0.66) / CARD.width,
  );
  const lift = viewport.height * (portrait ? 0.085 : -0.054);
  const spread = MathUtils.clamp(viewport.aspect / 1.6, 0.74, 1.12);

  useFrame(({ clock, pointer }, delta) => {
    const step = Math.min(delta, 0.05);
    const time = still ? 0 : clock.elapsedTime;
    const state = motion.current;
    state.position = still ? state.target : MathUtils.damp(state.position, state.target, 6.5, step);
    if (slots.current[active]?.children.length) intro.current = MathUtils.damp(intro.current, 1, 2.6, step);
    const arriving = 1 - intro.current;
    const scrolled = MathUtils.clamp(window.scrollY / window.innerHeight, 0, 1);

    if (root.current) {
      root.current.scale.setScalar(unit);
      root.current.position.y = lift - scrolled * viewport.height * 0.12;
    }

    slots.current.forEach((slot, i) => {
      if (!slot) return;
      const offset = ringOffset(i, state.position, cards.length);
      const side = Math.sign(offset);
      const far = Math.abs(offset);
      const away = MathUtils.smoothstep(far, 0, 1);
      const beyond = Math.max(far - 1, 0);
      const centre = 1 - away;
      const phase = i * 1.3;
      slot.visible = far < 2.65;
      slot.position.set(
        side * (away * 3.62 + beyond * 2) * spread,
        Math.sin(time * 0.7 + phase) * 0.045 + away * 0.16 - arriving * centre * 2.4,
        -away * 3.3 - beyond * 1.7,
      );
      slot.rotation.set(
        centre * (-pointer.y * 0.24 + Math.cos(time * 0.55) * 0.05),
        -side * (away * 0.62 + beyond * 0.12) +
          centre * (pointer.x * 0.42 + Math.sin(time * 0.6) * 0.11 - arriving * 4.4 + scrolled * Math.PI) +
          Math.sin(away * Math.PI) * side * 0.5,
        away * side * -0.05 + centre * -0.035,
      );
      slot.scale.setScalar((1 - away * 0.06) * (1 - MathUtils.smoothstep(far, 2.1, 2.65)));
      const front = fronts.current[i];
      if (front && cards[i].finish !== "none") front.foil.uFoil.value = 1 - away * 0.6;
    });
    if (shadow.current) {
      const turn = slots.current[active]?.rotation.y ?? 0;
      shadow.current.visible = intro.current > 0.2;
      shadow.current.scale.set(Math.max(0.2, Math.abs(Math.cos(turn))), 1, 1);
      shadow.current.position.y = arriving * -2.4;
    }
  });

  return (
    <group ref={root}>
      <group ref={shadow}>
        <Shadow flood={energyTypes[cards[active].type].flood} />
      </group>
      {cards.map((card, i) => (
        <group
          key={card.slug}
          ref={(group) => {
            slots.current[i] = group;
          }}
          onClick={(event) => {
            if (event.delta > 6) return;
            event.stopPropagation();
            onSelect(i);
          }}
        >
          <Suspense fallback={null}>
            <CardModel
              card={card}
              onReady={(front) => {
                fronts.current[i] = front;
                if (i === active) onReady();
              }}
            />
          </Suspense>
        </group>
      ))}
      {types.map((type) => (
        <Toys key={type} type={type} active={cards[active].type === type} still={still} />
      ))}
    </group>
  );
}

export default function HeroStage({ running, ...ring }: HeroStageProps) {
  return (
    <Canvas
      aria-hidden
      dpr={[1, 2]}
      camera={{ fov: 26, position: [0, 0, 11], near: 0.1, far: 40 }}
      frameloop={running ? "always" : "never"}
      gl={{ alpha: true, antialias: true, toneMapping: NeutralToneMapping }}
    >
      <Studio />
      <AdaptiveResolution />
      <Ring {...ring} />
    </Canvas>
  );
}
