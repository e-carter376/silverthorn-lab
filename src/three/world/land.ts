import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from "three";
import { CAMERA_Z } from "./atmosphere.ts";

interface LandOptions {
  height: (x: number, z: number) => number;
  near?: number;
  far?: number;
  columns?: number;
  rows?: number;
  /** Half the width for each unit of distance. The default covers an ultrawide screen. */
  spread?: number;
}

/**
 * Ground that widens with distance to match what the camera sees. Rows sit closer together near
 * the camera, where each one covers more of the screen.
 */
export function createLand({ height, near = 5, far = -46, columns = 150, rows = 110, spread = 0.6 }: LandOptions) {
  const position = new Float32Array((columns + 1) * (rows + 1) * 3);
  const uv = new Float32Array((columns + 1) * (rows + 1) * 2);
  let at = 0;
  let uvAt = 0;
  for (let row = 0; row <= rows; row++) {
    const z = near + (far - near) * (row / rows) ** 1.45;
    const half = Math.max(CAMERA_Z - z, 6) * spread + 2;
    for (let column = 0; column <= columns; column++) {
      const x = ((column / columns) * 2 - 1) * half;
      position[at++] = x;
      position[at++] = height(x, z);
      position[at++] = z;
      uv[uvAt++] = x;
      uv[uvAt++] = z;
    }
  }
  const index = new Uint32Array(columns * rows * 6);
  let i = 0;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const a = row * (columns + 1) + column;
      const b = a + columns + 1;
      index[i++] = a;
      index[i++] = a + 1;
      index[i++] = b;
      index[i++] = b;
      index[i++] = a + 1;
      index[i++] = b + 1;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.computeVertexNormals();
  return geometry;
}
