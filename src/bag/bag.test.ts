import { describe, expect, it } from "vitest";
import type { Card } from "../data/cards.ts";
import { addCard, parseLines, setQuantity, summarize } from "./bag.ts";
import { orderLink, orderMessage } from "./order.ts";

const card = (slug: string, price: number, stock: number): Card => ({
  slug,
  name: slug,
  set: "Base Set",
  number: "1/102",
  rarity: "Rare holo",
  type: "fire",
  condition: "NM",
  price,
  stock,
  finish: "cosmos",
});
const ember = card("ember", 40, 1);
const tide = card("tide", 15, 3);

describe("bag", () => {
  it("never holds more of a card than there is in stock", () => {
    expect(addCard(addCard({}, ember), ember)).toEqual({ ember: 1 });
    expect(setQuantity({}, tide, 9)).toEqual({ tide: 3 });
  });

  it("removes a card when its quantity drops to zero", () => {
    expect(setQuantity({ ember: 1, tide: 2 }, tide, 0)).toEqual({ ember: 1 });
  });

  it("adds up quantities and prices", () => {
    const bag = summarize({ ember: 1, tide: 2 }, [ember, tide]);
    expect(bag.count).toBe(3);
    expect(bag.subtotal).toBe(70);
  });

  it("drops cards that were delisted or sold since the bag was saved", () => {
    const bag = summarize({ ember: 1, tide: 3, gone: 1 }, [{ ...ember, stock: 0 }, { ...tide, stock: 1 }]);
    expect(bag.items.map((item) => [item.card.slug, item.quantity])).toEqual([["tide", 1]]);
  });

  it("ignores a damaged saved bag", () => {
    expect(parseLines("not json")).toEqual({});
    expect(parseLines('["ember"]')).toEqual({});
    expect(parseLines('{"ember":1,"tide":-2,"x":"3"}')).toEqual({ ember: 1 });
  });
});

describe("ordering", () => {
  const bag = summarize({ ember: 1, tide: 2 }, [ember, tide]);

  it("writes out every card and the subtotal", () => {
    expect(orderMessage(bag)).toBe(
      "Hi, I'd like to order:\n\n1 x ember, Base Set 1/102, NM: $40\n2 x tide, Base Set 1/102, NM: $30\n\nSubtotal: $70",
    );
  });

  it("links to WhatsApp with only the digits of the number", () => {
    const link = orderLink(bag, { whatsapp: "+62 812-3456", email: "" });
    expect(link?.href).toMatch(/^https:\/\/wa\.me\/628123456\?text=Hi/);
  });

  it("offers no order button until a channel is set up", () => {
    expect(orderLink(bag, { whatsapp: "", email: "" })).toBeNull();
  });
});
