import type { MouseEvent } from "react";
import { shop } from "../shop.config.ts";
import "./Brand.css";

/** The shop's name and star. A click leads back to the top of the shop without loading it again. */
export function Brand({ onHome }: { onHome: () => void }) {
  const goHome = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onHome();
  };
  return (
    <a className="brand" href="/" onClick={goHome}>
      <svg viewBox="0 0 64 64" aria-hidden>
        <path d="M32 2c3.500 19.500 10.500 26.500 30 30-19.500 3.500-26.500 10.500-30 30-3.500-19.500-10.500-26.500-30-30 19.500-3.500 26.500-10.500 30-30z" />
      </svg>
      {shop.name}
    </a>
  );
}
