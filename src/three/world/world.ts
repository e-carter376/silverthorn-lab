import type { Group } from "three";
import type { Atmosphere } from "./atmosphere.ts";
import type { TitleOptions } from "./title.ts";

export interface World {
  group: Group;
  atmosphere: Atmosphere;
  /** How the name of the card looks in this landscape. */
  title: TitleOptions;
  /** Moves anything the shaders cannot move on their own. Time is in seconds. */
  update?: (time: number, delta: number) => void;
  /** Brings landmarks towards the middle on narrow screens. Aspect is width over height. */
  arrange?: (aspect: number) => void;
}

/** How far out landmarks stand: 1 on a wide desktop, less on a phone. */
export const spreadFor = (aspect: number, least = 0.42) => Math.min(1.12, Math.max(least, aspect / 1.78));
