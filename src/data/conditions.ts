import type { Condition } from "./cards.ts";

export interface ConditionGrade {
  label: string;
  short: string;
  detail: string;
  /** How worn the 3D example looks, from 0 to 1. */
  wear: number;
}

export const conditions: Record<Condition, ConditionGrade> = {
  NM: {
    label: "Near Mint",
    short: "Looks unplayed",
    detail: "Looks like it went from the pack to a sleeve. You may find a faint mark if you hunt for it under a lamp.",
    wear: 0.08,
  },
  LP: {
    label: "Lightly Played",
    short: "Small signs of handling",
    detail: "A little white on the corners or a few light scratches in the foil. In a binder it still looks sharp.",
    wear: 0.4,
  },
  MP: {
    label: "Moderately Played",
    short: "Wear you notice at a glance",
    detail: "White along the edges and scratches you can see without tilting the card. Nothing bent or torn.",
    wear: 0.6,
  },
  HP: {
    label: "Heavily Played",
    short: "Worn all over",
    detail: "Plenty of whitening, dull foil and possibly a crease. Fine in a sleeve for play, and the cheapest way to own a classic.",
    wear: 0.82,
  },
  DMG: {
    label: "Damaged",
    short: "Creased, bent or marked",
    detail: "Deep creases, peeling or ink. Good for filling a gap in a set when condition does not matter to you.",
    wear: 1,
  },
};

export const conditionOrder = Object.keys(conditions) as Condition[];
