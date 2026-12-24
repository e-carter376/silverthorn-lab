import { MeshPhysicalMaterial, type Texture } from "three";
import type { Finish } from "../data/cards.ts";
import { CARD } from "./cardGeometry.ts";

const finishes: Record<Finish, number> = { cosmos: 0, etched: 1, prism: 2, none: 0 };

const vertexHead = /* glsl */ `
  varying vec3 vCardEye;
  varying vec3 vCardPoint;
  varying vec3 vBow;
`;

// The camera is moved into the card's own space, so tilting the card is what moves the light.
const vertexBody = /* glsl */ `
  vCardEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  vCardPoint = position;
  // Cards are never quite flat. The slight bow lets reflections slide across instead of blinking.
  vBow = normalMatrix * vec3(position.x * 0.05, position.y * 0.036, 0.0);
`;

const fragmentHead = /* glsl */ `
  uniform sampler2D uFoilMask;
  uniform float uHasMask;
  uniform int uFinish;
  uniform float uFoil;
  uniform float uWear;
  uniform float uTime;
  varying vec3 vCardEye;
  varying vec3 vCardPoint;
  varying vec3 vBow;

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

  // Vintage foil: a galaxy of rings, discs and dots that each catch the light at their own angle.
  vec3 cosmosFoil(vec2 p, vec2 tilt) {
    float sweep = dot(p, vec2(0.16, 0.1)) + dot(tilt, vec2(1.5, 1.1));
    vec3 color = spectrum(sweep) * glint(sweep, 2.0) * 0.32;
    for (int layer = 0; layer < 4; layer++) {
      float n = float(layer);
      vec2 q = p * (1.7 + n * n * 1.35 + n) + n * 7.3;
      vec2 seed = hash2(floor(q) + n * 31.0);
      vec2 offset = fract(q) - 0.5 - (seed - 0.5) * 0.5;
      float radius = 0.07 + seed.y * seed.y * 0.2;
      float away = length(offset);
      float soft = fwidth(q.x) * 1.2 + 0.004;
      // Each disc is bright along one side, like a bubble, and some have a ring around them.
      float side = 0.3 + 0.7 * smoothstep(-1.0, 1.0, dot(offset / radius, vec2(0.6, 0.8)));
      float disc = (1.0 - smoothstep(radius - soft, radius + soft, away)) * side;
      float ring = (1.0 - smoothstep(soft, soft * 2.0 + 0.012, abs(away - radius * 1.5))) * step(0.6, seed.x);
      float phase = seed.x + dot(tilt, normalize(seed - 0.5)) * 2.4;
      color += spectrum(phase + seed.y + away) * (disc + ring * 0.8) * glint(phase, 5.0) * step(0.3, fract(seed.x * 7.0)) * (0.8 + n * 0.3);
    }
    return color;
  }

  // Modern textured foil: fine grooves that swirl, so the colour flows as the card turns.
  vec3 etchedFoil(vec2 p, vec2 tilt) {
    float angle = valueNoise(p * 0.8) * 6.28318;
    vec2 groove = vec2(cos(angle), sin(angle));
    float line = (dot(p, vec2(0.83, 0.55)) + valueNoise(p * 0.9) * 0.9 + valueNoise(p * 2.1 + 3.0) * 0.25) * 34.0;
    // Seen from afar the grooves are too fine to draw, and would clash with the printed dots.
    float ridges = mix(0.5 + 0.5 * cos(line), 0.5, smoothstep(0.22, 0.55, fwidth(line)));
    // Broad diagonal bands of colour, bent by the grooves, that run across the card as it tilts.
    float phase = dot(p, vec2(0.2, 0.3)) + valueNoise(p * 0.7 + 4.0) * 0.8 + dot(tilt, groove) * 1.3 + dot(tilt, vec2(1.5, 1.1));
    return spectrum(phase) * (0.35 + glint(phase * 0.5 + 0.2, 2.2)) * (0.5 + 0.6 * ridges);
  }

  // Facets of cracked ice, each tilted its own way.
  vec3 prismFoil(vec2 p, vec2 tilt) {
    vec2 q = mat2(1.0, 0.0, -0.57735, 1.1547) * p * 3.1;
    vec2 f = fract(q);
    vec2 seed = hash2(floor(q) + step(1.0, f.x + f.y) * 0.37 + 0.13);
    vec2 facing = normalize(seed - 0.5);
    float phase = seed.x + dot(tilt, facing) * 2.1 + dot(f - 0.5, facing) * 0.3;
    float edge = min(min(f.x, f.y), abs(1.0 - f.x - f.y));
    float seam = 1.0 - smoothstep(0.0, 0.03, edge);
    return spectrum(phase + seed.y * 0.6) * glint(phase, 2.6) * 0.72 + seam * 0.1;
  }

  // Points of glitter that light up one by one as the card moves.
  float glitter(vec2 p, vec2 tilt) {
    float light = 0.0;
    for (int layer = 0; layer < 2; layer++) {
      float n = float(layer);
      vec2 q = p * (15.0 + n * 11.0) + n * 5.7;
      vec2 id = floor(q);
      vec2 seed = hash2(id + n * 13.0);
      vec2 offset = fract(q) - 0.2 - seed * 0.6;
      float phase = seed.x * 7.0 + dot(tilt, vec2(9.0, 7.0) * (seed.yx + 0.4)) + uTime * 0.09;
      float lit = pow(0.5 + 0.5 * cos(6.28318 * phase), 26.0);
      float cross = max(0.0, 1.0 - (abs(offset.x) + abs(offset.y) + 9.0 * abs(offset.x * offset.y) * 6.0) * 4.6);
      light += cross * cross * lit * step(0.35, seed.y);
    }
    return light;
  }

  float edgeDistance(vec2 p) {
    vec2 q = abs(p) - (vec2(${(CARD.width / 2).toFixed(3)}, ${(CARD.height / 2).toFixed(3)}) - ${CARD.radius.toFixed(3)});
    return ${CARD.radius.toFixed(3)} - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0);
  }

  // Where handling has left its marks: bare card, scratches in the gloss, and the dark of creases and dirt.
  vec3 wornAway(vec2 p) {
    float edge = edgeDistance(p);
    vec2 fromCorner = vec2(${(CARD.width / 2).toFixed(3)}, ${(CARD.height / 2).toFixed(3)}) - abs(p);
    float corner = 1.0 - smoothstep(0.0, 0.42, length(fromCorner));
    // Whitening comes in small chips, with untouched stretches of edge in between.
    float rough = valueNoise(p * 38.0) * 0.5 + valueNoise(p * 120.0) * 0.5;
    float patches = smoothstep(0.2, 0.75, valueNoise(p * 4.3 + 11.0) + corner * 0.5 + (uWear - 0.6) * 0.6);
    float reach = uWear * uWear * (0.032 + 0.1 * corner) * patches;
    float chipped = smoothstep(0.0, 0.012, reach * (0.15 + rough * 1.5) - edge);

    float scratches = 0.0;
    for (int i = 0; i < 18; i++) {
      float n = float(i);
      vec2 seed = hash2(vec2(n, 3.7));
      float angle = 0.5 + (seed.x - 0.5) * 2.6;
      vec2 along = vec2(cos(angle), sin(angle));
      vec2 from = p - (hash2(vec2(n, 9.1)) - 0.5) * vec2(2.3, 3.2);
      float travel = dot(from, along);
      float off = abs(dot(from, vec2(-along.y, along.x)) + travel * travel * (seed.y - 0.5) * 0.5);
      float reachLine = 0.12 + seed.y * seed.y * 0.75;
      float line = (1.0 - smoothstep(0.0008, 0.0034, off)) * (1.0 - smoothstep(reachLine * 0.4, reachLine, abs(travel)));
      // Dust breaks the line up along the way.
      line *= smoothstep(0.2, 0.6, valueNoise(vec2(travel * 26.0, n * 5.0)));
      scratches += line * (0.25 + 0.75 * seed.x) * smoothstep(0.0, 0.12, uWear - 0.2 - n * 0.036);
    }

    // A fold is almost straight. It catches light along one side, and the other side falls into shade.
    float wander = (valueNoise(p * 2.0) - 0.5) * 0.05 + (valueNoise(p * 17.0) - 0.5) * 0.012;
    float broken = 0.35 + 0.65 * smoothstep(0.25, 0.7, valueNoise(p * 8.0 + 3.0));
    float first = dot(p - vec2(0.42, 0.86), normalize(vec2(0.58, 0.81))) + wander;
    float second = dot(p - vec2(0.9, 1.1), normalize(vec2(-0.86, 0.5))) + wander;
    vec2 bent = vec2(smoothstep(0.66, 0.84, uWear), smoothstep(0.85, 1.0, uWear)) * broken;
    float crease = max(bent.x * (1.0 - smoothstep(0.002, 0.013, abs(first))), bent.y * (1.0 - smoothstep(0.003, 0.018, abs(second))));
    float shade = max(
      bent.x * smoothstep(-0.045, -0.008, first) * (1.0 - smoothstep(-0.008, 0.0, first)),
      bent.y * smoothstep(-0.05, -0.01, second) * (1.0 - smoothstep(-0.01, 0.0, second))
    );
    // Dirt settles where the card is held.
    float dirt = smoothstep(0.45, 1.0, uWear) * (1.0 - smoothstep(0.0, 0.05 + 0.22 * rough, edge)) * 0.55;
    return vec3(clamp(max(chipped, crease * 0.8), 0.0, 1.0), min(scratches, 1.0), max(shade * 0.75, dirt));
  }
`;

const fragmentBody = /* glsl */ `
  vec3 worn = uWear > 0.0 ? wornAway(vCardPoint.xy) : vec3(0.0);
  float bare = worn.x;
  float bright = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), worn.y * 0.42 * (1.0 - bright * 0.6));
  diffuseColor.rgb *= 1.0 - worn.z * vec3(0.5, 0.56, 0.64);
  // Bare card is lighter than a dark print, and grubbier than a white border.
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.86, 0.83, 0.77), vec3(0.5, 0.44, 0.36), smoothstep(0.55, 0.9, bright)), bare);
  roughnessFactor = mix(roughnessFactor, 0.95, max(bare, uWear * 0.45));

  vec2 tilt = normalize(vCardEye - vCardPoint).xy;
  float mask = mix(0.3, texture2D(uFoilMask, vMapUv).a, uHasMask) * uFoil * (1.0 - bare) * (1.0 - uWear * 0.45);
  vec3 shine = uFinish == 0
    ? cosmosFoil(vCardPoint.xy, tilt)
    : uFinish == 1 ? etchedFoil(vCardPoint.xy, tilt) : prismFoil(vCardPoint.xy, tilt);

  // A band of light that keeps crossing the foil, even when nobody touches the card.
  float sweep = dot(vCardPoint.xy, vec2(0.23, 0.12)) + dot(tilt, vec2(1.7, 1.2)) + uTime * 0.045;
  float band = pow(0.5 + 0.5 * cos(6.28318 * sweep), 9.0);
  vec3 print = diffuseColor.rgb;
  // Dark ink shows the bare colour of the foil. Bright ink tints it, so the artwork stays saturated.
  float light = dot(print, vec3(0.3, 0.59, 0.11));
  vec3 glow = (print * 0.95 + 0.27 * (1.0 - 0.7 * light)) * shine * (0.5 + band * 1.2);
  glow += spectrum(sweep * 1.4 + vCardPoint.y * 0.16) * band * (0.16 + print * 0.4);
  glow += (0.45 + 0.55 * spectrum(sweep * 2.0)) * glitter(vCardPoint.xy, tilt) * 1.7;

  // Part of the print is self-lit so the artwork stays vivid at every angle.
  totalEmissiveRadiance += print * 0.8 + glow * mask;
  diffuseColor.rgb *= 0.22;
`;

export interface FoilOptions {
  map: Texture;
  mask?: Texture;
  finish: Finish;
}

export type FoilMaterial = MeshPhysicalMaterial & {
  foil: { uFoil: { value: number }; uWear: { value: number }; uTime: { value: number } };
};

/** Glossy card stock whose foil changes colour with the viewing angle. */
export function createFoilMaterial({ map, mask, finish }: FoilOptions): FoilMaterial {
  const material = new MeshPhysicalMaterial({
    map,
    roughness: 0.62,
    specularIntensity: 0.25,
    clearcoat: 0.6,
    clearcoatRoughness: 0.13,
  });
  const uniforms = {
    uFoilMask: { value: mask ?? map },
    uHasMask: { value: mask ? 1 : 0 },
    uFinish: { value: finishes[finish] },
    uFoil: { value: finish === "none" ? 0 : 1 },
    uWear: { value: 0 },
    uTime: { value: 0 },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${vertexHead}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${vertexBody}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${fragmentHead}`)
      // Reads a slightly larger copy of the picture than usual, which keeps small print crisp.
      .replace("#include <map_fragment>", "diffuseColor *= texture2D(map, vMapUv, -0.7);")
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(normal + vBow * faceDirection);")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${fragmentBody}`);
  };
  material.customProgramCacheKey = () => "card-foil";
  return Object.assign(material, { foil: uniforms });
}
