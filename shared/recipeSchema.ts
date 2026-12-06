import type { Recipe } from "./types";
import { cloudinaryUrl } from "./share";
import { stepItems, withoutTitles } from "./sections";

/** Square, 4:3 and 16:9 crops of the hero photo: Google picks the shape it
 *  needs for each results layout, and asks for all three. */
const SCHEMA_IMAGE_TRANSFORMS = [
  "f_jpg,q_auto,c_fill,w_1200,h_1200,g_auto",
  "f_jpg,q_auto,c_fill,w_1200,h_900,g_auto",
  "f_jpg,q_auto,c_fill,w_1200,h_675,g_auto",
];

function isoMinutes(minutes: number | undefined): string | undefined {
  return minutes && minutes > 0 ? `PT${Math.round(minutes)}M` : undefined;
}

/** Per-serving NutritionInformation, or undefined when nothing is filled in. */
function nutritionLd(n: Recipe["nutrition"]): Record<string, unknown> | undefined {
  if (!n) return undefined;
  const grams = (v?: number) => (typeof v === "number" ? `${v} g` : undefined);
  const out = {
    "@type": "NutritionInformation",
    servingSize: "1 serving",
    calories: typeof n.calories === "number" ? `${Math.round(n.calories)} calories` : undefined,
    proteinContent: grams(n.protein),
    carbohydrateContent: grams(n.carbs),
    fatContent: grams(n.fat),
  };
  const filled = [out.calories, out.proteinContent, out.carbohydrateContent, out.fatContent];
  return filled.some(Boolean) ? out : undefined;
}

/**
 * Schema.org Recipe JSON-LD, so search engines can show the recipe as a rich
 * result (photo, time, ingredients). Our own star rating is left out on
 * purpose: Google treats a site rating its own content as a self-serving
 * review, and that can cost the page its rich result.
 */
export function recipeJsonLd(
  recipe: Recipe,
  opts: { url: string; siteName: string; cloudName?: string },
): Record<string, unknown> {
  const image = recipe.heroImage
    ? SCHEMA_IMAGE_TRANSFORMS.map((t) =>
        cloudinaryUrl(opts.cloudName, recipe.heroImage!.publicId, t),
      ).filter(Boolean)
    : [];
  const total = (recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0);
  const ingredients = withoutTitles(recipe.ingredients);
  const steps = stepItems(recipe.steps);

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: recipe.title,
    description: recipe.description || undefined,
    image: image.length > 0 ? image : undefined,
    url: opts.url,
    author: { "@type": "Person", name: "Tyler & Sarah" },
    publisher: { "@type": "Organization", name: opts.siteName },
    datePublished: recipe.createdAt || recipe.dateCooked,
    prepTime: isoMinutes(recipe.prepMinutes),
    cookTime: isoMinutes(recipe.cookMinutes),
    totalTime: isoMinutes(total),
    recipeYield: recipe.servings ? String(recipe.servings) : undefined,
    nutrition: nutritionLd(recipe.nutrition),
    recipeCuisine: recipe.cuisine || undefined,
    keywords: recipe.tags.length > 0 ? recipe.tags.join(", ") : undefined,
    // Section titles ("Sauce:") are headings, not ingredients or steps.
    recipeIngredient: ingredients.length > 0 ? ingredients : undefined,
    recipeInstructions:
      steps.length > 0
        ? steps.map(({ text, number }) => ({
            "@type": "HowToStep",
            position: number,
            text,
            url: `${opts.url}#step-${number}`,
          }))
        : undefined,
  };
  // JSON.stringify drops undefined values, so empty fields simply don't appear.
  return data;
}

/** Serialize JSON-LD for an inline <script>: "<" is escaped so a recipe
 *  containing "</script>" can't close the tag early. */
export function jsonLdScript(data: Record<string, unknown>): string {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
}
