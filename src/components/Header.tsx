import { useEffect, useRef, useState } from "react";
import type { EnergyType } from "../data/types.ts";
import { typeVars } from "../lib/typeVars.ts";
import { BagButton } from "./BagButton.tsx";
import { Brand } from "./Brand.tsx";
import "./Header.css";

interface HeaderProps {
  /** The type on show at the top of the page. */
  heroType: EnergyType;
  /** The type that colours the rest of the page. */
  pageType: EnergyType;
  onOpenBag: () => void;
}

export function Header({ heroType, pageType, onOpenBag }: HeaderProps) {
  const header = useRef<HTMLElement>(null);
  const [pastHero, setPastHero] = useState(false);

  // The bar gets a background once the page has moved under it, in the colours of what is below.
  useEffect(() => {
    const update = () => {
      header.current?.toggleAttribute("data-raised", scrollY > 24);
      setPastHero(scrollY > innerHeight - 90);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);

  return (
    <header ref={header} className="header" style={typeVars(pastHero ? pageType : heroType)}>
      <Brand onHome={() => scrollTo({ top: 0 })} />
      <nav className="header__links" aria-label="Sections">
        <a href="#cards">All cards</a>
        <a href="#condition">Condition guide</a>
      </nav>
      <BagButton onClick={onOpenBag} />
    </header>
  );
}
