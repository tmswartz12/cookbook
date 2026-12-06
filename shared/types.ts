export type Role = "editor" | "viewer";

export interface CloudImage {
  url: string; // cloudinary secure_url
  publicId: string; // for deletion / transforms
  width: number;
  height: number;
}

/** Credit for whoever recommended a recipe — name shown, links to IG if given. */
export interface RecommendedBy {
  name: string;
  instagram?: string; // handle without the leading @, e.g. "jamieoliver"
}

/** Nutrition for one serving. Every field is optional; grams for the macros. */
export interface Nutrition {
  calories?: number;
  protein?: number; // g
  carbs?: number; // g
  fat?: number; // g
}

/**
 * One ingredient line's nutrition, for the amount on that line (the whole
 * recipe, not one serving). Macros in grams.
 */
export interface LineNutrition {
  /** The ingredient line exactly as written. */
  line: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  /** For build-your-plate recipes: the option this line belongs to ("Chicken"). */
  choice?: string;
}

export interface Recipe {
  _id: string;
  title: string;
  slug: string; // unique, derived from title
  description?: string; // one-line teaser
  dateCooked: string; // ISO date
  heroImage?: CloudImage;
  gallery: CloudImage[]; // optional extra shots
  ingredients: string[]; // one line each
  steps: string[]; // one line each
  tags: string[]; // lowercased, e.g. ["pasta","weeknight"]
  cuisine?: string;
  prepMinutes?: number;
  cookMinutes?: number;
  servings?: number;
  nutrition?: Nutrition; // per serving
  /** Per-line estimates; when they cover every line, `nutrition` is their sum ÷ servings. */
  ingredientNutrition?: LineNutrition[];
  rating?: number; // 1–5, the cooks' own rating
  makeAgain: boolean; // the fun "would we make this again?" flag
  notes?: string; // personal commentary, tweaks, "add more garlic"
  sourceUrl?: string; // if adapted from somewhere
  recommendedBy?: RecommendedBy; // who recommended it (creditable IG)
  cookedFor: string[]; // names of the people we cooked this for
  createdBy: string; // editor email
  createdAt: string;
  updatedAt: string;
}

export interface User {
  email: string;
  role: Role;
}

/** A recipe someone suggested we cook, submitted via the navbar drawer. */
export interface Suggestion {
  _id: string;
  name: string; // who suggested it
  title: string; // the recipe they want us to make
  description?: string; // short pitch
  instagram?: string; // optional IG handle (bare, no @)
  sourceUrl?: string; // optional link to the recipe
  cooked: boolean; // have we made it yet?
  createdAt: string;
  updatedAt: string;
}

/** Payload the suggestion drawer sends — public, anyone can submit. */
export interface SuggestionInput {
  name: string;
  title: string;
  description?: string;
  instagram?: string;
  sourceUrl?: string;
}

/** Shape of GET /api/suggestions (editor only). */
export interface SuggestionListResponse {
  items: Suggestion[];
}

/** Shape of GET /api/recipes */
export interface RecipeListResponse {
  items: Recipe[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export type RecipeSort = "newest" | "oldest" | "rating" | "title";

export interface RecipeQuery {
  search?: string;
  tag?: string;
  sort?: RecipeSort;
  page?: number;
  limit?: number;
}

/** Payload the editor form sends on create/update. */
export interface RecipeInput {
  title: string;
  description?: string;
  dateCooked: string;
  heroImage?: CloudImage;
  gallery?: CloudImage[];
  ingredients?: string[];
  steps?: string[];
  tags?: string[];
  cuisine?: string;
  prepMinutes?: number;
  cookMinutes?: number;
  servings?: number;
  nutrition?: Nutrition;
  ingredientNutrition?: LineNutrition[];
  rating?: number;
  makeAgain?: boolean;
  notes?: string;
  sourceUrl?: string;
  recommendedBy?: RecommendedBy;
  cookedFor?: string[];
}

/** Response from POST /api/uploads/sign — params for a direct Cloudinary upload. */
export interface CloudinarySignResponse {
  signature: string;
  timestamp: number;
  apiKey: string;
  cloudName: string;
  folder: string;
}

/** Consistent API error shape. */
export interface ApiError {
  error: string;
  fields?: Record<string, string>;
}
