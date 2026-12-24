import { type KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { type Card, fullName } from "../data/cards.ts";
import { conditions } from "../data/conditions.ts";
import { typeVars } from "../lib/typeVars.ts";
import { useStage } from "../lib/useStage.ts";
import { useTurning } from "../lib/useTurning.ts";
import { formatPrice } from "../shop.config.ts";
import type { StageView } from "../three/stage.ts";
import { AddButton } from "./AddButton.tsx";
import { BagButton } from "./BagButton.tsx";
import { Brand } from "./Brand.tsx";
import { CardPicture } from "./CardPicture.tsx";
import { CloseButton, Dialog } from "./Dialog.tsx";
import "./CardViewer.css";

interface CardViewerProps {
  card: Card;
  /** The visitor has asked to leave, and the way out is playing. */
  closing: boolean;
  onClose: () => void;
  onClosed: () => void;
  onOpenBag: () => void;
}

export function CardViewer({ card, closing, onClose, onClosed, onOpenBag }: CardViewerProps) {
  const host = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const view = useRef<StageView | null>(null);
  const stage = useStage();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [showsBack, setShowsBack] = useState(false);
  const { handlers } = useTurning(stage);
  const flat = stage === null || failed;
  const grade = conditions[card.condition];

  // As a layout effect, so the stage is handed back while it is still on the page.
  useLayoutEffect(() => {
    if (!stage || !host.current || !slot.current) return;
    view.current = {
      host: host.current,
      slot: slot.current,
      twoSided: true,
      origin: ({ slug }) => document.querySelector<HTMLElement>(`[data-tile="${slug}"]`),
      onReady: () => setReady(true),
      onFail: () => setFailed(true),
      onTurn: setShowsBack,
    };
    return stage.attach(view.current);
  }, [stage]);

  useEffect(() => {
    if (closing || !stage || !view.current) return;
    setShowsBack(false);
    stage.show(view.current, card);
  }, [stage, card, closing]);

  useEffect(() => {
    if (!closing) return;
    let current = true;
    const leaving = stage && view.current ? stage.leave(view.current) : Promise.resolve();
    leaving.then(() => current && onClosed());
    return () => {
      current = false;
    };
  }, [closing, stage, onClosed]);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    stage?.turn(step);
  };

  return (
    <Dialog
      open
      onClose={onClose}
      label={fullName(card)}
      className="viewer"
      style={typeVars(card.type)}
      closing={closing}
    >
      <div
        ref={host}
        className="viewer__stage"
        data-flat={flat || undefined}
        data-ready={ready || undefined}
        tabIndex={flat ? undefined : 0}
        role="group"
        aria-label={`${fullName(card)}, showing the ${showsBack ? "back" : "front"}. Use the left and right arrow keys to turn it.`}
        onKeyDown={onKeyDown}
        {...handlers}
      >
        <span ref={slot} className="viewer__slot">
          {flat && <CardPicture card={card} large />}
        </span>
      </div>

      <div className="viewer__shade" />
      <div className="viewer__details">
        <h2 className="viewer__name">
          {card.name} {card.suffix && <span>{card.suffix}</span>}
        </h2>
        <p className="viewer__price">{formatPrice(card.price)}</p>
        <div className="viewer__actions">
          <AddButton card={card} className="button" from={() => slot.current} />
          {!flat && (
            <button type="button" className="button button--quiet" onClick={() => stage?.turn(1)}>
              {showsBack ? "Show front" : "Show back"}
            </button>
          )}
        </div>
        <dl className="viewer__facts">
          <div>
            <dt>Set</dt>
            <dd>{card.set}</dd>
          </div>
          <div>
            <dt>Number</dt>
            <dd>{card.number}</dd>
          </div>
          <div>
            <dt>Rarity</dt>
            <dd>{card.rarity}</dd>
          </div>
          <div>
            <dt>Condition</dt>
            <dd>
              {grade.label}
              <small>{grade.short}</small>
            </dd>
          </div>
          <div>
            <dt>In stock</dt>
            <dd>{card.stock}</dd>
          </div>
        </dl>
      </div>
      <div className="viewer__brand">
        <Brand onHome={onClose} />
      </div>
      <div className="viewer__bag">
        <BagButton onClick={onOpenBag} />
      </div>
      <CloseButton onClick={onClose} />
    </Dialog>
  );
}
