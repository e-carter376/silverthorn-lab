import type { EnergyType } from "../data/types.ts";
import { landscape } from "../lib/typeVars.ts";
import { shop } from "../shop.config.ts";
import "./Footer.css";

/** The page ends where it began, in the landscape of the card on show. */
export function Footer({ type }: { type: EnergyType }) {
  return (
    <footer className="footer">
      <div className="footer__scene">
        <picture>
          <source media="(max-width: 700px)" srcSet={landscape(type, "small")} width={640} height={736} />
          <img src={landscape(type)} alt="" width={1760} height={990} loading="lazy" />
        </picture>
        <p className="footer__name solid" data-name={shop.name}>
          {shop.name}
        </p>
      </div>
      <p className="footer__note">
        {shop.name} is an independent seller and is not affiliated with The Pokémon Company, Nintendo, Creatures or GAME
        FREAK. Pokémon and card names are trademarks of their owners.
      </p>
    </footer>
  );
}
