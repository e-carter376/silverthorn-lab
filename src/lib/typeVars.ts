import type { CSSProperties } from "react";
import { type EnergyType, energyTypes } from "../data/types.ts";

/** Exposes a type's palette to CSS for everything inside the element. */
export function typeVars(type: EnergyType) {
  const { flood, title, ink, onInk } = energyTypes[type];
  return { "--flood": flood, "--title": title, "--ink": ink, "--on-ink": onInk } as CSSProperties;
}
