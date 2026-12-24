import { Color, type IUniform, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3, Vector4 } from "three";

/** Where the hero camera stands, and how far behind the card the sky hangs. */
export const CAMERA_Z = 11;
export const SKY_Z = -56;

/** World shaders write finished screen colours, so colours are passed to them as they are. */
export const paint = (hex: string) => new Color(hex).convertLinearToSRGB();

export interface SkyOptions {
  /** Top, middle and horizon. */
  sky: readonly [string, string, string];
  /** The colour the foreground melts into, shared with the page below. */
  deep: string;
  sun: {
    color: string;
    shade: string;
    /** Light spilling into the air around the disc. */
    glow: string;
    at: readonly [number, number];
    radius: number;
  };
  /** Number of sunbeams and how strongly they show. */
  rays?: readonly [number, number];
  stars?: number;
  /** Where the light comes from. Behind the scene by default, so ridges glow at the top. */
  light?: readonly [number, number, number];
  /** How quickly distance fades into the air. */
  haze?: number;
  /** Extra GLSL that can change `color`, with `p` measured from the middle of the sun. */
  detail?: string;
  detailHead?: string;
}

export type Atmosphere = ReturnType<typeof createAtmosphere>;

/** Values every material in one world shares, so a frame only has to update them once. */
export function createAtmosphere(options: SkyOptions) {
  const { sky, deep, sun, light = [0.12, 0.8, -0.42], haze = 1, rays = [0, 0], stars = 0 } = options;
  return {
    uTime: { value: 0 },
    uResolution: { value: new Vector2(1, 1) },
    uDot: { value: 6 },
    /** The bottom of the picture melts into the page. Up to the first height nothing is left of it, and from the second on all of it shows. */
    uMelt: { value: new Vector2(0.02, 0.2) },
    uSkyTop: { value: paint(sky[0]) },
    uSkyMid: { value: paint(sky[1]) },
    uSkyLow: { value: paint(sky[2]) },
    uDeep: { value: paint(deep) },
    uGlow: { value: paint(sun.glow) },
    uSunColor: { value: paint(sun.color) },
    uSunShade: { value: paint(sun.shade) },
    uSun: { value: new Vector3(sun.at[0], sun.at[1], sun.radius) },
    uRays: { value: new Vector2(...rays) },
    uStars: { value: stars },
    uLightDir: { value: new Vector3(...light).normalize() },
    uHaze: { value: haze },
    /** A flash that lights the whole sky, such as lightning: x, y, strength, unused. */
    uFlash: { value: new Vector4(0, 0, 0, 0) },
  } satisfies Record<string, IUniform>;
}

export const noiseGlsl = /* glsl */ `
  // Runs from 1 down to 0. smoothstep is only defined for rising edges.
  float fall(float low, float high, float x) {
    return 1.0 - smoothstep(low, high, x);
  }
  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    return fract(p * (p + p));
  }
  float hash21(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  vec2 hash22(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xx + q.yz) * q.zy);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  float fbm(vec2 p) {
    return noise(p) * 0.55 + noise(p * 2.03 + 17.0) * 0.29 + noise(p * 4.1 + 41.0) * 0.16;
  }
`;

export const airGlsl = /* glsl */ `
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uDot;
  uniform vec2 uMelt;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyLow;
  uniform vec3 uDeep;
  uniform vec3 uGlow;
  uniform vec3 uSun;
  uniform vec3 uLightDir;
  uniform float uHaze;
  uniform vec4 uFlash;

  // Printed dots that grow until they join up, like the shading on the cards.
  float halftone(float amount) {
    vec2 p = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy * (6.28318 / uDot);
    float threshold = 0.5 + 0.25 * (cos(p.x) + cos(p.y));
    float reach = mix(-0.13, 1.13, clamp(amount, 0.0, 1.0));
    return smoothstep(threshold - 0.13, threshold + 0.13, reach);
  }

  // The sky without its sun, at a point on the sky's own plane.
  vec3 airAt(vec2 at, float screenY) {
    vec3 color = mix(uSkyLow, uSkyMid, smoothstep(0.34, 0.64, screenY));
    color = mix(color, uSkyTop, smoothstep(0.56, 1.02, screenY));
    float away = max(length(at - uSun.xy) - uSun.z, 0.0);
    return mix(color, uGlow, exp(-away * 0.16) * 0.62);
  }

  // The same sky as seen past a point in the scene, which is what distance fades into.
  vec3 airBehind(vec3 world) {
    vec3 ray = world - cameraPosition;
    vec2 at = cameraPosition.xy + ray.xy * ((${SKY_Z.toFixed(1)} - cameraPosition.z) / min(ray.z, -0.01));
    float y = gl_FragCoord.y / uResolution.y;
    // Low on the screen the air borrows from the sky above, which keeps the ground's colour rich.
    return mix(airAt(at, max(y, 0.36)), uSkyMid, fall(0.16, 0.44, y) * 0.55);
  }

  float hazeAt(float depth) {
    return 1.0 - exp(-pow(max(depth - 12.0, 0.0) * 0.036 * uHaze, 1.35));
  }

  // The bottom of the picture melts into the page.
  vec3 meltIntoPage(vec3 color) {
    float melt = fall(uMelt.x, uMelt.y, gl_FragCoord.y / uResolution.y);
    return mix(color, uDeep, melt);
  }
`;

const skyVertex = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export function createSky(atmosphere: Atmosphere, { detail = "", detailHead = "" }: SkyOptions) {
  const material = new ShaderMaterial({
    uniforms: atmosphere,
    vertexShader: skyVertex,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      uniform vec3 uSunColor;
      uniform vec3 uSunShade;
      uniform vec2 uRays;
      uniform float uStars;
      ${noiseGlsl}
      ${airGlsl}
      ${detailHead}

      float starField(vec2 at) {
        float light = 0.0;
        for (int i = 0; i < 2; i++) {
          float n = float(i);
          vec2 cell = at * (0.62 + n * 0.55) + n * 9.7;
          vec2 id = floor(cell);
          vec2 seed = hash22(id + n * 31.0);
          vec2 offset = fract(cell) - 0.2 - seed * 0.6;
          float size = 0.018 + 0.05 * pow(hash21(id + 5.0), 6.0);
          float twinkle = 0.65 + 0.35 * sin(uTime * (1.0 + seed.x * 2.5) + seed.y * 40.0);
          float core = fall(size * 0.35, size, length(offset));
          // The largest stars get four points, like the mark on the cards.
          float points = max(0.0, 1.0 - (abs(offset.x) + abs(offset.y) + 14.0 * abs(offset.x * offset.y) / (size * 4.0)) / (size * 5.0));
          light += (core + points * points * step(0.05, size) * 1.4) * twinkle * step(0.42, seed.x);
        }
        return light;
      }

      void main() {
        float screenY = gl_FragCoord.y / uResolution.y;
        vec2 p = vWorld.xy - uSun.xy;
        float d = length(p);
        vec3 color = airAt(vWorld.xy, screenY);

        float beam = sin(atan(p.y, p.x) * uRays.x + uTime * 0.05);
        float beams = smoothstep(-0.05, 0.05, beam) * uRays.y * exp(-max(d - uSun.z, 0.0) * 0.045);
        color = mix(color, mix(uSkyLow, uGlow, 0.5), beams);

        color = mix(color, uSkyTop, halftone(smoothstep(0.6, 1.12, screenY) * 0.62) * 0.3);
        color += starField(vWorld.xy) * uStars * smoothstep(0.34, 0.62, screenY);
        ${detail}

        float edge = fwidth(d) * 0.9;
        vec3 disc = mix(uSunColor, uSunShade, halftone(fall(-1.05, 0.55, p.y / uSun.z) * 0.72) * 0.85);
        color = mix(color, disc, fall(-edge, edge, d - uSun.z));

        color += uFlash.z * exp(-length(vWorld.xy - uFlash.xy) * 0.07) * vec3(0.85, 0.85, 1.0);
        color += (hash21(gl_FragCoord.xy) - 0.5) / 160.0;
        gl_FragColor = vec4(meltIntoPage(color), 1.0);
      }
    `,
    depthWrite: false,
    toneMapped: false,
  });
  const mesh = new Mesh(new PlaneGeometry(1, 1), material);
  mesh.position.z = SKY_Z;
  // Wide enough for an ultrawide screen with room for the camera to drift.
  mesh.scale.set(110, 46, 1);
  mesh.renderOrder = -10;
  return mesh;
}
