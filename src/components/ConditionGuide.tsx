import { Suspense, lazy, useRef, useState } from "react";
import type { Condition } from "../data/cards.ts";
import { conditionOrder, conditions } from "../data/conditions.ts";
import { canUseWebGL, useOnScreen, useReducedMotion } from "../lib/hooks.ts";
import "./ConditionGuide.css";

const WearStage = lazy(() => import("../three/WearStage.tsx"));

export function ConditionGuide({ paused }: { paused: boolean }) {
  const section = useRef<HTMLElement>(null);
  const near = useOnScreen(section, "300px");
  const still = useReducedMotion();
  const [grade, setGrade] = useState<Condition>("NM");
  const [seen, setSeen] = useState(false);
  if (near && !seen) setSeen(true);

  return (
    <section ref={section} className="guide" aria-labelledby="guide-title">
      <div className="guide__stage" aria-hidden>
        {seen && canUseWebGL() && (
          <Suspense fallback={null}>
            <WearStage wear={conditions[grade].wear} running={near && !paused} still={still} />
          </Suspense>
        )}
      </div>
      <div className="guide__text">
        <h2 id="guide-title">What each condition looks like</h2>
        <fieldset className="guide__grades">
          <legend>Pick a grade to wear the card down</legend>
          {conditionOrder.map((key) => (
            <label key={key} className="guide__grade">
              <input type="radio" name="condition" value={key} checked={grade === key} onChange={() => setGrade(key)} />
              <span>{conditions[key].label}</span>
            </label>
          ))}
        </fieldset>
        <p className="guide__detail" aria-live="polite">
          {conditions[grade].detail}
        </p>
      </div>
    </section>
  );
}
