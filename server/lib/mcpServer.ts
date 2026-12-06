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
import { missingLines } from "@shared/nutritionMath";
import type { CloudImage, LineNutrition, Recipe as RecipeType } from "@shared/types";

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
    .describe(
      'One ingredient per item, amount first, e.g. "2 cups chicken broth". To group them, put a section title as its own item ending in a colon, e.g. "Sauce:".',
    ),
  steps: z
    .array(z.string())
    .optional()
    .describe(
      'One step per item, in order, no numbering. To group them, put a section title as its own item ending in a colon, e.g. "Tzatziki:".',
    ),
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
  ingredientNutrition: z
    .array(
      z.object({
        line: z.string().describe("The ingredient line, copied exactly."),
        calories: z.coerce.number().min(0),
        proteinGrams: z.coerce.number().min(0),
        carbsGrams: z.coerce.number().min(0),
        fatGrams: z.coerce.number().min(0),
        choice: z
          .string()
          .max(40)
          .optional()
          .describe('Only for build-your-plate recipes: the option this line belongs to, e.g. "Chicken".'),
      }),
    )
    .max(200)
    .optional()
    .describe(
      "Nutrition for each ingredient line, for the whole amount on that line (not per serving). The site adds these up for the per-serving numbers and lets visitors skip lines or change the split.",
    ),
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
  "Estimate it line by line in ingredientNutrition: one entry per ingredient line (not section titles), with the line copied exactly and calories, proteinGrams, carbsGrams and fatGrams for the whole amount on that line (standard values, raw weights, typical brands; for oil, butter or a marinade, only what ends up eaten). Salt, water and garnishes are 0. A line that appears twice (oil in two sections) needs an entry each time. For a build-your-plate dish (chicken or lamb), set choice on the lines that belong to one option; plates are assumed to split evenly between the options. The site adds the lines up and divides by servings, so the per-serving fields (calories, proteinGrams...) aren't needed. If servings is missing, assume a sensible number, set servings to it, and say so. Each line's protein×4 + carbs×4 + fat×9 should land within about 10% of its calories. Show the cooks the per-serving total with your main assumptions in one line.";

type Nutr = { calories?: number; protein?: number; carbs?: number; fat?: number };

/** A note when the macros don't add up to the calories (more than 15% apart). */
function macroMismatch(n: Nutr | undefined): string | undefined {
  if (!n || typeof n.calories !== "number" || n.calories <= 0) return undefined;
  if ([n.protein, n.carbs, n.fat].some((v) => typeof v !== "number")) return undefined;
  const fromMacros = n.protein! * 4 + n.carbs! * 4 + n.fat! * 9;
  if (Math.abs(fromMacros - n.calories) / n.calories <= 0.15) return undefined;
  return `Protein, carbs and fat add up to about ${Math.round(fromMacros)} cal, but calories is ${n.calories}. Check the estimate and send corrected numbers with update_recipe.`;
}

/** What to tell Claude about a saved recipe's nutrition, if anything needs doing. */
function nutritionCheck(r: RecipeType): string | undefined {
  const lines = r.ingredientNutrition ?? [];
  if (lines.length === 0) {
    return "This recipe has no line-by-line nutrition. Estimate each ingredient line and send ingredientNutrition with update_recipe.";
  }
  const missing = missingLines(r.ingredients, lines);
  if (missing.length > 0) {
    return `These ingredient lines have no nutrition estimate, so the per-serving numbers weren't recalculated: ${missing.map((l) => `"${l}"`).join(", ")}. Send ingredientNutrition entries for them with update_recipe.`;
  }
  if (!r.servings) return "Set servings so the per-serving numbers can be worked out from the lines.";
  return macroMismatch(r.nutrition);
}

/** Sent line estimates whose line isn't an ingredient as written: the site ignores them. */
function unmatchedLines(sent: { line: string }[] | undefined, r: RecipeType): string | undefined {
  if (!sent?.length) return undefined;
  const lines = new Set(r.ingredients.map((l) => l.trim()));
  const bad = sent.map((e) => e.line).filter((l) => !lines.has(l.trim()));
  if (bad.length === 0) return undefined;
  return `These ingredientNutrition lines don't match any ingredient exactly, so they were ignored: ${bad.map((l) => `"${l}"`).join(", ")}. Copy each line exactly as it is in ingredients and send them again with update_recipe.`;
}

/** All the nutrition notes for Claude, joined, or undefined when there's nothing to fix. */
function checks(...notes: (string | undefined)[]): string | undefined {
  const text = notes.filter(Boolean).join(" ");
  return text || undefined;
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
    ingredientNutrition,
    ...rest
  } = input;
  const body: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rest)) if (v !== undefined) body[k] = v;
  if (ingredientNutrition !== undefined) {
    body.ingredientNutrition = ingredientNutrition.map(
      (e): LineNutrition => ({
        line: e.line,
        calories: e.calories,
        protein: e.proteinGrams,
        carbs: e.carbsGrams,
        fat: e.fatGrams,
        ...(e.choice?.trim() ? { choice: e.choice.trim() } : {}),
      }),
    );
  }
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
      description: `Add a recipe to ${SITE_NAME}. It goes live on the public site right away. Before calling: check list_recipes for a duplicate and list_tags for tags to reuse, then show the cooks the full recipe (title, ingredients, steps, tags, notes) and get their OK. Keep their own wording for notes. Always include nutrition: ${NUTRITION_HOW} ${who} Returns the new recipe's link; photos can be added with add_photo (a public image link) or on the site's edit page.`,
      inputSchema: recipeFields,
    },
    async (input) => {
      const parsed = createRecipeSchema.safeParse({ dateCooked: todayYmd(), ...toBody(input) });
      if (!parsed.success) return refuse("Some fields need fixing.", zodFields(parsed.error));
      try {
        const recipe = await createRecipe(parsed.data, editorEmail);
        const check = checks(unmatchedLines(input.ingredientNutrition, recipe), nutritionCheck(recipe));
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
      description: `Change an existing recipe by slug. Send only the fields that change; a list field (ingredients, steps, tags, cookedFor) replaces the whole list, so send the full new list. Retitling changes the slug and link. Confirm the change with the cooks first. ingredientNutrition entries are matched by line: the ones you send replace any for the same line, the rest are kept, and entries for lines no longer in the recipe are dropped. Whenever ingredients change, send entries for every new or reworded line in the same call. Nutrition: ${NUTRITION_HOW} ${who}`,
      inputSchema: { slug: z.string(), ...recipeFieldsPartial() },
    },
    async ({ slug, ...input }) => {
      const existing = await Recipe.findOne({ slug })
        .select("_id nutrition ingredientNutrition")
        .lean();
      if (!existing) return refuse("No recipe with that slug.");
      const body = toBody(input);
      // Line estimates merge by line: the sent ones win, the others stay.
      if (Array.isArray(body.ingredientNutrition) && existing.ingredientNutrition?.length) {
        const sent = body.ingredientNutrition as LineNutrition[];
        const sentLines = new Set(sent.map((e) => e.line.trim()));
        const kept = (existing.ingredientNutrition as LineNutrition[])
          .filter((e) => !sentLines.has(e.line.trim()))
          .map(({ line, calories, protein, carbs, fat, choice }) => ({
            line,
            calories,
            protein,
            carbs,
            fat,
            ...(choice ? { choice } : {}),
          }));
        body.ingredientNutrition = [...kept, ...sent];
      }
      // Nutrition fields arrive one at a time: keep the ones not being changed.
      if (body.nutrition && existing.nutrition) {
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
        // Ingredients or servings changed but no numbers came with them: they may be stale.
        const recipeChanged = input.ingredients !== undefined || input.servings !== undefined;
        const sentNutrition =
          input.ingredientNutrition !== undefined || NUTRITION_KEYS.some((k) => input[k] !== undefined);
        const hasLines = (recipe.ingredientNutrition?.length ?? 0) > 0;
        const check = checks(
          unmatchedLines(input.ingredientNutrition, recipe),
          recipeChanged && !sentNutrition && !hasLines
            ? "Ingredients or servings changed but nutrition wasn't updated. Estimate each ingredient line and send ingredientNutrition with update_recipe."
            : nutritionCheck(recipe),
        );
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
