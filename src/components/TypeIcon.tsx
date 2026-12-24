import { type EnergyType, energyTypes } from "../data/types.ts";
import { typeVars } from "../lib/typeVars.ts";

/** The round symbol of an energy type, in its own colours. */
export function TypeIcon({ type }: { type: EnergyType }) {
  return (
    <span className="type-icon" style={typeVars(type)}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <path fillRule="evenodd" d={energyTypes[type].icon} />
      </svg>
    </span>
  );
}
