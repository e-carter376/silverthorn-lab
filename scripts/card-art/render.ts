import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { GlobalFonts, createCanvas, type Canvas } from "@napi-rs/canvas";
import { cards, type Card } from "../../src/data/cards.ts";
import { energyTypes } from "../../src/data/types.ts";
import { H, Painter, W, circle, path, sparkle } from "./kit.ts";
import { scenes, type Scene } from "./scenes.ts";

/** Draws the placeholder artwork in public/cards. Run it with `npm run cards:render [slug]`. */

const require = createRequire(import.meta.url);
const font = (file: string, family: string) => GlobalFonts.registerFromPath(require.resolve(file), family);
font("@fontsource/dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff2", "Dela");
font("@fontsource/zen-kaku-gothic-new/files/zen-kaku-gothic-new-latin-900-normal.woff2", "Zen");

const out = new URL("../../public/cards/", import.meta.url);

function drawText(p: Painter, text: string, x: number, y: number, css: string, color: string, foil: number, align: "left" | "right" = "left") {
  for (const [ctx, fill] of [
    [p.a, color],
    [p.f, `rgb(${foil * 255},${foil * 255},${foil * 255})`],
  ] as const) {
    ctx.font = css;
    ctx.textAlign = align;
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  }
  return p.a.measureText(text).width;
}

/** Vintage cards get a paper border around the art. Modern chase cards print edge to edge. */
function drawFrame(p: Painter, card: Card, scene: Scene) {
  const bordered = card.finish === "cosmos";
  if (bordered) {
    const border = path(`M0 0H${W}V${H}H0Z`);
    border.roundRect(46, 46, W - 92, H - 92, 26);
    for (const [ctx, fill] of [
      [p.a, "#f6f3ea"],
      [p.f, "#000"],
    ] as const) {
      ctx.fillStyle = fill;
      ctx.fill(border, "evenodd");
    }
    const edge = path("");
    edge.roundRect(46, 46, W - 92, H - 92, 26);
    p.stroke(edge, "#d7d0bd", 3, 0);
  }

  const left = bordered ? 86 : 62;
  const top = bordered ? 164 : 146;
  const right = W - left;
  const nameWidth = drawText(p, card.name, left, top, "86px Dela", scene.title, 0.5);
  if (card.suffix) drawText(p, card.suffix, left + nameWidth + 16, top, "54px Dela", scene.title, 1);

  const style = energyTypes[card.type];
  const cx = right - 44;
  const cy = top - 32;
  p.fill(circle(cx, cy, 50), scene.title, 0.9);
  p.fill(circle(cx, cy, 43), style.flood, 0.5);
  p.group(
    (ctx) => {
      ctx.translate(cx - 26, cy - 26);
      ctx.scale(0.52, 0.52);
    },
    () => {
      for (const [ctx, fill] of [
        [p.a, style.title],
        [p.f, "#fff"],
      ] as const) {
        ctx.fillStyle = fill;
        ctx.fill(path(style.icon), "evenodd");
      }
    },
  );

  const base = bordered ? H - 84 : H - 58;
  drawText(p, `${card.set}  ${card.number}`, left, base, "900 34px Zen", scene.print, 0.2);
  p.fill(sparkle(right - 18, base - 12, 24, 0.3), scene.print, 1);
}

/** Turns the grey foil map into a transparent white mask, which CSS and WebGL can both read. */
function toMask(source: Canvas, width: number) {
  const height = Math.round((width / W) * H);
  const mask = createCanvas(width, height);
  const ctx = mask.getContext("2d");
  ctx.drawImage(source, 0, 0, width, height);
  const image = ctx.getImageData(0, 0, width, height);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i + 3] = image.data[i];
    image.data[i] = image.data[i + 1] = image.data[i + 2] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return mask;
}

function resize(source: Canvas, width: number) {
  const small = createCanvas(width, Math.round((width / W) * H));
  const ctx = small.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, small.width, small.height);
  return small;
}

async function save(p: Painter, name: string) {
  await writeFile(new URL(`${name}.webp`, out), await p.art.encode("webp", 80));
  await writeFile(new URL(`${name}-small.webp`, out), await resize(p.art, 560).encode("webp", 80));
  await writeFile(new URL(`${name}-foil.webp`, out), await toMask(p.foil, 500).encode("webp", 80));
}

function drawBack(p: Painter) {
  p.backdrop(p.radial(500, 698, 900, [[0, "#3b4a8c"], [0.5, "#1c2554"], [1, "#0b1030"]]), 0.25);
  const thorn = path("M0 -92C70 -190 150 -330 96 -640 60 -470 -40 -330 -86 -210 -100 -170 -60 -110 0 -92Z");
  for (let ring = 0; ring < 2; ring++) {
    for (let i = 0; i < 10; i++) {
      p.group(
        (ctx) => {
          ctx.translate(500, 698);
          ctx.rotate((i / 10) * Math.PI * 2 + ring * 0.31);
          ctx.scale(ring ? 0.74 : 1.12, ring ? 0.74 : 1.12);
        },
        () => {
          p.stroke(thorn, "#0b1030", 14, 0);
          p.fill(thorn, p.linear(0, -90, 60, -640, ring ? [[0, "#f4f7ff"], [1, "#8d9bc9"]] : [[0, "#5a69ad"], [1, "#2b3775"]]), ring ? 1 : 0.6);
        },
      );
    }
  }
  p.fill(circle(500, 698, 150), "#0b1030", 0);
  p.fill(circle(500, 698, 132), p.linear(400, 560, 600, 840, [[0, "#ffffff"], [1, "#a9b6de"]]), 1);
  p.fill(sparkle(500, 698, 112, 0.2), "#1c2554", 0);

  const frame = path(`M0 0H${W}V${H}H0Z`);
  frame.roundRect(46, 46, W - 92, H - 92, 26);
  for (const [ctx, fill] of [
    [p.a, p.linear(0, 0, W, H, [[0, "#e9eefc"], [0.5, "#aab6da"], [1, "#e9eefc"]])],
    [p.f, "#bbb"],
  ] as const) {
    ctx.fillStyle = fill;
    ctx.fill(frame, "evenodd");
  }
  for (const turn of [0, Math.PI]) {
    p.group(
      (ctx) => {
        ctx.translate(500, 698);
        ctx.rotate(turn);
      },
      () => {
        for (const [ctx, fill] of [
          [p.a, "#f4f7ff"],
          [p.f, "#fff"],
        ] as const) {
          ctx.font = "62px Dela";
          ctx.textAlign = "center";
          ctx.lineWidth = 18;
          ctx.strokeStyle = ctx === p.a ? "#0b1030" : "#000";
          ctx.strokeText("SILVERTHORN", 0, -540);
          ctx.fillStyle = fill;
          ctx.fillText("SILVERTHORN", 0, -540);
        }
      },
    );
  }
}

const only = process.argv[2];
await mkdir(out, { recursive: true });
for (const [index, card] of cards.entries()) {
  if (only && card.slug !== only) continue;
  const scene = scenes[card.slug];
  if (!scene) {
    console.warn(`No artwork for ${card.slug}: add an image or a scene.`);
    continue;
  }
  const p = new Painter();
  scene.draw(p);
  p.grain(8, index + 1);
  drawFrame(p, card, scene);
  await save(p, card.slug);
}
if (!only || only === "back") {
  const p = new Painter();
  drawBack(p);
  p.grain(7, 99);
  await save(p, "back");
}
