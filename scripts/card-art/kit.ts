import { createCanvas, Path2D, type SKRSContext2D } from "@napi-rs/canvas";

export const W = 1000;
export const H = 1397;

type Paint = string | ReturnType<SKRSContext2D["createLinearGradient"]>;
type Point = [number, number];

export function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const path = (d: string) => new Path2D(d);

export function circle(x: number, y: number, r: number) {
  const p = new Path2D();
  p.arc(x, y, r, 0, Math.PI * 2);
  return p;
}

export function polygon(points: Point[]) {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

/** A soft four-point sparkle. */
export function sparkle(x: number, y: number, r: number, waist = 0.12) {
  const p = new Path2D();
  p.moveTo(x, y - r);
  for (let i = 1; i <= 4; i++) {
    const mid = -Math.PI / 2 + (i - 0.5) * (Math.PI / 2);
    const end = -Math.PI / 2 + i * (Math.PI / 2);
    p.quadraticCurveTo(
      x + Math.cos(mid) * r * waist,
      y + Math.sin(mid) * r * waist,
      x + Math.cos(end) * r,
      y + Math.sin(end) * r,
    );
  }
  p.closePath();
  return p;
}

/** Alternating wedges fanning out from a point. */
export function rays(x: number, y: number, r: number, count: number, turn = 0) {
  const p = new Path2D();
  const step = (Math.PI * 2) / count;
  for (let i = 0; i < count; i += 2) {
    const a = turn + i * step;
    p.moveTo(x, y);
    p.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    p.lineTo(x + Math.cos(a + step) * r, y + Math.sin(a + step) * r);
    p.closePath();
  }
  return p;
}

/** A petal or leaf growing upwards from the origin. */
export function petal(length: number, width: number, shoulder = 0.7) {
  return path(
    `M0 0C${-width * 0.55} ${-length * 0.2} ${-width * 0.62} ${-length * shoulder} 0 ${-length}` +
      `C${width * 0.62} ${-length * shoulder} ${width * 0.55} ${-length * 0.2} 0 0Z`,
  );
}

/** A cloud with a flat base, built from overlapping puffs. */
export function cloud(x: number, y: number, width: number, height: number, seed: number) {
  const next = random(seed);
  const p = new Path2D();
  const puffs = 7;
  for (let i = 0; i < puffs; i++) {
    const t = i / (puffs - 1);
    const lift = Math.sin(t * Math.PI);
    const r = height * (0.24 + lift * 0.3 + next() * 0.1);
    const cx = x - width / 2 + r + t * (width - r * 2);
    p.moveTo(cx + r, y - r * 0.75);
    p.arc(cx, y - r * 0.75, r, 0, Math.PI * 2);
  }
  p.roundRect(x - width / 2, y - height * 0.32, width, height * 0.32, height * 0.16);
  return p;
}

/** Rolling ground made from two sine waves, filled down to the bottom edge. */
export function ground(y: number, amp: number, freq: number, phase: number) {
  const p = new Path2D();
  p.moveTo(-10, H + 10);
  for (let x = -10; x <= W + 10; x += 10) {
    const t = (x / W) * Math.PI * 2 * freq + phase;
    p.lineTo(x, y + Math.sin(t) * amp + Math.sin(t * 2.3 + 1) * amp * 0.35);
  }
  p.lineTo(W + 10, H + 10);
  p.closePath();
  return p;
}

/** Samples a smooth curve through the given points. */
export function spline(points: Point[], perSegment = 24): Point[] {
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))];
  const out: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < perSegment; s++) {
      const t = s / perSegment;
      const axis = (k: 0 | 1) =>
        0.5 *
        (2 * p1[k] +
          (p2[k] - p0[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
          (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
      out.push([axis(0), axis(1)]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** Outlines a curve with a width that changes along its length (t runs from 0 to 1). */
export function ribbon(line: Point[], width: (t: number) => number) {
  const left: Point[] = [];
  const right: Point[] = [];
  line.forEach(([x, y], i) => {
    const [ax, ay] = line[Math.max(0, i - 1)];
    const [bx, by] = line[Math.min(line.length - 1, i + 1)];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const half = width(i / (line.length - 1)) / 2;
    const nx = (-(by - ay) / len) * half;
    const ny = ((bx - ax) / len) * half;
    left.push([x + nx, y + ny]);
    right.push([x - nx, y - ny]);
  });
  return polygon([...left, ...right.reverse()]);
}

/**
 * Paints two layers at once: the printed artwork, and a map of where the foil shows through.
 * Every shape takes a foil level from 0 (matte ink) to 1 (bare foil), so shapes that cover the
 * art also cover the foil underneath.
 */
export class Painter {
  readonly art = createCanvas(W, H);
  readonly foil = createCanvas(W, H);
  readonly a = this.art.getContext("2d");
  readonly f = this.foil.getContext("2d");

  constructor() {
    this.f.fillStyle = "#000";
    this.f.fillRect(0, 0, W, H);
    for (const ctx of [this.a, this.f]) {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    }
  }

  private level(value: number) {
    const v = Math.round(Math.max(0, Math.min(1, value)) * 255);
    return `rgb(${v},${v},${v})`;
  }

  linear(x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
    const g = this.a.createLinearGradient(x0, y0, x1, y1);
    for (const [at, color] of stops) g.addColorStop(at, color);
    return g;
  }

  radial(x: number, y: number, r: number, stops: [number, string][], fx = x, fy = y) {
    const g = this.a.createRadialGradient(fx, fy, 0, x, y, r);
    for (const [at, color] of stops) g.addColorStop(at, color);
    return g as unknown as ReturnType<SKRSContext2D["createLinearGradient"]>;
  }

  backdrop(paint: Paint, foil: number) {
    const p = new Path2D();
    p.rect(-10, -10, W + 20, H + 20);
    this.fill(p, paint, foil);
  }

  fill(p: Path2D, paint: Paint, foil = 0, alpha = 1) {
    this.a.globalAlpha = alpha;
    this.a.fillStyle = paint;
    this.a.fill(p);
    this.f.globalAlpha = alpha;
    this.f.fillStyle = this.level(foil);
    this.f.fill(p);
    this.a.globalAlpha = this.f.globalAlpha = 1;
  }

  /** Shades the artwork only, leaving the foil underneath as it was. */
  shade(p: Path2D, paint: Paint) {
    this.a.fillStyle = paint;
    this.a.fill(p);
  }

  stroke(p: Path2D, paint: Paint, width: number, foil = 0, alpha = 1) {
    this.a.globalAlpha = alpha;
    this.a.strokeStyle = paint;
    this.a.lineWidth = width;
    this.a.stroke(p);
    this.f.globalAlpha = alpha;
    this.f.strokeStyle = this.level(foil);
    this.f.lineWidth = width;
    this.f.stroke(p);
    this.a.globalAlpha = this.f.globalAlpha = 1;
  }

  /** Runs `draw` with both layers moved, turned, scaled or clipped by `setup`. */
  group(setup: (ctx: SKRSContext2D) => void, draw: () => void) {
    for (const ctx of [this.a, this.f]) {
      ctx.save();
      setup(ctx);
    }
    draw();
    for (const ctx of [this.a, this.f]) ctx.restore();
  }

  clip(p: Path2D, draw: () => void) {
    this.group((ctx) => ctx.clip(p), draw);
  }

  /** Print-style dot shading. `size` returns how full each dot is, from 0 to 1. */
  halftone(color: string, size: (x: number, y: number) => number, spacing = 15, foil?: number) {
    const p = new Path2D();
    const angle = 0.42;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const reach = Math.ceil(Math.hypot(W, H) / spacing);
    for (let i = -reach; i <= reach; i++) {
      for (let j = -reach; j <= reach; j++) {
        const x = (i * cos - j * sin) * spacing + W / 2;
        const y = (i * sin + j * cos) * spacing + H / 2;
        if (x < -spacing || y < -spacing || x > W + spacing || y > H + spacing) continue;
        const r = Math.max(0, Math.min(1, size(x, y))) * spacing * 0.68;
        if (r < 0.7) continue;
        p.moveTo(x + r, y);
        p.arc(x, y, r, 0, Math.PI * 2);
      }
    }
    if (foil === undefined) {
      this.a.fillStyle = color;
      this.a.fill(p);
    } else {
      this.fill(p, color, foil);
    }
  }

  /** Paper grain, so flat colour reads as ink on card instead of a screen fill. */
  grain(amount: number, seed: number) {
    const next = random(seed);
    const image = this.a.getImageData(0, 0, W, H);
    for (let i = 0; i < image.data.length; i += 4) {
      const n = (next() + next() - 1) * amount;
      image.data[i] += n;
      image.data[i + 1] += n;
      image.data[i + 2] += n;
    }
    this.a.putImageData(image, 0, 0);
  }
}
