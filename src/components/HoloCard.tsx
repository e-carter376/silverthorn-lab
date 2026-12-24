import { type CSSProperties, type PointerEvent, useRef } from "react";
import { type Card, foilMask, fullName } from "../data/cards.ts";
import { CardPicture } from "./CardPicture.tsx";
import "./HoloCard.css";

/** A flat picture of a card that tilts towards the pointer and shimmers where the foil is. */
export function HoloCard({ card }: { card: Card }) {
  const root = useRef<HTMLSpanElement>(null);
  const mask = foilMask(card);

  const follow = (event: PointerEvent) => {
    const element = root.current;
    if (!element || event.pointerType === "touch") return;
    const box = element.getBoundingClientRect();
    element.style.setProperty("--px", ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
    element.style.setProperty("--py", ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
    element.dataset.lit = "";
  };
  const settle = () => {
    const element = root.current;
    if (!element) return;
    element.style.setProperty("--px", "0");
    element.style.setProperty("--py", "0");
    delete element.dataset.lit;
  };

  return (
    <span ref={root} className="holo" onPointerMove={follow} onPointerLeave={settle}>
      <span className="holo__card" data-finish={card.finish}>
        <CardPicture card={card} alt={`${fullName(card)} card`} loading="lazy" />
        <span className="holo__foil" style={mask ? ({ "--mask": `url(${mask})` } as CSSProperties) : undefined} />
        <span className="holo__glare" />
      </span>
    </span>
  );
}
