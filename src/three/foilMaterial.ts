import { MeshPhysicalMaterial, type Texture } from "three";
import type { Finish } from "../data/cards.ts";
import { CARD } from "./cardGeometry.ts";

const finishes: Record<Finish, number> = { cosmos: 0, etched: 1, prism: 2, none: 0 };

const vertexHead = /* glsl */ `
  varying vec3 vCardEye;
  varying vec3 vCardPoint;
`;

// The camera is moved into the card's own space, so tilting the card is what moves the light.
const vertexBody = /* glsl */ `
  vCardEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  vCardPoint = position;
`;

const fragmentHead = /* glsl */ `
  uniform sampler2D uFoilMask;
  uniform float uHasMask;
  uniform int uFinish;
  uniform float uFoil;
  uniform float uWear;
  varying vec3 vCardEye;
  varying vec3 vCardPoint;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  vec2 hash2(vec2 p) {
    float n = hash(p);
    return vec2(n, hash(p + n + 17.0));
  }
  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  vec3 spectrum(float t) {
    return smoothstep(0.05, 0.95, 0.5 + 0.5 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67))));
  }
  float glint(float phase, float tightness) {
    return pow(0.5 + 0.5 * cos(6.28318 * phase), tightness);
  }

  // Vintage foil: scattered discs that each catch the light at their own angle.
  vec3 cosmosFoil(vec2 p, vec2 tilt) {
    float sweep = dot(p, vec2(0.16, 0.1)) + dot(tilt, vec2(1.5, 1.1));
    vec3 color = spectrum(sweep) * glint(sweep, 2.0) * 0.35;
    for (int layer = 0; layer < 3; layer++) {
      float n = float(layer);
      vec2 q = p * (2.1 + n * 2.7) + n * 7.3;
      vec2 seed = hash2(floor(q) + n * 31.0);
      vec2 offset = fract(q) - 0.5 - (seed - 0.5) * 0.46;
      float radius = 0.1 + seed.y * 0.2;
      float distance = length(offset);
      float disc = smoothstep(radius, radius - 0.05, distance);
      float ring = smoothstep(0.04, 0.0, abs(distance - radius * 1.35)) * step(0.55, seed.x);
      float phase = seed.x + dot(tilt, normalize(seed - 0.5)) * 2.4;
      color += spectrum(phase + seed.y) * (disc + ring * 0.7) * glint(phase, 3.0) * 1.15;
    }
    return color;
  }

  // Modern textured foil: fine grooves that swirl, so the colour flows as the card turns.
  vec3 etchedFoil(vec2 p, vec2 tilt) {
    float angle = valueNoise(p * 0.9) * 6.28318 + valueNoise(p * 2.4) * 1.4;
    vec2 groove = vec2(cos(angle), sin(angle));
    float line = dot(p, groove) * 62.0;
    float ridges = mix(0.5 + 0.5 * cos(line), 0.5, smoothstep(1.2, 3.0, fwidth(line)));
    float phase = dot(tilt, groove) * 1.7 + valueNoise(p * 0.6 + 4.0) * 1.1 + dot(tilt, vec2(0.7, 0.5));
    return spectrum(phase) * glint(phase * 0.85, 1.6) * (0.45 + 0.95 * ridges);
  }

  // Facets of cracked ice, each tilted its own way.
  vec3 prismFoil(vec2 p, vec2 tilt) {
    vec2 q = mat2(1.0, 0.0, -0.57735, 1.1547) * p * 2.3;
    vec2 f = fract(q);
    vec2 seed = hash2(floor(q) + step(1.0, f.x + f.y) * 0.37 + 0.13);
    vec2 facing = normalize(seed - 0.5);
    float phase = seed.x + dot(tilt, facing) * 2.1 + dot(f - 0.5, facing) * 0.3;
    float edge = min(min(f.x, f.y), abs(1.0 - f.x - f.y));
    float seam = 1.0 - smoothstep(0.0, 0.03, edge);
    return spectrum(phase + seed.y * 0.6) * glint(phase, 2.0) * 0.95 + seam * 0.12;
  }

  float edgeDistance(vec2 p) {
    vec2 q = abs(p) - (vec2(${(CARD.width / 2).toFixed(3)}, ${(CARD.height / 2).toFixed(3)}) - ${CARD.radius.toFixed(3)});
    return ${CARD.radius.toFixed(3)} - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0);
  }

  // How much bare card shows where handling has worn the print away.
  float wornAway(vec2 p) {
    float edge = edgeDistance(p);
    vec2 fromCorner = vec2(${(CARD.width / 2).toFixed(3)}, ${(CARD.height / 2).toFixed(3)}) - abs(p);
    float corner = 1.0 - smoothstep(0.0, 0.5, length(fromCorner));
    float rough = valueNoise(p * 20.0) * 0.6 + valueNoise(p * 74.0) * 0.4;
    float reach = uWear * uWear * (0.05 + 0.2 * corner);
    float chipped = smoothstep(0.0, 0.008, reach * (0.1 + rough * 1.6) - edge);

    float scratches = 0.0;
    for (int i = 0; i < 12; i++) {
      float n = float(i);
      vec2 seed = hash2(vec2(n, 3.7));
      float angle = 0.35 + (seed.x - 0.5) * 1.5;
      vec2 along = vec2(cos(angle), sin(angle));
      vec2 from = p - (hash2(vec2(n, 9.1)) - 0.5) * vec2(2.3, 3.2);
      float travel = dot(from, along);
      float off = abs(dot(from, vec2(-along.y, along.x)) + sin(travel * 3.0 + n) * 0.012);
      float reachLine = 0.25 + seed.y * 0.7;
      float line = smoothstep(0.0055, 0.001, off) * smoothstep(reachLine, reachLine * 0.5, abs(travel));
      scratches = max(scratches, line * smoothstep(0.0, 0.12, uWear - 0.16 - n * 0.055));
    }

    float wander = (valueNoise(p * 6.0) - 0.5) * 0.07;
    float fold = abs(dot(p - vec2(0.42, 0.86), normalize(vec2(0.58, 0.81))) + wander);
    float crease = smoothstep(0.62, 0.8, uWear) * smoothstep(0.028, 0.004, fold) * (0.35 + rough);
    float second = abs(dot(p - vec2(0.9, 1.1), normalize(vec2(-0.86, 0.5))) + wander);
    crease = max(crease, smoothstep(0.85, 1.0, uWear) * smoothstep(0.04, 0.006, second) * (0.3 + rough));
    return clamp(max(max(chipped, scratches * 0.7), crease), 0.0, 1.0);
  }
`;

const fragmentBody = /* glsl */ `
  float bare = uWear > 0.0 ? wornAway(vCardPoint.xy) : 0.0;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.83, 0.77), bare);
  roughnessFactor = mix(roughnessFactor, 0.95, max(bare, uWear * 0.45));

  vec2 tilt = normalize(vCardEye - vCardPoint).xy;
  float mask = mix(0.3, texture2D(uFoilMask, vMapUv).a, uHasMask) * uFoil * (1.0 - bare) * (1.0 - uWear * 0.45);
  vec3 shine = uFinish == 0
    ? cosmosFoil(vCardPoint.xy, tilt)
    : uFinish == 1 ? etchedFoil(vCardPoint.xy, tilt) : prismFoil(vCardPoint.xy, tilt);

  // Part of the print is self-lit so the artwork stays vivid at every angle.
  totalEmissiveRadiance += diffuseColor.rgb * 0.62;
  totalEmissiveRadiance += (diffuseColor.rgb * 0.85 + 0.16) * shine * mask;
  diffuseColor.rgb *= 0.36;
`;

export interface FoilOptions {
  map: Texture;
  mask?: Texture;
  finish: Finish;
}

export type FoilMaterial = MeshPhysicalMaterial & {
  foil: { uFoil: { value: number }; uWear: { value: number } };
};

/** Glossy card stock whose foil changes colour with the viewing angle. */
export function createFoilMaterial({ map, mask, finish }: FoilOptions): FoilMaterial {
  const material = new MeshPhysicalMaterial({
    map,
    roughness: 0.6,
    specularIntensity: 0.35,
    clearcoat: 0.75,
    clearcoatRoughness: 0.24,
  });
  const uniforms = {
    uFoilMask: { value: mask ?? map },
    uHasMask: { value: mask ? 1 : 0 },
    uFinish: { value: finishes[finish] },
    uFoil: { value: finish === "none" ? 0 : 1 },
    uWear: { value: 0 },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${vertexHead}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${vertexBody}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${fragmentHead}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${fragmentBody}`);
  };
  material.customProgramCacheKey = () => "card-foil";
  return Object.assign(material, { foil: uniforms });
}
