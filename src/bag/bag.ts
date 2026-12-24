import type { Card } from "../data/cards.ts";

/** Quantity in the bag for each card slug. */
export type BagLines = Record<string, number>;

export interface BagItem {
  card: Card;
  quantity: number;
  total: number;
}

export interface BagSummary {
  items: BagItem[];
  count: number;
  subtotal: number;
}

/** Sets a quantity, never going above what is in stock. Zero removes the card. */
export function setQuantity(lines: BagLines, card: Card, quantity: number): BagLines {
  const { [card.slug]: _current, ...rest } = lines;
  const next = Math.min(Math.floor(quantity), card.stock);
  return next > 0 ? { ...rest, [card.slug]: next } : rest;
}

export const addCard = (lines: BagLines, card: Card) =>
  setQuantity(lines, card, (lines[card.slug] ?? 0) + 1);

/** Prices the bag against current listings, dropping cards that are no longer for sale. */
export function summarize(lines: BagLines, listings: Card[]): BagSummary {
  const items = listings.flatMap((card) => {
    const quantity = Math.min(lines[card.slug] ?? 0, card.stock);
    return quantity > 0 ? [{ card, quantity, total: quantity * card.price }] : [];
  });
  return {
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.total, 0),
  };
}

/** Reads a saved bag, ignoring anything that is not a valid quantity. */
export function parseLines(saved: string | null): BagLines {
  if (!saved) return {};
  try {
    const value: unknown = JSON.parse(saved);
    if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter(([, quantity]) => Number.isInteger(quantity) && quantity > 0),
    );
  } catch {
    return {};
  }
}
