import { useCallback, useEffect, useState } from "react";
import { BagProvider } from "./bag/BagContext.tsx";
import { BagDrawer } from "./components/BagDrawer.tsx";
import { CardViewer } from "./components/CardViewer.tsx";
import { Catalog } from "./components/Catalog.tsx";
import { ConditionGuide } from "./components/ConditionGuide.tsx";
import { Footer } from "./components/Footer.tsx";
import { Header } from "./components/Header.tsx";
import { Hero } from "./components/Hero.tsx";
import { cards } from "./data/cards.ts";
import { type EnergyType, energyTypes } from "./data/types.ts";
import { useCardParam } from "./lib/hooks.ts";
import { typeVars } from "./lib/typeVars.ts";

const featured = cards.filter((card) => card.featured);

/** Colours the browser's own bars and the space past the ends of the page. */
function usePageColors(bars: EnergyType, ground: EnergyType) {
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", energyTypes[bars].sky[0]);
    document.documentElement.style.backgroundColor = energyTypes[ground].deep;
  }, [bars, ground]);
}

export function App() {
  const { slug, open, close } = useCardParam();
  const [active, setActive] = useState(0);
  const [filter, setFilter] = useState<EnergyType | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const wanted = cards.find((card) => card.slug === slug);
  // The viewer stays until its card has flown back, even though the address has already changed.
  const [viewing, setViewing] = useState(wanted);
  if (wanted && wanted !== viewing) setViewing(wanted);
  const finishClosing = useCallback(() => setViewing(undefined), []);
  const openBag = useCallback(() => setBagOpen(true), []);
  // The card on show colours the page, until the visitor picks a type of their own in the catalog.
  const heroType = featured[active].type;
  const pageType = filter ?? heroType;
  usePageColors(viewing?.type ?? heroType, viewing?.type ?? pageType);

  return (
    <BagProvider>
      <div className="page" style={typeVars(pageType)} data-viewing={wanted ? true : undefined}>
        <Header heroType={heroType} pageType={pageType} onOpenBag={openBag} />
        <main>
          <Hero cards={featured} active={active} onSelect={setActive} onOpen={open} />
          <Catalog type={filter} onType={setFilter} onOpen={open} />
          <ConditionGuide paused={Boolean(viewing) || bagOpen} />
        </main>
        <Footer type={pageType} />
        {viewing && (
          <CardViewer
            card={viewing}
            closing={!wanted}
            onClose={close}
            onClosed={finishClosing}
            onOpenBag={openBag}
          />
        )}
        <BagDrawer open={bagOpen} onClose={() => setBagOpen(false)} type={viewing?.type ?? pageType} />
      </div>
    </BagProvider>
  );
}
