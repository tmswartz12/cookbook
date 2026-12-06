import { useState } from "react";
import { formatAmount, scaleIngredient } from "../lib/scaleIngredient";

const SCALES = [0.5, 1, 2, 3];

interface Props {
  ingredients: string[];
  servings?: number;
}

/** Ingredients with tap-to-check and a ½× / 1× / 2× / 3× batch scaler. */
export function IngredientList({ ingredients, servings }: Props) {
  const [scale, setScale] = useState(1);
  const [checked, setChecked] = useState<Set<number>>(new Set());

  function toggle(i: number) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  return (
    // Desktop: stays beside the steps while you scroll; a long list scrolls inside itself.
    <section className="md:sticky md:top-4 md:max-h-[calc(100vh-2rem)] md:self-start md:overflow-y-auto">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-semibold">Ingredients</h2>
        {servings ? (
          <span className="text-sm text-muted">Serves {formatAmount(servings * scale)}</span>
        ) : null}
      </div>

      <div className="mt-2 flex gap-1.5" role="group" aria-label="Scale the recipe">
        {SCALES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setScale(s)}
            aria-pressed={scale === s}
            className={scale === s ? "chip chip-active" : "chip"}
          >
            {s === 0.5 ? "½" : s}×
          </button>
        ))}
      </div>

      <ul className="mt-3 space-y-2">
        {ingredients.map((ing, i) => (
          <li key={i}>
            <label className="flex cursor-pointer items-start gap-2 text-ink">
              <input
                type="checkbox"
                checked={checked.has(i)}
                onChange={() => toggle(i)}
                className="mt-1 h-4 w-4 accent-herb"
              />
              <span className={checked.has(i) ? "text-muted line-through" : ""}>
                {scaleIngredient(ing, scale)}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
