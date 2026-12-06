/**
 * Nutrition worked out line by line. Each ingredient line carries its own
 * estimate for the amount as written (the whole recipe, not one serving), so
 * the site can add it up live: skip the cheddar, split it between 6, or plate
 * the chicken instead of the lamb.
 *
 * Shared by the server (which keeps the per-serving numbers in step with the
 * lines) and the recipe page (which does the live math).
 */
import { sectionTitle } from "./sections";
import type { LineNutrition, Nutrition } from "./types";

export interface Totals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

const ZERO: Totals = { calories: 0, protein: 0, carbs: 0, fat: 0 };

/**
 * Each ingredient's estimate, by position (null for section titles and lines
 * with none). Estimates pair with lines by exact text, in order, so two
 * identical lines ("1 tbsp olive oil" twice) each take their own.
 */
export function alignLines(ingredients: string[], entries: LineNutrition[]): (LineNutrition | null)[] {
  const unused = [...entries];
  return ingredients.map((line) => {
    if (sectionTitle(line)) return null;
    const i = unused.findIndex((e) => e.line.trim() === line.trim());
    return i === -1 ? null : unused.splice(i, 1)[0];
  });
}

/** True when every real ingredient line has an estimate. */
export function coversAll(ingredients: string[], aligned: (LineNutrition | null)[]): boolean {
  return ingredients.every((line, i) => sectionTitle(line) !== null || aligned[i] !== null);
}

/** The real lines that have no estimate yet. */
export function missingLines(ingredients: string[], entries: LineNutrition[]): string[] {
  const aligned = alignLines(ingredients, entries);
  return ingredients.filter((line, i) => sectionTitle(line) === null && aligned[i] === null);
}

export function addLine(total: Totals, line: LineNutrition, share: number): Totals {
  return {
    calories: total.calories + line.calories * share,
    protein: total.protein + line.protein * share,
    carbs: total.carbs + line.carbs * share,
    fat: total.fat + line.fat * share,
  };
}

/** The plate choices a recipe offers ("Chicken", "Lamb"), in the order they appear. */
export function choicesOf(entries: (LineNutrition | null)[]): string[] {
  const out: string[] = [];
  for (const e of entries) if (e?.choice && !out.includes(e.choice)) out.push(e.choice);
  return out;
}

export interface PlateOptions {
  /** How many plates the recipe is split into. */
  plates: number;
  /** One plate built with this choice; null for the average plate. */
  choice: string | null;
  /** Ingredient positions left out. */
  skip?: Set<number>;
}

/**
 * What one share of each line lands on a plate. Shared lines split across
 * every plate. With a choice picked, the plates are split evenly between the
 * choices: each choice's lines feed plates ÷ (number of choices), and the
 * other choices' lines aren't on this plate. The average plate is everything
 * ÷ plates, which is what the per-serving numbers show.
 */
export function plateShare(entry: LineNutrition, opts: PlateOptions, choices: string[]): number {
  if (!entry.choice || opts.choice === null || choices.length < 2) return 1 / opts.plates;
  if (entry.choice !== opts.choice) return 0;
  return choices.length / opts.plates;
}

/** One plate's nutrition, unrounded. */
export function plateTotals(aligned: (LineNutrition | null)[], opts: PlateOptions): Totals {
  const choices = choicesOf(aligned);
  return aligned.reduce<Totals>((total, entry, i) => {
    if (!entry || opts.skip?.has(i)) return total;
    return addLine(total, entry, plateShare(entry, opts, choices));
  }, ZERO);
}

/** Calories to the nearest 5, grams whole, as the site shows them. */
export function roundNutrition(t: Totals): Required<Nutrition> {
  return {
    calories: Math.round(t.calories / 5) * 5,
    protein: Math.round(t.protein),
    carbs: Math.round(t.carbs),
    fat: Math.round(t.fat),
  };
}

/**
 * The per-serving numbers the lines add up to, or null when a line has no
 * estimate or servings is unknown (then the stored numbers stand).
 */
export function servingFromLines(
  ingredients: string[],
  entries: LineNutrition[],
  servings: number | undefined,
): Required<Nutrition> | null {
  if (!servings || servings <= 0 || entries.length === 0) return null;
  const aligned = alignLines(ingredients, entries);
  if (!coversAll(ingredients, aligned)) return null;
  return roundNutrition(plateTotals(aligned, { plates: servings, choice: null }));
}
