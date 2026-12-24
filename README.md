# Silverthorn

A 3D shop for single Pokémon cards, built with React, three.js and Vite. Every card floats in a living landscape that matches its type, and the whole page takes on its colours.

## Run it

```sh
npm install
npm run dev
```

`npm run build` writes the finished site to `dist`, which any static host can serve.

## Make it yours

**Your cards** are in `src/data/cards.ts`. The twelve in there are samples: the names, sets and numbers are real, but the prices, conditions and stock are made up. Set `featured: true` on the ones you want in the hand at the top of the page. A card's `type` picks its landscape and colours.

**Your photos** go in `public/cards`. Point a card's `image` and `backImage` at them, for example `"/cards/my-photo.jpg"`. Crop each photo to the edges of the card. Until a card has a photo, it shows placeholder artwork. If a card lies face down in the shop, its photo can't be found, so check the file name.

**Shop name, currency and orders** are in `src/shop.config.ts`. Add your WhatsApp number or email address under `orders` and the bag gets a button that sends you the order. There is no online payment yet.

## Placeholder artwork

The artwork is drawn by code in `scripts/card-art` and does not depict any Pokémon. Run `npm run cards:render` to draw it again. A new card needs a photo, or a scene of its own in `scenes.ts`.

## Landscapes

There is one landscape per type in `src/three/world`, and the colours of all ten are in `src/data/types.ts`. `src/three/stage.ts` puts a card, its landscape and its name together, and moves the scene between the top of the page and the card pages.

The catalog and devices without 3D show stills of the landscapes. After changing a landscape, run `npm run dev`, open `/scripts/world-stills/` and save the pictures to `public/worlds`.

The giant names are built from `letters.json`, which `npm run letters:build` makes from the display font.

## Checks

```sh
npm test
npm run lint
npm run typecheck
```
