import mongoose, { type InferSchemaType } from "mongoose";
import { normalizeTags } from "../lib/slug";

const { Schema, model, models } = mongoose;

const cloudImageSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
  },
  { _id: false },
);

const recommendedBySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    instagram: { type: String, trim: true },
  },
  { _id: false },
);

// Per-serving nutrition. Macros in grams.
const nutritionSchema = new Schema(
  {
    calories: { type: Number, min: 0 },
    protein: { type: Number, min: 0 },
    carbs: { type: Number, min: 0 },
    fat: { type: Number, min: 0 },
  },
  { _id: false },
);

// One ingredient line's nutrition, for the whole amount on the line.
const lineNutritionSchema = new Schema(
  {
    line: { type: String, required: true },
    calories: { type: Number, min: 0, required: true },
    protein: { type: Number, min: 0, required: true },
    carbs: { type: Number, min: 0, required: true },
    fat: { type: Number, min: 0, required: true },
    choice: { type: String, trim: true },
  },
  { _id: false },
);

const recipeSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, trim: true },
    dateCooked: { type: Date, required: true },
    heroImage: { type: cloudImageSchema, default: undefined },
    gallery: { type: [cloudImageSchema], default: [] },
    ingredients: { type: [String], default: [] },
    steps: { type: [String], default: [] },
    tags: { type: [String], default: [], index: true },
    cuisine: { type: String, trim: true },
    prepMinutes: { type: Number, min: 0 },
    cookMinutes: { type: Number, min: 0 },
    servings: { type: Number, min: 0 },
    nutrition: { type: nutritionSchema, default: undefined },
    ingredientNutrition: { type: [lineNutritionSchema], default: undefined },
    rating: { type: Number, min: 1, max: 5 },
    makeAgain: { type: Boolean, default: false },
    notes: { type: String },
    sourceUrl: { type: String, trim: true },
    recommendedBy: { type: recommendedBySchema, default: undefined },
    cookedFor: { type: [String], default: [] },
    createdBy: { type: String, required: true },
  },
  { timestamps: true },
);

// Full-text search across the fields the FilterBar searches.
recipeSchema.index({ title: "text", tags: "text", ingredients: "text", description: "text" });
// Default sort = most recently cooked first.
recipeSchema.index({ dateCooked: -1 });

// Keep tags lowercased + de-duped on every save.
recipeSchema.pre("save", function (next) {
  if (this.isModified("tags")) {
    this.tags = normalizeTags(this.tags);
  }
  next();
});

export type RecipeDoc = InferSchemaType<typeof recipeSchema>;

export const Recipe = (models.Recipe as mongoose.Model<RecipeDoc>) || model("Recipe", recipeSchema);
