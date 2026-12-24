import { useState } from "react";
import { BagProvider } from "./bag/BagContext.tsx";
import { BagDrawer } from "./components/BagDrawer.tsx";
import { CardViewer } from "./components/CardViewer.tsx";
import { Catalog } from "./components/Catalog.tsx";
import { ConditionGuide } from "./components/ConditionGuide.tsx";
import { Footer } from "./components/Footer.tsx";
import { Header } from "./components/Header.tsx";
import { Hero } from "./components/Hero.tsx";
import { cards } from "./data/cards.ts";
import { useCardParam } from "./lib/hooks.ts";

const featured = cards.filter((card) => card.featured);

export function App() {
  const { slug, open, close } = useCardParam();
  const [bagOpen, setBagOpen] = useState(false);
  const [world, setWorld] = useState(featured[0].type);
  const openCard = cards.find((card) => card.slug === slug);
  const covered = Boolean(openCard) || bagOpen;

  return (
    <BagProvider>
      <Header over={world} onOpenBag={() => setBagOpen(true)} />
      <main>
        <Hero cards={featured} paused={covered} onOpen={open} onWorldChange={setWorld} />
        <Catalog onOpen={open} />
        <ConditionGuide paused={covered} />
      </main>
      <Footer />
      {openCard && (
        <CardViewer key={openCard.slug} card={openCard} onClose={close} onOpenBag={() => setBagOpen(true)} />
      )}
      <BagDrawer open={bagOpen} onClose={() => setBagOpen(false)} />
    </BagProvider>
  );
}
