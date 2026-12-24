import type { ComponentProps } from "react";
import { type Card, cardImage, smallCardImage } from "../data/cards.ts";

const FACE_DOWN = "/cards/back-small.webp";

interface CardPictureProps extends Omit<ComponentProps<"img">, "src" | "width" | "height" | "onError"> {
  card: Card;
  large?: boolean;
}

/** A card's picture. A card whose photo is missing lies face down instead of looking broken. */
export function CardPicture({ card, large, alt = "", ...rest }: CardPictureProps) {
  const picture = large
    ? { src: cardImage(card), width: 1000, height: 1397 }
    : { src: smallCardImage(card), width: 560, height: 782 };
  return (
    <img
      {...rest}
      {...picture}
      alt={alt}
      onError={({ currentTarget }) => {
        if (!currentTarget.src.endsWith(FACE_DOWN)) currentTarget.src = FACE_DOWN;
      }}
    />
  );
}
