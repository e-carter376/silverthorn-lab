import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  RGBAFormat,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from "three";
import { type Card, cardImage, foilMask } from "../data/cards.ts";
import { cardGeometry } from "./cardGeometry.ts";
import { type FoilMaterial, createFoilMaterial } from "./foilMaterial.ts";

/** Real cards have a dark layer pressed into the middle of the stock. */
function createRimMaterial() {
  const layers = [
    [246, 243, 235],
    [246, 243, 235],
    [42, 48, 78],
    [246, 243, 235],
    [246, 243, 235],
  ];
  const map = new DataTexture(new Uint8Array(layers.flatMap((c) => [...c, 255])), 1, layers.length, RGBAFormat);
  map.colorSpace = SRGBColorSpace;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return new MeshStandardMaterial({ map, roughness: 0.85 });
}

const rimMaterial = createRimMaterial();

function prepare(texture: Texture, color: boolean) {
  if (color) texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

interface CardModelProps {
  card: Card;
  /** Receives the front material, for scenes that change its foil or wear. */
  onReady?: (front: FoilMaterial) => void;
}

export function CardModel({ card, onReady }: CardModelProps) {
  const mask = foilMask(card);
  const urls = [
    cardImage(card),
    card.backImage ?? "/cards/back.webp",
    "/cards/back-foil.webp",
    ...(mask ? [mask] : []),
  ];
  const [front, back, backMask, frontMask] = useLoader(TextureLoader, urls) as (Texture | undefined)[];

  const materials = useMemo(() => {
    const face = createFoilMaterial({
      map: prepare(front!, true),
      mask: frontMask && prepare(frontMask, false),
      finish: card.finish,
    });
    const reverse = createFoilMaterial({
      map: prepare(back!, true),
      mask: prepare(backMask!, false),
      finish: card.backImage ? "none" : "etched",
    });
    return { face, reverse };
  }, [front, frontMask, back, backMask, card.finish, card.backImage]);

  useEffect(
    () => () => {
      materials.face.dispose();
      materials.reverse.dispose();
    },
    [materials],
  );
  useEffect(() => onReady?.(materials.face), [materials, onReady]);

  return (
    <group>
      <mesh geometry={cardGeometry.front} material={materials.face} />
      <mesh geometry={cardGeometry.back} material={materials.reverse} />
      <mesh geometry={cardGeometry.rim} material={rimMaterial} />
    </group>
  );
}
