import {
  type BufferGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { type EnergyType, energyTypes } from "../data/types.ts";

/** Inflates a flat icon into a chunky shape with rounded edges. */
function puffIcon(type: EnergyType) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${energyTypes[type].icon}"/></svg>`;
  const shapes = new SVGLoader().parse(svg).paths.flatMap((path) => path.toShapes());
  const geometry = new ExtrudeGeometry(shapes, {
    depth: 12,
    bevelEnabled: true,
    bevelThickness: 9,
    bevelSize: 6,
    bevelOffset: -4,
    bevelSegments: 6,
    curveSegments: 18,
  });
  geometry.center();
  geometry.rotateX(Math.PI);
  geometry.scale(0.01, 0.01, 0.01);
  return geometry;
}

function droplet() {
  const profile = Array.from({ length: 41 }, (_, i) => {
    const t = (1 - i / 40) * Math.PI;
    return new Vector2(Math.max(0, 0.5 * Math.sin(t) * Math.sin(t / 2) ** 1.5), 0.55 * Math.cos(t));
  });
  return new LatheGeometry(profile, 40);
}

const orbit = () => mergeGeometries([new TorusGeometry(0.4, 0.085, 20, 56), new SphereGeometry(0.19, 32, 24)]);

/** Types whose icon looks better as a true solid than as a puffed-up outline. */
const solids: Partial<Record<EnergyType, () => BufferGeometry>> = {
  water: droplet,
  psychic: orbit,
  dragon: () => new OctahedronGeometry(0.5, 0).scale(0.8, 1.05, 0.62),
  fighting: () => new IcosahedronGeometry(0.46, 0).scale(1, 0.86, 0.92),
};

const cache: Partial<Record<EnergyType, BufferGeometry>> = {};

/** The 3D shape for a type, about one unit tall. */
export function toyGeometry(type: EnergyType) {
  return (cache[type] ??= (solids[type] ?? (() => puffIcon(type)))());
}
