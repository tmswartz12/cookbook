import { Router, type NextFunction, type Request, type Response } from "express";
import { Recipe } from "../models/Recipe";
import { createRecipeSchema, updateRecipeSchema, zodFields } from "../lib/validation";
import { requireEditor, currentEmail } from "../lib/auth";
import { destroyImage } from "../lib/cloudinary";
import {
  RECIPE_SORTS,
  RecipeError,
  createRecipe,
  getRecipeBySlug,
  listRecipes,
  listTags,
  updateRecipe,
} from "../services/recipeService";
import type { RecipeSort } from "@shared/types";

const router = Router();
export const tagsRouter = Router();

function parseListQuery(req: Request) {
  const q = req.query;
  const search = typeof q.search === "string" ? q.search.trim() : "";
  const tag = typeof q.tag === "string" ? q.tag.trim().toLowerCase() : "";
  const sort: RecipeSort = RECIPE_SORTS.includes(q.sort as RecipeSort)
    ? (q.sort as RecipeSort)
    : "newest";
  const page = Math.max(1, Number(q.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(q.limit) || 24));
  return { search, tag, sort, page, limit };
}

// GET /api/recipes — list with search / filter / sort / pagination.
router.get("/", async (req, res, next) => {
  try {
    res.json(await listRecipes(parseListQuery(req)));
  } catch (err) {
    next(err);
  }
});

// GET /api/recipes/:slug — single recipe.
router.get("/:slug", async (req, res, next) => {
  try {
    const recipe = await getRecipeBySlug(req.params.slug);
    if (!recipe) {
      res.status(404).json({ error: "Recipe not found." });
      return;
    }
    res.json(recipe);
  } catch (err) {
    next(err);
  }
});

// GET /api/tags — distinct tags for the filter chips.
tagsRouter.get("/", async (_req, res, next) => {
  try {
    res.json(await listTags());
  } catch (err) {
    next(err);
  }
});

// Send a RecipeError's message with its status; anything else is a 500.
function sendError(err: unknown, res: Response, next: NextFunction) {
  if (err instanceof RecipeError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  next(err);
}

// POST /api/recipes — create.
router.post("/", requireEditor, async (req, res, next) => {
  const parsed = createRecipeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please check the highlighted fields.", fields: zodFields(parsed.error) });
    return;
  }
  try {
    res.status(201).json(await createRecipe(parsed.data, currentEmail(req)));
  } catch (err) {
    sendError(err, res, next);
  }
});

// PATCH /api/recipes/:id — update.
router.patch("/:id", requireEditor, async (req, res, next) => {
  const parsed = updateRecipeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please check the highlighted fields.", fields: zodFields(parsed.error) });
    return;
  }
  try {
    const recipe = await updateRecipe(req.params.id, parsed.data);
    if (!recipe) {
      res.status(404).json({ error: "Recipe not found." });
      return;
    }
    res.json(recipe);
  } catch (err) {
    sendError(err, res, next);
  }
});

// DELETE /api/recipes/:id — delete the recipe and its Cloudinary images.
router.delete("/:id", requireEditor, async (req, res, next) => {
  try {
    const doc = await Recipe.findByIdAndDelete(req.params.id).lean();
    if (!doc) {
      res.status(404).json({ error: "Recipe not found." });
      return;
    }
    const images = [doc.heroImage, ...(doc.gallery ?? [])].filter(Boolean);
    await Promise.all(images.map((img) => destroyImage(img!.publicId)));
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
