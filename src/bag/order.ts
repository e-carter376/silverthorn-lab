import { fullName } from "../data/cards.ts";
import { formatPrice } from "../shop.config.ts";
import type { BagSummary } from "./bag.ts";

export interface OrderChannels {
  whatsapp: string;
  email: string;
}

export function orderMessage({ items, subtotal }: BagSummary) {
  const lines = items.map(
    ({ card, quantity, total }) =>
      `${quantity} x ${fullName(card)}, ${card.set} ${card.number}, ${card.condition}: ${formatPrice(total)}`,
  );
  return ["Hi, I'd like to order:", "", ...lines, "", `Subtotal: ${formatPrice(subtotal)}`].join("\n");
}

/** Opens WhatsApp or email with the order written out, or returns null when neither is set up. */
export function orderLink(bag: BagSummary, { whatsapp, email }: OrderChannels) {
  const text = encodeURIComponent(orderMessage(bag));
  const number = whatsapp.replace(/\D/g, "");
  if (number) return { href: `https://wa.me/${number}?text=${text}`, label: "Order on WhatsApp" };
  if (email) return { href: `mailto:${email}?subject=${encodeURIComponent("Card order")}&body=${text}`, label: "Order by email" };
  return null;
}
