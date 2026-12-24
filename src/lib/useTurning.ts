import { type PointerEvent, useRef } from "react";
import type { Stage } from "../three/stage.ts";

/** Pointer handlers that let a finger or mouse turn the card on stage. */
export function useTurning(stage: Stage | null | undefined, onTurned?: () => void) {
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const dragged = useRef(false);

  const end = () => {
    if (drag.current?.moved) stage?.release();
    drag.current = null;
  };

  return {
    /** True for the click that ends a drag, so letting go of the card does not also press it. */
    wasDragged: () => dragged.current,
    handlers: {
      onPointerDown(event: PointerEvent) {
        dragged.current = false;
        if (event.button === 0) drag.current = { x: event.clientX, y: event.clientY, moved: false };
      },
      onPointerMove(event: PointerEvent) {
        const from = drag.current;
        if (!from) return;
        const dx = event.clientX - from.x;
        const dy = event.clientY - from.y;
        if (!from.moved) {
          if (Math.hypot(dx, dy) < 5) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          from.moved = dragged.current = true;
          stage?.grab();
          onTurned?.();
        }
        stage?.drag(dx, dy);
        from.x = event.clientX;
        from.y = event.clientY;
      },
      onPointerUp: end,
      onPointerCancel: end,
    },
  };
}
