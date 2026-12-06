import { useMemo, useState } from "react";
import { sectionTitle } from "@shared/sections";
import {
  alignLines,
  choicesOf,
  coversAll,
  plateShare,
  plateTotals,
  roundNutrition,
} from "@shared/nutritionMath";
import type { LineNutrition, Nutrition } from "@shared/types";
import { Icon } from "./Icon";

const MAX_PLATES = 50;

/**
 * The live side of the nutrition card, when every ingredient line has its own
 * estimate: how many plates it's split between, which plate you're building
 * (chicken or lamb), and lines you leave out. Null when the lines don't cover
 * the recipe, so the stored per-serving numbers stand.
 */
export function usePlate(ingredients: string[], lines: LineNutrition[] | undefined, servings?: number) {
  const aligned = useMemo(() => alignLines(ingredients, lines ?? []), [ingredients, lines]);
  const live = Boolean(lines?.length) && Boolean(servings) && coversAll(ingredients, aligned);
  const choices = useMemo(() => choicesOf(aligned), [aligned]);
  const [plates, setPlates] = useState(servings ?? 1);
  const [choice, setChoice] = useState<string | null>(null);
  const [skip, setSkip] = useState<Set<number>>(new Set());

  if (!live) return null;
  const opts = { plates, choice, skip };
  const nutrition: Required<Nutrition> = roundNutrition(plateTotals(aligned, opts));
  const toggle = (i: number) =>
    setSkip((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  return {
    aligned,
    choices: choices.length >= 2 ? choices : [],
    servings: servings ?? 1,
    plates,
    setPlates: (n: number) => setPlates(Math.min(MAX_PLATES, Math.max(1, n))),
    choice,
    setChoice,
    skip,
    toggle,
    resetSkip: () => setSkip(new Set()),
    share: (entry: LineNutrition) => plateShare(entry, opts, choices),
    nutrition,
    changed: plates !== servings || choice !== null || skip.size > 0,
  };
}

export type Plate = NonNullable<ReturnType<typeof usePlate>>;

/** What the numbers are for: "Per serving", or the plate you've built. */
export function plateLabel(plate: Plate | null): string {
  if (!plate || !plate.changed) return "Per serving";
  return plate.choice ? `Per ${plate.choice.toLowerCase()} plate` : "Per plate";
}

/** Split, plate choice, and the line-by-line math with tap-to-skip. */
export function PlateControls({ plate, ingredients }: { plate: Plate; ingredients: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-3 border-t-2 border-dashed border-line px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-extrabold">Split between</span>
          <div className="flex items-center rounded-full border-2 border-ink">
            <button
              type="button"
              onClick={() => plate.setPlates(plate.plates - 1)}
              disabled={plate.plates <= 1}
              className="grid h-8 w-8 place-items-center font-extrabold disabled:opacity-30"
              aria-label="One fewer plate"
            >
              −
            </button>
            <span className="min-w-[2ch] text-center font-display text-xl leading-none" aria-live="polite">
              {plate.plates}
            </span>
            <button
              type="button"
              onClick={() => plate.setPlates(plate.plates + 1)}
              className="grid h-8 w-8 place-items-center font-extrabold"
              aria-label="One more plate"
            >
              +
            </button>
          </div>
        </div>
        {plate.choices.length > 0 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Build your plate">
            {[...plate.choices, null].map((c) => (
              <button
                key={c ?? "average"}
                type="button"
                onClick={() => plate.setChoice(c)}
                aria-pressed={plate.choice === c}
                className={plate.choice === c ? "chip chip-active" : "chip"}
              >
                {c ?? "Average"}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="ml-auto inline-flex items-center gap-1 whitespace-nowrap text-sm font-extrabold text-tile underline decoration-2 underline-offset-2"
        >
          {open ? "Hide the math" : "See the math"}
          <Icon name="chevronDown" className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      {open && <LineMath plate={plate} ingredients={ingredients} />}
    </div>
  );
}

function LineMath({ plate, ingredients }: { plate: Plate; ingredients: string[] }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs text-muted">Tap a line to leave it out. Calories on your plate:</p>
        {plate.skip.size > 0 && (
          <button
            type="button"
            onClick={plate.resetSkip}
            className="text-xs font-bold text-muted underline decoration-2 underline-offset-2"
          >
            Put everything back
          </button>
        )}
      </div>
      <ul className="mt-2 divide-y divide-dashed divide-line text-sm">
        {ingredients.map((line, i) => {
          const title = sectionTitle(line);
          if (title) {
            return (
              <li key={i} className="pb-1 pt-2 font-display uppercase tracking-wide text-tomato">
                {title}
              </li>
            );
          }
          const entry = plate.aligned[i];
          if (!entry) return null;
          const share = plate.share(entry);
          if (share === 0) return null; // another plate's option
          const off = plate.skip.has(i);
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => plate.toggle(i)}
                aria-pressed={!off}
                className="flex w-full items-baseline justify-between gap-3 py-1.5 text-left"
              >
                <span className={off ? "text-muted line-through decoration-2" : ""}>{line}</span>
                <span className={`flex-none tabular-nums font-bold ${off ? "text-muted line-through" : ""}`}>
                  {Math.round(entry.calories * share)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
