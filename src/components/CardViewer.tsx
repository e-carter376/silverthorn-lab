import { type KeyboardEvent, type PointerEvent, Suspense, lazy, useCallback, useRef, useState } from "react";
import { type Card, cardImage, fullName } from "../data/cards.ts";
import { conditions } from "../data/conditions.ts";
import { canUseWebGL, useMedia, useReducedMotion } from "../lib/hooks.ts";
import { typeVars } from "../lib/typeVars.ts";
import { formatPrice } from "../shop.config.ts";
import { AddButton } from "./AddButton.tsx";
import { BagButton } from "./BagButton.tsx";
import { CloseButton, Dialog } from "./Dialog.tsx";
import "./CardViewer.css";

const ViewerStage = lazy(() => import("../three/ViewerStage.tsx"));

interface CardViewerProps {
  card: Card;
  onClose: () => void;
  onOpenBag: () => void;
}

export function CardViewer({ card, onClose, onOpenBag }: CardViewerProps) {
  const anchor = useRef<HTMLSpanElement>(null);
  const turn = useRef({ yaw: 0, pitch: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const still = useReducedMotion();
  const beside = useMedia("(min-width: 861px)");
  const [ready, setReady] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const markReady = useCallback(() => setReady(true), []);
  const grade = conditions[card.condition];

  /** Lays the card flat on whichever side is closest, after any extra half turns. */
  const settle = (halfTurns = 0) => {
    const side = Math.round(turn.current.yaw / Math.PI) + halfTurns;
    turn.current = { yaw: side * Math.PI, pitch: 0 };
    setFlipped(side % 2 !== 0);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    drag.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!drag.current) return;
    turn.current.yaw += (event.clientX - drag.current.x) * 0.0095;
    turn.current.pitch = Math.max(-0.9, Math.min(0.9, turn.current.pitch + (event.clientY - drag.current.y) * 0.006));
    drag.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerEnd = () => {
    if (!drag.current) return;
    drag.current = null;
    settle();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowLeft") settle(-1);
    else if (event.key === "ArrowRight") settle(1);
    else return;
    event.preventDefault();
  };

  return (
    <Dialog open onClose={onClose} label={fullName(card)} className="viewer" style={typeVars(card.type)}>
      <div
        className="viewer__stage"
        tabIndex={0}
        role="group"
        aria-label={`${fullName(card)} in 3D, showing the ${flipped ? "back" : "front"}. Use the left and right arrow keys to turn it.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
      >
        {!ready && <img className="viewer__still" src={cardImage(card)} alt="" />}
        {canUseWebGL() && (
          <Suspense fallback={null}>
            <ViewerStage card={card} turn={turn} beside={beside} still={still} onReady={markReady} />
          </Suspense>
        )}
        <span ref={anchor} className="viewer__anchor" />
      </div>

      <div className="viewer__details">
        <h2 className="viewer__name">
          {card.name} {card.suffix && <span>{card.suffix}</span>}
        </h2>
        <p className="viewer__price">{formatPrice(card.price)}</p>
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
        <div className="viewer__actions">
          <AddButton card={card} className="button" from={() => anchor.current} />
          {canUseWebGL() && (
            <button type="button" className="button button--quiet" onClick={() => settle(1)}>
              {flipped ? "Show front" : "Show back"}
            </button>
          )}
        </div>
      </div>
      <div className="viewer__bag">
        <BagButton onClick={onOpenBag} />
      </div>
      <CloseButton onClick={onClose} />
    </Dialog>
  );
}
