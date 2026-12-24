import { useBag } from "../bag/BagContext.tsx";
import { orderLink } from "../bag/order.ts";
import { fullName } from "../data/cards.ts";
import { conditions } from "../data/conditions.ts";
import type { EnergyType } from "../data/types.ts";
import { typeVars } from "../lib/typeVars.ts";
import { formatPrice, shop } from "../shop.config.ts";
import { CardPicture } from "./CardPicture.tsx";
import { CloseButton, Dialog } from "./Dialog.tsx";
import "./BagDrawer.css";

interface BagDrawerProps {
  open: boolean;
  onClose: () => void;
  /** The type on show behind the bag, which it takes its colours from. */
  type: EnergyType;
}

export function BagDrawer({ open, onClose, type }: BagDrawerProps) {
  const bag = useBag();
  const order = orderLink(bag, shop.orders);

  return (
    <Dialog open={open} onClose={onClose} label="Your bag" className="bag" style={typeVars(type)}>
      <div className="bag__inner">
        <h2 className="bag__title">Your bag</h2>
        {bag.count === 0 ? (
          <div className="bag__empty">
            <div className="bag__backs" aria-hidden>
              {[0, 1, 2].map((i) => (
                <img key={i} src="/cards/back-small.webp" alt="" width={560} height={782} />
              ))}
            </div>
            <p>There's nothing in it yet.</p>
            <a className="button" href="#cards" onClick={onClose}>
              See all cards
            </a>
          </div>
        ) : (
          <>
            <ul className="bag__items">
              {bag.items.map(({ card, quantity, total }) => (
                <li key={card.slug} className="bag__item">
                  <CardPicture card={card} />
                  <div>
                    <h3>{fullName(card)}</h3>
                    <p>
                      {card.set} {card.number}
                      <br />
                      {conditions[card.condition].label}
                    </p>
                    <div className="bag__controls">
                      {card.stock > 1 && (
                        <div className="stepper" role="group" aria-label={`Quantity of ${fullName(card)}`}>
                          <button
                            type="button"
                            aria-label="One fewer"
                            disabled={quantity === 1}
                            onClick={() => bag.setQuantity(card, quantity - 1)}
                          >
                            −
                          </button>
                          <output>{quantity}</output>
                          <button
                            type="button"
                            aria-label="One more"
                            disabled={quantity === card.stock}
                            onClick={() => bag.setQuantity(card, quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="bag__side">
                    <p className="bag__price">{formatPrice(total)}</p>
                    <button
                      type="button"
                      className="bag__remove"
                      aria-label={`Remove ${fullName(card)}`}
                      onClick={() => bag.setQuantity(card, 0)}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="bag__foot">
              <p className="bag__total">
                Subtotal <strong>{formatPrice(bag.subtotal)}</strong>
              </p>
              {order ? (
                <a className="button" href={order.href} target="_blank" rel="noreferrer">
                  {order.label}
                </a>
              ) : (
                <p className="bag__note">Checkout isn't open yet. Your cards stay in this bag until it is.</p>
              )}
            </div>
          </>
        )}
      </div>
      <CloseButton onClick={onClose} />
    </Dialog>
  );
}
