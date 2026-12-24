import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, Suspense, useRef } from "react";
import { type Group, MathUtils, NeutralToneMapping } from "three";
import type { Card } from "../data/cards.ts";
import { AdaptiveResolution } from "./AdaptiveResolution.tsx";
import { CARD } from "./cardGeometry.ts";
import { CardModel } from "./CardModel.tsx";
import { Studio } from "./Studio.tsx";
import { Toys } from "./Toys.tsx";

interface ViewerStageProps {
  card: Card;
  turn: RefObject<{ yaw: number; pitch: number }>;
  /** Leaves the right-hand side of the stage free for the card's details. */
  beside: boolean;
  still: boolean;
  onReady: () => void;
}

function TurningCard({ card, turn, beside, still, onReady }: ViewerStageProps) {
  const model = useRef<Group>(null);
  const viewport = useThree((state) => state.viewport);
  const unit = Math.min(
    (viewport.height * (beside ? 0.74 : 0.9)) / CARD.height,
    (viewport.width * (beside ? 0.33 : 0.6)) / CARD.width,
  );

  useFrame(({ clock, pointer }, delta) => {
    const group = model.current;
    if (!group) return;
    const step = Math.min(delta, 0.05);
    const time = still ? 0 : clock.elapsedTime;
    const yaw = turn.current.yaw + pointer.x * 0.16 + Math.sin(time * 0.6) * 0.09;
    const pitch = turn.current.pitch - pointer.y * 0.12 + Math.cos(time * 0.5) * 0.04;
    group.rotation.y = still ? turn.current.yaw : MathUtils.damp(group.rotation.y, yaw, 7, step);
    group.rotation.x = still ? turn.current.pitch : MathUtils.damp(group.rotation.x, pitch, 7, step);
    group.position.y = Math.sin(time * 0.8) * 0.04;
  });

  return (
    <group scale={unit} position-x={beside ? viewport.width * -0.19 : 0}>
      <group ref={model} rotation-y={still ? 0 : -Math.PI * 1.1}>
        <Suspense fallback={null}>
          <CardModel card={card} onReady={onReady} />
        </Suspense>
      </group>
      <Toys type={card.type} active still={still} close />
    </group>
  );
}

export default function ViewerStage(props: ViewerStageProps) {
  return (
    <Canvas
      aria-hidden
      dpr={[1, 2]}
      camera={{ fov: 26, position: [0, 0, 11], near: 0.1, far: 40 }}
      gl={{ alpha: true, antialias: true, toneMapping: NeutralToneMapping }}
    >
      <Studio />
      <AdaptiveResolution />
      <TurningCard {...props} />
    </Canvas>
  );
}
