import { useEffect, useState } from "react";
import type { Stage } from "../three/stage.ts";
import { canUseWebGL, useReducedMotion } from "./hooks.ts";

let loading: Promise<Stage | null> | undefined;
let loaded: Stage | null | undefined;

const load = () => {
  loading ??= import("../three/stage.ts")
    .then(({ createStage }) => createStage())
    .catch(() => null)
    .then((stage) => {
      loaded = stage;
      return stage;
    });
  return loading;
};

/** The shared 3D stage. Undefined while it loads, and null where 3D is not available. */
export function useStage() {
  const [stage, setStage] = useState(() => (canUseWebGL() ? loaded : null));
  const still = useReducedMotion();

  useEffect(() => {
    if (stage !== undefined) return;
    let current = true;
    load().then((ready) => current && setStage(ready));
    return () => {
      current = false;
    };
  }, [stage]);

  useEffect(() => stage?.setStill(still), [stage, still]);
  return stage;
}
