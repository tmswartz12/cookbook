import type { Timers } from "../hooks/useTimers";
import { formatClock } from "../lib/stepSmarts";
import { Icon } from "./Icon";

interface Props {
  timers: Timers;
  /** Sit above the cooking slides' Back/Next bar. */
  raised: boolean;
}

/** Running timers, pinned bottom-right over everything, so they follow you between steps. */
export function TimerTray({ timers, raised }: Props) {
  if (timers.timers.length === 0) return null;
  return (
    <div
      className={`pointer-events-none fixed right-0 z-[60] flex max-w-full flex-col items-end gap-2 px-3 ${
        raised
          ? "bottom-[calc(max(1rem,env(safe-area-inset-bottom))_+_4.75rem)]"
          : "bottom-[max(1rem,env(safe-area-inset-bottom))]"
      }`}
      aria-label="Timers"
    >
      {timers.timers.map((t) => {
        const left = timers.secondsLeft(t);
        const done = left <= 0;
        return (
          <div
            key={t.id}
            role={done ? "alert" : "status"}
            className={`pointer-events-auto flex items-center gap-2 rounded-full border-2 border-ink py-1 pl-4 pr-1 shadow-sticker ${
              done ? "animate-pulse bg-tomato text-paper" : "bg-paper text-ink"
            }`}
          >
            <span className="text-xs font-extrabold uppercase tracking-wide">
              Step {t.step}
            </span>
            <span className="min-w-[4.5ch] font-display text-2xl leading-none tabular-nums">
              {done ? "Done!" : formatClock(left)}
            </span>
            <button
              type="button"
              onClick={() => timers.addMinute(t.id)}
              className="rounded-full border-2 border-current px-2 py-0.5 text-xs font-extrabold"
              aria-label={`Add a minute to step ${t.step}'s timer`}
            >
              +1 min
            </button>
            <button
              type="button"
              onClick={() => timers.dismiss(t.id)}
              className="grid h-8 w-8 place-items-center rounded-full"
              aria-label={done ? `Stop step ${t.step}'s alarm` : `Cancel step ${t.step}'s timer`}
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
