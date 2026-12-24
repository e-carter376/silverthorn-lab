const { PI } = Math;

/** Turns the card by hand. It keeps its momentum, then comes to rest flat. */
export function createSpin() {
  const spin = {
    yaw: 0,
    pitch: 0,
    held: false,
    /** Counts half turns from the front, so odd numbers show the back. */
    side: 0,
    /** Lets the card rest on its back as well as its front. */
    twoSided: false,
  };
  let speed = 0;
  let lastMove = 0;

  const settle = (yaw: number) => {
    const step = spin.twoSided ? PI : PI * 2;
    spin.side = Math.round((Math.round(yaw / step) * step) / PI);
  };

  return Object.assign(spin, {
    grab() {
      spin.held = true;
      speed = 0;
    },
    drag(dx: number, dy: number, now: number) {
      const turn = dx * 0.0095;
      spin.yaw += turn;
      spin.pitch = Math.max(-0.9, Math.min(0.9, spin.pitch + dy * 0.006));
      const elapsed = Math.max((now - lastMove) / 1000, 1 / 120);
      speed = speed * 0.6 + (turn / elapsed) * 0.4;
      lastMove = now;
    },
    release(now: number) {
      spin.held = false;
      // A pause before letting go means the card was placed, not thrown.
      if (now - lastMove > 90) speed = 0;
      speed = Math.max(-14, Math.min(14, speed));
      settle(spin.yaw + speed * 0.42);
    },
    /** Turns the card over by a number of half turns. */
    turn(halfTurns: number) {
      const step = spin.twoSided ? 1 : 2;
      spin.side += halfTurns * step;
    },
    reset() {
      spin.yaw -= spin.side * PI;
      spin.side = 0;
      spin.held = false;
      speed = 0;
    },
    /** Moves on by `delta` seconds, or straight to the end when `still`. */
    step(delta: number, still: boolean) {
      if (spin.held) return;
      const rest = spin.side * PI;
      if (still) {
        spin.yaw = rest;
        spin.pitch = 0;
        return;
      }
      const steps = Math.ceil(delta / 0.012);
      const dt = delta / steps;
      for (let i = 0; i < steps; i++) {
        speed += ((rest - spin.yaw) * 34 - speed * 8.6) * dt;
        spin.yaw += speed * dt;
      }
      spin.pitch *= Math.exp(-delta * 6);
    },
  });
}
