import { type EnergyType, energyTypes } from "../data/types.ts";

export function TypeIcon({ type }: { type: EnergyType }) {
  return (
    <svg className="type-icon" viewBox="0 0 100 100" aria-hidden>
      <path fillRule="evenodd" d={energyTypes[type].icon} />
    </svg>
  );
}
