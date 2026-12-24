/** The ten energy types used on current Pokémon cards. */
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

/** A type decides the colour of the whole page, from the sky down to the last button. */
export interface TypeStyle {
  label: string;
  /** Top, middle and horizon of the landscape. */
  sky: readonly [string, string, string];
  /** The dark ground the landscape melts into, which the rest of the page sits on. */
  deep: string;
  /** Surfaces raised above the ground. */
  panel: string;
  /** Text on both of them. */
  paper: string;
  /** Buttons and highlights. Their text uses `deep`. */
  accent: string;
  /** The round type symbol and the shape inside it. */
  badge: string;
  mark: string;
  /** Symbol outline drawn in a 100 by 100 box. */
  icon: string;
}

export const energyTypes: Record<EnergyType, TypeStyle> = {
  fire: {
    label: "Fire",
    sky: ["#4a0a24", "#e0341b", "#ffb347"],
    deep: "#2a0710",
    panel: "#4a121b",
    paper: "#ffeeda",
    accent: "#ffc83a",
    badge: "#f04a22",
    mark: "#ffd23f",
    icon: "M50 3C57 24 85 38 85 64c0 19-15 33-35 33S15 83 15 64c0-13 7-23 15-31 2 11 7 16 13 17-4-16-2-34 7-47z",
  },
  water: {
    label: "Water",
    sky: ["#0b57b4", "#38a9ea", "#d9f8ff"],
    deep: "#04254a",
    panel: "#0b3d70",
    paper: "#e6f8ff",
    accent: "#7fe6ff",
    badge: "#1590dc",
    mark: "#d4f6ff",
    icon: "M50 3c13 25 35 41 35 62 0 19-15 32-35 32S15 84 15 65C15 44 37 28 50 3z",
  },
  grass: {
    label: "Grass",
    sky: ["#0c6a49", "#5fbf4e", "#f3ffab"],
    deep: "#07291a",
    panel: "#12442e",
    paper: "#f0ffe0",
    accent: "#d7f75b",
    badge: "#3faa4a",
    mark: "#e9fb6b",
    icon: "M8 92C-2 40 32 6 94 6c4 60-28 94-70 84l38-46-46 40z",
  },
  lightning: {
    label: "Lightning",
    sky: ["#2c2370", "#f0941f", "#ffe768"],
    deep: "#1d1845",
    panel: "#332b6e",
    paper: "#fff6d6",
    accent: "#ffd92e",
    badge: "#ffcc0a",
    mark: "#3a1d00",
    icon: "M62 2 16 56h28l-8 42 48-60H55z",
  },
  psychic: {
    label: "Psychic",
    sky: ["#35106f", "#b843c6", "#ffcbe9"],
    deep: "#260a45",
    panel: "#40186d",
    paper: "#ffe9fa",
    accent: "#ff9fe2",
    badge: "#e85bb0",
    mark: "#ffe0f3",
    icon: "M50 5a45 45 0 1 0 0 90 45 45 0 0 0 0-90zm0 17a28 28 0 1 1 0 56 28 28 0 0 1 0-56zm0 14a14 14 0 1 0 0 28 14 14 0 0 0 0-28z",
  },
  fighting: {
    label: "Fighting",
    sky: ["#4a1220", "#e2602c", "#ffd48a"],
    deep: "#2d100c",
    panel: "#4d2017",
    paper: "#fff0de",
    accent: "#ffb35e",
    badge: "#d2692f",
    mark: "#ffd9a3",
    icon: "m50 2 11 22 23-10-10 23 24 13-24 11 10 24-23-10-11 23-11-23-23 10 10-24L2 50l24-13-10-23 23 10z",
  },
  darkness: {
    label: "Darkness",
    sky: ["#060820", "#1b2470", "#7566d8"],
    deep: "#090c26",
    panel: "#1b214f",
    paper: "#e9ebff",
    accent: "#ffe07a",
    badge: "#1d2452",
    mark: "#ffd84d",
    icon: "M60 4a47 47 0 1 0 36 58A39 39 0 0 1 60 4z",
  },
  metal: {
    label: "Metal",
    sky: ["#16263a", "#6f95b2", "#eef9ff"],
    deep: "#111a24",
    panel: "#223242",
    paper: "#edf5fa",
    accent: "#cfe6f4",
    badge: "#8fa3b3",
    mark: "#f2f8fc",
    icon: "M27 8h46l24 42-24 42H27L3 50zm23 25a17 17 0 1 0 0 34 17 17 0 0 0 0-34z",
  },
  dragon: {
    label: "Dragon",
    sky: ["#03142a", "#0a6470", "#b8ffd0"],
    deep: "#04231f",
    panel: "#0d403a",
    paper: "#e6fff4",
    accent: "#ffe066",
    badge: "#0c9a78",
    mark: "#ffe14d",
    icon: "M50 2 92 34 50 98 8 34zm0 16L30 35h40z",
  },
  colorless: {
    label: "Colorless",
    sky: ["#2f62c4", "#8db9f2", "#fff1dc"],
    deep: "#1b2a4d",
    panel: "#2f4272",
    paper: "#f3f7ff",
    accent: "#ffd3ba",
    badge: "#7f93b4",
    mark: "#ffffff",
    icon: "M50 1c5 33 16 44 49 49-33 5-44 16-49 49-5-33-16-44-49-49 33-5 44-16 49-49z",
  },
};

export const typeOrder = Object.keys(energyTypes) as EnergyType[];
