import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";

const sampleFrames = 45;
const slowestFrame = 1 / 38;

/** Lowers the canvas resolution in steps when a device cannot keep the animation smooth. */
export function AdaptiveResolution() {
  const setDpr = useThree((state) => state.setDpr);
  const sample = useRef({ frames: 0, time: 0 });

  useFrame(({ viewport }, delta) => {
    // A long gap means the tab was hidden or a texture was uploading, not a slow device.
    if (delta > 0.25) return;
    const current = sample.current;
    current.frames += 1;
    current.time += delta;
    if (current.frames < sampleFrames) return;
    if (current.time / current.frames > slowestFrame && viewport.dpr > 0.75) {
      setDpr(Math.max(0.75, viewport.dpr * 0.75));
    }
    sample.current = { frames: 0, time: 0 };
  });

  return null;
}
