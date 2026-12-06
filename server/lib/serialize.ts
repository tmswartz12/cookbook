import type { Recipe as RecipeType, Suggestion as SuggestionType } from "@shared/types";

/** Convert a lean/raw Mongo recipe document into the shared Recipe API shape. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeRecipe(doc: any): RecipeType {
  return {
    _id: String(doc._id),
    title: doc.title,
    slug: doc.slug,
    description: doc.description ?? undefined,
    dateCooked: toISO(doc.dateCooked),
    heroImage: doc.heroImage ?? undefined,
    gallery: doc.gallery ?? [],
    ingredients: doc.ingredients ?? [],
    steps: doc.steps ?? [],
    tags: doc.tags ?? [],
    cuisine: doc.cuisine ?? undefined,
    prepMinutes: doc.prepMinutes ?? undefined,
    cookMinutes: doc.cookMinutes ?? undefined,
    servings: doc.servings ?? undefined,
    nutrition: cleanNutrition(doc.nutrition),
    ingredientNutrition: cleanLines(doc.ingredientNutrition),
    rating: doc.rating ?? undefined,
    makeAgain: Boolean(doc.makeAgain),
    notes: doc.notes ?? undefined,
    sourceUrl: doc.sourceUrl ?? undefined,
    recommendedBy: doc.recommendedBy
      ? { name: doc.recommendedBy.name, instagram: doc.recommendedBy.instagram ?? undefined }
      : undefined,
    cookedFor: doc.cookedFor ?? [],
    createdBy: doc.createdBy,
    createdAt: toISO(doc.createdAt),
    updatedAt: toISO(doc.updatedAt),
  };
}

/** Convert a lean/raw Mongo suggestion document into the shared API shape. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeSuggestion(doc: any): SuggestionType {
  return {
    _id: String(doc._id),
    name: doc.name,
    title: doc.title,
    description: doc.description ?? undefined,
    instagram: doc.instagram ?? undefined,
    sourceUrl: doc.sourceUrl ?? undefined,
    cooked: Boolean(doc.cooked),
    createdAt: toISO(doc.createdAt),
    updatedAt: toISO(doc.updatedAt),
  };
}

/** Drop empty nutrition ({} or all-null) so the client sees undefined. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function cleanNutrition(n: any): RecipeType["nutrition"] {
  if (!n) return undefined;
  const out: NonNullable<RecipeType["nutrition"]> = {};
  for (const k of ["calories", "protein", "carbs", "fat"] as const) {
    if (typeof n[k] === "number") out[k] = n[k];
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function cleanLines(lines: any): RecipeType["ingredientNutrition"] {
  if (!Array.isArray(lines) || lines.length === 0) return undefined;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return lines.map((l: any) => ({
    line: l.line,
    calories: l.calories,
    protein: l.protein,
    carbs: l.carbs,
    fat: l.fat,
    ...(l.choice ? { choice: l.choice } : {}),
  }));
}

function toISO(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return "";
}
