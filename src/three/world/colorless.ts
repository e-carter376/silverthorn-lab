import { Group, Mesh } from "three";
import { energyTypes } from "../../data/types.ts";
import { type SkyOptions, createAtmosphere, createSky } from "./atmosphere.ts";
import { createRandom, mix } from "./noise.ts";
import { type CloudBank, createClouds, createMotes, leaf } from "./pieces.ts";
import { createToon } from "./toon.ts";
import { type World, spreadFor } from "./world.ts";

const sky: SkyOptions = {
  sky: energyTypes.colorless.sky,
  deep: energyTypes.colorless.deep,
  sun: { color: "#fffdf4", shade: "#ffb99a", glow: "#fff6e2", at: [0, 2], radius: 10.2 },
  rays: [20, 0.18],
  haze: 0.6,
};

export function createColorlessWorld(): World {
  const atmosphere = createAtmosphere(sky);
  const group = new Group();
  const random = createRandom(71);
  group.add(createSky(atmosphere, sky));

  const cloud = createToon(atmosphere, {
    light: "#ffffff",
    mid: "#e7f0ff",
    shade: "#94b4ea",
    bands: [0.4, 0.6],
    softness: 0.3,
    rim: "#fff2dc",
    rimAmount: 0.6,
    haze: 0.5,
    vertex: "p *= 1.0 + 0.035 * sin(uTime * 0.5 + vSeed * 30.0);",
    surface: "cShade = mix(cShade, vec3(1.0, 0.74, 0.66), smoothstep(-4.5, 1.5, vWorld.y) * 0.4);",
  });

  // A sea of cloud, with towers building up on both sides.
  const floor = (z: number, count: number, tall: number): CloudBank[] =>
    Array.from({ length: count }, (_, i) => {
      const half = 3 + (11 - z) * 0.44;
      const x = ((i + 0.5) / count) * 2 * half - half + (random() - 0.5) * 3;
      const outer = Math.min(1, Math.abs(x) / half);
      return {
        at: [x, -5 + outer * 0.5, z + (random() - 0.5) * 3],
        size: [half * 0.9, tall * (0.7 + outer * 0.9), 3],
        puffs: 34,
      };
    });
  const layers = [
    createClouds(cloud, floor(-4, 4, 1.7), 1),
    createClouds(cloud, floor(-12, 5, 2.6), 2),
    createClouds(cloud, floor(-22, 5, 3.8), 3),
    createClouds(cloud, floor(-36, 5, 5.4), 4),
  ];
  group.add(...layers);
  const left = createClouds(
    cloud,
    [
      { at: [-10.5, -3.6, -22], size: [10, 6.2, 4], puffs: 60 },
      { at: [-19, -3.4, -34], size: [15, 11, 4], puffs: 76 },
    ],
    23,
  );
  const right = createClouds(
    cloud,
    [
      { at: [11.4, -3.6, -24], size: [11, 7, 4], puffs: 64 },
      { at: [20, -3.4, -36], size: [16, 12.5, 4], puffs: 80 },
    ],
    29,
  );
  group.add(left, right);

  // White feathers with coral tips turn slowly on the wind.
  const plume = createToon(atmosphere, {
    light: "#ffffff",
    mid: "#eaf2ff",
    shade: "#a9c3f0",
    bands: [0.3, 0.5],
    softness: 0.24,
    haze: 0.4,
    doubleSided: true,
    vertex: "p.z += sin(p.y * 3.0 + uTime * 0.8) * 0.05;",
    surface: /* glsl */ `
      float quill = fall(0.02, 0.045, abs(vUv.x - 0.5)) * fall(0.86, 0.96, vUv.y);
      float slant = abs(fract(vUv.y * 13.0 - abs(vUv.x - 0.5) * 4.2) - 0.5);
      float barb = fall(0.05, 0.12, slant) * smoothstep(0.05, 0.2, abs(vUv.x - 0.5));
      float tip = smoothstep(0.76, 0.78, vUv.y - abs(vUv.x - 0.5) * 0.16);
      vec3 coral = vec3(1.0, 0.5, 0.42);
      cLight = mix(mix(cLight, vec3(0.62, 0.74, 0.96), max(quill, barb * 0.4)), coral, tip);
      cMid = mix(mix(cMid, vec3(0.55, 0.68, 0.93), max(quill, barb * 0.4)), coral * 0.93, tip);
      cShade = mix(mix(cShade, vec3(0.42, 0.56, 0.86), max(quill, barb * 0.4)), coral * 0.78, tip);
    `,
  });
  const shape = leaf({ width: 0.16, curl: 0.3, cup: 0.5, tip: 1.25, segments: 22 });
  shape.translate(0, -0.5, 0);
  const feathers = Array.from({ length: 17 }, (_, i) => {
    const mesh = new Mesh(shape, plume);
    const side = i % 2 ? 1 : -1;
    const big = i < 4;
    mesh.scale.setScalar(big ? mix(3, 4.2, random()) : mix(0.8, 1.8, random()));
    const at = big
      ? [side * mix(6.4, 8.6, random()), i < 2 ? 1.4 : -1.4, mix(-12, -15, random())]
      : [side * mix(3, 11, random()), mix(-2, 4.4, random()), mix(-7, -24, random())];
    group.add(mesh);
    return { mesh, at, seed: random() * 6, side };
  });

  group.add(
    createMotes(atmosphere, {
      count: 120,
      colors: ["#ffffff", "#fff0dc", "#dcebff"],
      size: [0.05, 0.2],
      centre: [0, 0.3, -5],
      extent: [10, 4.4, 8],
      drift: [0.3, 0.08, 0.06],
      shape: "star",
      sway: 0.6,
      twinkle: 0.9,
    }),
    createMotes(atmosphere, {
      count: 12,
      colors: ["#ffffff"],
      size: [0.16, 0.36],
      centre: [0, 0, 4.4],
      extent: [3.4, 2, 1.2],
      clear: 1.5,
      drift: [0.1, 0.06, 0],
      shape: "flake",
      opacity: 0.26,
      seed: 21,
    }),
  );

  const update = (time: number) => {
    layers.forEach((layer, i) => {
      layer.position.x = Math.sin(time * 0.05 + i * 2) * (0.7 + i * 0.3);
      layer.position.y = Math.sin(time * 0.3 + i) * 0.08;
    });
    for (const { mesh, at, seed, side } of feathers) {
      mesh.position.y = at[1] + Math.sin(time * 0.45 + seed) * 0.4;
      mesh.rotation.set(
        Math.sin(time * 0.35 + seed) * 0.35,
        Math.sin(time * 0.28 + seed * 2) * 0.7,
        side * -0.62 + Math.sin(time * 0.4 + seed) * 0.28,
      );
    }
  };
  const arrange = (aspect: number) => {
    const spread = spreadFor(aspect, 0.4);
    left.position.x = 10.5 * (1 - spread);
    right.position.x = -11.4 * (1 - spread);
    for (const { mesh, at } of feathers) mesh.position.set(at[0] * spread, at[1], at[2]);
  };
  arrange(1.78);
  const title = { face: "#ffffff", fade: "#ffd0b4", side: "#2c55ae", z: -34 };
  return { group, atmosphere, title, arrange, update };
}
