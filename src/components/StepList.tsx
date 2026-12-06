import { useState } from "react";
import { Icon } from "./Icon";

interface Props {
  steps: string[];
  /** In cooking mode the next unfinished step is highlighted and text is larger. */
  cooking: boolean;
}

/** Numbered steps; tap one to mark it done. */
export function StepList({ steps, cooking }: Props) {
  const [done, setDone] = useState<Set<number>>(new Set());
  const current = cooking ? steps.findIndex((_, i) => !done.has(i)) : -1;

  function toggle(i: number) {
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  return (
    <section>
      <div className="flex items-end justify-between gap-2">
        <h2 className="font-display text-4xl uppercase leading-none">Steps</h2>
        {done.size > 0 && (
          <button
            type="button"
            onClick={() => setDone(new Set())}
            className="inline-flex items-center gap-1 text-sm font-bold text-muted underline decoration-2 underline-offset-2 hover:text-ink"
          >
            <Icon name="reset" className="h-4 w-4" /> Reset steps
          </button>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">Tap a step when it's done.</p>
      <ol className="mt-4 space-y-3">
        {steps.map((step, i) => {
          const isDone = done.has(i);
          const isCurrent = i === current;
          return (
            <li key={i} id={`step-${i + 1}`}>
              <button
                type="button"
                onClick={() => toggle(i)}
                aria-pressed={isDone}
                aria-current={isCurrent ? "step" : undefined}
                className={[
                  "flex w-full gap-4 rounded-2xl border-2 p-3 text-left transition sm:p-4",
                  isCurrent
                    ? "border-ink bg-mustard shadow-sticker"
                    : isDone
                      ? "border-transparent bg-transparent"
                      : "border-ink bg-paper hover:shadow-sticker-sm",
                  cooking ? "text-lg" : "",
                ].join(" ")}
              >
                <span
                  className={[
                    "grid h-11 w-11 flex-none place-items-center rounded-full border-2 font-display text-2xl leading-none",
                    isDone ? "border-ink/30 bg-line text-muted" : "border-ink bg-tomato text-paper",
                  ].join(" ")}
                >
                  {isDone ? <Icon name="check" className="h-5 w-5" /> : i + 1}
                </span>
                <span className={isDone ? "pt-2 text-muted line-through decoration-2" : "pt-2 leading-relaxed"}>
                  {step}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
