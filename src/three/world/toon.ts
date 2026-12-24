import { DoubleSide, FrontSide, type IUniform, ShaderMaterial, Vector2 } from "three";
import { type Atmosphere, airGlsl, noiseGlsl, paint } from "./atmosphere.ts";

export interface ToonOptions {
  light: string;
  mid: string;
  shade: string;
  /** Where `mid` and `light` begin, from facing away from the light (0) to facing it (1). */
  bands?: readonly [number, number];
  /** Width of the dotted edge between two tones. */
  softness?: number;
  rim?: string;
  rimAmount?: number;
  /** Scales how much distance fades this surface. */
  haze?: number;
  /** One flat tone per triangle. */
  flat?: boolean;
  doubleSided?: boolean;
  transparent?: boolean;
  /** GLSL shared by both shaders, and GLSL for the vertex shader alone. */
  head?: string;
  vertexHead?: string;
  /** GLSL that can move `p` and `n` before they are placed in the world. */
  vertex?: string;
  /** GLSL that can change `light`, `cLight`, `cMid`, `cShade`, `glow` and `alpha`. */
  surface?: string;
  uniforms?: Record<string, IUniform>;
}

/** Three printed tones with dotted edges, a lit rim and distance haze. Works with instancing. */
export function createToon(atmosphere: Atmosphere, options: ToonOptions) {
  const {
    light,
    mid,
    shade,
    bands = [0.36, 0.66],
    softness = 0.12,
    rim = light,
    rimAmount = 0,
    haze = 1,
    flat = false,
    doubleSided = false,
    transparent = false,
    head = "",
    vertexHead = "",
    vertex = "",
    surface = "",
    uniforms = {},
  } = options;

  return new ShaderMaterial({
    uniforms: {
      ...atmosphere,
      uLight: { value: paint(light) },
      uMid: { value: paint(mid) },
      uShade: { value: paint(shade) },
      uRim: { value: paint(rim) },
      uRimAmount: { value: rimAmount },
      uBands: { value: new Vector2(...bands) },
      uSoftness: { value: softness },
      uHazeScale: { value: haze },
      ...uniforms,
    },
    defines: flat ? { FLAT: 1 } : {},
    side: doubleSided ? DoubleSide : FrontSide,
    transparent,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vNormalW;
      varying vec3 vLocal;
      varying vec2 vUv;
      varying vec3 vTint;
      varying float vSeed;
      uniform float uTime;
      ${noiseGlsl}
      ${head}
      ${vertexHead}
      void main() {
        vec3 p = position;
        vec3 n = normal;
        vUv = uv;
        vLocal = position;
        vTint = vec3(1.0);
        vSeed = 0.0;
        #ifdef USE_INSTANCING
          vSeed = fract(instanceMatrix[3].x * 7.31 + instanceMatrix[3].z * 3.17);
        #endif
        #ifdef USE_INSTANCING_COLOR
          vTint = instanceColor;
        #endif
        ${vertex}
        vec4 world = vec4(p, 1.0);
        #ifdef USE_INSTANCING
          world = instanceMatrix * world;
          vec3 stretch = vec3(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz));
          n = mat3(instanceMatrix) * (n / stretch);
        #endif
        world = modelMatrix * world;
        vWorld = world.xyz;
        vNormalW = mat3(modelMatrix) * n;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vNormalW;
      varying vec3 vLocal;
      varying vec2 vUv;
      varying vec3 vTint;
      varying float vSeed;
      uniform vec3 uLight;
      uniform vec3 uMid;
      uniform vec3 uShade;
      uniform vec3 uRim;
      uniform float uRimAmount;
      uniform vec2 uBands;
      uniform float uSoftness;
      uniform float uHazeScale;
      ${noiseGlsl}
      ${airGlsl}
      ${head}
      void main() {
        #ifdef FLAT
          vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
        #else
          vec3 n = normalize(vNormalW) * (gl_FrontFacing ? 1.0 : -1.0);
        #endif
        vec3 toEye = cameraPosition - vWorld;
        float depth = length(toEye);
        vec3 eye = toEye / depth;
        float light = dot(n, uLightDir) * 0.5 + 0.5;
        vec3 cLight = uLight * vTint;
        vec3 cMid = uMid * vTint;
        vec3 cShade = uShade * vTint;
        vec3 glow = vec3(0.0);
        float alpha = 1.0;
        float veil = 1.0;
        ${surface}
        vec3 color = mix(cShade, cMid, halftone((light - uBands.x) / uSoftness + 0.5));
        color = mix(color, cLight, halftone((light - uBands.y) / uSoftness + 0.5));
        float rim = pow(1.0 - max(dot(n, eye), 0.0), 3.0) * smoothstep(0.25, 0.75, light);
        color = mix(color, uRim, rim * uRimAmount);
        color = mix(color, airBehind(vWorld), clamp(hazeAt(depth) * uHazeScale * veil, 0.0, 1.0));
        color += uFlash.z * 0.35 * smoothstep(0.35, 0.8, light);
        color = meltIntoPage(color + glow);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}
