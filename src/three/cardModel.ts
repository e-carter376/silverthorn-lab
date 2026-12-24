import {
  CustomBlending,
  DataTexture,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  PlaneGeometry,
  RGBAFormat,
  SRGBColorSpace,
  ShaderMaterial,
  type Texture,
  TextureLoader,
} from "three";
import { type Card, cardImage, foilMask } from "../data/cards.ts";
import { conditions } from "../data/conditions.ts";
import { energyTypes } from "../data/types.ts";
import { CARD, cardGeometry } from "./cardGeometry.ts";
import { createFoilMaterial } from "./foilMaterial.ts";
import { paint } from "./world/atmosphere.ts";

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
const loader = new TextureLoader();
const backTextures = new Map<string, Promise<Texture>>();

async function loadTexture(url: string, color: boolean) {
  const texture = await loader.loadAsync(url);
  // Decoding here keeps the frame that first shows the card from stalling.
  await texture.image.decode?.().catch(() => undefined);
  if (color) texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function sharedTexture(url: string, color: boolean) {
  let texture = backTextures.get(url);
  if (!texture) {
    texture = loadTexture(url, color);
    backTextures.set(url, texture);
  }
  return texture;
}

export type CardModel = Awaited<ReturnType<typeof loadCardModel>>;

export async function loadCardModel(card: Card) {
  const mask = foilMask(card);
  const [front, frontMask, back, backMask] = await Promise.all([
    loadTexture(cardImage(card), true),
    mask ? loadTexture(mask, false) : undefined,
    card.backImage ? loadTexture(card.backImage, true) : sharedTexture("/cards/back.webp", true),
    sharedTexture("/cards/back-foil.webp", false),
  ]);
  const face = createFoilMaterial({ map: front, mask: frontMask, finish: card.finish });
  const reverse = createFoilMaterial({ map: back, mask: backMask, finish: card.backImage ? "none" : "etched" });
  // A photo shows the real wear. The placeholder pictures are given the wear of the card's grade.
  const { wear } = conditions[card.condition];
  if (!card.image) face.foil.uWear.value = wear;
  if (!card.backImage) reverse.foil.uWear.value = wear;
  const group = new Group();
  group.add(
    new Mesh(cardGeometry.front, face),
    new Mesh(cardGeometry.back, reverse),
    new Mesh(cardGeometry.rim, rimMaterial),
  );
  return {
    card,
    group,
    face,
    reverse,
    textures: frontMask ? [front, frontMask, back, backMask] : [front, back, backMask],
    dispose() {
      face.dispose();
      reverse.dispose();
      front.dispose();
      frontMask?.dispose();
      if (card.backImage) back.dispose();
    },
  };
}

/** A soft shadow with a little light in it, which lifts the card off a bright landscape. */
export function createHalo(card: Card) {
  const { sky, deep } = energyTypes[card.type];
  const material = new ShaderMaterial({
    uniforms: {
      // A shadow with some of the sky in it keeps the colours around the card clean.
      uShadow: { value: paint(deep).lerp(paint(sky[1]), 0.4) },
      uLight: { value: paint(sky[2]) },
      uSquash: { value: 1 },
      uOpacity: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vAt;
      uniform vec3 uShadow;
      uniform vec3 uLight;
      uniform float uSquash;
      uniform float uOpacity;
      float card(vec2 p) {
        vec2 q = abs(p) - vec2(${(CARD.width / 2 - 0.1).toFixed(3)} * uSquash, ${(CARD.height / 2 - 0.1).toFixed(3)});
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.1;
      }
      void main() {
        float under = max(card(vAt - vec2(0.05, -0.22)), 0.0);
        float around = max(card(vAt), 0.0);
        // Deepest below the card, and close to it everywhere else.
        float shadow = max(exp(-under * 5.0) * 0.54, exp(-around * 9.0) * 0.42);
        float light = exp(-around * 5.0) * 0.12;
        float edge = 1.0 - smoothstep(1.0, 1.7, max(under, around));
        gl_FragColor = vec4(uLight * light + uShadow * shadow, shadow) * edge * uOpacity;
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  const mesh = new Mesh(new PlaneGeometry(CARD.width + 3.6, CARD.height + 3.6), material);
  // Far enough back that a turning card never cuts through it, and enlarged to make up for that.
  mesh.position.z = -1.5;
  mesh.scale.setScalar(1.14);
  mesh.renderOrder = 9;
  return Object.assign(mesh, {
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  });
}
