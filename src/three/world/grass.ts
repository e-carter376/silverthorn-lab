import { CatmullRomCurve3, ConeGeometry, Group, InstancedMesh, Mesh, TubeGeometry, Vector3 } from "three";
import { energyTypes } from "../../data/types.ts";
import { type SkyOptions, createAtmosphere, createSky } from "./atmosphere.ts";
import { createLand } from "./land.ts";
import { createRandom, fbm, mix, smooth } from "./noise.ts";
import { ball, blade, createClouds, createMotes, leaf, scatter, windGlsl } from "./pieces.ts";
import { createToon } from "./toon.ts";
import { type World, spreadFor } from "./world.ts";

const sky: SkyOptions = {
  sky: energyTypes.grass.sky,
  deep: energyTypes.grass.deep,
  sun: { color: "#fffbd8", shade: "#ffd65e", glow: "#fcffb8", at: [0, 2], radius: 10.2 },
  rays: [18, 0.2],
  haze: 0.8,
};

const ground = -3.6;

export function createGrassWorld(): World {
  const atmosphere = createAtmosphere(sky);
  const group = new Group();
  const random = createRandom(9);
  group.add(createSky(atmosphere, sky));

  const height = (x: number, z: number) => {
    const roll = fbm(x * 0.13 + 3, z * 0.13 + 1, 3) * 2.6;
    const valley = smooth(2, 15, Math.abs(x + Math.sin(z * 0.2) * 2)) * 2.6;
    return ground - 0.9 + roll + valley * smooth(4, -10, z);
  };
  const meadow = createToon(atmosphere, {
    light: "#a6e04a",
    mid: "#3f9c3f",
    shade: "#125a35",
    bands: [0.76, 0.88],
    softness: 0.16,
    surface: "light += (fbm(vWorld.xz * 0.9) - 0.5) * 0.12;",
  });
  group.add(new Mesh(createLand({ height, near: 3 }), meadow));

  const farHills = createToon(atmosphere, { light: "#8fd65a", mid: "#46a552", shade: "#1f7a4a", bands: [0.6, 0.78], softness: 0.2, haze: 0.8 });
  const hillHeight = (x: number, z: number) =>
    ground + (fbm(x * 0.075 + 8, z * 0.09, 3) * 11 - 1.5) * smooth(-28, -36, z) * mix(0.4, 1, smooth(2, 18, Math.abs(x)));
  group.add(new Mesh(createLand({ height: hillHeight, near: -27, far: -46, rows: 36, columns: 160, spread: 0.7 }), farHills));

  // Round treetops along the ridges, and firs between them.
  const canopy = createToon(atmosphere, { light: "#c6ee5c", mid: "#3da04a", shade: "#0f5a3a", bands: [0.42, 0.7], softness: 0.24, haze: 0.85 });
  const trees = [];
  for (let i = 0; i < 230; i++) {
    const far = i < 130;
    const z = far ? mix(-32, -44, random()) : mix(-15, -29, random());
    const x = (random() < 0.5 ? -1 : 1) * mix(far ? 2 : 5, far ? 27 : 17, random());
    const size = mix(0.5, 1.25, random()) * (far ? 1.15 : 0.8);
    const y = far ? hillHeight(x, z) : height(x, z);
    trees.push({ at: [x, y + size * 0.62, z] as const, scale: [size, size * (0.9 + random() * 0.35), size] as const });
  }
  group.add(scatter(ball(3), canopy, trees));
  const fir = createToon(atmosphere, { light: "#6fc14e", mid: "#1f7a45", shade: "#0a4630", bands: [0.42, 0.66], haze: 0.85 });
  const firs = Array.from({ length: 110 }, () => {
    const z = mix(-17, -42, random());
    const x = (random() < 0.5 ? -1 : 1) * mix(4, 24, random());
    const size = mix(0.5, 1.1, random());
    const y = z < -30 ? hillHeight(x, z) : height(x, z);
    return { at: [x, y + size * 1.35, z] as const, scale: [size * 0.62, size * 1.6, size * 0.62] as const };
  });
  group.add(scatter(new ConeGeometry(1, 2, 7), fir, firs));

  // Giant blossoms lean in from both sides.
  const petal = (light: string, mid: string, shade: string) =>
    createToon(atmosphere, {
      light,
      mid,
      shade,
      bands: [0.3, 0.56],
      softness: 0.3,
      haze: 0.3,
      doubleSided: true,
      surface: /* glsl */ `
        float vein = fall(0.02, 0.05, abs(vUv.x - 0.5)) + fall(0.01, 0.035, abs(abs(vUv.x - 0.5) - 0.2 + vUv.y * 0.07)) * 0.7;
        float inner = fall(0.12, 0.62, vUv.y);
        light = light * 0.55 + 0.4 - inner * 0.42;
        cLight = mix(cLight, cMid, vein * 0.6 * fall(0.6, 0.86, vUv.y));
      `,
    });
  const outer = petal("#ff9a3d", "#f4641f", "#a82d1c");
  const inner = petal("#ffd35c", "#ff9d2e", "#cf4c1c");
  const seeds = createToon(atmosphere, {
    light: "#9a5fe0",
    mid: "#6a35b8",
    shade: "#3a1a78",
    bands: [0.36, 0.62],
    softness: 0.2,
    haze: 0.3,
    surface: /* glsl */ `
      vec2 cell = fract(vLocal.xy * 6.0 + vec2(floor(vLocal.y * 6.0) * 0.5, 0.0)) - 0.5;
      float spot = fall(0.16, 0.24, length(cell));
      cLight = mix(cLight, vec3(1.0, 0.88, 0.45), spot);
      cMid = mix(cMid, vec3(1.0, 0.78, 0.3), spot);
      cShade = mix(cShade, vec3(0.8, 0.45, 0.2), spot);
    `,
  });
  const stemMaterial = createToon(atmosphere, { light: "#a8e04e", mid: "#3c9440", shade: "#0f5232", bands: [0.36, 0.62], softness: 0.2, haze: 0.4 });
  const outerPetal = leaf({ width: 0.27, curl: 0.24, cup: 0.5, tip: 1.6 });
  const innerPetal = leaf({ width: 0.24, curl: 0.5, cup: 0.5, tip: 1.5 });

  const flower = (size: number, lean: number, seed: number) => {
    const plant = new Group();
    const head = new Group();
    const ring = (count: number, length: number, tilt: number, offset: number, z: number) =>
      Array.from({ length: count }, (_, i) => {
        const angle = ((i + offset) / count) * Math.PI * 2;
        return { angle, length, tilt, z };
      });
    const place = (petals: ReturnType<typeof ring>) => {
      const mesh = new InstancedMesh(petals[0].length > 0.8 ? outerPetal : innerPetal, petals[0].length > 0.8 ? outer : inner, petals.length);
      const dummy = new Group();
      const arm = new Group();
      dummy.add(arm);
      petals.forEach(({ angle, length, tilt, z }, i) => {
        dummy.rotation.set(0, 0, angle);
        dummy.position.set(0, 0, z);
        arm.rotation.set(tilt, 0, 0);
        arm.position.set(0, 0.12, 0);
        arm.scale.setScalar(length);
        dummy.updateMatrixWorld(true);
        mesh.setMatrixAt(i, arm.matrixWorld);
      });
      mesh.frustumCulled = false;
      return mesh;
    };
    const core = new Mesh(ball(3), seeds);
    core.scale.set(0.27, 0.27, 0.16);
    core.position.z = 0.16;
    head.add(place(ring(11, 1.12, 0.16, 0, -0.05)), place(ring(11, 0.94, 0.3, 0.5, 0)), place(ring(9, 0.68, 0.62, 0.2, 0.05)), core);
    head.scale.setScalar(size);
    const top = new Vector3(lean, size * 1.5, 0);
    const stem = new CatmullRomCurve3([new Vector3(0, -2.4, -0.4), new Vector3(lean * 0.1, size * 0.3, -0.3), new Vector3(lean * 0.72, size * 1.1, -0.35), top]);
    head.position.copy(top);
    plant.add(new Mesh(new TubeGeometry(stem, 24, size * 0.075, 8), stemMaterial), head);
    return { plant, head, seed };
  };
  const flowers = [
    { ...flower(2.35, 1, 0), at: [-8.4, ground - 0.5, -14.5], face: [-0.12, 0.46, 0.1] },
    { ...flower(2, -1, 2), at: [8.7, ground - 0.3, -16], face: [-0.06, -0.5, -0.2] },
    { ...flower(1.15, -0.5, 4), at: [11.6, ground + 0.1, -12.5], face: [-0.05, -0.62, 0.3] },
    { ...flower(1.1, 0.5, 5), at: [-4.3, ground - 0.4, -17], face: [-0.24, 0.3, 0.5] },
  ];
  for (const { plant, head, at, face } of flowers) {
    plant.position.set(at[0], at[1], at[2]);
    head.rotation.set(face[0], face[1], face[2]);
    group.add(plant);
  }

  const frond = createToon(atmosphere, {
    light: "#7ed04a",
    mid: "#1f8344",
    shade: "#0a4530",
    bands: [0.42, 0.7],
    softness: 0.3,
    haze: 0.5,
    doubleSided: true,
    vertex: "p.z += sin(uTime * 0.8 + vSeed * 20.0) * 0.05 * p.y * p.y;",
    surface: /* glsl */ `
      float middle = fall(0.015, 0.04, abs(vUv.x - 0.5));
      float ribs = fall(0.06, 0.16, abs(fract(vUv.y * 9.0 - abs(vUv.x - 0.5) * 3.4) - 0.5));
      cLight = mix(cLight, vec3(0.86, 0.98, 0.55), middle);
      cMid = mix(cMid, vec3(0.55, 0.83, 0.38), middle + ribs * 0.35);
      cShade = mix(cShade, vec3(0.2, 0.55, 0.32), middle + ribs * 0.35);
    `,
  });
  const bigLeaf = leaf({ width: 0.24, curl: 0.55, cup: 0.4, tip: 1.2 });
  const fronds = scatter(
    bigLeaf,
    frond,
    Array.from({ length: 46 }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      const z = mix(-3.5, -13, random());
      const x = side * mix(3.4, 9.4, random() ** 0.8);
      const size = mix(1.3, 3, random());
      return { at: [x, height(x, z) - 0.2, z], scale: size, turn: [mix(0.1, 0.5, random()), random() * 6.3, side * mix(-0.5, 0.35, random())] };
    }),
  );
  group.add(fronds);

  const grass = createToon(atmosphere, {
    light: "#c9f25a",
    mid: "#54b043",
    shade: "#1a6b3a",
    bands: [0.3, 0.6],
    softness: 0.4,
    haze: 0.9,
    doubleSided: true,
    vertex: windGlsl,
    surface: "light = 0.12 + vUv.y * 0.75 + vSeed * 0.12;",
  });
  group.add(
    scatter(
      blade(0.045),
      grass,
      Array.from({ length: 2600 }, () => {
        const z = mix(-1.5, -20, random() ** 0.75);
        const x = (random() * 2 - 1) * (3 + (11 - z) * 0.44);
        const size = mix(0.35, 0.95, random() ** 1.6);
        return { at: [x, height(x, z) - 0.05, z], scale: [1 + random(), size, 1], turn: [0, (random() - 0.5) * 1.4, 0] };
      }),
    ),
  );

  const cloud = createToon(atmosphere, { light: "#fffff0", mid: "#eefcc0", shade: "#a6df7c", bands: [0.36, 0.55], softness: 0.26, haze: 0.4 });
  const clouds = createClouds(
    cloud,
    [
      { at: [-20, 5.6, -46], size: [12, 3.4, 2], puffs: 30 },
      { at: [21, 8.6, -46], size: [14, 3.6, 2], puffs: 32 },
      { at: [14, -0.6, -47], size: [20, 5, 3], puffs: 44 },
    ],
    8,
  );
  group.add(clouds);

  group.add(
    createMotes(atmosphere, {
      count: 150,
      colors: ["#fdffc9", "#ffe98a", "#ffffff"],
      size: [0.04, 0.16],
      centre: [0, 0, -5],
      extent: [10, 4, 8],
      drift: [0.18, 0.1, 0.05],
      sway: 0.6,
      twinkle: 0.7,
    }),
    createMotes(atmosphere, {
      count: 12,
      colors: ["#e9ff9a", "#fff6b8"],
      size: [0.16, 0.36],
      centre: [0, 0, 4.4],
      extent: [3.4, 2, 1.2],
      clear: 1.5,
      drift: [0.08, 0.1, 0],
      shape: "flake",
      opacity: 0.26,
      seed: 21,
    }),
  );

  const arrange = (aspect: number) => {
    const spread = spreadFor(aspect, 0.4);
    for (const { plant, at } of flowers) plant.position.x = at[0] * spread;
  };
  arrange(1.78);
  const update = (time: number) => {
    clouds.position.x = Math.sin(time * 0.02) * 2;
    for (const { plant, head, face, seed } of flowers) {
      plant.rotation.z = Math.sin(time * 0.6 + seed) * 0.02;
      head.rotation.z = face[2] + Math.sin(time * 0.5 + seed) * 0.05;
      head.rotation.x = face[0] + Math.cos(time * 0.7 + seed) * 0.04;
    }
  };
  const title = { face: "#fffff2", fade: "#e4f76a", side: "#0c5a38", z: -33 };
  return { group, atmosphere, title, arrange, update };
}
