/**
 * Turns the display font into the outlines the 3D names are built from.
 * Run it with `npm run letters:build` after changing the font.
 */
import { readFileSync, writeFileSync } from "node:fs";
import opentype from "opentype.js";

const source = "node_modules/@fontsource/dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff";
const target = "src/three/world/letters.json";
const characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,'’-&!?:éÉ ";

const file = readFileSync(source);
const font = opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const units = (...values: (number | undefined)[]) =>
  values.map((value) => Math.round(((value ?? 0) * 1000) / font.unitsPerEm)).join(" ");

const letters = Object.fromEntries(
  [...characters].map((character) => {
    const glyph = font.charToGlyph(character);
    const outline = glyph.path.commands.map((command) => {
      if (command.type === "M" || command.type === "L") return command.type + units(command.x, command.y);
      if (command.type === "Q") return command.type + units(command.x1, command.y1, command.x, command.y);
      if (command.type === "C") {
        return command.type + units(command.x1, command.y1, command.x2, command.y2, command.x, command.y);
      }
      return "";
    });
    return [character, { width: Number(units(glyph.advanceWidth)), outline: outline.join("") }];
  }),
);

writeFileSync(target, `${JSON.stringify(letters)}\n`);
console.log(`${characters.length} characters written to ${target}`);
