import { shop } from "../shop.config.ts";
import "./Footer.css";

export function Footer() {
  return (
    <footer className="footer">
      <p className="footer__name">{shop.name}</p>
      <p>
        {shop.name} is an independent seller and is not affiliated with The Pokémon Company, Nintendo, Creatures or GAME
        FREAK. Pokémon and card names are trademarks of their owners.
      </p>
    </footer>
  );
}
