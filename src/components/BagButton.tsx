import { useBag } from "../bag/BagContext.tsx";
import "./BagButton.css";

export function BagButton({ onClick }: { onClick: () => void }) {
  const { count } = useBag();
  return (
    <button
      type="button"
      className="bag-button"
      data-bag-button
      onClick={onClick}
      aria-label={`Open bag, ${count} ${count === 1 ? "card" : "cards"}`}
    >
      Bag <span className="bag-button__count">{count}</span>
    </button>
  );
}
