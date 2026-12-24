import { BoxGeometry, type BufferGeometry, ConeGeometry, CylinderGeometry, Group, Mesh } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { energyTypes } from "../../data/types.ts";
import { type SkyOptions, createAtmosphere, createSky } from "./atmosphere.ts";
import { createLand } from "./land.ts";
import { createRandom, fbm, mix, smooth } from "./noise.ts";
import { createClouds, createGlow, createMotes, scatter } from "./pieces.ts";
import { createToon } from "./toon.ts";
import { type World, spreadFor } from "./world.ts";

const sky: SkyOptions = {
  sky: energyTypes.darkness.sky,
  deep: energyTypes.darkness.deep,
  sun: { color: "#fff1b0", shade: "#e7a63c", glow: "#8f86ff", at: [0, 2], radius: 10.2 },
  haze: 0.62,
  stars: 1,
  light: [0.05, 0.62, -0.62],
  detailHead: /* glsl */ `
    float crater(vec2 p, vec2 at, float size) {
      float d = length(p - at) / size;
      return fall(0.86, 1.0, d) * (0.55 + 0.45 * smoothstep(-0.7, 0.8, dot(normalize(p - at + 0.001), vec2(-0.5, 0.86)) * d));
    }
  `,
  // Two thin halos around the moon, broken by gaps that turn slowly.
  detail: /* glsl */ `
    float turn = atan(p.y, p.x);
    float halo = fall(0.05, 0.12, abs(d - uSun.z * 1.16)) * smoothstep(-0.55, -0.35, sin(turn + uTime * 0.06));
    halo += fall(0.03, 0.09, abs(d - uSun.z * 1.32)) * smoothstep(-0.2, 0.0, sin(turn * 2.0 - uTime * 0.05)) * 0.7;
    color = mix(color, vec3(0.9, 0.92, 1.0), halo * 0.75);
  `,
};

const ground = -3.9;

const house = (width: number, wall: number, roof: number): BufferGeometry => {
  const body = new BoxGeometry(width, wall, 1);
  body.translate(0, wall / 2, 0);
  const top = new CylinderGeometry(0.001, 0.79, roof, 4, 1);
  top.rotateY(Math.PI / 4);
  top.scale(width * 1.02, 1, 1.02);
  top.translate(0, wall + roof / 2, 0);
  return mergeGeometries([body, top]);
};

export function createDarknessWorld(): World {
  const atmosphere = createAtmosphere(sky);
  const group = new Group();
  const random = createRandom(17);
  const heaven = createSky(atmosphere, sky);
  // Craters belong to the disc itself, so they are drawn after it.
  heaven.material.fragmentShader = heaven.material.fragmentShader.replace(
    "color = mix(color, disc,",
    `vec2 face = p / uSun.z;
        float dent = max(crater(face, vec2(-0.66, 0.34), 0.13), crater(face, vec2(0.7, 0.2), 0.17));
        dent = max(dent, max(crater(face, vec2(-0.78, -0.12), 0.09), crater(face, vec2(0.5, 0.62), 0.1)));
        dent = max(dent, max(crater(face, vec2(-0.36, 0.76), 0.12), crater(face, vec2(0.84, -0.22), 0.08)));
        dent = max(dent, max(crater(face, vec2(0.12, 0.84), 0.07), crater(face, vec2(-0.55, -0.5), 0.14)));
        disc = mix(disc, vec3(0.93, 0.68, 0.3), halftone(dent * 0.85) * 0.75);
        color = mix(color, disc,`,
  );
  group.add(heaven);

  const height = (x: number, z: number) =>
    ground - 0.6 + fbm(x * 0.1 + 3, z * 0.1, 3) * 1.6 + smooth(2, 17, Math.abs(x)) * 3 * smooth(2, -14, z);
  const hill = createToon(atmosphere, { light: "#4a4cb0", mid: "#232a70", shade: "#10143f", bands: [0.78, 0.92], softness: 0.16 });
  group.add(new Mesh(createLand({ height, near: 3, columns: 120, rows: 80 }), hill));

  // Windows are drawn on the walls, and each house leaves its own ones lit.
  const town = createToon(atmosphere, {
    light: "#7d78ea",
    mid: "#2c3388",
    shade: "#141a4c",
    bands: [0.52, 0.72],
    softness: 0.14,
    haze: 0.72,
    surface: /* glsl */ `
      float wall = step(abs(n.y), 0.2);
      vec2 grid = vec2((abs(n.z) > 0.6 ? vLocal.x : vLocal.z) * 3.4, vLocal.y * 2.3);
      vec2 cell = fract(grid) - 0.5;
      vec2 id = floor(grid);
      float lit = step(0.46, hash21(id + vSeed * 91.0));
      float blink = step(0.06, hash21(id + floor(uTime * 0.14 + vSeed * 7.0)));
      float arch = max(abs(cell.x) - 0.16, max(-cell.y - 0.28, length(vec2(cell.x, max(cell.y - 0.1, 0.0))) - 0.16));
      float pane = fall(-0.02, 0.02, arch) * wall * lit * blink;
      float bars = max(fall(0.0, 0.03, abs(cell.x)), fall(0.0, 0.03, abs(cell.y - 0.02)));
      vec3 lamp = mix(vec3(1.0, 0.72, 0.24), vec3(1.0, 0.9, 0.55), hash21(id + 4.0));
      cLight = mix(cLight, lamp, pane);
      cMid = mix(cMid, lamp, pane);
      cShade = mix(cShade, lamp, pane);
      glow -= vec3(0.4, 0.3, 0.1) * pane * bars;
      veil = 1.0 - pane * 0.8;
    `,
  });
  const cottages = [house(1.2, 1.15, 0.8), house(0.95, 1.7, 1.05), house(1.7, 1, 0.75)];
  for (const [kind, shape] of cottages.entries()) {
    group.add(
      scatter(
        shape,
        town,
        Array.from({ length: 58 }, (_, i) => {
          const z = mix(-9, -40, ((i + random()) / 58) ** 0.9);
          const side = random() < 0.5 ? -1 : 1;
          const x = side * mix(z > -16 ? 3.6 : 1.6, 4 + (11 - z) * 0.44, random());
          const size = mix(0.72, 1.18, random()) * (z < -24 ? 1.3 : 1);
          return {
            at: [x, height(x, z) - 0.25, z] as const,
            scale: [size, size * mix(0.9, 1.35, random()), size] as const,
            turn: [0, (random() - 0.5) * 0.9 + kind * 0.1, 0] as const,
          };
        }),
      ),
    );
  }

  // Bell towers with tall spires.
  const shaft = new BoxGeometry(1, 3.2, 1);
  shaft.translate(0, 1.6, 0);
  const ledge = new BoxGeometry(1.24, 0.16, 1.24);
  ledge.translate(0, 3.2, 0);
  const spire = new ConeGeometry(0.8, 2.9, 4, 1);
  spire.rotateY(Math.PI / 4);
  spire.translate(0, 4.7, 0);
  const wing = house(1.5, 1.6, 0.9);
  wing.translate(1.1, 0, 0.1);
  const chapel = mergeGeometries([shaft, ledge, spire, wing]);
  const towers = [
    { x: -7.7, z: -18, size: 0.98, face: 0.42 },
    { x: 8.5, z: -20, size: 1.08, face: -0.5 },
    { x: -15.6, z: -31, size: 1.7, face: 0.3 },
    { x: 17.2, z: -33, size: 1.6, face: -0.3 },
    { x: 4.6, z: -30, size: 1, face: -0.2 },
  ].map(({ x, z, size, face }) => {
    const mesh = scatter(chapel, town, [{ at: [0, 0, 0] }]);
    mesh.scale.setScalar(size);
    mesh.rotation.y = face;
    mesh.position.set(x, height(x, z) - 0.3, z);
    group.add(mesh);
    return { mesh, x };
  });

  const cloud = createToon(atmosphere, {
    light: "#a79bff",
    mid: "#5a50c4",
    shade: "#2c2a86",
    bands: [0.42, 0.64],
    softness: 0.26,
    rim: "#ffe9a8",
    rimAmount: 0.55,
    haze: 0.3,
    vertex: "p *= 1.0 + 0.03 * sin(uTime * 0.5 + vSeed * 30.0);",
  });
  const clouds = createClouds(
    cloud,
    [
      { at: [-18, -2.2, -45], size: [24, 6.4, 4], puffs: 64 },
      { at: [19, -2.4, -45], size: [26, 7.4, 4], puffs: 70 },
      { at: [0, -3.2, -47], size: [18, 4, 3], puffs: 40 },
      { at: [-24, 8, -46], size: [12, 2.6, 2], puffs: 28 },
      { at: [25, 6.2, -46], size: [12, 2.4, 2], puffs: 26 },
    ],
    14,
  );
  group.add(clouds);

  group.add(
    createGlow(atmosphere, { color: "#ffb84a", at: [-9, ground + 1.4, -13], size: [11, 5], strength: 0.2, flicker: 0.2 }),
    createGlow(atmosphere, { color: "#ffb84a", at: [9, ground + 1.4, -14], size: [12, 5], strength: 0.2, flicker: 0.2 }),
    createMotes(atmosphere, {
      count: 110,
      colors: ["#ffe07a", "#ffd04a", "#fff3c0"],
      size: [0.05, 0.19],
      centre: [0, -0.6, -5],
      extent: [10, 3.6, 8],
      drift: [0.12, 0.14, 0.04],
      sway: 0.7,
      twinkle: 0.95,
    }),
    createMotes(atmosphere, {
      count: 12,
      colors: ["#8f86ff", "#ffe07a"],
      size: [0.16, 0.36],
      centre: [0, 0, 4.4],
      extent: [3.4, 2, 1.2],
      clear: 1.5,
      drift: [0.06, 0.1, 0],
      shape: "flake",
      opacity: 0.22,
      seed: 21,
    }),
  );

  const arrange = (aspect: number) => {
    const spread = spreadFor(aspect, 0.4);
    for (const { mesh, x } of towers) mesh.position.x = x * spread;
  };
  arrange(1.78);
  const update = (time: number) => {
    clouds.position.x = Math.sin(time * 0.025) * 2.4;
  };
  const title = { face: "#ffffff", fade: "#ffd95e", side: "#0e1240", z: -42 };
  return { group, atmosphere, title, arrange, update };
}
