import { useMemo, useRef, useState } from "react";
import { type Card, cards, fullName } from "../data/cards.ts";
import { conditions } from "../data/conditions.ts";
import { type EnergyType, energyTypes, typeOrder } from "../data/types.ts";
import { landscape, typeVars } from "../lib/typeVars.ts";
import { useStage } from "../lib/useStage.ts";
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

interface CatalogProps {
  /** Only cards of this type are shown, or every card without one. */
  type: EnergyType | null;
  onType: (type: EnergyType | null) => void;
  onOpen: (slug: string) => void;
}

export function Catalog({ type, onType, onOpen }: CatalogProps) {
  const [sort, setSort] = useState<Sort>("featured");
  const stage = useStage();
  const shown = useMemo(
    () => cards.filter((card) => !type || card.type === type).sort(sorts[sort].compare),
    [type, sort],
  );
  // One or two cards get a layout of their own, so they fill the page too.
  const layout = ({ 1: "single", 2: "pair" } as const)[shown.length];

  return (
    <section className="catalog" id="cards" aria-labelledby="catalog-title">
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
        <button type="button" className="chip chip--all" aria-pressed={!type} onClick={() => onType(null)}>
          All
        </button>
        {stockedTypes.map((item) => (
          <button
            key={item}
            type="button"
            className="chip"
            aria-pressed={type === item}
            onClick={({ currentTarget }) => {
              onType(type === item ? null : item);
              // On a phone the row of filters scrolls, and the chosen one may be half out of sight.
              currentTarget.scrollIntoView({ block: "nearest", inline: "center" });
            }}
          >
            <TypeIcon type={item} />
            {energyTypes[item].label}
          </button>
        ))}
      </div>

      <ul className="catalog__grid" data-layout={layout}>
        {shown.map((card) => (
          <li key={card.slug}>
            <Tile card={card} wide={!!layout} onOpen={onOpen} onNear={() => void stage?.prepare(card)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

interface TileProps {
  card: Card;
  wide: boolean;
  onOpen: (slug: string) => void;
  /** Called when the visitor is about to open the card, which is time to load it. */
  onNear: () => void;
}

function Tile({ card, wide, onOpen, onNear }: TileProps) {
  const picture = useRef<HTMLSpanElement>(null);
  // Cards of the same type share a landscape, so every other one looks at it in a mirror.
  const mirrored = cards.filter(({ type }) => type === card.type).indexOf(card) % 2 === 1;
  return (
    <article className="tile" style={typeVars(card.type)}>
      <button
        type="button"
        className="tile__window"
        aria-label={`View ${fullName(card)} in 3D`}
        onClick={() => onOpen(card.slug)}
        onPointerEnter={onNear}
        onFocus={onNear}
        data-mirrored={mirrored || undefined}
      >
        <img className="tile__view" src={landscape(card.type, wide ? undefined : "small")} alt="" loading="lazy" />
        <span ref={picture} className="tile__card" data-tile={card.slug}>
          <HoloCard card={card} />
        </span>
      </button>
      <div className="tile__text">
        <div className="tile__row">
          <h3 className="tile__name">{fullName(card)}</h3>
          <p className="tile__price">{formatPrice(card.price)}</p>
        </div>
        <div className="tile__row">
          <p className="tile__meta">
            {card.set} {card.number}
            <br />
            {conditions[card.condition].label}
          </p>
          <AddButton card={card} className="tile__add" from={() => picture.current} />
        </div>
      </div>
    </article>
  );
}
