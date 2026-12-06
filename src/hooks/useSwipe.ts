import { useRef, type TouchEvent } from "react";

const MIN_DISTANCE = 50; // px

/**
 * Horizontal swipe handlers for a touch surface. A swipe counts only when it
 * travels MIN_DISTANCE sideways and more sideways than up/down, so scrolling a
 * long step's text never flips the slide.
 */
export function useSwipe(onLeft: () => void, onRight: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);

  return {
    onTouchStart(e: TouchEvent) {
      const t = e.touches[0];
      start.current = { x: t.clientX, y: t.clientY };
    },
    onTouchEnd(e: TouchEvent) {
      const from = start.current;
      start.current = null;
      if (!from) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - from.x;
      const dy = t.clientY - from.y;
      if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) <= Math.abs(dy)) return;
      if (dx < 0) onLeft();
      else onRight();
    },
  };
}
