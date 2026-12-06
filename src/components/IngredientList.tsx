import { formatAmount, scaleIngredient } from "../lib/scaleIngredient";
import type { IngredientChecklist } from "../hooks/useIngredientChecklist";

const SCALES = [0.5, 1, 2, 3];

/** ½× / 1× / 2× / 3× batch buttons. */
export function ScaleChips({ scale, setScale }: Pick<IngredientChecklist, "scale" | "setScale">) {
  return (
    <div className="flex gap-1.5" role="group" aria-label="Scale the recipe">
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
  );
}

interface ItemsProps {
  ingredients: string[];
  checklist: IngredientChecklist;
  /** Bigger rows for the phone cooking slides. */
  large?: boolean;
}

/** Tap-to-check ingredient rows, amounts scaled to the chosen batch. */
export function IngredientItems({ ingredients, checklist, large = false }: ItemsProps) {
  const { scale, checked, toggle } = checklist;
  return (
    <ul className={large ? "space-y-3" : "space-y-2"}>
      {ingredients.map((ing, i) => (
        <li key={i}>
          <label
            className={`flex cursor-pointer items-start gap-3 text-ink ${large ? "text-lg" : ""}`}
          >
            <input
              type="checkbox"
              checked={checked.has(i)}
              onChange={() => toggle(i)}
              className={`mt-1 flex-none accent-herb ${large ? "h-5 w-5" : "h-4 w-4"}`}
            />
            <span className={checked.has(i) ? "text-muted line-through" : ""}>
              {scaleIngredient(ing, scale)}
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}

interface Props {
  ingredients: string[];
  servings?: number;
  checklist: IngredientChecklist;
}

/** The recipe page's ingredient column. */
export function IngredientList({ ingredients, servings, checklist }: Props) {
  return (
    // Desktop: stays beside the steps while you scroll; a long list scrolls inside itself.
    <section className="md:sticky md:top-4 md:max-h-[calc(100vh-2rem)] md:self-start md:overflow-y-auto">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-semibold">Ingredients</h2>
        {servings ? (
          <span className="text-sm text-muted">Serves {formatAmount(servings * checklist.scale)}</span>
        ) : null}
      </div>
      <div className="mt-2">
        <ScaleChips scale={checklist.scale} setScale={checklist.setScale} />
      </div>
      <div className="mt-3">
        <IngredientItems ingredients={ingredients} checklist={checklist} />
      </div>
    </section>
  );
}
