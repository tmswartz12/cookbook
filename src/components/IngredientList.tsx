import { sectionTitle, withoutTitles } from "@shared/sections";
import { formatAmount, scaleIngredient } from "../lib/scaleIngredient";
import type { IngredientChecklist } from "../hooks/useIngredientChecklist";
import { Icon } from "./Icon";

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

/** Tap-to-check ingredient rows, amounts scaled to the chosen batch. "Sauce:" lines are headings. */
export function IngredientItems({ ingredients, checklist, large = false }: ItemsProps) {
  const { scale, checked, toggle } = checklist;
  return (
    <ul className="divide-y-2 divide-dashed divide-line">
      {ingredients.map((ing, i) => {
        const title = sectionTitle(ing);
        if (title) return <SectionHeading key={i} title={title} large={large} />;
        const on = checked.has(i);
        return (
          <li key={i}>
            <label
              className={`flex cursor-pointer items-start gap-3 text-ink ${large ? "py-3 text-lg" : "py-2.5"}`}
            >
              <input type="checkbox" checked={on} onChange={() => toggle(i)} className="peer sr-only" />
              {/* Our own box: big, inked, and it gets the focus ring. */}
              <span
                className={`mt-0.5 grid flex-none place-items-center rounded-md border-2 border-ink transition
                  peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tile
                  ${large ? "h-7 w-7" : "h-6 w-6"} ${on ? "bg-mustard" : "bg-paper"}`}
                aria-hidden
              >
                {on && <Icon name="check" className="h-4 w-4" />}
              </span>
              <span className={on ? "text-muted line-through decoration-2" : ""}>
                {scaleIngredient(ing, scale)}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

/** A section title inside a list ("Sauce"), shown as a small heading. */
export function SectionHeading({ title, large = false }: { title: string; large?: boolean }) {
  return (
    <li className="pb-1 pt-4 first:pt-1">
      <h3
        className={`font-display uppercase leading-none tracking-wide text-tomato ${large ? "text-2xl" : "text-xl"}`}
      >
        {title}
      </h3>
    </li>
  );
}

interface Props {
  ingredients: string[];
  servings?: number;
  checklist: IngredientChecklist;
}

/** The recipe page's ingredient column. */
export function IngredientList({ ingredients, servings, checklist }: Props) {
  const done = checklist.checked.size;
  const total = withoutTitles(ingredients).length;
  return (
    // Desktop: stays beside the steps while you scroll; a long list scrolls inside itself.
    <section className="sticker self-start p-5 md:sticky md:top-28 md:max-h-[calc(100vh-8rem)] md:overflow-y-auto">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="font-display text-4xl uppercase leading-none">Ingredients</h2>
        <span className="text-sm font-bold text-muted">
          {servings ? `Serves ${formatAmount(servings * checklist.scale)}` : null}
          {servings && done > 0 ? " · " : null}
          {done > 0 ? `${done}/${total} ready` : null}
        </span>
      </div>
      <div className="mt-3">
        <ScaleChips scale={checklist.scale} setScale={checklist.setScale} />
      </div>
      <div className="mt-2">
        <IngredientItems ingredients={ingredients} checklist={checklist} />
      </div>
    </section>
  );
}
