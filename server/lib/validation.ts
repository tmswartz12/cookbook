import { z } from "zod";

const cloudImage = z
  .object({
    url: z.string().url(),
    publicId: z.string().min(1),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  })
  .strict();

const lineArray = z.array(z.string().trim().min(1, "No empty lines.")).default([]);

const tagArray = z.array(z.string().trim().min(1)).max(20).default([]);

// Names of the people we cooked for — simple chips, like tags.
const cookedForArray = z.array(z.string().trim().min(1)).max(50).default([]);

// "Recommended by" credit: a name plus an optional Instagram handle.
// The leading @ is stripped so we always store a bare handle.
const recommendedBy = z
  .object({
    name: z.string().trim().min(1, "Add a name."),
    instagram: z
      .string()
      .trim()
      .max(61)
      .transform((s) => s.replace(/^@+/, "").trim())
      .optional()
      .or(z.literal("")),
  })
  .strict()
  .optional();

// Per-serving calories + macros (grams). Each optional; rounded to 1 decimal.
const amount = (max: number) =>
  z
    .number()
    .min(0)
    .max(max)
    .transform((n) => Math.round(n * 10) / 10)
    .optional();
const nutrition = z
  .object({
    calories: amount(20000),
    protein: amount(2000),
    carbs: amount(2000),
    fat: amount(2000),
  })
  .strict()
  .optional();

// One ingredient line's nutrition, for the whole amount on the line.
const required = (max: number) =>
  z
    .number()
    .min(0)
    .max(max)
    .transform((n) => Math.round(n * 10) / 10);
const lineNutrition = z
  .object({
    line: z.string().trim().min(1).max(500),
    calories: required(50000),
    protein: required(5000),
    carbs: required(5000),
    fat: required(5000),
    choice: z.string().trim().min(1).max(40).optional(),
  })
  .strict();

// Base shape shared by create + update.
const base = {
  title: z.string().trim().min(1, "Give it a title."),
  description: z.string().trim().max(280).optional(),
  dateCooked: z.string().refine((s) => !Number.isNaN(Date.parse(s)), "Invalid date."),
  heroImage: cloudImage.optional(),
  gallery: z.array(cloudImage).max(12).default([]),
  ingredients: lineArray,
  steps: lineArray,
  tags: tagArray,
  cuisine: z.string().trim().max(60).optional(),
  prepMinutes: z.number().int().min(0).max(100000).optional(),
  cookMinutes: z.number().int().min(0).max(100000).optional(),
  servings: z.number().int().min(0).max(1000).optional(),
  nutrition,
  ingredientNutrition: z.array(lineNutrition).max(200).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  makeAgain: z.boolean().default(false),
  notes: z.string().trim().max(4000).optional(),
  sourceUrl: z.string().trim().url().optional().or(z.literal("")),
  recommendedBy,
  cookedFor: cookedForArray,
};

// Reject unknown fields (.strict).
export const createRecipeSchema = z.object(base).strict();

// Update: all optional.
export const updateRecipeSchema = z.object(base).partial().strict();

export type CreateRecipeBody = z.infer<typeof createRecipeSchema>;
export type UpdateRecipeBody = z.infer<typeof updateRecipeSchema>;

// A public recipe suggestion. Name + title are required; the rest optional.
// The leading @ is stripped from the Instagram handle, mirroring recommendedBy.
export const createSuggestionSchema = z
  .object({
    name: z.string().trim().min(1, "Add your name.").max(120),
    title: z.string().trim().min(1, "What should we cook?").max(200),
    description: z.string().trim().max(500).optional().or(z.literal("")),
    instagram: z
      .string()
      .trim()
      .max(61)
      .transform((s) => s.replace(/^@+/, "").trim())
      .optional()
      .or(z.literal("")),
    sourceUrl: z.string().trim().url("That doesn't look like a link.").optional().or(z.literal("")),
  })
  .strict();

export type CreateSuggestionBody = z.infer<typeof createSuggestionSchema>;

/** Flatten a ZodError into { field: message } for the API error shape. */
export function zodFields(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
