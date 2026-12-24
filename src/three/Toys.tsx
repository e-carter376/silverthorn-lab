import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { type Group, MathUtils, MeshPhysicalMaterial, SphereGeometry } from "three";
import { type EnergyType, energyTypes } from "../data/types.ts";
import { toyGeometry } from "./toyGeometry.ts";

/**
 * x, y, z, size and lean of each shape, in card units around the centre card. They fill the gaps
 * beside it and the space above the neighbours, and keep clear of the text in the lower corners.
 */
const spots: [number, number, number, number, number][] = [
  [-1.7, 0.86, 0.2, 0.5, -0.35],
  [1.74, 1.12, -0.2, 0.56, 0.32],
  [-1.72, -1.22, 0.9, 0.62, 0.38],
  [1.66, -1.0, 1, 0.46, -0.45],
  [-3.3, 2, -1.5, 0.54, 0.3],
  [3.7, 2.02, -1.7, 0.6, -0.28],
  [-5.6, 1.8, -2, 0.7, -0.4],
  [6, 1.6, -2.2, 0.62, 0.45],
];

const beads: [number, number, number, number][] = [
  [-1.56, 0.16, 0.9, 0.07],
  [1.6, 0.3, 0.8, 0.095],
  [1.86, -0.3, -0.2, 0.06],
  [-1.86, -0.34, -0.3, 0.085],
  [-2.3, 1.86, -1, 0.1],
  [2.6, 1.9, -1.2, 0.12],
  [-4.4, 1.98, -1.8, 0.09],
  [4.8, 2, -1.6, 0.1],
];

const bead = new SphereGeometry(1, 28, 20);

interface ToysProps {
  type: EnergyType;
  active: boolean;
  still: boolean;
  /** Keeps only the shapes right beside the card, for scenes that share the screen with text. */
  close?: boolean;
}

/** Glossy element shapes that drift around the active card and pop away when it changes. */
export function Toys({ type, active, still, close = false }: ToysProps) {
  const root = useRef<Group>(null);
  const aspect = useThree((state) => state.size.width / state.size.height);
  const narrow = !close && aspect < 0.9;
  const spread = close ? 1 : narrow ? 0.88 : MathUtils.clamp(aspect / 1.6, 0.8, 1.2);
  const shrink = narrow ? 0.72 : 1;
  const count = close ? 4 : spots.length;
  const style = energyTypes[type];
  const geometry = useMemo(() => toyGeometry(type), [type]);
  const materials = useMemo(() => {
    const gloss = { roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.06 };
    return {
      toy: new MeshPhysicalMaterial({ color: style.toy, ...gloss }),
      bead: new MeshPhysicalMaterial({ color: style.toyAccent, ...gloss }),
    };
  }, [style]);

  useFrame(({ clock, pointer }, delta) => {
    const group = root.current;
    if (!group) return;
    const time = still ? 0 : clock.elapsedTime;
    let anyVisible = false;
    group.children.forEach((child, i) => {
      const { x, y, size, lean } = child.userData as { x: number; y: number; size: number; lean: number };
      const goal = active ? size * shrink : 0;
      const pace = active ? 5.5 - (i % 5) * 0.6 : 12;
      const scale = still ? goal : MathUtils.damp(child.scale.x, goal, pace, delta);
      child.scale.setScalar(scale);
      child.visible = scale > 0.004;
      anyVisible ||= child.visible;
      const phase = i * 1.7;
      const depth = 1 + child.position.z * 0.16;
      child.position.x = x * spread + Math.sin(time * 0.42 + phase) * 0.09 - pointer.x * 0.16 * depth;
      child.position.y = y + Math.cos(time * 0.55 + phase) * 0.12 - pointer.y * 0.1 * depth;
      child.rotation.set(Math.sin(time * 0.4 + phase) * 0.3, Math.sin(time * 0.5 + phase) * 0.75, lean);
    });
    group.visible = anyVisible;
  });

  return (
    <group ref={root}>
      {spots.slice(0, count).map(([x, y, z, size, lean], i) => (
        <mesh
          key={`toy-${i}`}
          geometry={geometry}
          material={materials.toy}
          position={[x, y, z]}
          scale={0}
          userData={{ x, y, size, lean }}
        />
      ))}
      {beads.slice(0, count).map(([x, y, z, size], i) => (
        <mesh
          key={`bead-${i}`}
          geometry={bead}
          material={materials.bead}
          position={[x, y, z]}
          scale={0}
          userData={{ x, y, size, lean: 0 }}
        />
      ))}
    </group>
  );
}
