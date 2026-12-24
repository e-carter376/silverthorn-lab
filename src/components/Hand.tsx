import type { CSSProperties, RefObject } from "react";
import { type Card, fullName } from "../data/cards.ts";
import { CardPicture } from "./CardPicture.tsx";
import "./Hand.css";

interface HandProps {
  cards: Card[];
  active: number;
  onSelect: (index: number) => void;
  ref: RefObject<HTMLDivElement | null>;
}

/** The featured cards, fanned out like a hand. The one in play leaves its place empty. */
export function Hand({ cards, active, onSelect, ref }: HandProps) {
  const middle = (cards.length - 1) / 2;
  return (
    <div ref={ref} className="hand" role="group" aria-label="Choose a card">
      {cards.map((card, i) => (
        <button
          key={card.slug}
          type="button"
          className="hand__card"
          style={{ "--offset": i - middle, "--drop": (i - middle) ** 2, "--i": i } as CSSProperties}
          aria-label={fullName(card)}
          aria-current={i === active || undefined}
          onClick={() => onSelect(i)}
        >
          <span className="hand__picture" data-slug={card.slug}>
            <CardPicture card={card} />
          </span>
        </button>
      ))}
    </div>
  );
}
