import { ExtrudeGeometry, Group, Mesh, ShapePath } from "three";
import { type Atmosphere, paint } from "./atmosphere.ts";
import letters from "./letters.json";
import { createToon } from "./toon.ts";

const CAP_HEIGHT = 0.726;
const DEPTH = 0.34;
const GAP = 0.036;
const outlines = letters as Record<string, { width: number; outline: string }>;
const shapes = new Map<string, ExtrudeGeometry>();

/** One letter as a solid, one unit tall from baseline to baseline. Built once and reused. */
function letterGeometry(character: string) {
  const known = shapes.get(character);
  if (known) return known;
  const path = new ShapePath();
  for (const [, command, list] of outlines[character].outline.matchAll(/([MLQC])([^MLQC]*)/g)) {
    const [a, b, c, d, e, f] = list.split(" ").map((value) => Number(value) / 1000);
    if (command === "M") path.moveTo(a, b);
    else if (command === "L") path.lineTo(a, b);
    else if (command === "Q") path.quadraticCurveTo(a, b, c, d);
    else path.bezierCurveTo(a, b, c, d, e, f);
  }
  const geometry = new ExtrudeGeometry(path.toShapes(), {
    depth: DEPTH,
    curveSegments: 7,
    // The bevel takes the dark colour of the sides, so it outlines every letter.
    bevelThickness: 0.025,
    bevelSize: 0.027,
    bevelSegments: 1,
  });
  shapes.set(character, geometry);
  return geometry;
}

export interface TitleOptions {
  /** Face colour at the top, face colour at the bottom, and the sides. */
  face: string;
  fade: string;
  side: string;
  /** How far away the name stands on wide screens. Landscape in front of it hides its feet. */
  z: number;
}

/** Where the name goes, in scene units at its own depth, measured from behind the card. */
export interface TitleBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
  z: number;
}

export type Title = ReturnType<typeof createTitle>;

/** The card's name standing in the landscape, wide enough to fill the picture. */
export function createTitle(atmosphere: Atmosphere, name: string, options: TitleOptions) {
  const { face, fade, side, z } = options;
  const group = new Group();
  const material = createToon(atmosphere, {
    light: side,
    mid: side,
    shade: side,
    haze: 0.12,
    uniforms: { uFace: { value: paint(face) }, uFade: { value: paint(fade) } },
    head: "uniform vec3 uFace; uniform vec3 uFade;",
    surface: /* glsl */ `
      float front = smoothstep(0.8, 0.95, n.z);
      vec3 face = mix(uFace, uFade, halftone(fall(0.02, 0.62, vLocal.y) * 0.8));
      cLight = mix(cLight, face, front);
      cMid = mix(cMid, face, front);
      cShade = mix(cShade * (0.72 + 0.28 * smoothstep(-1.0, 0.4, n.y)), face, front);
    `,
  });
  const characters = [...name.toUpperCase()].map((character) => (outlines[character] ? character : "?"));
  const total = characters.reduce((sum, character) => sum + outlines[character].width / 1000 + GAP, -GAP);
  let x = -total / 2;
  const meshes = characters.map((character) => {
    const width = outlines[character].width / 1000;
    const mesh = new Mesh(letterGeometry(character), material);
    mesh.position.set(x, 0, -DEPTH);
    x += width + GAP;
    const letter = new Group();
    letter.add(mesh);
    group.add(letter);
    return letter;
  });

  /** Fills the box from edge to edge, stretching the letters upwards by at most `stretch`. */
  const arrange = ({ left, right, top, bottom, z }: TitleBox, stretch: number) => {
    const tallest = (top - bottom) / CAP_HEIGHT;
    const wide = Math.min((right - left) / total, tallest);
    const tall = Math.min(tallest, wide * stretch);
    group.scale.set(wide, tall, wide);
    group.position.set((left + right) / 2, bottom + ((tallest - tall) * CAP_HEIGHT) / 2, z);
  };

  /** Raises the letters one after another, from 0 (hidden) to 1 (standing). */
  const rise = (progress: number) => {
    meshes.forEach((letter, i) => {
      const from = (Math.abs(i - (meshes.length - 1) / 2) / meshes.length) * 0.7;
      const t = Math.min(1, Math.max(0, (progress * 1.7 - from) / 1));
      const eased = 1 - (1 - t) ** 4;
      letter.position.y = (eased - 1) * 1.9;
      letter.visible = t > 0.001;
    });
  };
  rise(0);
  return { group, z, arrange, rise, dispose: () => material.dispose() };
}
