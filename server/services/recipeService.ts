import { Recipe } from "../models/Recipe";
import { serializeRecipe } from "../lib/serialize";
import { slugify, randomSuffix, normalizeTags } from "../lib/slug";
import type { CreateRecipeBody, UpdateRecipeBody } from "../lib/validation";
import type { Recipe as RecipeType, RecipeListResponse, RecipeSort } from "@shared/types";

// Recipe reads and writes shared by the REST routes (the site) and the MCP
// tools (Claude), so both validate, slug and normalize tags the same way.

/** A refusal the caller should show as-is (HTTP status for the REST routes). */
export class RecipeError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const RECIPE_SORTS: RecipeSort[] = ["newest", "oldest", "rating", "title"];

const SORT_SPEC: Record<RecipeSort, Record<string, 1 | -1>> = {
  newest: { dateCooked: -1 },
  oldest: { dateCooked: 1 },
  rating: { rating: -1, dateCooked: -1 },
  title: { title: 1 },
};

export interface ListOptions {
  search: string;
  tag: string;
  sort: RecipeSort;
  page: number;
  limit: number;
}

export async function listRecipes(opts: ListOptions): Promise<RecipeListResponse> {
  const filter: Record<string, unknown> = {};
  if (opts.tag) filter.tags = opts.tag;
  if (opts.search) filter.$text = { $search: opts.search };

  const [docs, total] = await Promise.all([
    Recipe.find(filter)
      .sort(SORT_SPEC[opts.sort])
      .skip((opts.page - 1) * opts.limit)
      .limit(opts.limit)
      .lean(),
    Recipe.countDocuments(filter),
  ]);

  return {
    items: docs.map(serializeRecipe),
    page: opts.page,
    limit: opts.limit,
    total,
    hasMore: opts.page * opts.limit < total,
  };
}

export async function getRecipeBySlug(slug: string): Promise<RecipeType | null> {
  const doc = await Recipe.findOne({ slug }).lean();
  return doc ? serializeRecipe(doc) : null;
}

/** Distinct tags, sorted. distinct() yields null for a recipe whose tags field
 *  is null (the chips rendered it as a bare "#"), so keep only real strings. */
export async function listTags(): Promise<string[]> {
  const raw = (await Recipe.distinct("tags")) as unknown[];
  const tags = raw.filter((t): t is string => typeof t === "string" && t.trim() !== "");
  return tags.sort((a, b) => a.localeCompare(b));
}

// Generate a slug that isn't already taken (optionally ignoring one doc id,
// so editing a recipe without retitling keeps its slug).
async function uniqueSlug(title: string, ignoreId?: string): Promise<string> {
  const baseSlug = slugify(title) || "recipe";
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = attempt === 0 ? baseSlug : `${baseSlug}-${randomSuffix()}`;
    const clash = await Recipe.findOne({ slug: candidate }).select("_id").lean();
    if (!clash || String(clash._id) === ignoreId) return candidate;
  }
  // Extremely unlikely fallback.
  return `${baseSlug}-${randomSuffix()}${randomSuffix()}`;
}

// Drop an empty "recommended by" credit (no name) and blank IG handles, so we
// never persist a hollow sub-document.
function cleanRecommendedBy(
  value: { name?: string; instagram?: string } | undefined,
): { name: string; instagram?: string } | undefined {
  const name = value?.name?.trim();
  if (!name) return undefined;
  const instagram = value?.instagram?.trim();
  return instagram ? { name, instagram } : { name };
}

// Map a Mongo duplicate-key error on slug to a 409.
function isSlugConflict(err: unknown): boolean {
  const e = err as { code?: number; keyPattern?: Record<string, unknown> } | null;
  return e?.code === 11000 && Boolean(e?.keyPattern?.slug);
}

const SLUG_CONFLICT = "A recipe with a similar name already exists.";

/** Create a recipe from an already-validated body. */
export async function createRecipe(data: CreateRecipeBody, createdBy: string): Promise<RecipeType> {
  try {
    const slug = await uniqueSlug(data.title);
    const doc = await Recipe.create({
      ...data,
      slug,
      tags: normalizeTags(data.tags),
      dateCooked: new Date(data.dateCooked),
      sourceUrl: data.sourceUrl || undefined,
      recommendedBy: cleanRecommendedBy(data.recommendedBy),
      createdBy,
    });
    return serializeRecipe(doc.toObject());
  } catch (err) {
    if (isSlugConflict(err)) throw new RecipeError(409, SLUG_CONFLICT);
    throw err;
  }
}

/** Apply an already-validated partial update. Null when the id doesn't exist. */
export async function updateRecipe(id: string, data: UpdateRecipeBody): Promise<RecipeType | null> {
  const existing = await Recipe.findById(id);
  if (!existing) return null;

  try {
    // Retitling regenerates the slug (keeping the current one if unchanged).
    if (data.title && data.title !== existing.title) {
      existing.slug = await uniqueSlug(data.title, String(existing._id));
    }

    // Assign provided fields only.
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) continue;
      if (key === "dateCooked" && typeof value === "string") {
        existing.set("dateCooked", new Date(value));
      } else if (key === "tags" && Array.isArray(value)) {
        existing.set("tags", normalizeTags(value as string[]));
      } else if (key === "sourceUrl") {
        existing.set("sourceUrl", (value as string) || undefined);
      } else if (key === "recommendedBy") {
        existing.set(
          "recommendedBy",
          cleanRecommendedBy(value as { name?: string; instagram?: string }),
        );
      } else {
        existing.set(key, value);
      }
    }

    await existing.save();
    return serializeRecipe(existing.toObject());
  } catch (err) {
    if (isSlugConflict(err)) throw new RecipeError(409, SLUG_CONFLICT);
    throw err;
  }
}
