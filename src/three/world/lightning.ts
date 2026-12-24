import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, Mesh, Shape, SphereGeometry } from "three";
import { energyTypes } from "../../data/types.ts";
import { type SkyOptions, createAtmosphere, createSky } from "./atmosphere.ts";
import { createLand } from "./land.ts";
import { createRandom, fbm, mix, smooth } from "./noise.ts";
import { blade, createClouds, createGlow, createMotes, scatter, windGlsl } from "./pieces.ts";
import { createToon } from "./toon.ts";
import { type World, spreadFor } from "./world.ts";

const sky: SkyOptions = {
  sky: energyTypes.lightning.sky,
  deep: energyTypes.lightning.deep,
  sun: { color: "#fffce6", shade: "#ffc52e", glow: "#fff3a0", at: [0, 2], radius: 10.2 },
  rays: [26, 0.3],
  haze: 0.75,
};

const ground = -3.7;

/** A zigzag bolt hanging one unit down from its top. */
function boltGeometry() {
  const shape = new Shape();
  const points = [
    [0.1, 0], [0.34, 0], [0.16, -0.36], [0.33, -0.36], [0.06, -0.72], [0.18, -0.72], [-0.16, -1.12], [-0.05, -0.66], [-0.16, -0.66], [0.02, -0.3], [-0.12, -0.3],
  ];
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  return new ExtrudeGeometry(shape, { depth: 0.08, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 });
}

export function createLightningWorld(): World {
  const atmosphere = createAtmosphere(sky);
  const group = new Group();
  const random = createRandom(23);
  group.add(createSky(atmosphere, sky));

  const height = (x: number, z: number) =>
    ground - 0.5 + fbm(x * 0.1 + 2, z * 0.1 + 6, 3) * 2.4 + smooth(3, 16, Math.abs(x)) * 1.5 * smooth(4, -8, z);
  const plain = createToon(atmosphere, {
    light: "#ffcf3f",
    mid: "#e0801c",
    shade: "#8a3a2a",
    bands: [0.76, 0.87],
    softness: 0.14,
    haze: 0.8,
    surface: /* glsl */ `
      float row = abs(fract((vWorld.x + sin(vWorld.z * 0.16) * 1.6) * 0.62) - 0.5);
      cLight = mix(cLight, cMid, smoothstep(0.28, 0.36, row) * 0.55 * fall(18.0, 40.0, depth));
      cMid = mix(cMid, cShade, smoothstep(0.28, 0.36, row) * 0.45 * fall(18.0, 40.0, depth));
      light += (fbm(vWorld.xz * 0.7) - 0.5) * 0.1;
    `,
  });
  group.add(new Mesh(createLand({ height, near: 3 }), plain));

  const wheat = createToon(atmosphere, {
    light: "#ffe26a",
    mid: "#f0a126",
    shade: "#94421f",
    bands: [0.32, 0.62],
    softness: 0.36,
    haze: 0.85,
    doubleSided: true,
    vertex: windGlsl,
    surface: "light = 0.08 + vUv.y * 0.82 + vSeed * 0.14;",
  });
  group.add(
    scatter(
      blade(0.04, 0.9),
      wheat,
      Array.from({ length: 3200 }, () => {
        const z = mix(-1.5, -21, random() ** 0.72);
        const x = (random() * 2 - 1) * (3 + (11 - z) * 0.44);
        const size = mix(0.5, 1.05, random() ** 1.3);
        return { at: [x, height(x, z) - 0.05, z], scale: [1, size, 1], turn: [0, (random() - 0.5) * 1.2, 0] };
      }),
    ),
  );

  const storm = createToon(atmosphere, {
    light: "#8f86e6",
    mid: "#4438a0",
    shade: "#231b62",
    bands: [0.44, 0.68],
    softness: 0.24,
    rim: "#ffe27a",
    rimAmount: 0.7,
    haze: 0.28,
    vertex: "p *= 1.0 + 0.035 * sin(uTime * 0.6 + vSeed * 30.0);",
  });
  const leftStorm = createClouds(
    storm,
    [
      { at: [-14.5, 4.6, -34], size: [19, 6.4, 4], puffs: 70 },
      { at: [-23, 2.2, -37], size: [13, 4.6, 3], puffs: 36 },
    ],
    12,
  );
  const rightStorm = createClouds(
    storm,
    [
      { at: [15, 5.4, -34], size: [20, 6.8, 4], puffs: 74 },
      { at: [24, 2.8, -37], size: [14, 5, 3], puffs: 38 },
    ],
    31,
  );
  group.add(leftStorm, rightStorm);

  const boltShape = boltGeometry();
  const boltMaterial = createToon(atmosphere, {
    light: "#ffffff",
    mid: "#fff3b0",
    shade: "#ff9a1f",
    haze: 0,
    surface: "light = mix(0.1, 1.0, step(0.9, n.z)); veil = 0.0;",
  });
  const bolts = [
    { at: [-11, 5.4, -32.5], size: 7.4, every: 5.2, offset: 0 },
    { at: [-19.4, 5, -33], size: 5.4, every: 7.1, offset: 2.4 },
    { at: [12, 6, -32.5], size: 8, every: 6.3, offset: 3.6 },
    { at: [19.4, 5.6, -33], size: 5.6, every: 4.6, offset: 1.2 },
  ].map((bolt, i) => {
    const mesh = new Mesh(boltShape, boltMaterial);
    const side = i % 2 ? -1 : 1;
    mesh.scale.set(bolt.size * side, bolt.size, bolt.size);
    const glow = createGlow(atmosphere, { color: "#ffd24a", at: [0, 0, 0], size: [bolt.size * 1.9, bolt.size * 2], strength: 0.55 });
    group.add(mesh, glow);
    return { ...bolt, mesh, glow, side };
  });

  const stone = createToon(atmosphere, { light: "#6f62c8", mid: "#3a2f86", shade: "#1f1850", bands: [0.4, 0.62], softness: 0.16, haze: 0.45 });
  const sails = createToon(atmosphere, { light: "#fff2c0", mid: "#ffd46a", shade: "#c9702a", bands: [0.2, 0.45], haze: 0.45, doubleSided: true, surface: /* glsl */ `
    float bar = max(step(0.4, abs(vUv.x - 0.5)), step(0.42, abs(fract(vUv.y * 7.0) - 0.5)));
    cLight = mix(cLight, vec3(0.24, 0.19, 0.5), bar);
    cMid = mix(cMid, vec3(0.24, 0.19, 0.5), bar);
    cShade = mix(cShade, vec3(0.18, 0.14, 0.42), bar);
  ` });
  const tower = new CylinderGeometry(0.42, 0.78, 3.4, 10);
  tower.translate(0, 1.7, 0);
  const cap = new SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const sail = new BoxGeometry(0.56, 2.1, 0.03);
  sail.translate(0.16, 1.4, 0);
  const windmills = [
    { x: -7.6, z: -18, size: 1, face: 0.35, seed: 0.3 },
    { x: 9.6, z: -20, size: 1.06, face: -0.4, seed: 1.1 },
    { x: 14.8, z: -29, size: 0.86, face: -0.3, seed: 2.3 },
    { x: -14.6, z: -28, size: 0.86, face: 0.4, seed: 3 },
  ].map(({ x, z, size, face, seed }) => {
    const mill = new Group();
    const top = new Mesh(cap, stone);
    top.position.y = 3.35;
    const wheel = new Group();
    for (let i = 0; i < 4; i++) {
      const arm = new Mesh(sail, sails);
      arm.rotation.z = (i * Math.PI) / 2;
      wheel.add(arm);
    }
    wheel.position.set(0, 3.42, 0.62);
    mill.add(new Mesh(tower, stone), top, wheel);
    mill.scale.setScalar(size);
    mill.rotation.y = face;
    mill.position.set(x, height(x, z) - 0.2, z);
    group.add(mill);
    return { mill, wheel, x, seed };
  });

  group.add(
    createMotes(atmosphere, {
      count: 130,
      colors: ["#fff7c2", "#ffd84a", "#ffffff"],
      size: [0.05, 0.22],
      centre: [0, 0.4, -5],
      extent: [10, 4.6, 8],
      drift: [0.7, 0.16, 0.1],
      shape: "star",
      sway: 0.5,
      twinkle: 0.9,
    }),
    createMotes(atmosphere, {
      count: 12,
      colors: ["#ffe27a", "#fff6c8"],
      size: [0.16, 0.36],
      centre: [0, 0, 4.4],
      extent: [3.4, 2, 1.2],
      clear: 1.5,
      drift: [0.2, 0.06, 0],
      shape: "flake",
      opacity: 0.24,
      seed: 21,
    }),
  );

  const flash = atmosphere.uFlash.value;
  const update = (time: number) => {
    flash.z = 0;
    for (const { mesh, glow, every, offset, size, side } of bolts) {
      const since = (time + offset) % every;
      // Two quick flickers, then the bolt hangs for a moment before it snaps away.
      const lit = since < 0.06 || (since > 0.12 && since < 1.5);
      mesh.visible = lit;
      glow.visible = lit;
      const grow = Math.min(1, since / 0.05);
      const leave = 1 - smooth(1.32, 1.5, since);
      mesh.scale.y = size * Math.max(grow, 0.01);
      mesh.scale.x = side * size * Math.max(leave, 0.01);
      if (since < 0.5) {
        flash.x = mesh.position.x;
        flash.y = mesh.position.y;
        flash.z = Math.max(flash.z, (1 - since / 0.5) ** 2 * 0.55);
      }
    }
    for (const { wheel, seed } of windmills) wheel.rotation.z = -time * 0.5 - seed;
    leftStorm.position.y = Math.sin(time * 0.3) * 0.12;
    rightStorm.position.y = Math.sin(time * 0.3 + 2) * 0.12;
  };
  const arrange = (aspect: number) => {
    const spread = spreadFor(aspect, 0.4);
    for (const { mesh, glow, at, size } of bolts) {
      mesh.position.set(at[0] * spread, at[1], at[2]);
      glow.position.set(at[0] * spread, at[1] - size * 0.55, at[2] + 0.6);
    }
    leftStorm.position.x = 15 * (1 - spread);
    rightStorm.position.x = -15.5 * (1 - spread);
    for (const { mill, x } of windmills) mill.position.x = x * spread;
  };
  arrange(1.78);
  const title = { face: "#ffffff", fade: "#ffe57a", side: "#2b2370", z: -29 };
  return { group, atmosphere, title, arrange, update };
}
