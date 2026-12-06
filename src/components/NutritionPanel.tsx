import type { LineNutrition, Nutrition } from "@shared/types";
import { PlateControls, plateLabel, usePlate } from "./PlateBuilder";

/** kcal per gram: protein 4, carbs 4, fat 9. */
const KCAL = { protein: 4, carbs: 4, fat: 9 } as const;

const MACROS = [
  { key: "protein", label: "Protein", color: "bg-tomato" },
  { key: "carbs", label: "Carbs", color: "bg-mustard" },
  { key: "fat", label: "Fat", color: "bg-tile" },
] as const;

export function hasNutrition(n?: Nutrition): n is Nutrition {
  return Boolean(n && Object.values(n).some((v) => typeof v === "number"));
}

/** Calories implied by the macros (4/4/9), or undefined if any macro is missing. */
export function macroCalories(n: Nutrition): number | undefined {
  if (n.protein == null || n.carbs == null || n.fat == null) return undefined;
  return Math.round(n.protein * KCAL.protein + n.carbs * KCAL.carbs + n.fat * KCAL.fat);
}

const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

/**
 * Per-serving calories and macros, like a deli's nutrition card: calories big,
 * then protein / carbs / fat with a bar showing where the calories come from.
 * When each ingredient line has its own estimate, the numbers respond: split
 * it more ways, build a chicken or lamb plate, leave the cheddar out.
 */
export function NutritionPanel(props: {
  nutrition: Nutrition;
  ingredients: string[];
  lines?: LineNutrition[];
  servings?: number;
}) {
  const plate = usePlate(props.ingredients, props.lines, props.servings);
  const nutrition: Nutrition = plate?.nutrition ?? props.nutrition;
  const parts = MACROS.map((m) => ({ ...m, grams: nutrition[m.key] }));
  const known = parts.filter((p) => typeof p.grams === "number");
  const energy = known.map((p) => (p.grams as number) * KCAL[p.key]);
  const total = energy.reduce((a, b) => a + b, 0);

  return (
    <section
      className="mt-5 overflow-hidden rounded-2xl border-2 border-ink bg-paper shadow-sticker"
      aria-labelledby="nutrition-heading"
    >
      <div className="flex items-end justify-between gap-3 border-b-2 border-ink px-4 py-3">
        <div className="flex items-center gap-2.5">
          <h2 id="nutrition-heading" className="font-display text-2xl uppercase leading-none">
            Nutrition
          </h2>
          {/* Worked out from the ingredients, not measured. */}
          <span
            className="-rotate-3 rounded-sm border border-ink bg-mustard px-1 py-px text-[0.55rem] font-extrabold uppercase leading-none tracking-[0.1em]"
            title="Estimated from the ingredients"
          >
            <span aria-hidden>Est.</span>
            <span className="sr-only">Estimated</span>
          </span>
        </div>
        <span
          className={`text-xs font-extrabold uppercase tracking-wide ${plate?.changed ? "text-tomato" : "text-muted"}`}
        >
          {plateLabel(plate)}
        </span>
      </div>

      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 px-4 py-4">
        <div>
          <p className="font-display text-5xl leading-none">
            {typeof nutrition.calories === "number" ? Math.round(nutrition.calories) : "–"}
          </p>
          <p className="mt-1 text-xs font-extrabold uppercase tracking-wide">Calories</p>
        </div>

        <dl className="grid grid-cols-3 gap-2">
          {parts.map((p) => (
            <div key={p.key} className="rounded-xl border-2 border-ink px-1 py-2 text-center sm:px-2">
              <dd className="font-display text-2xl leading-none whitespace-nowrap">
                {typeof p.grams === "number" ? `${fmt(p.grams)}g` : "–"}
              </dd>
              <dt className="mt-1 flex items-center justify-center gap-1 text-[0.65rem] font-extrabold uppercase sm:text-[0.7rem] sm:tracking-wide">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full border border-ink ${p.color}`} aria-hidden />
                {p.label}
              </dt>
            </div>
          ))}
        </dl>
      </div>

      {/* Where the calories come from */}
      {total > 0 && (
        <div className="px-4 pb-4">
          <div
            className="flex h-4 overflow-hidden rounded-full border-2 border-ink"
            role="img"
            aria-label={known
              .map((p, i) => `${p.label} ${Math.round((energy[i] / total) * 100)}%`)
              .join(", ") + " of calories"}
          >
            {known.map((p, i) => (
              <span
                key={p.key}
                className={`${p.color} h-full border-ink [&:not(:last-child)]:border-r-2`}
                style={{ width: `${(energy[i] / total) * 100}%` }}
              />
            ))}
          </div>
          <p className="mt-1.5 text-xs font-semibold text-muted">
            {known.map((p, i) => `${p.label} ${Math.round((energy[i] / total) * 100)}%`).join(" · ")}{" "}
            of calories
          </p>
        </div>
      )}

      {plate && <PlateControls plate={plate} ingredients={props.ingredients} />}
    </section>
  );
}
