import { describe, expect, it } from "vitest";
import { createSpin } from "./spin.ts";

const settle = (spin: ReturnType<typeof createSpin>) => {
  for (let i = 0; i < 300; i++) spin.step(1 / 60, false);
};

/** Drags to the right by `pixels` and waits before letting go, so the card is placed rather than thrown. */
const place = (spin: ReturnType<typeof createSpin>, pixels: number) => {
  spin.grab();
  spin.drag(pixels, 0, 0);
  spin.release(1000);
  settle(spin);
};

describe("spin", () => {
  it("turns back to the front when it is let go", () => {
    const spin = createSpin();
    place(spin, 300);
    expect(Math.cos(spin.yaw)).toBeCloseTo(1, 3);
  });

  it("can rest on its back when both sides are allowed", () => {
    const spin = createSpin();
    spin.twoSided = true;
    place(spin, 300);
    expect(spin.side).toBe(1);
    expect(Math.cos(spin.yaw)).toBeCloseTo(-1, 3);
  });

  it("keeps turning when it is thrown", () => {
    const spin = createSpin();
    spin.grab();
    for (let i = 1; i <= 6; i++) spin.drag(40, 0, i * 16);
    spin.release(100);
    expect(spin.side).toBeGreaterThanOrEqual(2);
  });
});
