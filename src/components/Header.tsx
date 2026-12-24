import type { EnergyType } from "../data/types.ts";
import { typeVars } from "../lib/typeVars.ts";
import { shop } from "../shop.config.ts";
import { BagButton } from "./BagButton.tsx";
import "./Header.css";

interface HeaderProps {
  /** The type on show underneath, which decides the colour of the shop name. */
  over: EnergyType;
  onOpenBag: () => void;
}

export function Header({ over, onOpenBag }: HeaderProps) {
  return (
    <header className="header" style={typeVars(over)}>
      <a className="header__name" href="/">
        <svg viewBox="0 0 64 64" aria-hidden>
          <path d="M32 2c3.500 19.500 10.500 26.500 30 30-19.500 3.500-26.500 10.500-30 30-3.500-19.500-10.500-26.500-30-30 19.500-3.500 26.500-10.500 30-30z" />
        </svg>
        {shop.name}
      </a>
      <div className="header__bag">
        <BagButton onClick={onOpenBag} />
      </div>
    </header>
  );
}
