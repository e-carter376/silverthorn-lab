import { CylinderGeometry, ExtrudeGeometry, Group, Mesh, Path, Shape } from "three";
import { energyTypes } from "../../data/types.ts";
import { type SkyOptions, createAtmosphere, createSky } from "./atmosphere.ts";
import { createRandom, fbm, mix, noise, smooth } from "./noise.ts";
import { ball, createClouds, createMotes, scatter } from "./pieces.ts";
import { createToon } from "./toon.ts";
import { type World, spreadFor } from "./world.ts";

const sky: SkyOptions = {
  sky: energyTypes.metal.sky,
  deep: energyTypes.metal.deep,
  sun: { color: "#ffffff", shade: "#a9cde4", glow: "#ffffff", at: [0, 2], radius: 10.2 },
  rays: [18, 0.16],
  haze: 0.72,
};

const ground = -4.2;

/** A six-sided nut with a round hole, the mark on every metal card. */
function nut(thickness: number) {
  const shape = new Shape();
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    if (i) shape.lineTo(Math.cos(angle), Math.sin(angle));
    else shape.moveTo(1, 0);
  }
  shape.closePath();
  const hole = new Path();
  hole.absarc(0, 0, 0.46, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geometry = new ExtrudeGeometry(shape, {
    depth: thickness,
    curveSegments: 40,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, -thickness / 2);
  return geometry;
}

export function createMetalWorld(): World {
  const atmosphere = createAtmosphere(sky);
  const group = new Group();
  const random = createRandom(61);
  group.add(createSky(atmosphere, sky));

  const height = (x: number, z: number) => {
    const rise = smooth(2.4, 15, Math.abs(x + Math.sin(z * 0.2) * 1.4)) * smooth(5, -12, z);
    return ground + 0.4 + fbm(x * 0.2 + 4, z * 0.2, 3) * 1.6 + rise * (1.4 + noise(x * 0.35, z * 0.35) * 5.4);
  };

  // Steel columns packed edge to edge, like basalt on a cold shore.
  const steel = createToon(atmosphere, {
    light: "#ffffff",
    mid: "#7f9db4",
    shade: "#2f4558",
    bands: [0.46, 0.74],
    softness: 0.18,
    rim: "#ffffff",
    rimAmount: 0.4,
    haze: 0.8,
    flat: true,
    surface: /* glsl */ `
      float top = step(0.9, n.y);
      float inset = length(vLocal.xz);
      cLight = mix(cLight, vec3(0.8, 0.92, 0.99), top * fall(0.6, 0.64, inset) * 0.55);
      float brushed = noise(vec2(vWorld.x * 1.2 + vWorld.z, vWorld.y * 26.0));
      light += (1.0 - top) * ((brushed - 0.5) * 0.12 + dot(n, vec3(-0.5, 0.0, 0.3)) * 0.3);
    `,
  });
  const column = new CylinderGeometry(1, 1, 1, 6, 1);
  column.translate(0, -0.5, 0);
  const placements = [];
  const size = 0.62;
  for (let row = 0; row < 62; row++) {
    const z = 2.5 - row * size * 1.5;
    const reach = 3 + (11 - z) * 0.5;
    const count = Math.ceil(reach / (size * 1.75));
    for (let i = -count; i <= count; i++) {
      const x = (i + (row % 2) * 0.5) * size * 1.75;
      const level = Math.round((height(x, z) + noise(x * 1.7, z * 1.7) * 0.9) * 3) / 3;
      placements.push({ at: [x, level, z] as const, scale: [size * 0.985, 9, size * 0.985] as const });
    }
  }
  group.add(scatter(column, steel, placements));

  const chrome = createToon(atmosphere, {
    light: "#ffffff",
    mid: "#93b3c9",
    shade: "#30495e",
    bands: [0.4, 0.7],
    softness: 0.2,
    rim: "#ffffff",
    rimAmount: 0.6,
    haze: 0.42,
    // A made-up reflection: bright sky, a dark horizon and light bouncing off the ground.
    surface: /* glsl */ `
      vec3 bounce = reflect(-eye, n);
      float sweep = bounce.y + sin(bounce.x * 5.0) * 0.06;
      light = sweep > 0.0 ? mix(0.3, 1.0, smoothstep(0.0, 0.75, sweep)) : mix(0.78, 0.1, smoothstep(-0.5, 0.0, sweep));
      light += step(0.92, dot(n, normalize(vec3(-0.4, 0.7, 0.6)))) * 0.4;
    `,
  });
  const big = nut(0.5);
  const nuts = [
    { x: -8.6, y: 0.5, z: -19, size: 3.1, turn: [0.12, 0.62, 0.2], pace: 0.12 },
    { x: 9.2, y: 0.9, z: -21, size: 3.5, turn: [0.08, -0.66, 0.4], pace: -0.1 },
    { x: 16.6, y: 2, z: -32, size: 4, turn: [0.1, -0.4, 0.1], pace: 0.08 },
    { x: -17.4, y: 1.6, z: -32, size: 3.8, turn: [0.1, 0.5, 0.3], pace: -0.09 },
  ].map(({ x, y, z, size: scale, turn, pace }) => {
    const holder = new Group();
    const mesh = new Mesh(big, chrome);
    holder.add(mesh);
    holder.scale.setScalar(scale);
    holder.rotation.set(turn[0], turn[1], 0);
    holder.position.set(x, y, z);
    group.add(holder);
    return { holder, mesh, x, turn: turn[2], pace };
  });
  const bearing = ball(5);
  const beads = Array.from({ length: 11 }, (_, i) => {
    const mesh = new Mesh(bearing, chrome);
    const side = i % 2 ? 1 : -1;
    mesh.scale.setScalar(mix(0.14, 0.5, random() ** 1.4));
    const at = [side * mix(3, 9, random()), mix(-1.4, 3.6, random()), mix(-5, -18, random())];
    group.add(mesh);
    return { mesh, at, seed: random() * 6 };
  });

  const steam = createToon(atmosphere, {
    light: "#ffffff",
    mid: "#e3f2fa",
    shade: "#9dbdd2",
    bands: [0.36, 0.56],
    softness: 0.28,
    haze: 0.35,
    vertex: "p *= 1.0 + 0.04 * sin(uTime * 0.5 + vSeed * 30.0);",
  });
  const clouds = createClouds(
    steam,
    [
      { at: [-18, -2.6, -44], size: [22, 5.6, 4], puffs: 60 },
      { at: [19, -2.8, -44], size: [24, 6.6, 4], puffs: 64 },
      { at: [-24, 9, -46], size: [12, 2.6, 2], puffs: 28 },
      { at: [24, 11, -46], size: [11, 2.4, 2], puffs: 26 },
    ],
    19,
  );
  group.add(clouds);

  group.add(
    createMotes(atmosphere, {
      count: 120,
      colors: ["#ffffff", "#cfeaff"],
      size: [0.05, 0.2],
      centre: [0, 0.3, -5],
      extent: [10, 4.4, 8],
      drift: [0.1, 0.16, 0.05],
      shape: "star",
      sway: 0.4,
      twinkle: 0.95,
    }),
    createMotes(atmosphere, {
      count: 12,
      colors: ["#ffffff", "#bfe2ff"],
      size: [0.16, 0.34],
      centre: [0, 0, 4.4],
      extent: [3.4, 2, 1.2],
      clear: 1.5,
      drift: [0.06, 0.1, 0],
      shape: "flake",
      opacity: 0.22,
      seed: 21,
    }),
  );

  const update = (time: number) => {
    for (const { mesh, turn, pace } of nuts) mesh.rotation.z = turn + time * pace;
    for (const { mesh, at, seed } of beads) mesh.position.y = at[1] + Math.sin(time * 0.5 + seed) * 0.26;
    clouds.position.x = Math.sin(time * 0.025) * 2;
  };
  const arrange = (aspect: number) => {
    const spread = spreadFor(aspect, 0.4);
    for (const { holder, x } of nuts) holder.position.x = x * spread;
    for (const { mesh, at } of beads) mesh.position.set(at[0] * spread, at[1], at[2]);
  };
  arrange(1.78);
  const title = { face: "#ffffff", fade: "#a9d3ee", side: "#22374b", z: -36 };
  return { group, atmosphere, title, arrange, update };
}
