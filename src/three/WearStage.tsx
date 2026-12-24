import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useCallback, useRef } from "react";
import { type Group, MathUtils, NeutralToneMapping } from "three";
import { cards } from "../data/cards.ts";
import { AdaptiveResolution } from "./AdaptiveResolution.tsx";
import { CardModel } from "./CardModel.tsx";
import type { FoilMaterial } from "./foilMaterial.ts";
import { Studio } from "./Studio.tsx";

// Wear shows best on a dark card printed right to the edge.
const example = cards.find((card) => card.slug === "charizard-ex-151") ?? cards[0];

interface WearStageProps {
  wear: number;
  running: boolean;
  still: boolean;
}

/** A close look at one corner, where wear shows up first. */
function WornCorner({ wear, still }: Omit<WearStageProps, "running">) {
  const root = useRef<Group>(null);
  const front = useRef<FoilMaterial>(null);
  const viewport = useThree((state) => state.viewport);
  const remember = useCallback((material: FoilMaterial) => {
    front.current = material;
  }, []);

  useFrame(({ clock, pointer }, delta) => {
    const step = Math.min(delta, 0.05);
    const time = still ? 0 : clock.elapsedTime;
    if (front.current) {
      const { uWear } = front.current.foil;
      uWear.value = still ? wear : MathUtils.damp(uWear.value, wear, 4, step);
    }
    root.current?.rotation.set(
      -0.3 - pointer.y * 0.16 + Math.cos(time * 0.5) * 0.03,
      -0.36 + pointer.x * 0.24 + Math.sin(time * 0.45) * 0.07,
      0.1,
    );
  });

  const scale = Math.min(viewport.width / 1.95, viewport.height / 2.15);
  return (
    <group ref={root} scale={scale} position={[-0.5 * scale, -1.02 * scale, 0]}>
      <Suspense fallback={null}>
        <CardModel card={example} onReady={remember} />
      </Suspense>
    </group>
  );
}

export default function WearStage({ running, ...corner }: WearStageProps) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 26, position: [0, 0, 11], near: 0.1, far: 40 }}
      frameloop={running ? "always" : "never"}
      gl={{ alpha: true, antialias: true, toneMapping: NeutralToneMapping }}
    >
      <Studio />
      <AdaptiveResolution />
      <WornCorner {...corner} />
    </Canvas>
  );
}
