import { type CSSProperties, useEffect, useRef, useState } from "react";
import { cards } from "../data/cards.ts";
import { conditionOrder, conditions } from "../data/conditions.ts";
import { canUseWebGL, useOnScreen, useReducedMotion } from "../lib/hooks.ts";
import "./ConditionGuide.css";

type WearStage = Awaited<ReturnType<typeof loadStage>>;
const loadStage = async (canvas: HTMLCanvasElement) => {
  const { createWearStage } = await import("../three/wearStage.ts");
  // Wear shows best on a dark card printed right to the edge.
  return createWearStage(canvas, cards.find((card) => card.slug === "charizard-ex-151") ?? cards[0]);
};

const last = conditionOrder.length - 1;

/** Blends between two grades, so the card wears down smoothly as the slider moves. */
function wearAt(position: number) {
  const from = Math.floor(position);
  const { wear } = conditions[conditionOrder[from]];
  const next = conditions[conditionOrder[Math.min(from + 1, last)]].wear;
  return wear + (next - wear) * (position - from);
}

export function ConditionGuide({ paused }: { paused: boolean }) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const near = useOnScreen(section, "300px");
  const still = useReducedMotion();
  const [stage, setStage] = useState<WearStage | null>(null);
  const [position, setPosition] = useState(0);
  const [seen, setSeen] = useState(false);
  if (near && !seen) setSeen(true);
  const grade = conditions[conditionOrder[Math.round(position)]];

  useEffect(() => {
    if (!seen || !canvas.current || !canUseWebGL()) return;
    let current = true;
    let made: WearStage | undefined;
    loadStage(canvas.current).then((ready) => {
      made = ready;
      if (current) setStage(ready);
      else ready.dispose();
    });
    return () => {
      current = false;
      made?.dispose();
    };
  }, [seen]);

  useEffect(() => stage?.setStill(still), [stage, still]);
  useEffect(() => stage?.setRunning(near && !paused), [stage, near, paused]);
  useEffect(() => stage?.setWear(wearAt(position)), [stage, position]);

  return (
    <section ref={section} id="condition" className="guide" aria-labelledby="guide-title">
      <div className="guide__stage" aria-hidden>
        <canvas ref={canvas} />
      </div>
      <div className="guide__text">
        <h2 id="guide-title">What each condition looks like</h2>
        <label className="guide__slider" style={{ "--worn": position / last } as CSSProperties}>
          <span>Slide to wear the card down</span>
          <input
            type="range"
            min={0}
            max={last}
            step={0.01}
            value={position}
            aria-valuetext={grade.label}
            onChange={(event) => setPosition(Number(event.target.value))}
            onKeyDown={(event) => {
              // Arrow keys move one whole grade at a time.
              const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
              if (!step) return;
              event.preventDefault();
              setPosition(Math.max(0, Math.min(last, Math.round(position) + step)));
            }}
          />
          <span className="guide__marks" aria-hidden>
            {conditionOrder.map((key, i) => (
              <span key={key} data-current={i === Math.round(position) || undefined}>
                {key}
              </span>
            ))}
          </span>
        </label>
        <div className="guide__grade">
          <h3>{grade.label}</h3>
          <p>{grade.detail}</p>
        </div>
      </div>
    </section>
  );
}
