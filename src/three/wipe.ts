import {
  AdditiveBlending,
  AlwaysStencilFunc,
  Color,
  EqualStencilFunc,
  type Material,
  Mesh,
  NotEqualStencilFunc,
  type Object3D,
  PlaneGeometry,
  ReplaceStencilOp,
  ShaderMaterial,
  Vector2,
} from "three";
import { paint } from "./world/atmosphere.ts";

const fullScreen = "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }";

/**
 * Lets one landscape spread over another in a growing circle of printed dots. The circle is
 * written to the stencil buffer, and each landscape is then drawn only inside or outside it.
 */
export function createWipe() {
  const uniforms = {
    uCentre: { value: new Vector2() },
    uRadius: { value: 0 },
    uFeather: { value: 1 },
    uCell: { value: 20 },
    uColor: { value: new Color() },
    uStrength: { value: 0 },
  };
  const plane = new PlaneGeometry(2, 2);
  const mask = new Mesh(
    plane,
    new ShaderMaterial({
      uniforms,
      vertexShader: fullScreen,
      fragmentShader: /* glsl */ `
        uniform vec2 uCentre;
        uniform float uRadius;
        uniform float uFeather;
        uniform float uCell;
        void main() {
          float d = length(gl_FragCoord.xy - uCentre);
          vec2 p = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy * (6.28318 / uCell);
          float dots = 0.5 + 0.25 * (cos(p.x) + cos(p.y));
          if ((uRadius - d) / uFeather < dots) discard;
          gl_FragColor = vec4(0.0);
        }
      `,
      colorWrite: false,
      depthTest: false,
      depthWrite: false,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: AlwaysStencilFunc,
      stencilZPass: ReplaceStencilOp,
    }),
  );
  mask.renderOrder = -1000;
  mask.frustumCulled = false;

  const flare = new Mesh(
    plane,
    new ShaderMaterial({
      uniforms,
      vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform vec2 uCentre;
        uniform float uRadius;
        uniform float uFeather;
        uniform float uStrength;
        uniform vec3 uColor;
        void main() {
          float d = (length(gl_FragCoord.xy - uCentre) - uRadius + uFeather * 0.5) / uFeather;
          // No alpha, so the page still shows through where nothing has been drawn yet.
          gl_FragColor = vec4(uColor * exp(-d * d * 3.0) * uStrength, 0.0);
        }
      `,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  flare.position.z = -1.4;
  flare.scale.set(40, 20, 1);
  flare.renderOrder = 8;
  mask.visible = flare.visible = false;

  return {
    objects: [mask, flare],
    set(centre: { x: number; y: number }, reach: number, progress: number, cell: number, color: string) {
      const feather = reach * 0.3;
      uniforms.uCentre.value.set(centre.x, centre.y);
      uniforms.uFeather.value = feather;
      uniforms.uRadius.value = progress * (reach + feather * 1.05);
      uniforms.uCell.value = cell;
      uniforms.uColor.value.copy(paint(color));
      uniforms.uStrength.value = Math.sin(Math.PI * Math.min(1, progress)) * 0.5;
      mask.visible = flare.visible = true;
    },
    hide() {
      mask.visible = flare.visible = false;
    },
  };
}

export type Region = "everywhere" | "inside" | "outside";

/** Chooses which side of the circle an object shows on. */
export function limitTo(root: Object3D, region: Region) {
  root.traverse((object) => {
    const { material } = object as Mesh<PlaneGeometry, Material>;
    if (!material) return;
    material.stencilWrite = region !== "everywhere";
    material.stencilRef = 1;
    material.stencilFunc = region === "inside" ? EqualStencilFunc : NotEqualStencilFunc;
  });
}
