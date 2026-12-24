# Silverthorn

A 3D shop for single Pokémon cards, built with React, three.js and Vite.

## Run it

```sh
npm install
npm run dev
```

`npm run build` writes the finished site to `dist`, which any static host can serve.

## Make it yours

**Your cards** are in `src/data/cards.ts`. The twelve in there are samples: the names, sets and numbers are real, but the prices, conditions and stock are made up. Set `featured: true` on the ones you want in the carousel at the top.

**Your photos** go in `public/cards`. Point a card's `image` and `backImage` at them, for example `"/cards/my-photo.jpg"`. Crop each photo to the edges of the card. Until a card has a photo, it shows placeholder artwork.

**Shop name, currency and orders** are in `src/shop.config.ts`. Add your WhatsApp number or email address under `orders` and the bag gets a button that sends you the order. There is no online payment yet.

## Placeholder artwork

The artwork is drawn by code in `scripts/card-art` and does not depict any Pokémon. Run `npm run cards:render` to draw it again. A new card needs a photo, or a scene of its own in `scenes.ts`.

## Checks

```sh
npm test
npm run lint
npm run typecheck
```
