import {
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  type WebGLRenderer,
} from "three";
import { type EnergyType, energyTypes } from "../data/types.ts";

/**
 * Strip lights stand about 30 degrees either side of the camera, so a small turn of the card
 * sends a clean streak across its gloss.
 */
const lights: { size: [number, number]; at: [number, number, number]; power: number }[] = [
  { size: [0.5, 11], at: [-5.2, 1, 8.4], power: 13 },
  { size: [0.22, 11], at: [-6.3, 1, 7.6], power: 9 },
  { size: [0.7, 11], at: [5.8, 0.5, 8], power: 10 },
  { size: [8, 1.1], at: [0, 8, 5], power: 7 },
  { size: [5, 5], at: [-3, 5, -8], power: 3 },
];

/** Reflections for the card's gloss, coloured by the sky it stands under. */
export function createStudio(gl: WebGLRenderer, type: EnergyType) {
  const [top, middle, low] = energyTypes[type].sky.map((hex) => new Color(hex));
  const room = new Scene();
  const dome = new ShaderMaterial({
    side: BackSide,
    uniforms: { top: { value: top }, middle: { value: middle }, low: { value: low } },
    vertexShader: "varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform vec3 top;
      uniform vec3 middle;
      uniform vec3 low;
      varying vec3 vAt;
      void main() {
        float y = normalize(vAt).y;
        vec3 color = mix(low, middle, smoothstep(0.0, 0.35, y));
        color = mix(color, top, smoothstep(0.3, 0.9, y));
        color = mix(color, top * 0.6, smoothstep(0.0, -0.5, y));
        gl_FragColor = vec4(color * 0.6 + 0.06, 1.0);
      }
    `,
  });
  room.add(new Mesh(new SphereGeometry(20, 24, 16), dome));
  const box = new BoxGeometry(1, 1, 0.1);
  for (const { size, at, power } of lights) {
    const panel = new Mesh(box, new MeshBasicMaterial({ color: new Color(power, power, power) }));
    panel.scale.set(size[0], size[1], 1);
    panel.position.set(...at);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  const generator = new PMREMGenerator(gl);
  const target = generator.fromScene(room, 0.02);
  generator.dispose();
  room.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    object.material.dispose();
  });
  return target.texture;
}
