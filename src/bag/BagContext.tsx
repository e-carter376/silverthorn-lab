import { type ReactNode, createContext, useContext, useEffect, useMemo, useState } from "react";
import { type Card, cards } from "../data/cards.ts";
import { type BagLines, type BagSummary, addCard, parseLines, setQuantity, summarize } from "./bag.ts";

const storageKey = "silverthorn-bag";

interface Bag extends BagSummary {
  quantityOf: (card: Card) => number;
  add: (card: Card) => void;
  setQuantity: (card: Card, quantity: number) => void;
}

const BagContext = createContext<Bag | null>(null);

// Storage throws when the visitor blocks site data. The bag then lasts for the visit only.
function loadLines() {
  try {
    return parseLines(localStorage.getItem(storageKey));
  } catch {
    return {};
  }
}

function saveLines(lines: BagLines) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(lines));
  } catch {
    // Nothing to do: the bag still works in memory.
  }
}

export function BagProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<BagLines>(loadLines);

  useEffect(() => saveLines(lines), [lines]);

  const bag = useMemo<Bag>(
    () => ({
      ...summarize(lines, cards),
      quantityOf: (card) => lines[card.slug] ?? 0,
      add: (card) => setLines((current) => addCard(current, card)),
      setQuantity: (card, quantity) => setLines((current) => setQuantity(current, card, quantity)),
    }),
    [lines],
  );

  return <BagContext value={bag}>{children}</BagContext>;
}

export function useBag() {
  const bag = useContext(BagContext);
  if (!bag) throw new Error("useBag must be used inside BagProvider");
  return bag;
}
