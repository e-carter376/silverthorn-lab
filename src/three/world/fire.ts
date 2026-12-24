import { BufferGeometry, Float32BufferAttribute, Group, Mesh } from "three";
import { energyTypes } from "../../data/types.ts";
import { type SkyOptions, createAtmosphere, createSky } from "./atmosphere.ts";
import { createLand } from "./land.ts";
import { createRandom, fbm, mix, noise, ridges, smooth } from "./noise.ts";
import { ball, createGlow, createMotes, perCopy, scatter, shard } from "./pieces.ts";
import { createToon } from "./toon.ts";
import { type World, spreadFor } from "./world.ts";

const sky: SkyOptions = {
  sky: energyTypes.fire.sky,
  deep: energyTypes.fire.deep,
  sun: { color: "#fff0b4", shade: "#ff9d33", glow: "#ffc95e", at: [0, 2], radius: 10.2 },
  rays: [22, 0.15],
  haze: 0.85,
};

const ground = -3.7;
const river = (z: number) => 4.6 + Math.sin(z * 0.27 + 0.4) * 1.5 - z * 0.07;
const riverWidth = (z: number) => 0.5 + Math.max(0, z + 18) * 0.045;

// Hot rock seen through cracks, brighter where it moves faster.
const lavaGlsl = /* glsl */ `
  vec3 lava(float heat) {
    return mix(
      mix(vec3(0.62, 0.05, 0.03), vec3(1.0, 0.36, 0.05), smoothstep(0.0, 0.5, heat)),
      vec3(1.0, 0.9, 0.5),
      smoothstep(0.5, 1.0, heat)
    );
  }
  float crack(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float nearest = 8.0;
    float second = 8.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(float(x), float(y));
        vec2 r = g + hash22(i + g) * 0.9 - f;
        float d = dot(r, r);
        if (d < nearest) {
          second = nearest;
          nearest = d;
        } else if (d < second) second = d;
      }
    }
    return sqrt(second) - sqrt(nearest);
  }
`;

/** A cone that steepens towards its crater, with gullies worn down its sides. */
function createVolcano(radius: number, height: number, crater: number, seed: number) {
  const around = 132;
  const down = 60;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let row = 0; row <= down; row++) {
    const t = row / down;
    for (let column = 0; column <= around; column++) {
      const angle = (column / around) * Math.PI * 2;
      const cx = Math.cos(angle);
      const cz = Math.sin(angle);
      const gully = ridges(cx * 2.6 + seed, cz * 2.6 + t * 0.7, 3) - 0.35;
      const spread = crater + (radius - crater) * t ** 1.62 + gully * t * radius * 0.17;
      const lip = (noise(cx * 2.2 + seed, cz * 2.2) - 0.5) * height * 0.13 * (1 - t) ** 3;
      position.push(cx * spread, height * (1 - t) ** 1.06 + lip - gully * t * (1 - t) * height * 0.2, cz * spread);
      uv.push(column / around, t);
    }
  }
  for (let row = 0; row < down; row++) {
    for (let column = 0; column < around; column++) {
      const a = row * (around + 1) + column;
      const b = a + around + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function createFireWorld(): World {
  const atmosphere = createAtmosphere(sky);
  const group = new Group();
  const random = createRandom(11);
  group.add(createSky(atmosphere, sky));

  const rock = { light: "#d8401d", mid: "#7d1615", shade: "#3d0a14", rim: "#ffbe5c", rimAmount: 0.8 };

  const land = createToon(atmosphere, {
    ...rock,
    light: "#8e2217",
    mid: "#4c0d13",
    shade: "#25060f",
    bands: [0.72, 0.88],
    softness: 0.2,
    haze: 0.7,
    head: lavaGlsl,
    surface: /* glsl */ `
      vec2 at = vWorld.xz;
      float along = at.y;
      float bend = 4.6 + sin(along * 0.27 + 0.4) * 1.5 - along * 0.07;
      float wide = 0.5 + max(0.0, along + 18.0) * 0.045;
      float shore = abs(at.x - bend) - wide - (noise(at * 1.7) - 0.5) * 0.5;
      vec2 flow = vec2(at.x - bend, along - uTime * 0.42);
      float crust = fbm(flow * vec2(1.7, 0.8));
      float hot = fall(-0.12, 0.08, shore);
      vec3 molten = lava(0.42 + 0.6 * fall(0.34, 0.6, crust) + 0.08 * sin(uTime + along));
      float gap = crack(at * vec2(0.62, 0.5) + fbm(at * 0.4) * 1.1);
      float pulse = 0.6 + 0.4 * noise(at * 0.35 + uTime * 0.22);
      float vein = fall(0.02, 0.07, gap) * smoothstep(0.46, 0.64, fbm(at * 0.16 + 5.0)) * pulse;
      float near = exp(-max(shore, 0.0) * 1.1);
      cMid = mix(cMid, vec3(0.8, 0.18, 0.07), near * 0.8);
      cShade = mix(cShade, vec3(0.6, 0.1, 0.06), near * 0.85);
      glow += lava(0.5 + vein * 0.3) * vein * (1.0 - hot);
      cLight = mix(cLight, molten, hot);
      cMid = mix(cMid, molten, hot);
      cShade = mix(cShade, molten, hot);
      veil = 1.0 - hot * 0.65;
    `,
  });
  const height = (x: number, z: number) => {
    const away = Math.abs(x - river(z)) - riverWidth(z);
    const bank = smooth(-0.1, 2.4, away);
    const swell = fbm(x * 0.19 + 4, z * 0.19) * 1.5 + ridges(x * 0.42, z * 0.42 + 9, 3) * 0.9;
    const edges = smooth(4, 15, Math.abs(x) + z * 0.14) * 2.4;
    return ground - 0.32 + bank * swell + edges * bank;
  };
  group.add(new Mesh(createLand({ height, near: 3 }), land));

  const slope = createToon(atmosphere, {
    ...rock,
    bands: [0.5, 0.71],
    softness: 0.16,
    haze: 0.72,
    head: lavaGlsl,
    surface: /* glsl */ `
      float t = vUv.y;
      float streams = 0.0;
      for (int i = 0; i < 4; i++) {
        float n = float(i);
        float lane = 0.13 + n * 0.08 + hash11(n + 3.0) * 0.03;
        float wander = (noise(vec2(t * 6.0, n * 9.0)) - 0.5) * 0.06 * t;
        float reach = 0.42 + hash11(n * 7.1 + 1.0) * 0.6;
        float width = mix(0.017, 0.006, t) * fall(reach - 0.28, reach, t) + 0.0001;
        streams = max(streams, fall(width * 0.4, width, abs(vUv.x - lane - wander)) * step(t, reach));
      }
      float heat = streams * (0.5 + 0.5 * noise(vec2(vUv.x * 90.0, t * 22.0 - uTime * 1.1)));
      float lip = fall(0.0, 0.06, t);
      cMid = mix(cMid, vec3(0.88, 0.24, 0.08), exp(-t * 6.0) * 0.85);
      cShade = mix(cShade, vec3(0.68, 0.12, 0.06), exp(-t * 5.0) * 0.9);
      float hot = max(streams, lip);
      vec3 molten = lava(0.42 + heat * 0.55 + lip * 0.3);
      cLight = mix(cLight, molten, hot);
      cMid = mix(cMid, molten, hot);
      cShade = mix(cShade, molten, hot);
      veil = 1.0 - hot * 0.7;
    `,
  });
  const left = new Mesh(createVolcano(9.6, 8.5, 1, 3), slope);
  left.position.set(-10.4, ground - 0.8, -25);
  const right = new Mesh(createVolcano(7.2, 5.6, 0.8, 8), slope);
  right.position.set(12.8, ground - 0.6, -31);
  right.rotation.y = 0.35;
  group.add(left, right);

  const range = createToon(atmosphere, { ...rock, light: "#e2532f", mid: "#a92a20", shade: "#7a1a1c", bands: [0.5, 0.7] });
  group.add(
    new Mesh(
      createLand({
        height: (x, z) => {
          const crest = ridges(x * 0.085 + 2.4, z * 0.1, 4);
          return ground - 1 + crest * 9.5 * smooth(-33, -39, z) * mix(0.45, 1, smooth(3, 16, Math.abs(x)));
        },
        near: -31,
        far: -46,
        rows: 40,
        columns: 200,
        spread: 0.7,
      }),
      range,
    ),
  );

  // Smoke leaves the craters as round puffs that catch the light from below.
  const smoke = createToon(atmosphere, {
    light: "#ffb861",
    mid: "#d8442a",
    shade: "#7c1725",
    bands: [0.36, 0.62],
    softness: 0.24,
    rim: "#ffe2a0",
    rimAmount: 0.5,
    haze: 0.5,
    head: "varying float vAge;",
    vertexHead: "attribute vec4 path;",
    vertex: /* glsl */ `
      float age = fract(path.w + uTime * 0.016);
      vAge = age;
      float grow = path.z * (0.42 + age * 2.0) * smoothstep(0.0, 0.05, age) * fall(0.76, 1.0, age);
      p *= grow * (1.0 + 0.05 * sin(uTime * 0.7 + path.w * 30.0));
      // The wind takes it outwards, away from the name.
      p.x += path.x * (0.25 + age * 1.5) + age * (0.8 + age * 6.0) * sign(modelMatrix[3].x) + sin(age * 9.0 + path.w * 20.0) * 0.3;
      p.y += age * 9.5 + path.y * (0.3 + age);
      p.z += path.x * 0.6;
    `,
    surface: /* glsl */ `
      cLight = mix(cLight, uSkyMid, vAge * 0.55);
      cMid = mix(cMid, uSkyMid * 0.7, vAge * 0.75);
      cShade = mix(cShade, uSkyTop, vAge * 0.65);
    `,
  });
  const puff = ball(4);
  const plumes = [
    { over: left, up: 7.9, size: 1.05, count: 64 },
    { over: right, up: 5, size: 0.8, count: 48 },
  ].map(({ over, up, size, count }) => {
    const mesh = scatter(puff.clone(), smoke, Array.from({ length: count }, () => ({ at: [0, 0, 0] })));
    perCopy(mesh, "path", 4, (i) => [
      (random() - 0.5) * 2.3,
      (random() - 0.5) * 1.2,
      size * (0.5 + random() * 0.7),
      i / count,
    ]);
    const glow = createGlow(atmosphere, {
      color: "#ff7a2a",
      at: [0, 0, 0],
      size: [size * 9, size * 7],
      strength: 0.7,
      flicker: 0.4,
    });
    group.add(mesh, glow);
    return () => {
      mesh.position.set(over.position.x, over.position.y + up, over.position.z);
      glow.position.set(over.position.x, over.position.y + up + 0.6, over.position.z + 1.4);
    };
  });

  const boulder = createToon(atmosphere, {
    ...rock,
    light: "#b8321d",
    mid: "#4f0d14",
    shade: "#240610",
    bands: [0.6, 0.78],
    flat: true,
  });
  group.add(
    scatter(
      shard(2),
      boulder,
      Array.from({ length: 80 }, () => {
        const z = mix(-3, -27, random() ** 0.8);
        const side = random() < 0.5 ? -1 : 1;
        const x = side * (2.4 + random() ** 0.8 * 13);
        const near = Math.abs(x - river(z)) - riverWidth(z) < 0.5;
        const size = near ? 0.12 : 0.12 + random() ** 4 * 0.75;
        return {
          at: [x, height(x, z) - size * 0.15, z] as const,
          scale: [size * (0.7 + random() * 0.5), size * (0.7 + random()), size * (0.7 + random() * 0.5)] as const,
          turn: [(random() - 0.5) * 0.6, random() * 6.3, (random() - 0.5) * 0.6] as const,
        };
      }),
    ),
  );

  group.add(
    createMotes(atmosphere, {
      count: 190,
      colors: ["#ffd76a", "#ff9a3a", "#ff5a26", "#fff0b8"],
      size: [0.05, 0.2],
      centre: [0, 0.6, -5],
      extent: [10, 5, 8],
      drift: [0.22, 0.62, 0.06],
      sway: 0.5,
      twinkle: 0.6,
    }),
    createMotes(atmosphere, {
      count: 14,
      colors: ["#ff8a30", "#ffb04a"],
      size: [0.18, 0.4],
      centre: [0, 0, 4.4],
      extent: [3.4, 2, 1.2],
      clear: 1.5,
      drift: [0.1, 0.34, 0],
      shape: "flake",
      opacity: 0.3,
      seed: 21,
    }),
  );

  const arrange = (aspect: number) => {
    const spread = spreadFor(aspect, 0.36);
    left.position.x = -10.4 * spread;
    right.position.x = 12.8 * spread;
    for (const place of plumes) place();
  };
  arrange(1.78);
  const title = { face: "#fff6da", fade: "#ffc65a", side: "#7c1220", z: -22 };
  return { group, atmosphere, title, arrange };
}
