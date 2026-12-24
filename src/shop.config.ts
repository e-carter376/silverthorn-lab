/** The settings most likely to change. Listings live in src/data/cards.ts. */
export const shop = {
  name: "Silverthorn",
  currency: "USD",
  locale: "en-US",
  /**
   * Where orders go. Fill in one of these and the bag gets a button that sends the order to you.
   * WhatsApp takes the full number with country code and digits only, such as "6281234567890".
   */
  orders: {
    whatsapp: "",
    email: "",
  },
};

const money = new Intl.NumberFormat(shop.locale, {
  style: "currency",
  currency: shop.currency,
  maximumFractionDigits: 0,
});

export const formatPrice = (amount: number) => money.format(amount);
