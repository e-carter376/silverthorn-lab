import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { type Card, cardImage, fullName } from "../data/cards.ts";
import { conditions } from "../data/conditions.ts";
import type { EnergyType } from "../data/types.ts";
import { canUseWebGL, useOnScreen, useReducedMotion } from "../lib/hooks.ts";
import { typeVars } from "../lib/typeVars.ts";
import { formatPrice } from "../shop.config.ts";
import { AddButton } from "./AddButton.tsx";
import { TypeIcon } from "./TypeIcon.tsx";
import "./Hero.css";

const HeroStage = lazy(() => import("../three/HeroStage.tsx"));

/** How many font sizes wide a name is, so CSS can stretch it across the whole screen. */
function useNameWidths(cards: Card[]) {
  const [widths, setWidths] = useState<Record<string, number>>({});
  useEffect(() => {
    let current = true;
    document.fonts.load("100px 'Dela Gothic One'").then(() => {
      if (!current) return;
      const context = document.createElement("canvas").getContext("2d")!;
      context.font = "100px 'Dela Gothic One'";
      setWidths(
        Object.fromEntries(
          cards.map(({ name }) => [name, context.measureText(name.toUpperCase()).width / 100]),
        ),
      );
    });
    return () => {
      current = false;
    };
  }, [cards]);
  return (name: string) => widths[name] ?? name.length * 0.86;
}

interface HeroProps {
  cards: Card[];
  paused: boolean;
  onOpen: (slug: string) => void;
  onWorldChange: (type: EnergyType) => void;
}

export function Hero({ cards, paused, onOpen, onWorldChange }: HeroProps) {
  const section = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const onScreen = useOnScreen(section);
  const nameWidth = useNameWidths(cards);
  const motion = useRef({ position: 0, target: 0 });
  const drag = useRef<{ x: number; from: number; moved: boolean } | null>(null);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  // Each change adds a new world on top that floods over the last one.
  const [worlds, setWorlds] = useState<{ id: number; card: Card }[]>([{ id: 0, card: cards[0] }]);
  const card = cards[active];
  const wrap = useCallback((index: number) => ((index % cards.length) + cards.length) % cards.length, [cards]);

  const show = useCallback(
    (index: number) => {
      const next = cards[index];
      setActive(index);
      onWorldChange(next.type);
      setWorlds((stack) => {
        const top = stack[stack.length - 1];
        return top.card === next ? stack : [...stack.slice(-2), { id: top.id + 1, card: next }];
      });
    },
    [cards, onWorldChange],
  );

  const goTo = useCallback(
    (index: number) => {
      const target = Math.round(motion.current.target);
      let step = wrap(index - target);
      if (step > cards.length / 2) step -= cards.length;
      motion.current.target = target + step;
      show(wrap(index));
    },
    [cards, show, wrap],
  );

  const select = useCallback(
    (index: number) => {
      if (index === active) onOpen(cards[index].slug);
      else goTo(index);
    },
    [active, cards, goTo, onOpen],
  );
  const markReady = useCallback(() => setReady(true), []);

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    drag.current = { x: event.clientX, from: motion.current.target, moved: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const distance = event.clientX - drag.current.x;
    if (!drag.current.moved && Math.abs(distance) < 6) return;
    if (!drag.current.moved) event.currentTarget.setPointerCapture(event.pointerId);
    drag.current.moved = true;
    motion.current.target = drag.current.from - (distance / Math.min(innerWidth, 1100)) * 2.4;
    show(wrap(Math.round(motion.current.target)));
  };
  const onPointerEnd = () => {
    if (!drag.current) return;
    drag.current = null;
    motion.current.target = Math.round(motion.current.target);
    show(wrap(motion.current.target));
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") goTo(active + 1);
    else if (event.key === "ArrowLeft") goTo(active - 1);
    else return;
    event.preventDefault();
  };

  return (
    <section
      ref={section}
      className="hero"
      style={typeVars(card.type)}
      aria-roledescription="carousel"
      aria-label="Featured cards"
      onKeyDown={onKeyDown}
    >
      {worlds.map(({ id, card: world }) => (
        <div key={id} className="world" data-first={id === 0 || undefined} style={typeVars(world.type)} aria-hidden>
          <p className="world__name" style={{ "--name-width": nameWidth(world.name) } as CSSProperties}>
            {[...world.name].map((letter, i) => (
              <span key={i} style={{ "--i": i } as CSSProperties}>
                {letter}
              </span>
            ))}
          </p>
        </div>
      ))}

      <div
        className="hero__stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        {!ready && <img className="hero__still" src={cardImage(card)} alt="" />}
        {canUseWebGL() && (
          <Suspense fallback={null}>
            <HeroStage
              cards={cards}
              active={active}
              motion={motion}
              running={onScreen && !paused}
              still={still}
              onSelect={select}
              onReady={markReady}
            />
          </Suspense>
        )}
      </div>

      <div className="hero__panel">
        <h1 className="hero__intro">Pokémon singles from Base Set to Scarlet &amp; Violet</h1>
        <div className="hero__types" role="group" aria-label="Choose a card">
          {cards.map((item, i) => (
            <button
              key={item.slug}
              type="button"
              className="hero__type"
              aria-label={fullName(item)}
              aria-current={i === active || undefined}
              onClick={() => goTo(i)}
            >
              <TypeIcon type={item.type} />
            </button>
          ))}
        </div>
        <div className="hero__buy">
          <div aria-live="polite">
            <h2 className="hero__card">{fullName(card)}</h2>
            <p className="hero__meta">
              {card.set} {card.number}, {conditions[card.condition].label}
            </p>
          </div>
          <div className="hero__actions">
            <span className="hero__price">{formatPrice(card.price)}</span>
            <AddButton card={card} className="button" from={() => section.current?.querySelector(".hero__anchor")} />
          </div>
        </div>
      </div>
      <span className="hero__anchor" aria-hidden />
    </section>
  );
}
