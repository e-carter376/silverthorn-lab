import { Group, Mesh, TorusGeometry } from "three";
import { energyTypes } from "../../data/types.ts";
import { type SkyOptions, createAtmosphere, createSky } from "./atmosphere.ts";
import { createLand } from "./land.ts";
import { createRandom, fbm, mix, smooth } from "./noise.ts";
import { ball, createGlow, createMotes, crystal, scatter } from "./pieces.ts";
import { createToon } from "./toon.ts";
import { type World, spreadFor } from "./world.ts";

const sky: SkyOptions = {
  sky: energyTypes.psychic.sky,
  deep: energyTypes.psychic.deep,
  sun: { color: "#fff3fb", shade: "#ff9ddb", glow: "#ffe0f4", at: [0, 2], radius: 10.2 },
  haze: 0.75,
  stars: 0.8,
  // Rings of thought spreading from behind the card.
  detail: /* glsl */ `
    float angle = atan(p.y, p.x);
    float bend = sin(angle * 3.0 + uTime * 0.18) * 1.1 + sin(angle * 5.0 - uTime * 0.13) * 0.7 + sin(angle * 2.0 + 1.0) * 0.8;
    float reach = max(d - uSun.z, 0.0);
    float phase = (reach + bend * smoothstep(0.0, 9.0, reach)) * 0.2 - uTime * 0.05;
    float band = abs(fract(phase) - 0.5);
    float thickness = 0.13 + 0.05 * sin(floor(phase) * 2.4);
    float ring = fall(thickness - 0.02, thickness + 0.02, band) * exp(-reach * 0.035);
    vec3 tint = mod(floor(phase), 2.0) < 0.5 ? vec3(1.0, 0.86, 0.97) : vec3(0.42, 0.14, 0.62);
    color = mix(color, tint, ring * 0.42);
  `,
};

const ground = -3.7;

export function createPsychicWorld(): World {
  const atmosphere = createAtmosphere(sky);
  const group = new Group();
  const random = createRandom(31);
  group.add(createSky(atmosphere, sky));

  const height = (x: number, z: number) =>
    ground - 0.7 + fbm(x * 0.12 + 7, z * 0.12, 3) * 2.8 + smooth(3, 17, Math.abs(x)) * 2.4 * smooth(4, -9, z);
  const dunes = createToon(atmosphere, {
    light: "#e07ae0",
    mid: "#8f3fc4",
    shade: "#4d1c8c",
    bands: [0.76, 0.88],
    softness: 0.16,
    // Contour lines that drift uphill.
    surface: /* glsl */ `
      float level = vWorld.y * 2.3 - uTime * 0.12;
      float width = fwidth(level);
      float line = fall(0.045, 0.045 + width * 1.4, abs(fract(level) - 0.5)) * fall(0.35, 0.8, width);
      glow += vec3(0.95, 0.5, 0.95) * line * 0.5 * fall(16.0, 44.0, depth);
    `,
  });
  group.add(new Mesh(createLand({ height, near: 3 }), dunes));

  const gem = createToon(atmosphere, {
    light: "#fff0ff",
    mid: "#c77ff2",
    shade: "#6a2fc0",
    bands: [0.38, 0.6],
    softness: 0.2,
    rim: "#ffd9fb",
    rimAmount: 0.5,
    haze: 0.6,
    flat: true,
    surface: /* glsl */ `
      float up = clamp(vLocal.y / 1.5, 0.0, 1.0);
      light += (up - 0.45) * 0.34;
      cShade = mix(cShade, vec3(0.93, 0.36, 0.8), fall(0.0, 0.42, up) * 0.75);
      cMid = mix(cMid, vec3(1.0, 0.56, 0.86), fall(0.0, 0.5, up) * 0.7);
    `,
  });
  const shape = crystal();
  const cluster = (x: number, z: number, size: number, count: number) => {
    const holder = new Group();
    const lean = Math.sign(x);
    holder.add(
      scatter(
        shape,
        gem,
        Array.from({ length: count }, (_, i) => {
          const angle = random() * Math.PI * 2;
          const out = i === 0 ? 0 : 0.35 + random() * 0.95;
          const tall = i === 0 ? 1 : mix(0.3, 0.8, random()) * (1.15 - out * 0.4);
          return {
            at: [Math.cos(angle) * out * size * 0.5, -0.4, Math.sin(angle) * out * size * 0.36] as const,
            scale: [size * 0.17 * (0.7 + tall * 0.6), size * tall, size * 0.17 * (0.7 + tall * 0.6)] as const,
            turn: [
              Math.sin(angle) * out * 0.42,
              random() * 3,
              -Math.cos(angle) * out * 0.5 - lean * 0.1,
            ] as const,
          };
        }),
      ),
    );
    holder.position.set(x, height(x, z), z);
    group.add(holder);
    return { holder, x };
  };
  const clusters = [
    cluster(-8.2, -16, 3.7, 13),
    cluster(8.6, -17, 3.4, 13),
    cluster(-13.5, -25, 5, 11),
    cluster(14.5, -27, 5.6, 12),
    cluster(-4.4, -21, 1.7, 8),
    cluster(4.8, -13, 1.1, 8),
    cluster(-6, -8.5, 1, 7),
  ];
  group.add(
    scatter(
      shape,
      gem,
      Array.from({ length: 90 }, () => {
        const z = mix(-5, -38, random());
        const x = (random() < 0.5 ? -1 : 1) * mix(2.6, 6 + (11 - z) * 0.42, random());
        const size = mix(0.25, 0.8, random() ** 2) * (z < -26 ? 2 : 1);
        return {
          at: [x, height(x, z) - 0.1, z] as const,
          scale: [size * 0.22, size, size * 0.22] as const,
          turn: [(random() - 0.5) * 0.7, random() * 3, (random() - 0.5) * 0.7] as const,
        };
      }),
    ),
  );

  // A great sphere held in place by its own rings.
  const orb = new Group();
  const sphere = createToon(atmosphere, {
    light: "#f0b4ff",
    mid: "#9a45dc",
    shade: "#4a1a94",
    bands: [0.34, 0.66],
    softness: 0.44,
    rim: "#ffe6ff",
    rimAmount: 0.8,
    haze: 0.2,
    surface: "light = dot(n, normalize(vec3(-0.45, 0.65, 0.5))) * 0.5 + 0.5;",
  });
  const metal = createToon(atmosphere, {
    light: "#ffffff",
    mid: "#ffe6fb",
    shade: "#d48bea",
    bands: [0.28, 0.5],
    haze: 0.15,
    surface: "light = dot(n, normalize(vec3(-0.45, 0.65, 0.5))) * 0.5 + 0.5;",
  });
  const core = new Mesh(ball(5), sphere);
  core.scale.setScalar(1.5);
  orb.add(core);
  const rings = [0.5, -0.5].map((tilt, i) => {
    const plane = new Group();
    const spinner = new Group();
    spinner.add(new Mesh(new TorusGeometry(2.5, 0.075, 10, 90), metal));
    for (const side of [0, Math.PI]) {
      const bead = new Mesh(ball(3), metal);
      bead.scale.setScalar(0.24);
      bead.position.set(Math.cos(side) * 2.5, Math.sin(side) * 2.5, 0);
      spinner.add(bead);
    }
    plane.rotation.set(1.18, tilt * 1.15, i * 0.4);
    plane.add(spinner);
    orb.add(plane);
    return spinner;
  });
  group.add(orb);
  const aura = createGlow(atmosphere, { color: "#ff7be0", at: [0, 0, 0], size: [9, 9], strength: 0.5 });
  group.add(aura);

  // Splinters drifting above the ground.
  const splinter = crystal(0.7, 1);
  splinter.translate(0, -0.85, 0);
  const splinters = Array.from({ length: 11 }, (_, i) => {
    const mesh = new Mesh(splinter, gem);
    const side = i % 2 ? 1 : -1;
    const size = mix(0.14, 0.4, random());
    mesh.scale.set(size * 0.42, size, size * 0.42);
    const at = [side * mix(3.4, 9.5, random()), mix(-1.4, 3.6, random()), mix(-6, -20, random())];
    group.add(mesh);
    return { mesh, at, seed: random() * 6 };
  });

  group.add(
    createMotes(atmosphere, {
      count: 150,
      colors: ["#ffffff", "#ffd3f6", "#e6a4ff"],
      size: [0.05, 0.24],
      centre: [0, 0.4, -5],
      extent: [10, 4.6, 8],
      drift: [0.1, 0.22, 0.04],
      shape: "star",
      sway: 0.5,
      twinkle: 0.9,
    }),
    createMotes(atmosphere, {
      count: 12,
      colors: ["#ffb8f2", "#ffffff"],
      size: [0.16, 0.36],
      centre: [0, 0, 4.4],
      extent: [3.4, 2, 1.2],
      clear: 1.5,
      drift: [0.06, 0.12, 0],
      shape: "flake",
      opacity: 0.24,
      seed: 21,
    }),
  );

  const update = (time: number) => {
    rings.forEach((ring, i) => {
      ring.rotation.z = time * (i ? -0.5 : 0.42);
    });
    orb.position.y = 1.9 + Math.sin(time * 0.6) * 0.25;
    aura.position.y = orb.position.y;
    for (const { mesh, at, seed } of splinters) {
      mesh.position.y = at[1] + Math.sin(time * 0.5 + seed) * 0.28;
      mesh.rotation.set(Math.sin(time * 0.3 + seed) * 0.4, time * 0.3 + seed, 0.3);
    }
  };
  const arrange = (aspect: number) => {
    const spread = spreadFor(aspect, 0.4);
    for (const { holder, x } of clusters) holder.position.x = x * spread;
    orb.position.set(9.6 * spread, 1.9, -20);
    orb.scale.setScalar(mix(0.72, 1, Math.min(1, spread)));
    aura.position.set(9.6 * spread, 1.9, -21);
    for (const { mesh, at } of splinters) mesh.position.set(at[0] * spread, at[1], at[2]);
  };
  arrange(1.78);
  const title = { face: "#fffaff", fade: "#ffa8e6", side: "#3f127e", z: -34 };
  return { group, atmosphere, title, arrange, update };
}
