import type { EnergyType } from "../../data/types.ts";
import { createColorlessWorld } from "./colorless.ts";
import { createDarknessWorld } from "./darkness.ts";
import { createDragonWorld } from "./dragon.ts";
import { createFightingWorld } from "./fighting.ts";
import { createFireWorld } from "./fire.ts";
import { createGrassWorld } from "./grass.ts";
import { createLightningWorld } from "./lightning.ts";
import { createMetalWorld } from "./metal.ts";
import { createPsychicWorld } from "./psychic.ts";
import { createWaterWorld } from "./water.ts";
import type { World } from "./world.ts";

export const worldBuilders: Record<EnergyType, () => World> = {
  fire: createFireWorld,
  water: createWaterWorld,
  grass: createGrassWorld,
  lightning: createLightningWorld,
  psychic: createPsychicWorld,
  fighting: createFightingWorld,
  darkness: createDarknessWorld,
  metal: createMetalWorld,
  dragon: createDragonWorld,
  colorless: createColorlessWorld,
};
