import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { Recipe } from "../models/Recipe";
import { createRecipeSchema, updateRecipeSchema, zodFields } from "./validation";
import { uploadFromUrl } from "./cloudinary";
import {
  RecipeError,
  createRecipe,
  getRecipeBySlug,
  listRecipes,
  listTags,
  updateRecipe,
} from "../services/recipeService";
import { SITE_NAME } from "@shared/share";
import type { CloudImage, Recipe as RecipeType } from "@shared/types";

/**
 * The cookbook's MCP server, bound to one signed-in editor (Tyler or Sarah).
 * Writes go through the same zod schemas and recipe service as the site's
 * form. There is deliberately no delete tool.
 */

const TIMEZONE = "America/New_York";

function todayYmd(): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(new Date());
}

const json = (data: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
});

/** A refusal Claude should relay (bad field, unknown recipe), not a crash. */
const refuse = (message: string, fields?: Record<string, string>) => ({
  ...json(fields ? { error: message, fields } : { error: message }),
  isError: true,
});

// Fields Claude can set, shared by create_recipe and update_recipe. Mapped
// onto the site's own schema (recommendedBy is flattened for Claude).
// Nutrition numbers are coerced: a client holding an older tool list sends them as text.
const recipeFields = {
  title: z.string().describe("Recipe name, as the cooks would title it."),
  description: z.string().max(280).optional().describe("One-line teaser shown under the title."),
  dateCooked: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .describe("YYYY-MM-DD the dish was cooked. Defaults to today."),
  ingredients: z
    .array(z.string())
    .optional()
    .describe('One ingredient per item, amount first, e.g. "2 cups chicken broth".'),
  steps: z.array(z.string()).optional().describe("One step per item, in order, no numbering."),
  tags: z
    .array(z.string())
    .max(20)
    .optional()
    .describe("Lowercase tags. Reuse existing ones from list_tags (e.g. 'pita', not 'pitas')."),
  cuisine: z.string().max(60).optional(),
  prepMinutes: z.number().int().min(0).optional(),
  cookMinutes: z.number().int().min(0).optional(),
  servings: z.number().int().min(0).optional(),
  calories: z.coerce
    .number()
    .min(0)
    .optional()
    .describe("Estimated calories per serving, worked out from the ingredients and servings."),
  proteinGrams: z.coerce.number().min(0).optional().describe("Estimated protein per serving, in grams."),
  carbsGrams: z.coerce.number().min(0).optional().describe("Estimated carbohydrates per serving, in grams."),
  fatGrams: z.coerce.number().min(0).optional().describe("Estimated fat per serving, in grams."),
  rating: z.number().int().min(1).max(5).optional().describe("The cooks' own 1-5 rating."),
  makeAgain: z.boolean().optional().describe('"We\'d make this again" heart.'),
  notes: z.string().max(4000).optional().describe("Their tweaks and commentary, in their words."),
  sourceUrl: z.string().optional().describe("Link to the original recipe, if adapted."),
  recommendedByName: z.string().optional().describe("Who recommended it."),
  recommendedByInstagram: z.string().optional().describe("Their Instagram handle, without @."),
  cookedFor: z.array(z.string()).optional().describe("Names of the people they cooked for."),
};

const NUTRITION_KEYS = ["calories", "proteinGrams", "carbsGrams", "fatGrams"] as const;

// How Claude should work out nutrition. The site labels these numbers "Est.".
const NUTRITION_HOW =
  "Work out calories, proteinGrams, carbsGrams and fatGrams per serving yourself: total each ingredient's nutrition (standard values, raw weights, typical brands), divide by servings, and round (calories to the nearest 5, grams to whole numbers). Count oil and butter used for cooking; leave out salt, water and garnishes. If servings is missing, assume a sensible number, set servings to it, and say so. Protein×4 + carbs×4 + fat×9 should land within about 10% of the calories. Show the cooks the numbers with your main assumptions in one line.";

type Nutr = { calories?: number; protein?: number; carbs?: number; fat?: number };

/** A note when the macros don't add up to the calories (more than 15% apart). */
function macroMismatch(n: Nutr | undefined): string | undefined {
  if (!n || typeof n.calories !== "number" || n.calories <= 0) return undefined;
  if ([n.protein, n.carbs, n.fat].some((v) => typeof v !== "number")) return undefined;
  const fromMacros = n.protein! * 4 + n.carbs! * 4 + n.fat! * 9;
  if (Math.abs(fromMacros - n.calories) / n.calories <= 0.15) return undefined;
  return `Protein, carbs and fat add up to about ${Math.round(fromMacros)} cal, but calories is ${n.calories}. Check the estimate and send corrected numbers with update_recipe.`;
}

/** The four nutrition fields Claude didn't send (empty when all are there). */
function missingNutrition(input: Partial<Record<(typeof NUTRITION_KEYS)[number], unknown>>) {
  return NUTRITION_KEYS.filter((k) => input[k] === undefined);
}

type RecipeFields = { [K in keyof typeof recipeFields]?: z.infer<(typeof recipeFields)[K]> };

/** Claude's flat fields → the site's request body (only keys that were given). */
function toBody(input: RecipeFields): Record<string, unknown> {
  const {
    recommendedByName,
    recommendedByInstagram,
    calories,
    proteinGrams,
    carbsGrams,
    fatGrams,
    ...rest
  } = input;
  const body: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rest)) if (v !== undefined) body[k] = v;
  // Per-serving nutrition is nested on the site; flat for Claude.
  const nutrition = { calories, protein: proteinGrams, carbs: carbsGrams, fat: fatGrams };
  if (Object.values(nutrition).some((v) => v !== undefined)) {
    body.nutrition = Object.fromEntries(
      Object.entries(nutrition).filter(([, v]) => v !== undefined),
    );
  }
  if (recommendedByName !== undefined) {
    body.recommendedBy = recommendedByName.trim()
      ? { name: recommendedByName, instagram: recommendedByInstagram ?? "" }
      : undefined;
  }
  return body;
}

function summary(r: RecipeType, origin: string) {
  return {
    slug: r.slug,
    title: r.title,
    url: `${origin}/recipe/${r.slug}`,
    dateCooked: r.dateCooked.slice(0, 10),
    tags: r.tags,
    hasPhoto: Boolean(r.heroImage),
    servings: r.servings,
    nutritionPerServing: r.nutrition ?? null,
  };
}

export function createMcpServer(editorEmail: string, origin: string): McpServer {
  const server = new McpServer({ name: "cookbook", version: "1.0.0" });
  const who = `You are acting for ${editorEmail}. Today is ${todayYmd()}.`;

  server.registerTool(
    "list_tags",
    {
      title: "List tags",
      description: `Every tag used in ${SITE_NAME}. Check this before tagging a recipe and reuse an existing tag instead of a near-duplicate.`,
      inputSchema: {},
      annotations: { readOnlyHint: true },
    },
    async () => json(await listTags()),
  );

  server.registerTool(
    "list_recipes",
    {
      title: "List or search recipes",
      description:
        "Recipes in the cookbook, newest cooked first: slug, title, link, date cooked, tags, whether it has a photo. Search matches title, description, tags and ingredients. Use it to check whether a recipe already exists before creating one.",
      inputSchema: {
        search: z.string().optional(),
        tag: z.string().optional(),
        limit: z.number().int().min(1).max(100).optional().describe("Default 50."),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ search, tag, limit }) => {
      const list = await listRecipes({
        search: search?.trim() ?? "",
        tag: tag?.trim().toLowerCase() ?? "",
        sort: "newest",
        page: 1,
        limit: limit ?? 50,
      });
      return json({ total: list.total, recipes: list.items.map((r) => summary(r, origin)) });
    },
  );

  server.registerTool(
    "get_recipe",
    {
      title: "Get a recipe",
      description: "One recipe in full, by its slug (from list_recipes).",
      inputSchema: { slug: z.string() },
      annotations: { readOnlyHint: true },
    },
    async ({ slug }) => {
      const recipe = await getRecipeBySlug(slug);
      return recipe ? json({ ...recipe, url: `${origin}/recipe/${slug}` }) : refuse("No recipe with that slug.");
    },
  );

  server.registerTool(
    "create_recipe",
    {
      title: "Add a recipe",
      description: `Add a recipe to ${SITE_NAME}. It goes live on the public site right away. Before calling: check list_recipes for a duplicate and list_tags for tags to reuse, then show the cooks the full recipe (title, ingredients, steps, tags, notes) and get their OK. Keep their own wording for notes. Always include estimated nutrition: ${NUTRITION_HOW} ${who} Returns the new recipe's link; photos can be added with add_photo (a public image link) or on the site's edit page.`,
      inputSchema: recipeFields,
    },
    async (input) => {
      // A recipe with ingredients must come with its estimate (the site shows it as "Est.").
      const missing = missingNutrition(input);
      if ((input.ingredients?.length ?? 0) > 0 && missing.length > 0) {
        return refuse(
          `Nothing was saved: estimated nutrition is required. Send ${missing.join(", ")} in this same call. ${NUTRITION_HOW}`,
        );
      }
      const parsed = createRecipeSchema.safeParse({ dateCooked: todayYmd(), ...toBody(input) });
      if (!parsed.success) return refuse("Some fields need fixing.", zodFields(parsed.error));
      try {
        const recipe = await createRecipe(parsed.data, editorEmail);
        const check = macroMismatch(recipe.nutrition);
        return json({ created: summary(recipe, origin), ...(check && { nutritionCheck: check }) });
      } catch (err) {
        if (err instanceof RecipeError) return refuse(err.message);
        throw err;
      }
    },
  );

  server.registerTool(
    "update_recipe",
    {
      title: "Edit a recipe",
      description: `Change an existing recipe by slug. Send only the fields that change; a list field (ingredients, steps, tags, cookedFor) replaces the whole list, so send the full new list. Retitling changes the slug and link. Confirm the change with the cooks first. Whenever ingredients change, re-estimate nutrition for the new recipe and send all four numbers in the same call (an ingredient change without them is refused and nothing is saved). A change to servings alone rescales the saved per-serving numbers automatically. ${NUTRITION_HOW} ${who}`,
      inputSchema: { slug: z.string(), ...recipeFieldsPartial() },
    },
    async ({ slug, ...input }) => {
      const existing = await Recipe.findOne({ slug }).select("_id nutrition servings").lean();
      if (!existing) return refuse("No recipe with that slug.");
      const sentAny = NUTRITION_KEYS.some((k) => input[k] !== undefined);
      // New ingredients make the old estimate wrong: require a fresh one with the change.
      const missing = missingNutrition(input);
      if (input.ingredients !== undefined && missing.length > 0) {
        return refuse(
          `Nothing was saved: the ingredients changed, so the nutrition estimate has to change with them. Re-estimate for the new ingredients and servings, and send ${missing.join(", ")} in this same call. ${NUTRITION_HOW}`,
        );
      }
      const body = toBody(input);
      // Servings alone changed: the totals are the same, so rescale the per-serving numbers.
      const oldServings = existing.servings;
      if (
        input.servings !== undefined &&
        input.servings > 0 &&
        typeof oldServings === "number" &&
        oldServings > 0 &&
        input.servings !== oldServings &&
        !sentAny &&
        existing.nutrition
      ) {
        const f = oldServings / input.servings;
        const n = existing.nutrition as Nutr;
        const scale = (v: unknown, step: number) =>
          typeof v === "number" ? Math.round((v * f) / step) * step : undefined;
        body.nutrition = Object.fromEntries(
          Object.entries({
            calories: scale(n.calories, 5),
            protein: scale(n.protein, 1),
            carbs: scale(n.carbs, 1),
            fat: scale(n.fat, 1),
          }).filter(([, v]) => v !== undefined),
        );
      }
      // Nutrition fields arrive one at a time: keep the ones not being changed.
      if (sentAny && body.nutrition && existing.nutrition) {
        const kept = Object.fromEntries(
          Object.entries(existing.nutrition).filter(([, v]) => typeof v === "number"),
        );
        body.nutrition = { ...kept, ...(body.nutrition as object) };
      }
      const parsed = updateRecipeSchema.safeParse(body);
      if (!parsed.success) return refuse("Some fields need fixing.", zodFields(parsed.error));
      try {
        const recipe = await updateRecipe(String(existing._id), parsed.data);
        if (!recipe) return refuse("No recipe with that slug.");
        const check = macroMismatch(recipe.nutrition);
        return json({ updated: summary(recipe, origin), ...(check && { nutritionCheck: check }) });
      } catch (err) {
        if (err instanceof RecipeError) return refuse(err.message);
        throw err;
      }
    },
  );

  server.registerTool(
    "add_photo",
    {
      title: "Add a photo",
      description:
        "Add a photo to a recipe from a public image link (https). It becomes the main photo if the recipe has none or makeHero is true; otherwise it joins the gallery (up to 12). Photos attached in this chat can't be sent here: ask the cooks to add those on the recipe's edit page.",
      inputSchema: {
        slug: z.string(),
        imageUrl: z.string().url(),
        makeHero: z.boolean().optional(),
      },
    },
    async ({ slug, imageUrl, makeHero }) => addPhoto(slug, imageUrl, Boolean(makeHero), origin),
  );

  return server;
}

/** update_recipe takes the same fields, all optional (title included). */
function recipeFieldsPartial() {
  return { ...recipeFields, title: recipeFields.title.optional() };
}

async function addPhoto(slug: string, imageUrl: string, makeHero: boolean, origin: string) {
  const doc = await Recipe.findOne({ slug }).select({ _id: 1, heroImage: 1, gallery: 1 }).lean();
  if (!doc) return refuse("No recipe with that slug.");
  const gallery = (doc.gallery ?? []) as CloudImage[];
  const hero = doc.heroImage as CloudImage | undefined;
  const toHero = makeHero || !hero;
  if (!toHero && gallery.length >= 12) return refuse("That recipe already has 12 gallery photos.");

  let image: CloudImage;
  try {
    image = await uploadFromUrl(imageUrl);
  } catch (err) {
    return refuse(`Couldn't fetch that image: ${err instanceof Error ? err.message : "unknown error"}`);
  }
  // A replaced main photo moves into the gallery rather than being lost.
  const update = toHero
    ? { heroImage: image, gallery: hero ? [hero, ...gallery].slice(0, 12) : gallery }
    : { gallery: [...gallery, image] };
  const recipe = await updateRecipe(String(doc._id), update);
  return recipe
    ? json({ added: toHero ? "main photo" : "gallery photo", recipe: summary(recipe, origin) })
    : refuse("No recipe with that slug.");
}
