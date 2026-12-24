import { type CSSProperties, type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type Card, cards as allCards, fullName } from "../data/cards.ts";
import { conditions } from "../data/conditions.ts";
import { typeVars } from "../lib/typeVars.ts";
import { useStage } from "../lib/useStage.ts";
import { useTurning } from "../lib/useTurning.ts";
import { formatPrice } from "../shop.config.ts";
import type { StageView } from "../three/stage.ts";
import { AddButton } from "./AddButton.tsx";
import { CardPicture } from "./CardPicture.tsx";
import { Hand } from "./Hand.tsx";
import "./Hero.css";

interface HeroProps {
  cards: Card[];
  active: number;
  onSelect: (index: number) => void;
  onOpen: (slug: string) => void;
}

export function Hero({ cards, active, onSelect, onOpen }: HeroProps) {
  const host = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLButtonElement>(null);
  const name = useRef<HTMLParagraphElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const hand = useRef<HTMLDivElement>(null);
  const view = useRef<StageView | null>(null);
  const stage = useStage();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [turned, setTurned] = useState(false);
  const { wasDragged, handlers } = useTurning(stage, () => setTurned(true));
  const card = cards[active];
  const flat = stage === null || failed;

  useLayoutEffect(() => {
    if (!stage || !host.current || !slot.current) return;
    view.current = {
      host: host.current,
      slot: slot.current,
      name: name.current,
      panel: panel.current,
      origin: ({ slug }) => hand.current?.querySelector<HTMLElement>(`[data-slug="${slug}"]`),
      onReady: () => {
        setReady(true);
        setFailed(false);
      },
      onFail: () => setFailed(true),
    };
    return stage.attach(view.current);
  }, [stage]);

  useEffect(() => {
    if (stage && view.current) stage.show(view.current, card);
  }, [stage, card]);

  // Once the first card is up, the rest are loaded while nothing else is going on.
  useEffect(() => {
    if (!stage || !ready) return;
    let current = true;
    (async () => {
      for (const next of cards) {
        await new Promise((resolve) => ("requestIdleCallback" in window ? requestIdleCallback(resolve) : setTimeout(resolve, 400)));
        if (!current) return;
        await stage.prepare(next).catch(() => undefined);
      }
    })();
    return () => {
      current = false;
    };
  }, [stage, ready, cards]);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    onSelect((active + step + cards.length) % cards.length);
  };

  return (
    <section
      className="hero"
      style={typeVars(card.type)}
      data-ready={ready || undefined}
      data-flat={flat || undefined}
      aria-label="Featured cards"
      onKeyDown={onKeyDown}
    >
      <div ref={host} className="hero__stage" {...handlers}>
        <p ref={name} className={flat ? "hero__name solid" : "hero__name"} style={{ "--letters": card.name.length } as CSSProperties} aria-hidden>
          {card.name}
        </p>
        <button
          ref={slot}
          type="button"
          className="hero__slot"
          aria-label={`Look closer at ${fullName(card)}`}
          onClick={() => {
            if (!wasDragged()) onOpen(card.slug);
          }}
        >
          {(flat || !ready) && <CardPicture card={card} large />}
        </button>
        {!flat && !turned && (
          <p className="hero__hint" aria-hidden>
            <svg viewBox="0 0 24 24">
              <path d="M8 8.500C4.500 9.300 2 10.900 2 12.800 2 15.600 6.500 17.800 12 17.800s10-2.200 10-5c0-1.900-2.500-3.500-6-4.300M8.500 14.500l3.500 3.300-3.500 3.300" />
            </svg>
            Drag to spin
          </p>
        )}
      </div>

      <Hand ref={hand} cards={cards} active={active} onSelect={onSelect} />

      <div ref={panel} className="hero__panel">
        <div className="hero__intro">
          <h1>Pokémon singles from Base Set to Scarlet &amp; Violet</h1>
          <a className="button button--quiet" href="#cards">
            See all {allCards.length} cards
          </a>
        </div>
        <div className="hero__buy">
          <div aria-live="polite">
            <h2 className="hero__card">{fullName(card)}</h2>
            <p className="hero__meta">
              {card.set} {card.number}, {conditions[card.condition].label}
            </p>
          </div>
          <span className="hero__price">{formatPrice(card.price)}</span>
          <AddButton card={card} className="button" from={() => slot.current} />
        </div>
      </div>
    </section>
  );
}
