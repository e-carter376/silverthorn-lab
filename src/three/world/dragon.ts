import { BufferGeometry, ConeGeometry, Float32BufferAttribute, Group, Mesh } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { energyTypes } from "../../data/types.ts";
import { type SkyOptions, createAtmosphere, createSky } from "./atmosphere.ts";
import { createLand } from "./land.ts";
import { createRandom, fbm, mix, noise, smooth } from "./noise.ts";
import { createClouds, createMotes, scatter } from "./pieces.ts";
import { createToon } from "./toon.ts";
import { type World, spreadFor } from "./world.ts";

const sky: SkyOptions = {
  sky: energyTypes.dragon.sky,
  deep: energyTypes.dragon.deep,
  sun: { color: "#fdffe6", shade: "#ffd35e", glow: "#c8ffd2", at: [0, 2], radius: 10.2 },
  haze: 0.68,
  stars: 0.9,
  detail: /* glsl */ `
    // Curtains of light, each a wavy line with streaks rising from it.
    for (int i = 0; i < 3; i++) {
      float n = float(i);
      float x = vWorld.x * (0.05 + n * 0.012) + n * 4.0;
      float fold = noise(vec2(x * 2.2 + uTime * 0.05, n * 7.0)) * 2.0 - 1.0;
      float foot = 5.4 + n * 2.7 + fold * 4.2 + sin(x * 3.0 + uTime * 0.12 + n) * 1.4;
      float up = vWorld.y - foot;
      float streak = 0.45 + 0.55 * noise(vec2(vWorld.x * (1.5 - n * 0.3) + fold * 7.0, uTime * 0.25 + n * 9.0));
      float veilUp = smoothstep(-0.5, 0.35, up) * exp(-max(up, 0.0) * (0.3 - n * 0.05));
      vec3 tint = mix(vec3(0.42, 1.0, 0.62), mix(vec3(0.15, 0.75, 0.85), vec3(0.62, 0.42, 1.0), n * 0.45), clamp(up * 0.2, 0.0, 1.0));
      color += tint * veilUp * streak * (0.62 - n * 0.12) * smoothstep(0.36, 0.5, screenY);
    }
    // A comet crosses every few seconds.
    float flight = fract(uTime / 11.0) * 2.6;
    vec2 head = vec2(30.0 - flight * 62.0, 15.5 - flight * 9.0);
    vec2 path = normalize(vec2(62.0, 9.0));
    vec2 back = vWorld.xy - head;
    float along = dot(back, path);
    float off = abs(dot(back, vec2(-path.y, path.x)));
    float tail = step(0.0, along) * fall(0.0, 13.0, along) * fall(0.0, 0.34 * (1.0 - along / 15.0), off);
    color += vec3(1.0, 0.93, 0.6) * (tail * 0.85 + exp(-dot(back, back) * 3.0) * 1.6);
  `,
};

const ground = -3.8;

/** A sharp peak cut into broad facets, like the mountains printed on the card. */
function createPeak(radius: number, height: number, seed: number) {
  const around = 22;
  const down = 13;
  const position: number[] = [0, height, 0];
  const uv: number[] = [0, 0];
  const index: number[] = [];
  for (let row = 1; row <= down; row++) {
    const t = row / down;
    for (let column = 0; column < around; column++) {
      const angle = ((column + (row % 2) * 0.5) / around) * Math.PI * 2;
      const cx = Math.cos(angle);
      const cz = Math.sin(angle);
      const ridge = 1 - Math.abs(noise(cx * 1.7 + seed, cz * 1.7 + seed) * 2 - 1);
      const rough = noise(cx * 4 + seed, cz * 4 + t * 5) - 0.5;
      const middle = Math.sin(Math.PI * t);
      const out = radius * t ** 1.04 * (0.74 + ridge * 0.42) + rough * radius * 0.16 * middle;
      const y = height * (1 - t) ** 1.08 + (ridge - 0.5) * height * 0.2 * middle + rough * height * 0.16 * middle;
      position.push(cx * out, y, cz * out);
      uv.push(column / around, t);
    }
  }
  for (let column = 0; column < around; column++) index.push(0, 1 + ((column + 1) % around), 1 + column);
  for (let row = 1; row < down; row++) {
    for (let column = 0; column < around; column++) {
      const next = (column + 1) % around;
      const upper = 1 + (row - 1) * around;
      const lower = upper + around;
      if (row % 2) {
        index.push(upper + column, upper + next, lower + column);
        index.push(upper + next, lower + next, lower + column);
      } else {
        index.push(upper + column, lower + next, lower + column);
        index.push(upper + column, upper + next, lower + next);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function createDragonWorld(): World {
  const atmosphere = createAtmosphere(sky);
  const group = new Group();
  const random = createRandom(41);
  group.add(createSky(atmosphere, sky));

  const rock = createToon(atmosphere, {
    light: "#3fb58c",
    mid: "#15766e",
    shade: "#0a4650",
    bands: [0.52, 0.76],
    softness: 0.16,
    haze: 0.62,
    flat: true,
    // Snow holds near the summit and slides off where the rock is steep.
    surface: /* glsl */ `
      light = dot(n, normalize(vec3(-0.7, 0.5, 0.32))) * 0.5 + 0.5;
      float edge = vUv.y - 0.36 - (abs(fract(vWorld.x * 0.42 + vWorld.z * 0.2) - 0.5) - 0.25) * 0.5;
      float line = fall(-0.5, 0.5, edge / max(fwidth(edge), 0.0001));
      cLight = mix(cLight, vec3(0.97, 1.0, 0.98), line);
      cMid = mix(cMid, vec3(0.74, 0.96, 0.9), line);
      cShade = mix(cShade, vec3(0.3, 0.68, 0.7), line);
      veil = 1.0 - line * 0.55;
    `,
  });
  const peaks = [
    { x: -10.2, z: -25, radius: 9.4, height: 8.7, seed: 4 },
    { x: 11.4, z: -28, radius: 10.4, height: 9.3, seed: 19 },
    { x: -20.5, z: -34, radius: 9.6, height: 11.4, seed: 31 },
    { x: 21.5, z: -35, radius: 9.6, height: 12, seed: 57 },
    { x: -3.6, z: -37, radius: 8, height: 7.2, seed: 73 },
    { x: 4.6, z: -39, radius: 8, height: 6.4, seed: 88 },
  ].map(({ x, z, radius, height, seed }) => {
    const mesh = new Mesh(createPeak(radius, height, seed), rock);
    mesh.position.set(x, ground - 0.8, z);
    group.add(mesh);
    return { mesh, x };
  });

  const height = (x: number, z: number) =>
    ground - 0.6 + fbm(x * 0.13 + 9, z * 0.13, 3) * 2 + smooth(3, 16, Math.abs(x)) * 2.2 * smooth(3, -9, z);
  const slope = createToon(atmosphere, { light: "#e4fff2", mid: "#6fc9b4", shade: "#1c7a78", bands: [0.72, 0.86], softness: 0.18, haze: 0.9 });
  group.add(new Mesh(createLand({ height, near: 3, far: -34, columns: 130, rows: 80 }), slope));

  const tiers = [0, 1, 2].map((i) => {
    const cone = new ConeGeometry(0.62 - i * 0.16, 0.95 - i * 0.12, 9);
    cone.translate(0, 0.62 + i * 0.46, 0);
    return cone;
  });
  const pine = mergeGeometries(tiers);
  const needles = createToon(atmosphere, {
    light: "#dffcf0",
    mid: "#1c8a74",
    shade: "#08423f",
    bands: [0.5, 0.84],
    softness: 0.04,
    haze: 0.8,
  });
  group.add(
    scatter(
      pine,
      needles,
      Array.from({ length: 420 }, () => {
        const z = mix(-3.5, -31, random() ** 0.85);
        const x = (random() < 0.5 ? -1 : 1) * mix(z > -9 ? 3.4 : 1.2, 4 + (11 - z) * 0.44, random() ** 0.8);
        const size = mix(0.6, 1.25, random()) * (z > -9 ? 0.85 : 1);
        return {
          at: [x, height(x, z) - 0.25 * size, z] as const,
          scale: [size, size * mix(1, 1.4, random()), size] as const,
          turn: [0, random() * 6, 0] as const,
        };
      }),
    ),
  );

  const mist = createToon(atmosphere, {
    light: "#ffffff",
    mid: "#d5fff0",
    shade: "#74d6bd",
    bands: [0.38, 0.58],
    softness: 0.28,
    haze: 0.3,
    vertex: "p *= 1.0 + 0.04 * sin(uTime * 0.5 + vSeed * 30.0);",
  });
  const near = createClouds(
    mist,
    [
      { at: [-11, -3.3, -20], size: [13, 2.5, 3], puffs: 46 },
      { at: [12, -3.4, -22], size: [15, 2.9, 3], puffs: 50 },
      { at: [1, -3.7, -26], size: [15, 2.5, 3], puffs: 42 },
    ],
    6,
  );
  const far = createClouds(
    mist,
    [
      { at: [-18, -2.8, -30], size: [15, 3.4, 3], puffs: 44 },
      { at: [19, -3, -31], size: [16, 3.6, 3], puffs: 46 },
    ],
    16,
  );
  group.add(near, far);

  group.add(
    createMotes(atmosphere, {
      count: 220,
      colors: ["#ffffff", "#d8fff0"],
      size: [0.035, 0.13],
      centre: [0, 0.2, -5],
      extent: [10, 4.6, 8],
      drift: [0.16, -0.34, 0.06],
      shape: "disc",
      additive: false,
      opacity: 0.9,
      sway: 0.5,
      twinkle: 0.15,
    }),
    createMotes(atmosphere, {
      count: 14,
      colors: ["#e6fff6", "#b0ffdc"],
      size: [0.16, 0.34],
      centre: [0, 0, 4.4],
      extent: [3.4, 2, 1.2],
      clear: 1.5,
      drift: [0.08, -0.2, 0],
      shape: "flake",
      opacity: 0.24,
      seed: 21,
    }),
  );

  const arrange = (aspect: number) => {
    const spread = spreadFor(aspect, 0.4);
    for (const { mesh, x } of peaks) mesh.position.x = x * spread;
  };
  arrange(1.78);
  const update = (time: number) => {
    near.position.x = Math.sin(time * 0.05) * 1.2;
    far.position.x = Math.sin(time * 0.04 + 2) * -1.6;
  };
  const title = { face: "#ffffff", fade: "#ffe46a", side: "#053a44", z: -42 };
  return { group, atmosphere, title, arrange, update };
}
