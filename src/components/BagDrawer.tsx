import { useBag } from "../bag/BagContext.tsx";
import { orderLink } from "../bag/order.ts";
import { fullName, smallCardImage } from "../data/cards.ts";
import { conditions } from "../data/conditions.ts";
import { formatPrice, shop } from "../shop.config.ts";
import { CloseButton, Dialog } from "./Dialog.tsx";
import "./BagDrawer.css";

export function BagDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const bag = useBag();
  const order = orderLink(bag, shop.orders);

  return (
    <Dialog open={open} onClose={onClose} label="Your bag" className="bag">
      <div className="bag__inner">
        <h2 className="bag__title">Your bag</h2>
        {bag.count === 0 ? (
          <div className="bag__empty">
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
                  <img src={smallCardImage(card)} alt="" width={560} height={782} />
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
                      <button
                        type="button"
                        className="bag__remove"
                        aria-label={`Remove ${fullName(card)}`}
                        onClick={() => bag.setQuantity(card, 0)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <p className="bag__price">{formatPrice(total)}</p>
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
