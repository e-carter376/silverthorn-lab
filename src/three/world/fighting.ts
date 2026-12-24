import { Group, Mesh } from "three";
import { energyTypes } from "../../data/types.ts";
import { type SkyOptions, createAtmosphere, createSky } from "./atmosphere.ts";
import { createLand } from "./land.ts";
import { clamp, createRandom, fbm, mix, noise, smooth } from "./noise.ts";
import { ball, createClouds, createGlow, createMotes, perCopy, scatter, shard } from "./pieces.ts";
import { createToon } from "./toon.ts";
import { type World, spreadFor } from "./world.ts";

const sky: SkyOptions = {
  sky: energyTypes.fighting.sky,
  deep: energyTypes.fighting.deep,
  sun: { color: "#fff2c6", shade: "#ff9d45", glow: "#ffdf9a", at: [0, 2], radius: 10.2 },
  rays: [20, 0.2],
  haze: 0.75,
};

const ground = -3.8;

/** Rounds a height to flat shelves joined by steep walls. */
function terrace(value: number, step: number) {
  const level = value / step;
  const base = Math.floor(level);
  return (base + smooth(0.62, 0.98, level - base)) * step;
}

export function createFightingWorld(): World {
  const atmosphere = createAtmosphere(sky);
  const group = new Group();
  const random = createRandom(51);
  group.add(createSky(atmosphere, sky));

  // Bands of rock follow the height, so every wall shows the same layers.
  const strata = /* glsl */ `
    float layer = vWorld.y * 1.5 + (noise(vWorld.xz * 0.5) - 0.5) * 0.7;
    float tone = hash11(floor(layer) + 3.0);
    float seam = fall(0.04, 0.1, abs(fract(layer) - 0.5));
    float side = fall(0.35, 0.7, n.y);
    cMid = mix(cMid, mix(vec3(0.5, 0.13, 0.09), vec3(0.83, 0.36, 0.17), tone), side * 0.75);
    cShade = mix(cShade, mix(vec3(0.29, 0.07, 0.08), vec3(0.5, 0.15, 0.1), tone), side * 0.75);
    cMid = mix(cMid, cShade, seam * side * 0.6);
  `;
  const rock = { light: "#ffb35a", mid: "#c2502a", shade: "#6b1d18", rim: "#ffe3a4", rimAmount: 0.5 };

  const height = (x: number, z: number) => {
    const away = Math.abs(x + Math.sin(z * 0.17 + 1) * 1.8);
    const wall = smooth(3, 13, away - noise(x * 0.3, z * 0.3) * 2.4) * smooth(6, -9, z);
    const rough = fbm(x * 0.17 + 5, z * 0.17, 3);
    return ground - 0.4 + rough * 0.9 + terrace(wall * (2 + rough * 3.8), 1.15);
  };
  const canyon = createToon(atmosphere, { ...rock, bands: [0.62, 0.84], softness: 0.16, haze: 0.85, surface: strata });
  group.add(new Mesh(createLand({ height, near: 3, columns: 220, rows: 150 }), canyon));

  // Tall buttes stand on their own in front of the sun.
  const butte = (radius: number, tall: number, seed: number) => {
    const steps = 96;
    const heightAt = (x: number, z: number) => {
      const angle = Math.atan2(z, x);
      const lump = 0.78 + noise(Math.cos(angle) * 1.6 + seed, Math.sin(angle) * 1.6 + seed) * 0.5;
      const out = Math.hypot(x, z) / (radius * lump);
      const cliff = smooth(1, 0.8, out) * 0.62 + smooth(0.78, 0.62, out) * 0.3 + smooth(0.55, 0.42, out) * 0.12;
      const skirt = clamp(1 - (out - 1) / 0.85) ** 2 * 0.2;
      return tall * (cliff * 0.84 + skirt * (out > 1 ? 1 : 0) + (out <= 1 ? 0.2 : 0)) + noise(x * 2, z * 2) * 0.12;
    };
    const land = createLand({ height: () => 0, columns: steps, rows: steps });
    const position = land.attributes.position;
    const across = steps + 1;
    for (let i = 0; i < position.count; i++) {
      const x = ((i % across) / (across - 1) - 0.5) * radius * 4;
      const z = (0.5 - Math.floor(i / across) / (across - 1)) * radius * 4;
      position.setXYZ(i, x, heightAt(x, z), z);
    }
    land.computeVertexNormals();
    return land;
  };
  const cliff = createToon(atmosphere, { ...rock, bands: [0.5, 0.8], softness: 0.16, haze: 0.68, surface: strata });
  const buttes = [
    { x: -9.4, z: -23, radius: 3, tall: 7.5, seed: 2 },
    { x: 10.4, z: -26, radius: 3.5, tall: 8, seed: 7 },
    { x: -17.8, z: -34, radius: 4.6, tall: 9.4, seed: 12 },
    { x: 19.6, z: -36, radius: 4.8, tall: 8.8, seed: 21 },
    { x: 4.4, z: -40, radius: 3.2, tall: 6, seed: 33 },
  ].map(({ x, z, radius, tall, seed }) => {
    const mesh = new Mesh(butte(radius, tall, seed), cliff);
    mesh.position.set(x, ground - 0.4, z);
    group.add(mesh);
    return { mesh, x };
  });

  const boulder = createToon(atmosphere, { ...rock, light: "#e98a48", mid: "#8e3420", shade: "#431313", bands: [0.44, 0.68], flat: true, haze: 0.8 });
  const stones = [shard(3), shard(14), shard(25)];
  group.add(
    scatter(
      stones[0],
      boulder,
      Array.from({ length: 70 }, () => {
        const z = mix(-4, -24, random());
        const x = (random() < 0.5 ? -1 : 1) * mix(2.4, 11, random());
        const size = 0.1 + random() ** 3 * 0.55;
        return { at: [x, height(x, z) + size * 0.2, z], scale: size, turn: [random() * 3, random() * 6, 0] };
      }),
    ),
  );
  const floating = Array.from({ length: 15 }, (_, i) => {
    const mesh = new Mesh(stones[i % 3], boulder);
    const side = i % 2 ? 1 : -1;
    mesh.scale.setScalar(mix(0.16, 0.62, random() ** 1.5));
    const at = [side * mix(3.2, 10, random()), mix(-1.6, 3.4, random()), mix(-5, -20, random())];
    group.add(mesh);
    return { mesh, at, seed: random() * 6, side };
  });

  // A meteor burns its way down on a loop.
  const meteor = new Group();
  const head = new Mesh(stones[1], boulder);
  head.scale.setScalar(0.75);
  const flame = createToon(atmosphere, {
    light: "#fff3b4",
    mid: "#ffb02e",
    shade: "#ff5a1f",
    haze: 0,
    vertexHead: "attribute vec4 path;",
    vertex: /* glsl */ `
      float age = fract(path.w + uTime * 0.9);
      p *= path.z * fall(0.0, 1.0, age) * 1.1;
      p += vec3(path.x * age * 0.9, path.y * age * 0.9, 0.0) + vec3(0.86, 0.5, 0.0) * age * 7.5;
    `,
    surface: "light = 0.92 - hash11(vSeed) * 0.2 - length(vWorld.xy - uFlash.xy) * 0.13; veil = 0.0;",
  });
  const trail = scatter(ball(2), flame, Array.from({ length: 70 }, () => ({ at: [0, 0, 0] })));
  perCopy(trail, "path", 4, (i) => [random() * 2 - 1, random() * 2 - 1, mix(0.35, 1, random()), i / 70]);
  const blaze = createGlow(atmosphere, { color: "#ffb04a", at: [1, 0.6, -0.4], size: [9, 9], strength: 0.75 });
  meteor.add(head, trail, blaze);
  group.add(meteor);

  const dust = createToon(atmosphere, {
    light: "#fff0c8",
    mid: "#f7b872",
    shade: "#c96a3a",
    bands: [0.38, 0.58],
    softness: 0.3,
    haze: 0.35,
    vertex: "p *= 1.0 + 0.05 * sin(uTime * 0.6 + vSeed * 30.0);",
  });
  const clouds = createClouds(
    dust,
    [
      { at: [-15, -3.4, -31], size: [16, 2.8, 3], puffs: 46 },
      { at: [16, -3.5, -32], size: [18, 3, 3], puffs: 48 },
      { at: [-24, 8.6, -46], size: [13, 2.6, 2], puffs: 28 },
      { at: [23, 11, -46], size: [12, 2.4, 2], puffs: 26 },
    ],
    9,
  );
  group.add(clouds);

  group.add(
    createMotes(atmosphere, {
      count: 150,
      colors: ["#ffe2a0", "#ffb35e", "#fff4d4"],
      size: [0.04, 0.16],
      centre: [0, 0, -5],
      extent: [10, 4.4, 8],
      drift: [0.6, 0.12, 0.08],
      sway: 0.4,
      twinkle: 0.5,
    }),
    createMotes(atmosphere, {
      count: 14,
      colors: ["#ffb35e", "#ffe2a0"],
      size: [0.16, 0.38],
      centre: [0, 0, 4.4],
      extent: [3.4, 2, 1.2],
      clear: 1.5,
      drift: [0.24, 0.05, 0],
      shape: "flake",
      opacity: 0.28,
      seed: 21,
    }),
  );

  const flash = atmosphere.uFlash.value;
  let spread = 1;
  const update = (time: number) => {
    const t = (time / 7.5) % 1;
    meteor.position.set(mix(19, 5.5, t * 1.25) * spread, mix(15, -4.5, t * 1.25), -33);
    meteor.visible = t < 0.8;
    head.rotation.set(time * 2, time * 1.4, 0);
    flash.x = meteor.position.x;
    flash.y = meteor.position.y;
    flash.z = t > 0.78 ? (1 - (t - 0.78) / 0.22) ** 3 * 0.5 : 0;
    for (const { mesh, at, seed, side } of floating) {
      mesh.position.y = at[1] + Math.sin(time * 0.6 + seed) * 0.3;
      mesh.rotation.set(time * 0.2 * side + seed, time * 0.26 + seed, 0);
    }
    clouds.position.x = Math.sin(time * 0.03) * 1.6;
  };
  const arrange = (aspect: number) => {
    spread = spreadFor(aspect, 0.4);
    for (const { mesh, x } of buttes) mesh.position.x = x * spread;
    for (const { mesh, at } of floating) mesh.position.set(at[0] * spread, at[1], at[2]);
  };
  arrange(1.78);
  const title = { face: "#fffaea", fade: "#ffc46a", side: "#5a1716", z: -42 };
  return { group, atmosphere, title, arrange, update };
}
