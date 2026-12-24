import type { CSSProperties } from "react";
import { type EnergyType, energyTypes } from "../data/types.ts";

/** Exposes a type's palette to CSS for everything inside the element. */
export function typeVars(type: EnergyType) {
  const { sky, deep, panel, paper, accent, badge, mark } = energyTypes[type];
  return {
    "--sky-top": sky[0],
    "--sky-mid": sky[1],
    "--sky-low": sky[2],
    "--deep": deep,
    "--panel": panel,
    "--paper": paper,
    "--accent": accent,
    "--badge": badge,
    "--mark": mark,
    "--view": `url(${landscape(type)})`,
    "--view-small": `url(${landscape(type, "small")})`,
  } as CSSProperties;
}

/** A still of the type's landscape. The small one is upright. */
export const landscape = (type: EnergyType, size?: "small") => `/worlds/${type}${size ? "-small" : ""}.webp`;
