import { useEffect } from "react";

/**
 * Keep the screen on while `active` is true (Screen Wake Lock API).
 * Browsers drop the lock whenever the tab is hidden, so it is re-requested
 * when the page becomes visible again. `supported` is false on browsers
 * without the API, where the screen may still dim.
 */
export function useWakeLock(active: boolean): { supported: boolean } {
  const supported = typeof navigator !== "undefined" && "wakeLock" in navigator;

  useEffect(() => {
    if (!active || !supported) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    async function acquire() {
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) {
          await lock.release();
          return;
        }
        sentinel = lock;
      } catch {
        // Denied (low battery, tab not visible). Cooking mode still works without it.
      }
    }

    function onVisibility() {
      if (document.visibilityState === "visible" && (!sentinel || sentinel.released)) {
        void acquire();
      }
    }

    void acquire();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      void sentinel?.release();
    };
  }, [active, supported]);

  return { supported };
}
