import type { WebGLRenderer } from "three";

const SAMPLE = 40;
const FULL_SPEED = 1 / 50;
const SMOOTH = 1 / 28;
const UNUSABLE = 1 / 11;
const FINEST = 1.5;
const SHARPEST = 2;
const COARSEST = 0.75;

/**
 * Picks the resolution. Ordinary screens get more detail than they have pixels, which calms the
 * fine dots, as long as the device draws it at full speed. When the animation stops being smooth
 * the resolution goes down in steps.
 */
export function createPacing(gl: WebGLRenderer, onChange: () => void) {
  let scale = 1;
  let frames: number[] = [];
  const pixelRatio = () => Math.max(COARSEST, Math.min(Math.max(devicePixelRatio, FINEST), SHARPEST) * scale);

  return {
    pixelRatio,
    /** Takes the length of a frame. Returns "struggling" when even the lowest resolution is too slow. */
    sample(delta: number) {
      frames.push(delta);
      if (frames.length < SAMPLE) return "fine";
      // The middle one is typical, whatever the odd pause for loading does to the average.
      const typical = frames.sort((a, b) => a - b)[SAMPLE / 2];
      frames = [];
      if (typical <= (gl.getPixelRatio() > devicePixelRatio ? FULL_SPEED : SMOOTH)) return "fine";
      if (gl.getPixelRatio() <= COARSEST) return typical > UNUSABLE ? "struggling" : "fine";
      scale *= 0.78;
      onChange();
      return "fine";
    },
  };
}
