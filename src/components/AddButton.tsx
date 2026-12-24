import { useBag } from "../bag/BagContext.tsx";
import { flyToBag } from "../bag/flyToBag.ts";
import { type Card, fullName, smallCardImage } from "../data/cards.ts";

interface AddButtonProps {
  card: Card;
  className: string;
  /** Finds the picture the card should fly from. */
  from: () => Element | null | undefined;
}

export function AddButton({ card, className, from }: AddButtonProps) {
  const { add, quantityOf } = useBag();
  const soldOut = card.stock === 0;
  const allTaken = !soldOut && quantityOf(card) >= card.stock;

  return (
    <button
      type="button"
      className={className}
      disabled={soldOut || allTaken}
      aria-label={soldOut || allTaken ? undefined : `Add ${fullName(card)} to bag`}
      onClick={() => {
        add(card);
        const origin = from()?.getBoundingClientRect();
        if (origin) flyToBag(smallCardImage(card), origin);
      }}
    >
      {soldOut ? "Sold out" : allTaken ? "In your bag" : "Add to bag"}
    </button>
  );
}
