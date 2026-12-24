import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Group, Mesh, Vector3 } from "three";
import { energyTypes } from "../../data/types.ts";
import { type SkyOptions, createAtmosphere, createSky } from "./atmosphere.ts";
import { createLand } from "./land.ts";
import { createRandom, mix, noise } from "./noise.ts";
import { ball, createClouds, createMotes, scatter, shard } from "./pieces.ts";
import { createToon } from "./toon.ts";
import { type World, spreadFor } from "./world.ts";

const sky: SkyOptions = {
  sky: energyTypes.water.sky,
  deep: energyTypes.water.deep,
  sun: { color: "#ffe3b0", shade: "#ff8a5c", glow: "#fff3dc", at: [0, 2], radius: 10.2 },
  rays: [22, 0.1],
  haze: 0.7,
};

const sea = -3.5;

/** The outline of a breaking wave seen from the side, from its back, over the lip and into the tube. */
const profile = new CatmullRomCurve3(
  [
    [-11, -0.8], [-7.4, 1.3], [-4.8, 3.7], [-2.5, 5.6], [0, 6.5], [2.1, 6.2], [3.5, 5], [4, 3.6],
    [3.1, 4.5], [1.3, 4.9], [-0.5, 4.3], [-1.7, 2.9], [-1.5, 1.4], [0.3, 0.2], [4, -0.8],
  ].map(([x, y]) => new Vector3(x, y, 0)),
  false,
  "centripetal",
);

function createBreaker() {
  const along = 110;
  const deep = 46;
  const outline = profile.getPoints(along);
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let row = 0; row <= deep; row++) {
    const w = row / deep;
    const size = Math.sin(Math.PI * (w * 0.92 + 0.06)) ** 0.8;
    for (let i = 0; i <= along; i++) {
      const { x, y } = outline[i];
      const wobble = (noise(i * 0.09, w * 7) - 0.5) * 0.35 * size;
      position.push(x * mix(0.5, 1, size), Math.max(-0.8, y * size) + wobble, -w * 17);
      uv.push(i / along, w);
    }
  }
  for (let row = 0; row < deep; row++) {
    for (let i = 0; i < along; i++) {
      const a = row * (along + 1) + i;
      const b = a + along + 1;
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

export function createWaterWorld(): World {
  const atmosphere = createAtmosphere(sky);
  const group = new Group();
  const random = createRandom(4);
  group.add(createSky(atmosphere, sky));

  const ocean = createToon(atmosphere, {
    light: "#7fdcf5",
    mid: "#1f8fd6",
    shade: "#0a5bad",
    bands: [0.79, 0.9],
    softness: 0.1,
    head: "varying float vCrest;",
    vertexHead: /* glsl */ `
      void swell(vec2 at, vec2 way, float length, float height, float pace, inout float lift, inout vec2 slope) {
        float k = 6.28318 / length;
        float phase = dot(at, way) * k + uTime * pace;
        lift += (pow(0.5 + 0.5 * sin(phase), 1.6) - 0.4) * height * 2.0;
        slope += way * k * height * 1.6 * pow(0.5 + 0.5 * sin(phase), 0.6) * cos(phase);
      }
    `,
    vertex: /* glsl */ `
      float lift = 0.0;
      vec2 slope = vec2(0.0);
      swell(p.xz, normalize(vec2(0.35, 1.0)), 7.6, 0.2, 0.9, lift, slope);
      swell(p.xz, normalize(vec2(-0.6, 0.8)), 4.7, 0.12, 1.25, lift, slope);
      swell(p.xz, normalize(vec2(0.9, 0.5)), 2.9, 0.065, 1.7, lift, slope);
      swell(p.xz, normalize(vec2(-0.2, 1.0)), 1.7, 0.03, 2.3, lift, slope);
      p.y += lift;
      n = normalize(vec3(-slope.x, 1.0, -slope.y));
      vCrest = lift;
    `,
    surface: /* glsl */ `
      vec2 at = vWorld.xz;
      float lace = noise(at * vec2(1.4, 2.3) + uTime * vec2(0.15, 0.3)) * 0.6 + noise(at * vec2(3.4, 5.1) - uTime * 0.2) * 0.4;
      float foam = smoothstep(0.02, 0.05, vCrest - 0.3 + (lace - 0.5) * 0.5);
      float thread = fall(0.012, 0.035, abs(lace - 0.5)) * smoothstep(-0.25, 0.25, vCrest) * 0.7;
      vec3 toSun = normalize(vec3(uSun.xy, -56.0) - vWorld);
      float shine = pow(max(dot(reflect(-eye, normalize(n + vec3((lace - 0.5) * 0.5, 0.0, 0.0))), toSun), 0.0), 26.0);
      light += shine * 0.3;
      vec3 white = vec3(0.95, 0.99, 1.0);
      cLight = mix(cLight, white, max(foam, step(0.55, shine)));
      cMid = mix(cMid, white, max(foam, thread));
      cShade = mix(cShade, vec3(0.62, 0.86, 0.96), max(foam, thread));
    `,
  });
  group.add(new Mesh(createLand({ height: () => sea, near: 5, columns: 190, rows: 150 }), ocean));

  // The breaking wave carries white lines up its back and over the lip.
  const water = createToon(atmosphere, {
    light: "#8fe6fb",
    mid: "#1c7fd0",
    shade: "#0a4c9c",
    bands: [0.42, 0.72],
    softness: 0.2,
    rim: "#e8fdff",
    rimAmount: 0.5,
    haze: 0.4,
    doubleSided: true,
    vertex: "p.y += sin(uTime * 0.6 + uv.y * 4.0) * 0.16 * smoothstep(0.0, 1.0, p.y); p.x += sin(uTime * 0.45) * 0.14 * p.y * 0.2;",
    surface: /* glsl */ `
      float s = vUv.x;
      float lane = vUv.y * 21.0 + (noise(vec2(s * 5.0, vUv.y * 9.0)) - 0.5) * 1.1;
      float width = 0.1 + 0.16 * noise(vec2(floor(lane) * 3.1, s * 3.0 - uTime * 0.12));
      float line = fall(width, width + 0.03, abs(fract(lane) - 0.5)) * smoothstep(0.08, 0.2, s) * fall(0.88, 0.98, s);
      float gap = noise(vec2(s * 13.0 - uTime * 0.7, floor(lane) * 5.0)) - 0.3;
      float broken = smoothstep(-0.5, 0.5, gap / max(fwidth(gap), 0.0001));
      vec3 streak = vec3(0.66, 0.93, 1.0);
      float torn = abs(s - 0.485) - 0.042 - (noise(vec2(vUv.y * 46.0, uTime * 0.4)) - 0.5) * 0.06 - (noise(vec2(vUv.y * 120.0, s * 60.0)) - 0.5) * 0.03;
      float lip = fall(-0.5, 0.5, torn / max(fwidth(torn), 0.0001));
      float ink = max(line * broken * 0.85, lip);
      vec3 white = mix(streak, vec3(0.98, 1.0, 1.0), lip);
      cLight = mix(cLight, white, ink);
      cMid = mix(cMid, white, ink);
      cShade = mix(cShade, white * vec3(0.72, 0.9, 0.98), ink);
    `,
  });
  const breaker = createBreaker();
  // Turned so the hollow side faces the camera.
  const left = new Mesh(breaker, water);
  left.rotation.y = -0.52;
  left.position.set(-12.6, sea - 0.3, -12.5);
  const right = new Mesh(breaker, water);
  right.scale.set(-0.62, 0.62, 0.62);
  right.rotation.y = 0.5;
  right.position.set(16, sea - 0.3, -22);
  group.add(left, right);

  const foam = createToon(atmosphere, {
    light: "#ffffff",
    mid: "#e6f8ff",
    shade: "#8fd0ee",
    bands: [0.24, 0.5],
    softness: 0.22,
    haze: 0.4,
    vertex: "p *= 1.0 + 0.14 * sin(uTime * 1.9 + vSeed * 40.0);",
  });
  const spray = (parent: Mesh, count: number) => {
    const position = breaker.attributes.position;
    const along = 111;
    return scatter(
      ball(2),
      foam,
      Array.from({ length: count }, () => {
        const row = Math.floor(3 + random() ** 0.8 * 34);
        const lip = Math.floor((0.4 + random() * 0.17) * along);
        const i = row * along + lip;
        const size = (0.1 + random() ** 2 * 0.42) * Math.abs(parent.scale.y);
        const at = new Vector3(position.getX(i), position.getY(i), position.getZ(i));
        at.x += (random() - 0.3) * 0.5;
        at.y += (random() - 0.35) * 0.45;
        at.applyMatrix4(parent.matrixWorld);
        return { at: [at.x - parent.position.x, at.y, at.z], scale: size };
      }),
    );
  };
  left.updateMatrixWorld();
  right.updateMatrixWorld();
  const leftFoam = spray(left, 170);
  const rightFoam = spray(right, 90);
  group.add(leftFoam, rightFoam);

  const cloud = createToon(atmosphere, {
    light: "#ffffff",
    mid: "#eefaff",
    shade: "#9fd6f4",
    bands: [0.33, 0.5],
    softness: 0.26,
    haze: 0.26,
    vertex: "p *= 1.0 + 0.03 * sin(uTime * 0.5 + vSeed * 30.0);",
  });
  const clouds = createClouds(
    cloud,
    [
      { at: [-17, -3.4, -45], size: [22, 8.5, 4], puffs: 64 },
      { at: [18, -3.4, -45], size: [24, 11, 4], puffs: 76 },
      { at: [1, -3.4, -46], size: [18, 4.4, 3], puffs: 46 },
      { at: [-23, 7.6, -44], size: [9, 2.4, 2], puffs: 24 },
      { at: [22, 10.4, -46], size: [10, 2.4, 2], puffs: 24 },
    ],
    3,
  );
  group.add(clouds);

  const stone = createToon(atmosphere, { light: "#8fc4dd", mid: "#2f6f9f", shade: "#123f74", bands: [0.56, 0.72], flat: true, haze: 0.8 });
  group.add(
    scatter(
      shard(6, 0.3),
      stone,
      Array.from({ length: 16 }, (_, i) => {
        const z = mix(-13, -30, random());
        const size = 0.3 + random() ** 2 * 0.9;
        const x = 5.2 + random() * 9;
        return { at: [i % 5 === 0 ? -x * 0.7 : x, sea - 0.05, z], scale: [size, size * (0.7 + random() * 0.8), size], turn: [0, random() * 6, 0.2] };
      }),
    ),
  );

  group.add(
    createMotes(atmosphere, {
      count: 120,
      colors: ["#ffffff", "#d6f6ff"],
      size: [0.03, 0.13],
      centre: [0, -0.4, -6],
      extent: [10, 3.6, 8],
      drift: [0.5, 0.2, 0.1],
      shape: "disc",
      additive: false,
      opacity: 0.9,
      twinkle: 0.2,
    }),
    createMotes(atmosphere, {
      count: 12,
      colors: ["#ffffff", "#bfeeff"],
      size: [0.16, 0.34],
      centre: [0, 0, 4.4],
      extent: [3.4, 2, 1.2],
      clear: 1.5,
      drift: [0.12, 0.2, 0],
      shape: "flake",
      opacity: 0.22,
      seed: 21,
    }),
  );

  const arrange = (aspect: number) => {
    const spread = spreadFor(aspect, 0.4);
    left.position.x = -12.6 * spread;
    right.position.x = 16 * spread;
    leftFoam.position.x = left.position.x;
    rightFoam.position.x = right.position.x;
  };
  arrange(1.78);
  const update = (time: number) => {
    clouds.position.x = Math.sin(time * 0.02) * 2.4;
    leftFoam.position.y = Math.sin(time * 0.6 + 1.4) * 0.16;
    rightFoam.position.y = Math.sin(time * 0.6 + 1.4) * 0.09;
  };
  const title = { face: "#ffffff", fade: "#9fe6ff", side: "#0a4fa3", z: -34 };
  return { group, atmosphere, title, arrange, update };
}
