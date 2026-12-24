/** Tosses a copy of the card into the bag button, so it is clear where it went. */
export function flyToBag(image: string, from: DOMRect) {
  // A modal covers the page, so the card has to fly inside whichever one is open.
  const layer = document.querySelector("dialog[open]") ?? document.body;
  const bag = layer.querySelector("[data-bag-button]");
  if (!bag || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const to = bag.getBoundingClientRect();
  const width = Math.min(from.width, 260);
  const height = width * 1.397;
  const card = document.createElement("img");
  card.src = image;
  card.alt = "";
  card.className = "flying-card";
  card.style.width = `${width}px`;
  layer.append(card);

  const start = { x: from.left + from.width / 2 - width / 2, y: from.top + from.height / 2 - height / 2 };
  const end = { x: to.left + to.width / 2 - width / 2, y: to.top + to.height / 2 - height / 2 };
  const at = (x: number, y: number, turn: number, scale: number) =>
    `translate(${x}px, ${y}px) perspective(900px) rotateY(${turn}deg) scale(${scale})`;
  const flight = card.animate(
    [
      { transform: at(start.x, start.y, 0, 1), opacity: 1 },
      { transform: at((start.x + end.x) / 2, Math.min(start.y, end.y) - 30, 220, 0.6), opacity: 1, offset: 0.55 },
      { transform: at(end.x, end.y, 400, 0.08), opacity: 0.6 },
    ],
    { duration: 720, easing: "cubic-bezier(0.45, 0, 0.3, 1)" },
  );
  flight.onfinish = () => {
    card.remove();
    bag.animate([{ transform: "scale(1)" }, { transform: "scale(1.14)" }, { transform: "scale(1)" }], {
      duration: 260,
      easing: "ease-out",
    });
  };
}
