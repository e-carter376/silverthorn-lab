import { useMemo, useRef, useState } from "react";
import { type Card, cards, fullName } from "../data/cards.ts";
import { conditions } from "../data/conditions.ts";
import { type EnergyType, energyTypes, typeOrder } from "../data/types.ts";
import { typeVars } from "../lib/typeVars.ts";
import { formatPrice } from "../shop.config.ts";
import { AddButton } from "./AddButton.tsx";
import { HoloCard } from "./HoloCard.tsx";
import { TypeIcon } from "./TypeIcon.tsx";
import "./Catalog.css";

const sorts = {
  featured: { label: "Featured", compare: () => 0 },
  low: { label: "Price, low to high", compare: (a: Card, b: Card) => a.price - b.price },
  high: { label: "Price, high to low", compare: (a: Card, b: Card) => b.price - a.price },
  name: { label: "Name", compare: (a: Card, b: Card) => a.name.localeCompare(b.name) },
};
type Sort = keyof typeof sorts;

const stockedTypes = typeOrder.filter((type) => cards.some((card) => card.type === type));

export function Catalog({ onOpen }: { onOpen: (slug: string) => void }) {
  const [type, setType] = useState<EnergyType | null>(null);
  const [sort, setSort] = useState<Sort>("featured");
  const shown = useMemo(
    () => cards.filter((card) => !type || card.type === type).sort(sorts[sort].compare),
    [type, sort],
  );

  return (
    <section className="catalog" id="cards" style={type ? typeVars(type) : undefined} aria-labelledby="catalog-title">
      <div className="catalog__head">
        <h2 id="catalog-title" className="catalog__title">
          {type ? `${energyTypes[type].label} cards` : "All cards"}
        </h2>
        <label className="catalog__sort">
          Sort by
          <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            {Object.entries(sorts).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="catalog__filters" role="group" aria-label="Filter by type">
        <button type="button" className="chip" aria-pressed={!type} onClick={() => setType(null)}>
          All
        </button>
        {stockedTypes.map((item) => (
          <button
            key={item}
            type="button"
            className="chip"
            style={typeVars(item)}
            aria-pressed={type === item}
            onClick={() => setType(type === item ? null : item)}
          >
            <span className="chip__icon">
              <TypeIcon type={item} />
            </span>
            {energyTypes[item].label}
          </button>
        ))}
      </div>

      <ul className="catalog__grid">
        {shown.map((card) => (
          <li key={card.slug}>
            <Tile card={card} onOpen={onOpen} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tile({ card, onOpen }: { card: Card; onOpen: (slug: string) => void }) {
  const picture = useRef<HTMLButtonElement>(null);
  return (
    <article className="tile" style={typeVars(card.type)}>
      <button
        ref={picture}
        type="button"
        className="tile__picture"
        aria-label={`View ${fullName(card)} in 3D`}
        onClick={() => onOpen(card.slug)}
      >
        <HoloCard card={card} />
      </button>
      <div className="tile__row">
        <h3 className="tile__name">{fullName(card)}</h3>
        <p className="tile__price">{formatPrice(card.price)}</p>
      </div>
      <p className="tile__meta">
        {card.set} {card.number}
        <br />
        {conditions[card.condition].label}
      </p>
      <AddButton card={card} className="tile__add" from={() => picture.current} />
    </article>
  );
}
