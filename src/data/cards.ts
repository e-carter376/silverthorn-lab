import type { EnergyType } from "./types.ts";

/**
 * SAMPLE STOCK. Names, sets, numbers and rarities are real, but every price, condition and
 * quantity below is a placeholder. Replace them with your own listings before the shop opens.
 *
 * To show photos of the card you are selling, put them in public/cards and set `image` and
 * `backImage`, for example "/cards/my-photo.jpg". Crop them to the edges of the card.
 */

export type Condition = "NM" | "LP" | "MP" | "HP" | "DMG";

/** The pattern the foil makes when the card is tilted. Use "none" for cards without foil. */
export type Finish = "cosmos" | "etched" | "prism" | "none";

export interface Card {
  slug: string;
  name: string;
  /** The part after the name, such as "ex" or "VMAX". */
  suffix?: string;
  set: string;
  number: string;
  rarity: string;
  type: EnergyType;
  condition: Condition;
  /** Price in whole units of the currency set in shop.config.ts. */
  price: number;
  stock: number;
  finish: Finish;
  /** Dealt into the hand at the top of the page. About seven fit. */
  featured?: boolean;
  /** Photo of the front. Without one, the page shows the placeholder art at /cards/<slug>.webp. */
  image?: string;
  /** Photo of the back. Without one, the 3D card shows the shop's own back design. */
  backImage?: string;
}

export const cards: Card[] = [
  {
    slug: "charizard-ex-151",
    name: "Charizard",
    suffix: "ex",
    set: "151",
    number: "199/165",
    rarity: "Special illustration rare",
    type: "fire",
    condition: "NM",
    price: 240,
    stock: 1,
    finish: "etched",
    featured: true,
  },
  {
    slug: "blastoise-base",
    name: "Blastoise",
    set: "Base Set",
    number: "2/102",
    rarity: "Rare holo",
    type: "water",
    condition: "LP",
    price: 130,
    stock: 1,
    finish: "cosmos",
    featured: true,
  },
  {
    slug: "umbreon-vmax-evolving-skies",
    name: "Umbreon",
    suffix: "VMAX",
    set: "Evolving Skies",
    number: "215/203",
    rarity: "Secret rare",
    type: "darkness",
    condition: "NM",
    price: 1250,
    stock: 1,
    finish: "etched",
    featured: true,
  },
  {
    slug: "pikachu-151",
    name: "Pikachu",
    set: "151",
    number: "173/165",
    rarity: "Illustration rare",
    type: "lightning",
    condition: "NM",
    price: 38,
    stock: 3,
    finish: "prism",
    featured: true,
  },
  {
    slug: "venusaur-ex-151",
    name: "Venusaur",
    suffix: "ex",
    set: "151",
    number: "198/165",
    rarity: "Special illustration rare",
    type: "grass",
    condition: "NM",
    price: 75,
    stock: 2,
    finish: "etched",
    featured: true,
  },
  {
    slug: "mewtwo-base",
    name: "Mewtwo",
    set: "Base Set",
    number: "10/102",
    rarity: "Rare holo",
    type: "psychic",
    condition: "MP",
    price: 45,
    stock: 1,
    finish: "cosmos",
    featured: true,
  },
  {
    slug: "giratina-v-lost-origin",
    name: "Giratina",
    suffix: "V",
    set: "Lost Origin",
    number: "186/196",
    rarity: "Ultra rare",
    type: "dragon",
    condition: "NM",
    price: 520,
    stock: 1,
    finish: "etched",
    featured: true,
  },
  {
    slug: "gengar-vmax-fusion-strike",
    name: "Gengar",
    suffix: "VMAX",
    set: "Fusion Strike",
    number: "271/264",
    rarity: "Secret rare",
    type: "darkness",
    condition: "LP",
    price: 460,
    stock: 1,
    finish: "prism",
  },
  {
    slug: "lugia-v-silver-tempest",
    name: "Lugia",
    suffix: "V",
    set: "Silver Tempest",
    number: "186/195",
    rarity: "Ultra rare",
    type: "colorless",
    condition: "NM",
    price: 210,
    stock: 1,
    finish: "prism",
  },
  {
    slug: "gardevoir-ex-scarlet-violet",
    name: "Gardevoir",
    suffix: "ex",
    set: "Scarlet & Violet",
    number: "245/198",
    rarity: "Special illustration rare",
    type: "psychic",
    condition: "NM",
    price: 48,
    stock: 2,
    finish: "etched",
  },
  {
    slug: "magikarp-paldea-evolved",
    name: "Magikarp",
    set: "Paldea Evolved",
    number: "203/193",
    rarity: "Illustration rare",
    type: "water",
    condition: "NM",
    price: 160,
    stock: 1,
    finish: "etched",
  },
  {
    slug: "machamp-base",
    name: "Machamp",
    set: "Base Set",
    number: "8/102",
    rarity: "Rare holo",
    type: "fighting",
    condition: "HP",
    price: 14,
    stock: 4,
    finish: "cosmos",
  },
];

export const fullName = (card: Card) => (card.suffix ? `${card.name} ${card.suffix}` : card.name);

export const cardImage = (card: Card) => card.image ?? `/cards/${card.slug}.webp`;

export const smallCardImage = (card: Card) => card.image ?? `/cards/${card.slug}-small.webp`;

export const smallBackImage = (card: Card) => card.backImage ?? "/cards/back-small.webp";

/** Where the foil shows through. Photos have no map, so they shimmer evenly instead. */
export const foilMask = (card: Card) => (card.image ? undefined : `/cards/${card.slug}-foil.webp`);
