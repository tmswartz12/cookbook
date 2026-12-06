import { useState } from "react";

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
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-semibold">Steps</h2>
        {done.size > 0 && (
          <button
            type="button"
            onClick={() => setDone(new Set())}
            className="text-sm text-muted underline"
          >
            Reset steps
          </button>
        )}
      </div>
      <ol className="mt-3 space-y-2">
        {steps.map((step, i) => {
          const isDone = done.has(i);
          const isCurrent = i === current;
          return (
            <li key={i} id={`step-${i + 1}`}>
              <button
                type="button"
                onClick={() => toggle(i)}
                aria-pressed={isDone}
                className={[
                  "flex w-full gap-3 rounded-xl border p-2 text-left transition",
                  isCurrent ? "border-herb bg-herb/10" : "border-transparent",
                  cooking ? "text-lg" : "",
                ].join(" ")}
              >
                <span
                  className={[
                    "grid h-7 w-7 flex-none place-items-center rounded-full font-body text-sm font-semibold",
                    isDone ? "bg-line text-muted" : "bg-herb text-paper",
                  ].join(" ")}
                >
                  {isDone ? "✓" : i + 1}
                </span>
                <span className={isDone ? "pt-0.5 text-muted line-through" : "pt-0.5"}>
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
