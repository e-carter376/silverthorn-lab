import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  NormalBlending,
  PlaneGeometry,
  Points,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { type Atmosphere, noiseGlsl, paint } from "./atmosphere.ts";
import { createRandom, mix, noise } from "./noise.ts";

export interface Placement {
  at: readonly [number, number, number];
  scale?: number | readonly [number, number, number];
  /** Turn around each axis, in radians. */
  turn?: readonly [number, number, number];
  tint?: string;
}

/** Many copies of one shape, drawn in a single call. */
export function scatter(geometry: BufferGeometry, material: Material, placements: Placement[]) {
  const mesh = new InstancedMesh(geometry, material, placements.length);
  const matrix = new Matrix4();
  const position = new Vector3();
  const rotation = new Quaternion();
  const size = new Vector3();
  const tinted = placements.some((placement) => placement.tint);
  placements.forEach(({ at, scale = 1, turn = [0, 0, 0], tint }, i) => {
    position.set(...at);
    if (typeof scale === "number") size.setScalar(scale);
    else size.set(...scale);
    rotation
      .setFromAxisAngle(axis.y, turn[1])
      .multiply(spin.setFromAxisAngle(axis.x, turn[0]))
      .multiply(spin.setFromAxisAngle(axis.z, turn[2]));
    mesh.setMatrixAt(i, matrix.compose(position, rotation, size));
    if (tinted) mesh.setColorAt(i, tint ? paint(tint) : white);
  });
  mesh.frustumCulled = false;
  return mesh;
}

const white = new Color(1, 1, 1);
const spin = new Quaternion();
const axis = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };

/** Gives every copy its own values to read in the vertex shader. */
export function perCopy(mesh: InstancedMesh, name: string, itemSize: number, fill: (index: number) => number[]) {
  const values = new Float32Array(mesh.count * itemSize);
  for (let i = 0; i < mesh.count; i++) values.set(fill(i), i * itemSize);
  mesh.geometry.setAttribute(name, new InstancedBufferAttribute(values, itemSize));
  return mesh;
}

/** A rough lump of rock with flat faces. */
export function shard(seed: number, roughness = 0.34) {
  const geometry = new IcosahedronGeometry(1, 1);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const push = 1 + (noise(x * 1.9 + seed + 9, (y + z * 1.7) * 1.9 + 9) - 0.5) * 2 * roughness;
    position.setXYZ(i, x * push, y * push, z * push);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export const ball = (detail = 4) => {
  const geometry = new IcosahedronGeometry(1, detail);
  geometry.deleteAttribute("uv");
  const merged = mergeVertices(geometry);
  merged.setAttribute("uv", new Float32BufferAttribute(new Float32Array(merged.attributes.position.count * 2), 2));
  merged.computeVertexNormals();
  return merged;
};

interface MotesOptions {
  count: number;
  colors: string[];
  /** Diameter in scene units, smallest and largest. */
  size: readonly [number, number];
  /** Middle and half extent of the box they drift in. */
  centre?: readonly [number, number, number];
  extent: readonly [number, number, number];
  /** Units travelled each second. They wrap around inside the box. */
  drift: readonly [number, number, number];
  /** How far they wander from side to side. */
  sway?: number;
  shape?: "glow" | "disc" | "star" | "flake" | "streak";
  additive?: boolean;
  opacity?: number;
  twinkle?: number;
  /** Keeps this much of the middle empty, so nothing drifts in front of the card. */
  clear?: number;
  seed?: number;
}

const moteShapes = {
  glow: "float shape = (exp(-d * d * 14.0) + fall(0.1, 0.17, d)) * fall(0.36, 0.5, d);",
  disc: "float shape = fall(0.42, 0.5, d);",
  star: "float shape = fall(-0.02, 0.02, pow(abs(q.x), 0.62) + pow(abs(q.y), 0.62) - 0.65) + exp(-d * d * 24.0) * 0.5;",
  flake: "float shape = fall(0.1, 0.5, d);",
  streak: "float shape = fall(0.0, 0.09, abs(q.x)) * fall(0.0, 0.5, abs(q.y));",
};

/** Embers, pollen, snow and sparks. All the movement happens on the graphics card. */
export function createMotes(atmosphere: Atmosphere, options: MotesOptions) {
  const {
    count,
    colors,
    size,
    centre = [0, 0, -4],
    extent,
    drift,
    sway = 0.4,
    shape = "glow",
    additive = true,
    opacity = 1,
    twinkle = 0.4,
    clear = 0,
    seed = 7,
  } = options;
  const random = createRandom(seed);
  const position = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const detail = new Float32Array(count * 2);
  const palette = colors.map(paint);
  for (let i = 0; i < count; i++) {
    position.set([random(), random(), random()], i * 3);
    palette[Math.floor(random() * palette.length)].toArray(color, i * 3);
    detail.set([size[0] + (size[1] - size[0]) * random() ** 2.4, random()], i * 2);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(color, 3));
  geometry.setAttribute("detail", new Float32BufferAttribute(detail, 2));

  const material = new ShaderMaterial({
    uniforms: {
      ...atmosphere,
      uCentre: { value: new Vector3(...centre) },
      uExtent: { value: new Vector3(...extent) },
      uDrift: { value: new Vector3(...drift) },
      uSway: { value: sway },
      uOpacity: { value: opacity },
      uTwinkle: { value: twinkle },
      uClear: { value: clear },
    },
    vertexShader: /* glsl */ `
      attribute vec3 color;
      attribute vec2 detail;
      uniform float uTime;
      uniform vec2 uResolution;
      uniform vec3 uCentre;
      uniform vec3 uExtent;
      uniform vec3 uDrift;
      uniform float uSway;
      uniform float uTwinkle;
      uniform float uClear;
      varying vec3 vColor;
      varying float vLight;
      void main() {
        float pace = 0.6 + detail.y * 0.8;
        vec3 cell = fract(position + uDrift * uTime * pace / (uExtent * 2.0));
        vec3 p = uCentre + (cell * 2.0 - 1.0) * uExtent;
        float phase = detail.y * 40.0;
        p.x = sign(p.x) * (uClear + abs(p.x) * (1.0 - uClear / uExtent.x));
        p.x += sin(uTime * (0.4 + pace * 0.5) + phase) * uSway;
        p.y += cos(uTime * 0.5 * pace + phase * 1.7) * uSway * 0.35;
        vec4 view = viewMatrix * modelMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * view;
        gl_PointSize = detail.x * projectionMatrix[1][1] * uResolution.y * 0.5 / -view.z;
        // Fades each one in and out where it wraps around the box.
        vec3 margin = smoothstep(vec3(0.0), vec3(0.12), min(cell, 1.0 - cell));
        vColor = color;
        vLight = margin.x * margin.y * margin.z * mix(1.0, 0.5 + 0.5 * sin(uTime * (2.0 + pace * 2.0) + phase * 3.0), uTwinkle);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform float uMelt;
      uniform vec2 uResolution;
      varying vec3 vColor;
      varying float vLight;
      ${noiseGlsl}
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float d = length(q);
        ${moteShapes[shape]}
        float melt = smoothstep(uMelt * 0.2, uMelt, gl_FragCoord.y / uResolution.y);
        float alpha = clamp(shape, 0.0, 1.0) * vLight * uOpacity * melt;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: additive ? AdditiveBlending : NormalBlending,
    toneMapped: false,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 5;
  return points;
}

interface GlowOptions {
  color: string;
  at: readonly [number, number, number];
  size: readonly [number, number];
  strength?: number;
  /** How much the light flickers, from 0 to 1. */
  flicker?: number;
}

/** A soft patch of light. */
export function createGlow(atmosphere: Atmosphere, { color, at, size, strength = 1, flicker = 0 }: GlowOptions) {
  const material = new ShaderMaterial({
    uniforms: {
      ...atmosphere,
      uColor: { value: paint(color) },
      uStrength: { value: strength },
      uFlicker: { value: flicker },
    },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec2 uResolution;
      uniform float uMelt;
      uniform vec3 uColor;
      uniform float uStrength;
      uniform float uFlicker;
      varying vec2 vUv;
      ${noiseGlsl}
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float light = pow(max(1.0 - d, 0.0), 2.2);
        light *= 1.0 - uFlicker * noise(vec2(uTime * 2.6, 3.0));
        light *= smoothstep(0.0, uMelt, gl_FragCoord.y / uResolution.y);
        gl_FragColor = vec4(uColor * light * uStrength, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), material);
  mesh.position.set(...at);
  mesh.scale.set(size[0], size[1], 1);
  mesh.renderOrder = 3;
  return mesh;
}

export interface CloudBank {
  at: readonly [number, number, number];
  /** Width, height and depth of the whole cloud. */
  size: readonly [number, number, number];
  puffs?: number;
}

/** Heaps of round puffs: big ones low in the middle, small ones bubbling along the top. */
export function createClouds(material: Material, banks: CloudBank[], seed = 5) {
  const random = createRandom(seed);
  const placements = banks.flatMap(({ at, size, puffs = 34 }, bank) =>
    Array.from({ length: puffs }, (_, i) => {
      const along = ((i + random()) / puffs) * 2 - 1;
      const crown = Math.max(0, 1 - Math.abs(along) ** 2.2) * (0.55 + 0.45 * noise(along * 2.6 + bank * 9 + seed, 4));
      const level = random() ** 0.7;
      const radius = size[1] * mix(0.27, 0.13, level) * (0.6 + 0.5 * crown) * (0.8 + random() * 0.45);
      return {
        at: [
          at[0] + along * size[0] * 0.5 * mix(1, 0.86, level),
          at[1] + radius * 0.5 + level * crown * size[1] * 0.8,
          at[2] + (random() - 0.5) * size[2],
        ] as const,
        scale: [radius * 1.12, radius, radius] as const,
      };
    }),
  );
  return scatter(ball(3), material, placements);
}

/** A six-sided crystal standing on the ground, one unit tall before its point. */
export function crystal(point = 0.55, taper = 0.86) {
  const body = new CylinderGeometry(taper, 1, 1, 6, 1, true);
  body.translate(0, 0.5, 0);
  const tip = new ConeGeometry(taper, point, 6, 1, true);
  tip.translate(0, 1 + point / 2, 0);
  return mergeGeometries([body, tip]);
}

/** Pointed leaf or petal, one unit long, curling towards its tip. */
export function leaf({ width = 0.34, curl = 0.3, cup = 0.25, tip = 1.35, segments = 14 } = {}) {
  const across = 6;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const half = width * Math.sin(Math.PI * t ** (1 / tip)) ** 0.85 * (t > 0.999 ? 0 : 1);
    for (let j = 0; j <= across; j++) {
      const side = (j / across) * 2 - 1;
      position.push(side * half, t, curl * t * t - cup * half * (1 - side * side));
      uv.push(j / across, t);
    }
  }
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < across; j++) {
      const a = i * (across + 1) + j;
      const b = a + across + 1;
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

/** One blade of grass or stalk of wheat, one unit tall. */
export function blade(width = 0.05, head = 0) {
  const geometry = new BufferGeometry();
  const h = head;
  const points = [
    [-width, 0], [width, 0], [-width * 0.7, 0.5], [width * 0.7, 0.5], [-width * (0.45 + h), 0.72], [width * (0.45 + h), 0.72], [0, 1],
  ];
  geometry.setAttribute("position", new Float32BufferAttribute(points.flatMap(([x, y]) => [x, y, 0]), 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(points.flatMap(([x, y]) => [x / width / 2 + 0.5, y]), 2));
  geometry.setAttribute("normal", new Float32BufferAttribute(points.flatMap(() => [0, 0.8, 0.6]), 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
  return geometry;
}

/** GLSL that bends blades with passing gusts. */
export const windGlsl = /* glsl */ `
  vec3 root = vec3(0.0);
  #ifdef USE_INSTANCING
    root = instanceMatrix[3].xyz;
  #endif
  float gust = sin(root.x * 0.35 + root.z * 0.22 - uTime * 1.6) * 0.5 + sin(root.x * 0.9 - uTime * 2.7 + vSeed * 6.0) * 0.18;
  p.x += (gust + 0.35) * p.y * p.y * 0.34;
`;
