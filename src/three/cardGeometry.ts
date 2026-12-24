import { BufferGeometry, Float32BufferAttribute, Shape, ShapeGeometry } from "three";

/** A 63 by 88 mm card. The thickness is doubled so the edge stays visible on screen. */
export const CARD = { width: 2.52, height: 3.52, radius: 0.12, depth: 0.028 };

function outline() {
  const { width, height, radius } = CARD;
  const right = width / 2 - radius;
  const top = height / 2 - radius;
  const quarter = Math.PI / 2;
  const shape = new Shape();
  shape.moveTo(-right, -height / 2);
  shape.lineTo(right, -height / 2);
  shape.absarc(right, -top, radius, -quarter, 0, false);
  shape.lineTo(width / 2, top);
  shape.absarc(right, top, radius, 0, quarter, false);
  shape.lineTo(-right, height / 2);
  shape.absarc(-right, top, radius, quarter, Math.PI, false);
  shape.lineTo(-width / 2, -top);
  shape.absarc(-right, -top, radius, Math.PI, Math.PI + quarter, false);
  return shape;
}

function createFace(side: "front" | "back") {
  const geometry = new ShapeGeometry(outline(), 10);
  const position = geometry.attributes.position;
  const uv: number[] = [];
  for (let i = 0; i < position.count; i++) {
    uv.push(position.getX(i) / CARD.width + 0.5, position.getY(i) / CARD.height + 0.5);
  }
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.translate(0, 0, CARD.depth / 2);
  if (side === "back") geometry.rotateY(Math.PI);
  return geometry;
}

function createRim() {
  const points = outline().getPoints(10);
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const z = CARD.depth / 2;
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length];
    const length = a.distanceTo(b);
    if (length < 1e-6) return;
    const nx = (b.y - a.y) / length;
    const ny = -(b.x - a.x) / length;
    position.push(a.x, a.y, z, a.x, a.y, -z, b.x, b.y, -z, a.x, a.y, z, b.x, b.y, -z, b.x, b.y, z);
    uv.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1);
    for (let v = 0; v < 6; v++) normal.push(nx, ny, 0);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return geometry;
}

export const cardGeometry = {
  front: createFace("front"),
  back: createFace("back"),
  rim: createRim(),
};
