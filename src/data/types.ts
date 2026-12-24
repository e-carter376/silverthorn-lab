/**
 * The ten energy types used on current Pokémon cards.
 *
 * A type decides the colour of the whole page: `flood` fills the background, `title` is the
 * oversized name on top of it, `ink` is body text, and `toy` colours the 3D shapes.
 */
export type EnergyType =
  | "fire"
  | "water"
  | "grass"
  | "lightning"
  | "psychic"
  | "fighting"
  | "darkness"
  | "metal"
  | "dragon"
  | "colorless";

export interface TypeStyle {
  label: string;
  flood: string;
  title: string;
  ink: string;
  /** Text on top of an ink-coloured button. */
  onInk: string;
  toy: string;
  toyAccent: string;
  /** Icon outline drawn in a 100 by 100 box. */
  icon: string;
}

export const energyTypes: Record<EnergyType, TypeStyle> = {
  fire: {
    label: "Fire",
    flood: "#f04a22",
    title: "#ffd23f",
    ink: "#3d0905",
    onInk: "#ffd23f",
    toy: "#ffae1a",
    toyAccent: "#fff0b8",
    icon: "M50 3C57 24 85 38 85 64c0 19-15 33-35 33S15 83 15 64c0-13 7-23 15-31 2 11 7 16 13 17-4-16-2-34 7-47z",
  },
  water: {
    label: "Water",
    flood: "#1590dc",
    title: "#d4f6ff",
    ink: "#031f3d",
    onInk: "#d4f6ff",
    toy: "#7fe0ff",
    toyAccent: "#ffffff",
    icon: "M50 3c13 25 35 41 35 62 0 19-15 32-35 32S15 84 15 65C15 44 37 28 50 3z",
  },
  grass: {
    label: "Grass",
    flood: "#3faa4a",
    title: "#e9fb6b",
    ink: "#062611",
    onInk: "#e9fb6b",
    toy: "#b7ec4f",
    toyAccent: "#ff8a97",
    icon: "M8 92C-2 40 32 6 94 6c4 60-28 94-70 84l38-46-46 40z",
  },
  lightning: {
    label: "Lightning",
    flood: "#ffcc0a",
    title: "#ffffff",
    ink: "#3a1d00",
    onInk: "#ffe27a",
    toy: "#ff8a00",
    toyAccent: "#ffffff",
    icon: "M62 2 16 56h28l-8 42 48-60H55z",
  },
  psychic: {
    label: "Psychic",
    flood: "#e85bb0",
    title: "#ffe0f3",
    ink: "#36052f",
    onInk: "#ffe0f3",
    toy: "#8d4be0",
    toyAccent: "#ffd1ee",
    icon: "M50 5a45 45 0 1 0 0 90 45 45 0 0 0 0-90zm0 17a28 28 0 1 1 0 56 28 28 0 0 1 0-56zm0 14a14 14 0 1 0 0 28 14 14 0 0 0 0-28z",
  },
  fighting: {
    label: "Fighting",
    flood: "#d2692f",
    title: "#ffd9a3",
    ink: "#2f0f02",
    onInk: "#ffd9a3",
    toy: "#8d4426",
    toyAccent: "#ffbe6b",
    icon: "m50 2 11 22 23-10-10 23 24 13-24 11 10 24-23-10-11 23-11-23-23 10 10-24L2 50l24-13-10-23 23 10z",
  },
  darkness: {
    label: "Darkness",
    flood: "#1d2452",
    title: "#ffd84d",
    ink: "#e6e9ff",
    onInk: "#1d2452",
    toy: "#5660c9",
    toyAccent: "#ffd84d",
    icon: "M60 4a47 47 0 1 0 36 58A39 39 0 0 1 60 4z",
  },
  metal: {
    label: "Metal",
    flood: "#8fa3b3",
    title: "#f2f8fc",
    ink: "#101b24",
    onInk: "#f2f8fc",
    toy: "#dfe9f0",
    toyAccent: "#4f6b80",
    icon: "M27 8h46l24 42-24 42H27L3 50zm23 25a17 17 0 1 0 0 34 17 17 0 0 0 0-34z",
  },
  dragon: {
    label: "Dragon",
    flood: "#0c9a78",
    title: "#ffe14d",
    ink: "#02261d",
    onInk: "#ffe14d",
    toy: "#ffd23f",
    toyAccent: "#ef4b36",
    icon: "M50 2 92 34 50 98 8 34zm0 16L30 35h40z",
  },
  colorless: {
    label: "Colorless",
    flood: "#c9d3de",
    title: "#ffffff",
    ink: "#111b2b",
    onInk: "#ffffff",
    toy: "#ffffff",
    toyAccent: "#4a6fb5",
    icon: "M50 1c5 33 16 44 49 49-33 5-44 16-49 49-5-33-16-44-49-49 33-5 44-16 49-49z",
  },
};

export const typeOrder = Object.keys(energyTypes) as EnergyType[];
