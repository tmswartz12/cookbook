var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server/index.ts
var index_exports = {};
__export(index_exports, {
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);
var import_express8 = __toESM(require("express"), 1);
var import_cors = __toESM(require("cors"), 1);
var import_helmet = __toESM(require("helmet"), 1);
var import_cookie_parser = __toESM(require("cookie-parser"), 1);

// server/lib/db.ts
var import_mongoose = __toESM(require("mongoose"), 1);
var globalForMongoose = global;
var cached = globalForMongoose._mongoose ?? (globalForMongoose._mongoose = { conn: null, promise: null });
async function connectDB() {
  if (cached.conn) return cached.conn;
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Add it to your environment / .env file.");
  }
  if (!cached.promise) {
    cached.promise = import_mongoose.default.connect(uri, { bufferCommands: false });
  }
  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
  return cached.conn;
}

// server/routes/recipes.ts
var import_express = require("express");

// server/models/Recipe.ts
var import_mongoose2 = __toESM(require("mongoose"), 1);

// server/lib/slug.ts
function slugify(input) {
  return input.normalize("NFKD").replace(new RegExp("\\p{Diacritic}", "gu"), "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}
function randomSuffix() {
  return Math.random().toString(36).slice(2, 6);
}
function normalizeTags(tags) {
  if (!tags) return [];
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const raw of tags) {
    if (typeof raw !== "string") continue;
    const t = raw.trim().toLowerCase();
    if (t && !seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  }
  return out;
}

// server/models/Recipe.ts
var { Schema, model, models } = import_mongoose2.default;
var cloudImageSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true }
  },
  { _id: false }
);
var recommendedBySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    instagram: { type: String, trim: true }
  },
  { _id: false }
);
var nutritionSchema = new Schema(
  {
    calories: { type: Number, min: 0 },
    protein: { type: Number, min: 0 },
    carbs: { type: Number, min: 0 },
    fat: { type: Number, min: 0 }
  },
  { _id: false }
);
var lineNutritionSchema = new Schema(
  {
    line: { type: String, required: true },
    calories: { type: Number, min: 0, required: true },
    protein: { type: Number, min: 0, required: true },
    carbs: { type: Number, min: 0, required: true },
    fat: { type: Number, min: 0, required: true },
    choice: { type: String, trim: true }
  },
  { _id: false }
);
var recipeSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, trim: true },
    dateCooked: { type: Date, required: true },
    heroImage: { type: cloudImageSchema, default: void 0 },
    gallery: { type: [cloudImageSchema], default: [] },
    ingredients: { type: [String], default: [] },
    steps: { type: [String], default: [] },
    tags: { type: [String], default: [], index: true },
    cuisine: { type: String, trim: true },
    prepMinutes: { type: Number, min: 0 },
    cookMinutes: { type: Number, min: 0 },
    servings: { type: Number, min: 0 },
    nutrition: { type: nutritionSchema, default: void 0 },
    ingredientNutrition: { type: [lineNutritionSchema], default: void 0 },
    rating: { type: Number, min: 1, max: 5 },
    makeAgain: { type: Boolean, default: false },
    notes: { type: String },
    sourceUrl: { type: String, trim: true },
    recommendedBy: { type: recommendedBySchema, default: void 0 },
    cookedFor: { type: [String], default: [] },
    createdBy: { type: String, required: true }
  },
  { timestamps: true }
);
recipeSchema.index({ title: "text", tags: "text", ingredients: "text", description: "text" });
recipeSchema.index({ dateCooked: -1 });
recipeSchema.pre("save", function(next) {
  if (this.isModified("tags")) {
    this.tags = normalizeTags(this.tags);
  }
  next();
});
var Recipe = models.Recipe || model("Recipe", recipeSchema);

// server/lib/validation.ts
var import_zod = require("zod");
var cloudImage = import_zod.z.object({
  url: import_zod.z.string().url(),
  publicId: import_zod.z.string().min(1),
  width: import_zod.z.number().int().positive(),
  height: import_zod.z.number().int().positive()
}).strict();
var lineArray = import_zod.z.array(import_zod.z.string().trim().min(1, "No empty lines.")).default([]);
var tagArray = import_zod.z.array(import_zod.z.string().trim().min(1)).max(20).default([]);
var cookedForArray = import_zod.z.array(import_zod.z.string().trim().min(1)).max(50).default([]);
var recommendedBy = import_zod.z.object({
  name: import_zod.z.string().trim().min(1, "Add a name."),
  instagram: import_zod.z.string().trim().max(61).transform((s) => s.replace(/^@+/, "").trim()).optional().or(import_zod.z.literal(""))
}).strict().optional();
var amount = (max) => import_zod.z.number().min(0).max(max).transform((n) => Math.round(n * 10) / 10).optional();
var nutrition = import_zod.z.object({
  calories: amount(2e4),
  protein: amount(2e3),
  carbs: amount(2e3),
  fat: amount(2e3)
}).strict().optional();
var required = (max) => import_zod.z.number().min(0).max(max).transform((n) => Math.round(n * 10) / 10);
var lineNutrition = import_zod.z.object({
  line: import_zod.z.string().trim().min(1).max(500),
  calories: required(5e4),
  protein: required(5e3),
  carbs: required(5e3),
  fat: required(5e3),
  choice: import_zod.z.string().trim().min(1).max(40).optional()
}).strict();
var base = {
  title: import_zod.z.string().trim().min(1, "Give it a title."),
  description: import_zod.z.string().trim().max(280).optional(),
  dateCooked: import_zod.z.string().refine((s) => !Number.isNaN(Date.parse(s)), "Invalid date."),
  heroImage: cloudImage.optional(),
  gallery: import_zod.z.array(cloudImage).max(12).default([]),
  ingredients: lineArray,
  steps: lineArray,
  tags: tagArray,
  cuisine: import_zod.z.string().trim().max(60).optional(),
  prepMinutes: import_zod.z.number().int().min(0).max(1e5).optional(),
  cookMinutes: import_zod.z.number().int().min(0).max(1e5).optional(),
  servings: import_zod.z.number().int().min(0).max(1e3).optional(),
  nutrition,
  ingredientNutrition: import_zod.z.array(lineNutrition).max(200).optional(),
  rating: import_zod.z.number().int().min(1).max(5).optional(),
  makeAgain: import_zod.z.boolean().default(false),
  notes: import_zod.z.string().trim().max(4e3).optional(),
  sourceUrl: import_zod.z.string().trim().url().optional().or(import_zod.z.literal("")),
  recommendedBy,
  cookedFor: cookedForArray
};
var createRecipeSchema = import_zod.z.object(base).strict();
var updateRecipeSchema = import_zod.z.object(base).partial().strict();
var createSuggestionSchema = import_zod.z.object({
  name: import_zod.z.string().trim().min(1, "Add your name.").max(120),
  title: import_zod.z.string().trim().min(1, "What should we cook?").max(200),
  description: import_zod.z.string().trim().max(500).optional().or(import_zod.z.literal("")),
  instagram: import_zod.z.string().trim().max(61).transform((s) => s.replace(/^@+/, "").trim()).optional().or(import_zod.z.literal("")),
  sourceUrl: import_zod.z.string().trim().url("That doesn't look like a link.").optional().or(import_zod.z.literal(""))
}).strict();
function zodFields(err) {
  const out = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

// server/lib/auth.ts
var import_jsonwebtoken = __toESM(require("jsonwebtoken"), 1);
var COOKIE_NAME = "cb_session";
var SEVEN_DAYS = 7 * 24 * 60 * 60;
function getSecret() {
  const secret2 = process.env.JWT_SECRET;
  if (!secret2) throw new Error("JWT_SECRET is not set.");
  return secret2;
}
function isEditorEmail(email) {
  const list = (process.env.EDITOR_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}
function signSession(claims) {
  return import_jsonwebtoken.default.sign(claims, getSecret(), { expiresIn: SEVEN_DAYS });
}
function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // non-Secure on http://localhost
    sameSite: "lax",
    maxAge: SEVEN_DAYS * 1e3,
    path: "/"
  });
}
function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: "/" });
}
function readSession(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  try {
    const decoded = import_jsonwebtoken.default.verify(token, getSecret());
    return { email: decoded.email, role: decoded.role };
  } catch {
    return null;
  }
}
function requireEditor(req, res, next) {
  if (process.env.DEV_EDITOR_BYPASS === "true" && process.env.NODE_ENV !== "production") {
    next();
    return;
  }
  const user = readSession(req);
  if (!user) {
    res.status(401).json({ error: "Please sign in to do that." });
    return;
  }
  if (user.role !== "editor") {
    res.status(403).json({ error: "Only Tyler and Sarah can change recipes." });
    return;
  }
  next();
}
function currentEmail(req) {
  return readSession(req)?.email ?? "editor@cookbook.local";
}

// server/lib/cloudinary.ts
var import_cloudinary = require("cloudinary");

// shared/share.ts
var SITE_NAME = "Tyler & Sarah's Cookbook";
var OG_IMAGE = "f_jpg,q_auto,c_fill,w_1200,h_630,g_auto";
var BRAND_BADGE_ID = "cookbook/brand/og-badge-v3";
var OG_IMAGE_BRANDED = `${OG_IMAGE}/l_${BRAND_BADGE_ID.replace(/\//g, ":")}/c_scale,w_250/fl_layer_apply,g_south_east,x_28,y_22`;
function cloudinaryUrl(cloudName, publicId, transform) {
  if (!cloudName) return "";
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transform}/${publicId}`;
}
function recipeShareMeta(recipe, opts) {
  const description = recipe.description?.trim() || `A recipe from ${opts.siteName}.`;
  const imageUrl = recipe.heroImage ? cloudinaryUrl(opts.cloudName, recipe.heroImage.publicId, OG_IMAGE) : "";
  return {
    title: `${recipe.title} \u2014 ${opts.siteName}`,
    description,
    imageUrl,
    url: `${opts.siteOrigin.replace(/\/$/, "")}/recipe/${recipe.slug}`
  };
}

// server/lib/cloudinary.ts
var configured = false;
function ensureConfigured() {
  if (configured) return;
  import_cloudinary.v2.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
  });
  configured = true;
}
var UPLOAD_FOLDER = "cookbook/recipes";
function signUpload() {
  ensureConfigured();
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary is not configured.");
  }
  const timestamp = Math.round(Date.now() / 1e3);
  const signature = import_cloudinary.v2.utils.api_sign_request(
    { timestamp, folder: UPLOAD_FOLDER },
    apiSecret
  );
  return { signature, timestamp, apiKey, cloudName, folder: UPLOAD_FOLDER };
}
async function destroyImage(publicId) {
  if (!publicId) return;
  ensureConfigured();
  try {
    await import_cloudinary.v2.uploader.destroy(publicId);
  } catch (err) {
    console.warn(`Cloudinary destroy failed for ${publicId}:`, err);
  }
}
async function uploadFromUrl(imageUrl) {
  const parsed = new URL(imageUrl);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only http(s) image links can be added.");
  }
  ensureConfigured();
  const result = await import_cloudinary.v2.uploader.upload(imageUrl, {
    folder: UPLOAD_FOLDER,
    resource_type: "image"
  });
  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height
  };
}
var badgeReady = null;
function ensureBrandBadge(origin) {
  if (badgeReady) return badgeReady;
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_SECRET) {
    return Promise.resolve(false);
  }
  ensureConfigured();
  const upload = import_cloudinary.v2.uploader.upload(`${origin.replace(/\/$/, "")}/og-badge.png`, {
    public_id: BRAND_BADGE_ID,
    resource_type: "image",
    overwrite: false
  }).then(() => true);
  const timeout = new Promise((resolve) => setTimeout(() => resolve(false), 4e3));
  badgeReady = Promise.race([upload, timeout]).catch((err) => {
    console.warn("Brand badge upload failed:", err);
    return false;
  });
  badgeReady.then((ok) => {
    if (!ok) badgeReady = null;
  });
  return badgeReady;
}

// server/lib/serialize.ts
function serializeRecipe(doc) {
  return {
    _id: String(doc._id),
    title: doc.title,
    slug: doc.slug,
    description: doc.description ?? void 0,
    dateCooked: toISO(doc.dateCooked),
    heroImage: doc.heroImage ?? void 0,
    gallery: doc.gallery ?? [],
    ingredients: doc.ingredients ?? [],
    steps: doc.steps ?? [],
    tags: doc.tags ?? [],
    cuisine: doc.cuisine ?? void 0,
    prepMinutes: doc.prepMinutes ?? void 0,
    cookMinutes: doc.cookMinutes ?? void 0,
    servings: doc.servings ?? void 0,
    nutrition: cleanNutrition(doc.nutrition),
    ingredientNutrition: cleanLines(doc.ingredientNutrition),
    rating: doc.rating ?? void 0,
    makeAgain: Boolean(doc.makeAgain),
    notes: doc.notes ?? void 0,
    sourceUrl: doc.sourceUrl ?? void 0,
    recommendedBy: doc.recommendedBy ? { name: doc.recommendedBy.name, instagram: doc.recommendedBy.instagram ?? void 0 } : void 0,
    cookedFor: doc.cookedFor ?? [],
    createdBy: doc.createdBy,
    createdAt: toISO(doc.createdAt),
    updatedAt: toISO(doc.updatedAt)
  };
}
function serializeSuggestion(doc) {
  return {
    _id: String(doc._id),
    name: doc.name,
    title: doc.title,
    description: doc.description ?? void 0,
    instagram: doc.instagram ?? void 0,
    sourceUrl: doc.sourceUrl ?? void 0,
    cooked: Boolean(doc.cooked),
    createdAt: toISO(doc.createdAt),
    updatedAt: toISO(doc.updatedAt)
  };
}
function cleanNutrition(n) {
  if (!n) return void 0;
  const out = {};
  for (const k of ["calories", "protein", "carbs", "fat"]) {
    if (typeof n[k] === "number") out[k] = n[k];
  }
  return Object.keys(out).length > 0 ? out : void 0;
}
function cleanLines(lines) {
  if (!Array.isArray(lines) || lines.length === 0) return void 0;
  return lines.map((l) => ({
    line: l.line,
    calories: l.calories,
    protein: l.protein,
    carbs: l.carbs,
    fat: l.fat,
    ...l.choice ? { choice: l.choice } : {}
  }));
}
function toISO(value) {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return "";
}

// shared/sections.ts
var MAX_TITLE = 60;
function sectionTitle(line) {
  const text = line.trim();
  if (!text.endsWith(":") || text.length > MAX_TITLE) return null;
  const name = text.slice(0, -1).trim();
  return name || null;
}
function stepItems(steps) {
  const out = [];
  let section;
  for (const line of steps) {
    const title = sectionTitle(line);
    if (title) section = title;
    else out.push({ text: line, number: out.length + 1, section });
  }
  return out;
}
function withoutTitles(lines) {
  return lines.filter((line) => sectionTitle(line) === null);
}

// shared/nutritionMath.ts
var ZERO = { calories: 0, protein: 0, carbs: 0, fat: 0 };
function alignLines(ingredients, entries) {
  const unused = [...entries];
  return ingredients.map((line) => {
    if (sectionTitle(line)) return null;
    const i = unused.findIndex((e) => e.line.trim() === line.trim());
    return i === -1 ? null : unused.splice(i, 1)[0];
  });
}
function coversAll(ingredients, aligned) {
  return ingredients.every((line, i) => sectionTitle(line) !== null || aligned[i] !== null);
}
function missingLines(ingredients, entries) {
  const aligned = alignLines(ingredients, entries);
  return ingredients.filter((line, i) => sectionTitle(line) === null && aligned[i] === null);
}
function addLine(total, line, share) {
  return {
    calories: total.calories + line.calories * share,
    protein: total.protein + line.protein * share,
    carbs: total.carbs + line.carbs * share,
    fat: total.fat + line.fat * share
  };
}
function choicesOf(entries) {
  const out = [];
  for (const e of entries) if (e?.choice && !out.includes(e.choice)) out.push(e.choice);
  return out;
}
function plateShare(entry, opts, choices) {
  if (!entry.choice || opts.choice === null || choices.length < 2) return 1 / opts.plates;
  if (entry.choice !== opts.choice) return 0;
  return choices.length / opts.plates;
}
function plateTotals(aligned, opts) {
  const choices = choicesOf(aligned);
  return aligned.reduce((total, entry, i) => {
    if (!entry || opts.skip?.has(i)) return total;
    return addLine(total, entry, plateShare(entry, opts, choices));
  }, ZERO);
}
function roundNutrition(t) {
  return {
    calories: Math.round(t.calories / 5) * 5,
    protein: Math.round(t.protein),
    carbs: Math.round(t.carbs),
    fat: Math.round(t.fat)
  };
}
function servingFromLines(ingredients, entries, servings) {
  if (!servings || servings <= 0 || entries.length === 0) return null;
  const aligned = alignLines(ingredients, entries);
  if (!coversAll(ingredients, aligned)) return null;
  return roundNutrition(plateTotals(aligned, { plates: servings, choice: null }));
}

// server/services/recipeService.ts
var RecipeError = class extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
  status;
};
var RECIPE_SORTS = ["newest", "oldest", "rating", "title"];
var SORT_SPEC = {
  newest: { dateCooked: -1 },
  oldest: { dateCooked: 1 },
  rating: { rating: -1, dateCooked: -1 },
  title: { title: 1 }
};
async function listRecipes(opts) {
  const filter = {};
  if (opts.tag) filter.tags = opts.tag;
  if (opts.search) filter.$text = { $search: opts.search };
  const [docs, total] = await Promise.all([
    Recipe.find(filter).sort(SORT_SPEC[opts.sort]).skip((opts.page - 1) * opts.limit).limit(opts.limit).lean(),
    Recipe.countDocuments(filter)
  ]);
  return {
    items: docs.map(serializeRecipe),
    page: opts.page,
    limit: opts.limit,
    total,
    hasMore: opts.page * opts.limit < total
  };
}
async function getRecipeBySlug(slug) {
  const doc = await Recipe.findOne({ slug }).lean();
  return doc ? serializeRecipe(doc) : null;
}
async function listTags() {
  const raw = await Recipe.distinct("tags");
  const tags = raw.filter((t) => typeof t === "string" && t.trim() !== "");
  return tags.sort((a, b) => a.localeCompare(b));
}
async function uniqueSlug(title, ignoreId) {
  const baseSlug = slugify(title) || "recipe";
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = attempt === 0 ? baseSlug : `${baseSlug}-${randomSuffix()}`;
    const clash = await Recipe.findOne({ slug: candidate }).select("_id").lean();
    if (!clash || String(clash._id) === ignoreId) return candidate;
  }
  return `${baseSlug}-${randomSuffix()}${randomSuffix()}`;
}
function cleanRecommendedBy(value) {
  const name = value?.name?.trim();
  if (!name) return void 0;
  const instagram = value?.instagram?.trim();
  return instagram ? { name, instagram } : { name };
}
function isSlugConflict(err) {
  const e = err;
  return e?.code === 11e3 && Boolean(e?.keyPattern?.slug);
}
var SLUG_CONFLICT = "A recipe with a similar name already exists.";
function syncLineNutrition(doc) {
  const entries = doc.ingredientNutrition ?? [];
  if (entries.length === 0) return;
  const ingredients = doc.ingredients ?? [];
  const kept = alignLines(ingredients, entries).filter((e) => e !== null);
  doc.set("ingredientNutrition", kept.length > 0 ? kept : void 0);
  const serving = servingFromLines(ingredients, kept, doc.servings ?? void 0);
  if (serving) doc.set("nutrition", serving);
}
async function createRecipe(data, createdBy) {
  try {
    const slug = await uniqueSlug(data.title);
    const doc = new Recipe({
      ...data,
      slug,
      tags: normalizeTags(data.tags),
      dateCooked: new Date(data.dateCooked),
      sourceUrl: data.sourceUrl || void 0,
      recommendedBy: cleanRecommendedBy(data.recommendedBy),
      createdBy
    });
    syncLineNutrition(doc);
    await doc.save();
    return serializeRecipe(doc.toObject());
  } catch (err) {
    if (isSlugConflict(err)) throw new RecipeError(409, SLUG_CONFLICT);
    throw err;
  }
}
async function updateRecipe(id, data) {
  const existing = await Recipe.findById(id);
  if (!existing) return null;
  try {
    if (data.title && data.title !== existing.title) {
      existing.slug = await uniqueSlug(data.title, String(existing._id));
    }
    for (const [key, value] of Object.entries(data)) {
      if (value === void 0) continue;
      if (key === "dateCooked" && typeof value === "string") {
        existing.set("dateCooked", new Date(value));
      } else if (key === "tags" && Array.isArray(value)) {
        existing.set("tags", normalizeTags(value));
      } else if (key === "sourceUrl") {
        existing.set("sourceUrl", value || void 0);
      } else if (key === "recommendedBy") {
        existing.set(
          "recommendedBy",
          cleanRecommendedBy(value)
        );
      } else {
        existing.set(key, value);
      }
    }
    syncLineNutrition(existing);
    await existing.save();
    return serializeRecipe(existing.toObject());
  } catch (err) {
    if (isSlugConflict(err)) throw new RecipeError(409, SLUG_CONFLICT);
    throw err;
  }
}

// server/routes/recipes.ts
var router = (0, import_express.Router)();
var tagsRouter = (0, import_express.Router)();
function parseListQuery(req) {
  const q = req.query;
  const search = typeof q.search === "string" ? q.search.trim() : "";
  const tag = typeof q.tag === "string" ? q.tag.trim().toLowerCase() : "";
  const sort = RECIPE_SORTS.includes(q.sort) ? q.sort : "newest";
  const page = Math.max(1, Number(q.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(q.limit) || 24));
  return { search, tag, sort, page, limit };
}
router.get("/", async (req, res, next) => {
  try {
    res.json(await listRecipes(parseListQuery(req)));
  } catch (err) {
    next(err);
  }
});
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
tagsRouter.get("/", async (_req, res, next) => {
  try {
    res.json(await listTags());
  } catch (err) {
    next(err);
  }
});
function sendError(err, res, next) {
  if (err instanceof RecipeError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  next(err);
}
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
router.delete("/:id", requireEditor, async (req, res, next) => {
  try {
    const doc = await Recipe.findByIdAndDelete(req.params.id).lean();
    if (!doc) {
      res.status(404).json({ error: "Recipe not found." });
      return;
    }
    const images = [doc.heroImage, ...doc.gallery ?? []].filter(Boolean);
    await Promise.all(images.map((img) => destroyImage(img.publicId)));
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});
var recipes_default = router;

// server/routes/auth.ts
var import_express2 = require("express");
var import_express_rate_limit = __toESM(require("express-rate-limit"), 1);
var import_google_auth_library = require("google-auth-library");
var router2 = (0, import_express2.Router)();
function getClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new Error("GOOGLE_CLIENT_ID is not set.");
  return new import_google_auth_library.OAuth2Client(clientId);
}
var loginLimiter = (0, import_express_rate_limit.default)({
  windowMs: 15 * 60 * 1e3,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false
});
router2.post("/google", loginLimiter, async (req, res, next) => {
  try {
    const credential = req.body?.credential;
    if (typeof credential !== "string" || !credential) {
      res.status(400).json({ error: "Missing Google credential." });
      return;
    }
    const client = getClient();
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    const payload = ticket.getPayload();
    const email = payload?.email;
    if (!email || !payload?.email_verified) {
      res.status(401).json({ error: "Could not verify your Google account." });
      return;
    }
    const role = isEditorEmail(email) ? "editor" : "viewer";
    const token = signSession({ email, role });
    setSessionCookie(res, token);
    res.json({ email, role });
  } catch (err) {
    if (err instanceof Error && /token|audience|verify/i.test(err.message)) {
      res.status(401).json({ error: "Sign-in failed. Please try again." });
      return;
    }
    next(err);
  }
});
router2.get("/me", (req, res) => {
  res.json(readSession(req));
});
router2.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});
var auth_default = router2;

// server/routes/uploads.ts
var import_express3 = require("express");
var router3 = (0, import_express3.Router)();
router3.post("/sign", requireEditor, (_req, res, next) => {
  try {
    res.json(signUpload());
  } catch (err) {
    next(err);
  }
});
var uploads_default = router3;

// server/routes/suggestions.ts
var import_express4 = require("express");
var import_express_rate_limit2 = __toESM(require("express-rate-limit"), 1);

// server/models/Suggestion.ts
var import_mongoose3 = __toESM(require("mongoose"), 1);
var { Schema: Schema2, model: model2, models: models2 } = import_mongoose3.default;
var suggestionSchema = new Schema2(
  {
    name: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    instagram: { type: String, trim: true },
    sourceUrl: { type: String, trim: true },
    cooked: { type: Boolean, default: false }
  },
  { timestamps: true }
);
suggestionSchema.index({ cooked: 1, createdAt: -1 });
var Suggestion = models2.Suggestion || model2("Suggestion", suggestionSchema);

// server/routes/suggestions.ts
var router4 = (0, import_express4.Router)();
var submitLimiter = (0, import_express_rate_limit2.default)({
  windowMs: 60 * 60 * 1e3,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false
});
function clean(value) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : void 0;
}
router4.post("/", submitLimiter, async (req, res, next) => {
  const parsed = createSuggestionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please check the highlighted fields.", fields: zodFields(parsed.error) });
    return;
  }
  try {
    const data = parsed.data;
    const doc = await Suggestion.create({
      name: data.name,
      title: data.title,
      description: clean(data.description),
      instagram: clean(data.instagram),
      sourceUrl: clean(data.sourceUrl)
    });
    res.status(201).json(serializeSuggestion(doc.toObject()));
  } catch (err) {
    next(err);
  }
});
router4.get("/", requireEditor, async (_req, res, next) => {
  try {
    const docs = await Suggestion.find().sort({ cooked: 1, createdAt: -1 }).lean();
    const body = { items: docs.map(serializeSuggestion) };
    res.json(body);
  } catch (err) {
    next(err);
  }
});
router4.patch("/:id", requireEditor, async (req, res, next) => {
  try {
    const cooked = req.body?.cooked;
    if (typeof cooked !== "boolean") {
      res.status(400).json({ error: "Send { cooked: true | false }." });
      return;
    }
    const doc = await Suggestion.findByIdAndUpdate(
      req.params.id,
      { cooked },
      { new: true }
    ).lean();
    if (!doc) {
      res.status(404).json({ error: "Suggestion not found." });
      return;
    }
    res.json(serializeSuggestion(doc));
  } catch (err) {
    next(err);
  }
});
router4.delete("/:id", requireEditor, async (req, res, next) => {
  try {
    const doc = await Suggestion.findByIdAndDelete(req.params.id).lean();
    if (!doc) {
      res.status(404).json({ error: "Suggestion not found." });
      return;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});
var suggestions_default = router4;

// server/routes/og.ts
var import_express5 = require("express");
var import_node_fs = require("node:fs");
var import_node_path = require("node:path");

// shared/recipeSchema.ts
var SCHEMA_IMAGE_TRANSFORMS = [
  "f_jpg,q_auto,c_fill,w_1200,h_1200,g_auto",
  "f_jpg,q_auto,c_fill,w_1200,h_900,g_auto",
  "f_jpg,q_auto,c_fill,w_1200,h_675,g_auto"
];
function isoMinutes(minutes) {
  return minutes && minutes > 0 ? `PT${Math.round(minutes)}M` : void 0;
}
function nutritionLd(n) {
  if (!n) return void 0;
  const grams = (v) => typeof v === "number" ? `${v} g` : void 0;
  const out = {
    "@type": "NutritionInformation",
    servingSize: "1 serving",
    calories: typeof n.calories === "number" ? `${Math.round(n.calories)} calories` : void 0,
    proteinContent: grams(n.protein),
    carbohydrateContent: grams(n.carbs),
    fatContent: grams(n.fat)
  };
  const filled = [out.calories, out.proteinContent, out.carbohydrateContent, out.fatContent];
  return filled.some(Boolean) ? out : void 0;
}
function recipeJsonLd(recipe, opts) {
  const image = recipe.heroImage ? SCHEMA_IMAGE_TRANSFORMS.map(
    (t) => cloudinaryUrl(opts.cloudName, recipe.heroImage.publicId, t)
  ).filter(Boolean) : [];
  const total = (recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0);
  const ingredients = withoutTitles(recipe.ingredients);
  const steps = stepItems(recipe.steps);
  const data = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: recipe.title,
    description: recipe.description || void 0,
    image: image.length > 0 ? image : void 0,
    url: opts.url,
    author: { "@type": "Person", name: "Tyler & Sarah" },
    publisher: { "@type": "Organization", name: opts.siteName },
    datePublished: recipe.createdAt || recipe.dateCooked,
    prepTime: isoMinutes(recipe.prepMinutes),
    cookTime: isoMinutes(recipe.cookMinutes),
    totalTime: isoMinutes(total),
    recipeYield: recipe.servings ? String(recipe.servings) : void 0,
    nutrition: nutritionLd(recipe.nutrition),
    recipeCuisine: recipe.cuisine || void 0,
    keywords: recipe.tags.length > 0 ? recipe.tags.join(", ") : void 0,
    // Section titles ("Sauce:") are headings, not ingredients or steps.
    recipeIngredient: ingredients.length > 0 ? ingredients : void 0,
    recipeInstructions: steps.length > 0 ? steps.map(({ text, number }) => ({
      "@type": "HowToStep",
      position: number,
      text,
      url: `${opts.url}#step-${number}`
    })) : void 0
  };
  return data;
}
function jsonLdScript(data) {
  const json2 = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json2}</script>`;
}

// server/routes/og.ts
var ogRouter = (0, import_express5.Router)();
var shellCache = null;
function loadShell() {
  if (shellCache !== null) return shellCache;
  const embedded = true ? `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta
      name="description"
      content="Tyler & Sarah's cookbook \u2014 recipes we cook, with photos. Browse freely."
    />
    <title>Tyler & Sarah's Cookbook</title>

    <!-- Link previews for the home page. Recipe pages replace these server-side
         (server/routes/og.ts). og:image must be an absolute URL. -->
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Tyler &amp; Sarah's Cookbook" />
    <meta property="og:title" content="Tyler &amp; Sarah's Cookbook" />
    <meta property="og:description" content="Recipes we cook, with photos. Starring Benny." />
    <meta property="og:url" content="https://swartzstacks.com/" />
    <meta property="og:image" content="https://swartzstacks.com/og.png?v=3" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Tyler &amp; Sarah's Cookbook: Benny the dog in a chef's hat on a deli sign" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content="https://swartzstacks.com/og.png?v=3" />

    <!-- Fonts: Anton (display: titles + numbers), Archivo (body/UI) -->
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Anton&family=Archivo:ital,wght@0,400;0,500;0,600;0,700;0,800;1,500&display=swap"
      rel="stylesheet"
    />
    <meta name="theme-color" content="#E63B2E" />

    <!-- Google Identity Services (used by the editor sign-in flow) -->
    <script src="https://accounts.google.com/gsi/client" async defer></script>
    <script type="module" crossorigin src="/assets/index-DJYUlbhD.js"></script>
    <link rel="modulepreload" crossorigin href="/assets/react-jbB1VXXT.js">
    <link rel="modulepreload" crossorigin href="/assets/query-BsKOxXyf.js">
    <link rel="stylesheet" crossorigin href="/assets/index-B9ykHg0z.css">
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
` : "";
  if (embedded) {
    shellCache = embedded;
    return shellCache;
  }
  try {
    shellCache = (0, import_node_fs.readFileSync)((0, import_node_path.join)(process.cwd(), "dist", "index.html"), "utf8");
  } catch {
    shellCache = "";
  }
  return shellCache;
}
function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function metaTags(opts) {
  const t = escapeHtml(opts.title);
  const d = escapeHtml(opts.description);
  const u = escapeHtml(opts.url);
  const img = opts.imageUrl ? escapeHtml(opts.imageUrl) : "";
  const lines = [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" />`,
    `<link rel="canonical" href="${u}" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta property="og:url" content="${u}" />`,
    `<meta name="twitter:card" content="${img ? "summary_large_image" : "summary"}" />`,
    `<meta name="twitter:title" content="${t}" />`,
    `<meta name="twitter:description" content="${d}" />`
  ];
  if (img) {
    lines.push(`<meta property="og:image" content="${img}" />`);
    lines.push(`<meta property="og:image:width" content="1200" />`);
    lines.push(`<meta property="og:image:height" content="630" />`);
    lines.push(`<meta name="twitter:image" content="${img}" />`);
  }
  return lines.join("\n    ");
}
function injectHead(shell, tags) {
  return shell.replace(/<title>[\s\S]*?<\/title>\s*/i, "").replace(/<meta\s+name="description"[\s\S]*?\/>\s*/i, "").replace(/<!-- Link previews[\s\S]*?-->\s*/i, "").replace(/<meta\s+(?:property="og:|name="twitter:)[^>]*\/>\s*/gi, "").replace(/<\/head>/i, `    ${tags}
  </head>`);
}
ogRouter.get("/recipe/:slug", async (req, res, next) => {
  try {
    const shell = loadShell();
    if (!shell) {
      res.status(204).end();
      return;
    }
    const origin = `${req.protocol}://${req.get("host")}`;
    let tags;
    try {
      await connectDB();
      const doc = await Recipe.findOne({ slug: req.params.slug }).lean();
      if (doc) {
        const recipe = serializeRecipe(doc);
        const share = recipeShareMeta(recipe, {
          siteOrigin: origin,
          siteName: SITE_NAME,
          cloudName: process.env.CLOUDINARY_CLOUD_NAME
        });
        if (recipe.heroImage?.publicId && share.imageUrl) {
          if (await ensureBrandBadge(origin)) {
            share.imageUrl = cloudinaryUrl(
              process.env.CLOUDINARY_CLOUD_NAME,
              recipe.heroImage.publicId,
              OG_IMAGE_BRANDED
            );
          }
        } else {
          share.imageUrl = `${origin}/og.png?v=3`;
        }
        const schema = recipeJsonLd(recipe, {
          url: share.url,
          siteName: SITE_NAME,
          cloudName: process.env.CLOUDINARY_CLOUD_NAME
        });
        tags = `${metaTags(share)}
    ${jsonLdScript(schema)}`;
      } else {
        tags = metaTags({
          title: SITE_NAME,
          description: "Recipes we cook, with photos.",
          url: `${origin}/recipe/${req.params.slug}`,
          imageUrl: `${origin}/og.png?v=3`
        });
      }
    } catch {
      tags = metaTags({
        title: SITE_NAME,
        description: "Recipes we cook, with photos.",
        url: `${origin}/recipe/${req.params.slug}`,
        imageUrl: `${origin}/og.png?v=3`
      });
    }
    res.status(200).set("Content-Type", "text/html; charset=utf-8").set("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=86400").send(injectHead(shell, tags));
  } catch (err) {
    next(err);
  }
});

// server/routes/mcp.ts
var import_express6 = require("express");
var import_streamableHttp = require("@modelcontextprotocol/sdk/server/streamableHttp.js");

// server/lib/mcpServer.ts
var import_mcp = require("@modelcontextprotocol/sdk/server/mcp.js");
var import_zod2 = require("zod");
var TIMEZONE = "America/New_York";
function todayYmd() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(/* @__PURE__ */ new Date());
}
var json = (data) => ({
  content: [{ type: "text", text: JSON.stringify(data, null, 2) }]
});
var refuse = (message, fields) => ({
  ...json(fields ? { error: message, fields } : { error: message }),
  isError: true
});
var recipeFields = {
  title: import_zod2.z.string().describe("Recipe name, as the cooks would title it."),
  description: import_zod2.z.string().max(280).optional().describe("One-line teaser shown under the title."),
  dateCooked: import_zod2.z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("YYYY-MM-DD the dish was cooked. Defaults to today."),
  ingredients: import_zod2.z.array(import_zod2.z.string()).optional().describe(
    'One ingredient per item, amount first, e.g. "2 cups chicken broth". To group them, put a section title as its own item ending in a colon, e.g. "Sauce:".'
  ),
  steps: import_zod2.z.array(import_zod2.z.string()).optional().describe(
    'One step per item, in order, no numbering. To group them, put a section title as its own item ending in a colon, e.g. "Tzatziki:".'
  ),
  tags: import_zod2.z.array(import_zod2.z.string()).max(20).optional().describe("Lowercase tags. Reuse existing ones from list_tags (e.g. 'pita', not 'pitas')."),
  cuisine: import_zod2.z.string().max(60).optional(),
  prepMinutes: import_zod2.z.number().int().min(0).optional(),
  cookMinutes: import_zod2.z.number().int().min(0).optional(),
  servings: import_zod2.z.number().int().min(0).optional(),
  calories: import_zod2.z.coerce.number().min(0).optional().describe("Estimated calories per serving, worked out from the ingredients and servings."),
  proteinGrams: import_zod2.z.coerce.number().min(0).optional().describe("Estimated protein per serving, in grams."),
  carbsGrams: import_zod2.z.coerce.number().min(0).optional().describe("Estimated carbohydrates per serving, in grams."),
  fatGrams: import_zod2.z.coerce.number().min(0).optional().describe("Estimated fat per serving, in grams."),
  ingredientNutrition: import_zod2.z.array(
    import_zod2.z.object({
      line: import_zod2.z.string().describe("The ingredient line, copied exactly."),
      calories: import_zod2.z.coerce.number().min(0),
      proteinGrams: import_zod2.z.coerce.number().min(0),
      carbsGrams: import_zod2.z.coerce.number().min(0),
      fatGrams: import_zod2.z.coerce.number().min(0),
      choice: import_zod2.z.string().max(40).optional().describe('Only for build-your-plate recipes: the option this line belongs to, e.g. "Chicken".')
    })
  ).max(200).optional().describe(
    "Nutrition for each ingredient line, for the whole amount on that line (not per serving). The site adds these up for the per-serving numbers and lets visitors skip lines or change the split."
  ),
  rating: import_zod2.z.number().int().min(1).max(5).optional().describe("The cooks' own 1-5 rating."),
  makeAgain: import_zod2.z.boolean().optional().describe(`"We'd make this again" heart.`),
  notes: import_zod2.z.string().max(4e3).optional().describe("Their tweaks and commentary, in their words."),
  sourceUrl: import_zod2.z.string().optional().describe("Link to the original recipe, if adapted."),
  recommendedByName: import_zod2.z.string().optional().describe("Who recommended it."),
  recommendedByInstagram: import_zod2.z.string().optional().describe("Their Instagram handle, without @."),
  cookedFor: import_zod2.z.array(import_zod2.z.string()).optional().describe("Names of the people they cooked for.")
};
var NUTRITION_KEYS = ["calories", "proteinGrams", "carbsGrams", "fatGrams"];
var NUTRITION_HOW = "Estimate it line by line in ingredientNutrition: one entry per ingredient line (not section titles), with the line copied exactly and calories, proteinGrams, carbsGrams and fatGrams for the whole amount on that line (standard values, raw weights, typical brands; for oil, butter or a marinade, only what ends up eaten). Salt, water and garnishes are 0. A line that appears twice (oil in two sections) needs an entry each time. For a build-your-plate dish (chicken or lamb), set choice on the lines that belong to one option; plates are assumed to split evenly between the options. The site adds the lines up and divides by servings, so the per-serving fields (calories, proteinGrams...) aren't needed. If servings is missing, assume a sensible number, set servings to it, and say so. Each line's protein\xD74 + carbs\xD74 + fat\xD79 should land within about 10% of its calories. Show the cooks the per-serving total with your main assumptions in one line.";
function macroMismatch(n) {
  if (!n || typeof n.calories !== "number" || n.calories <= 0) return void 0;
  if ([n.protein, n.carbs, n.fat].some((v) => typeof v !== "number")) return void 0;
  const fromMacros = n.protein * 4 + n.carbs * 4 + n.fat * 9;
  if (Math.abs(fromMacros - n.calories) / n.calories <= 0.15) return void 0;
  return `Protein, carbs and fat add up to about ${Math.round(fromMacros)} cal, but calories is ${n.calories}. Check the estimate and send corrected numbers with update_recipe.`;
}
function nutritionCheck(r) {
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
function unmatchedLines(sent, r) {
  if (!sent?.length) return void 0;
  const lines = new Set(r.ingredients.map((l) => l.trim()));
  const bad = sent.map((e) => e.line).filter((l) => !lines.has(l.trim()));
  if (bad.length === 0) return void 0;
  return `These ingredientNutrition lines don't match any ingredient exactly, so they were ignored: ${bad.map((l) => `"${l}"`).join(", ")}. Copy each line exactly as it is in ingredients and send them again with update_recipe.`;
}
function checks(...notes) {
  const text = notes.filter(Boolean).join(" ");
  return text || void 0;
}
function toBody(input) {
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
  const body = {};
  for (const [k, v] of Object.entries(rest)) if (v !== void 0) body[k] = v;
  if (ingredientNutrition !== void 0) {
    body.ingredientNutrition = ingredientNutrition.map(
      (e) => ({
        line: e.line,
        calories: e.calories,
        protein: e.proteinGrams,
        carbs: e.carbsGrams,
        fat: e.fatGrams,
        ...e.choice?.trim() ? { choice: e.choice.trim() } : {}
      })
    );
  }
  const nutrition2 = { calories, protein: proteinGrams, carbs: carbsGrams, fat: fatGrams };
  if (Object.values(nutrition2).some((v) => v !== void 0)) {
    body.nutrition = Object.fromEntries(
      Object.entries(nutrition2).filter(([, v]) => v !== void 0)
    );
  }
  if (recommendedByName !== void 0) {
    body.recommendedBy = recommendedByName.trim() ? { name: recommendedByName, instagram: recommendedByInstagram ?? "" } : void 0;
  }
  return body;
}
function summary(r, origin) {
  return {
    slug: r.slug,
    title: r.title,
    url: `${origin}/recipe/${r.slug}`,
    dateCooked: r.dateCooked.slice(0, 10),
    tags: r.tags,
    hasPhoto: Boolean(r.heroImage),
    servings: r.servings,
    nutritionPerServing: r.nutrition ?? null
  };
}
function createMcpServer(editorEmail2, origin) {
  const server = new import_mcp.McpServer({ name: "cookbook", version: "1.0.0" });
  const who = `You are acting for ${editorEmail2}. Today is ${todayYmd()}.`;
  server.registerTool(
    "list_tags",
    {
      title: "List tags",
      description: `Every tag used in ${SITE_NAME}. Check this before tagging a recipe and reuse an existing tag instead of a near-duplicate.`,
      inputSchema: {},
      annotations: { readOnlyHint: true }
    },
    async () => json(await listTags())
  );
  server.registerTool(
    "list_recipes",
    {
      title: "List or search recipes",
      description: "Recipes in the cookbook, newest cooked first: slug, title, link, date cooked, tags, whether it has a photo. Search matches title, description, tags and ingredients. Use it to check whether a recipe already exists before creating one.",
      inputSchema: {
        search: import_zod2.z.string().optional(),
        tag: import_zod2.z.string().optional(),
        limit: import_zod2.z.number().int().min(1).max(100).optional().describe("Default 50.")
      },
      annotations: { readOnlyHint: true }
    },
    async ({ search, tag, limit }) => {
      const list = await listRecipes({
        search: search?.trim() ?? "",
        tag: tag?.trim().toLowerCase() ?? "",
        sort: "newest",
        page: 1,
        limit: limit ?? 50
      });
      return json({ total: list.total, recipes: list.items.map((r) => summary(r, origin)) });
    }
  );
  server.registerTool(
    "get_recipe",
    {
      title: "Get a recipe",
      description: "One recipe in full, by its slug (from list_recipes).",
      inputSchema: { slug: import_zod2.z.string() },
      annotations: { readOnlyHint: true }
    },
    async ({ slug }) => {
      const recipe = await getRecipeBySlug(slug);
      return recipe ? json({ ...recipe, url: `${origin}/recipe/${slug}` }) : refuse("No recipe with that slug.");
    }
  );
  server.registerTool(
    "create_recipe",
    {
      title: "Add a recipe",
      description: `Add a recipe to ${SITE_NAME}. It goes live on the public site right away. Before calling: check list_recipes for a duplicate and list_tags for tags to reuse, then show the cooks the full recipe (title, ingredients, steps, tags, notes) and get their OK. Keep their own wording for notes. Always include nutrition: ${NUTRITION_HOW} ${who} Returns the new recipe's link; photos can be added with add_photo (a public image link) or on the site's edit page.`,
      inputSchema: recipeFields
    },
    async (input) => {
      const parsed = createRecipeSchema.safeParse({ dateCooked: todayYmd(), ...toBody(input) });
      if (!parsed.success) return refuse("Some fields need fixing.", zodFields(parsed.error));
      try {
        const recipe = await createRecipe(parsed.data, editorEmail2);
        const check = checks(unmatchedLines(input.ingredientNutrition, recipe), nutritionCheck(recipe));
        return json({ created: summary(recipe, origin), ...check && { nutritionCheck: check } });
      } catch (err) {
        if (err instanceof RecipeError) return refuse(err.message);
        throw err;
      }
    }
  );
  server.registerTool(
    "update_recipe",
    {
      title: "Edit a recipe",
      description: `Change an existing recipe by slug. Send only the fields that change; a list field (ingredients, steps, tags, cookedFor) replaces the whole list, so send the full new list. Retitling changes the slug and link. Confirm the change with the cooks first. ingredientNutrition entries are matched by line: the ones you send replace any for the same line, the rest are kept, and entries for lines no longer in the recipe are dropped. Whenever ingredients change, send entries for every new or reworded line in the same call. Nutrition: ${NUTRITION_HOW} ${who}`,
      inputSchema: { slug: import_zod2.z.string(), ...recipeFieldsPartial() }
    },
    async ({ slug, ...input }) => {
      const existing = await Recipe.findOne({ slug }).select("_id nutrition ingredientNutrition").lean();
      if (!existing) return refuse("No recipe with that slug.");
      const body = toBody(input);
      if (Array.isArray(body.ingredientNutrition) && existing.ingredientNutrition?.length) {
        const sent = body.ingredientNutrition;
        const sentLines = new Set(sent.map((e) => e.line.trim()));
        const kept = existing.ingredientNutrition.filter((e) => !sentLines.has(e.line.trim())).map(({ line, calories, protein, carbs, fat, choice }) => ({
          line,
          calories,
          protein,
          carbs,
          fat,
          ...choice ? { choice } : {}
        }));
        body.ingredientNutrition = [...kept, ...sent];
      }
      if (body.nutrition && existing.nutrition) {
        const kept = Object.fromEntries(
          Object.entries(existing.nutrition).filter(([, v]) => typeof v === "number")
        );
        body.nutrition = { ...kept, ...body.nutrition };
      }
      const parsed = updateRecipeSchema.safeParse(body);
      if (!parsed.success) return refuse("Some fields need fixing.", zodFields(parsed.error));
      try {
        const recipe = await updateRecipe(String(existing._id), parsed.data);
        if (!recipe) return refuse("No recipe with that slug.");
        const recipeChanged = input.ingredients !== void 0 || input.servings !== void 0;
        const sentNutrition = input.ingredientNutrition !== void 0 || NUTRITION_KEYS.some((k) => input[k] !== void 0);
        const hasLines = (recipe.ingredientNutrition?.length ?? 0) > 0;
        const check = checks(
          unmatchedLines(input.ingredientNutrition, recipe),
          recipeChanged && !sentNutrition && !hasLines ? "Ingredients or servings changed but nutrition wasn't updated. Estimate each ingredient line and send ingredientNutrition with update_recipe." : nutritionCheck(recipe)
        );
        return json({ updated: summary(recipe, origin), ...check && { nutritionCheck: check } });
      } catch (err) {
        if (err instanceof RecipeError) return refuse(err.message);
        throw err;
      }
    }
  );
  server.registerTool(
    "add_photo",
    {
      title: "Add a photo",
      description: "Add a photo to a recipe from a public image link (https). It becomes the main photo if the recipe has none or makeHero is true; otherwise it joins the gallery (up to 12). Photos attached in this chat can't be sent here: ask the cooks to add those on the recipe's edit page.",
      inputSchema: {
        slug: import_zod2.z.string(),
        imageUrl: import_zod2.z.string().url(),
        makeHero: import_zod2.z.boolean().optional()
      }
    },
    async ({ slug, imageUrl, makeHero }) => addPhoto(slug, imageUrl, Boolean(makeHero), origin)
  );
  return server;
}
function recipeFieldsPartial() {
  return { ...recipeFields, title: recipeFields.title.optional() };
}
async function addPhoto(slug, imageUrl, makeHero, origin) {
  const doc = await Recipe.findOne({ slug }).select({ _id: 1, heroImage: 1, gallery: 1 }).lean();
  if (!doc) return refuse("No recipe with that slug.");
  const gallery = doc.gallery ?? [];
  const hero = doc.heroImage;
  const toHero = makeHero || !hero;
  if (!toHero && gallery.length >= 12) return refuse("That recipe already has 12 gallery photos.");
  let image;
  try {
    image = await uploadFromUrl(imageUrl);
  } catch (err) {
    return refuse(`Couldn't fetch that image: ${err instanceof Error ? err.message : "unknown error"}`);
  }
  const update = toHero ? { heroImage: image, gallery: hero ? [hero, ...gallery].slice(0, 12) : gallery } : { gallery: [...gallery, image] };
  const recipe = await updateRecipe(String(doc._id), update);
  return recipe ? json({ added: toHero ? "main photo" : "gallery photo", recipe: summary(recipe, origin) }) : refuse("No recipe with that slug.");
}

// server/lib/mcpOAuth.ts
var import_node_crypto = require("node:crypto");
var import_jsonwebtoken2 = __toESM(require("jsonwebtoken"), 1);
var AUDIENCE = "cookbook-mcp";
var CONSENT_TTL_SEC = 10 * 60;
var CODE_TTL_SEC = 5 * 60;
var TOKEN_TTL_SEC = 30 * 24 * 60 * 60;
function secret() {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET is not set.");
  return s;
}
function sign(typ, claims, ttlSec) {
  return import_jsonwebtoken2.default.sign({ ...claims, typ }, secret(), { audience: AUDIENCE, expiresIn: ttlSec });
}
function verify(token, typ) {
  if (!token) return null;
  try {
    const claims = import_jsonwebtoken2.default.verify(token, secret(), { audience: AUDIENCE });
    if (claims.typ !== typ || typeof claims.sub !== "string") return null;
    return claims;
  } catch {
    return null;
  }
}
function b64url(buf) {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function baseUrl(req) {
  const envUrl = process.env.PUBLIC_BASE_URL;
  if (envUrl) return envUrl.replace(/\/$/, "");
  return `${req.protocol}://${req.get("host")}`;
}
var DEFAULT_ORIGINS = ["https://claude.ai", "https://claude.com"];
var LOOPBACK_HOSTS = /* @__PURE__ */ new Set(["localhost", "127.0.0.1", "[::1]"]);
function extraOrigins() {
  return (process.env.MCP_REDIRECT_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}
function isAllowedRedirect(uri) {
  let url;
  try {
    url = new URL(uri);
  } catch {
    return false;
  }
  if (url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname)) return true;
  return url.protocol === "https:" && [...DEFAULT_ORIGINS, ...extraOrigins()].includes(url.origin);
}
function formActionSources() {
  return ["'self'", ...DEFAULT_ORIGINS, ...extraOrigins(), "http://localhost:*", "http://127.0.0.1:*"].join(
    " "
  );
}
function newClientId() {
  return `mcp_${b64url((0, import_node_crypto.randomBytes)(12))}`;
}
function signConsent(email, params) {
  return sign("consent", { sub: email, ...params }, CONSENT_TTL_SEC);
}
function verifyConsent(token, email) {
  const c = verify(token, "consent");
  if (!c || c.sub !== email || !c.redirectUri || !c.codeChallenge) return null;
  return { redirectUri: c.redirectUri, state: c.state ?? "", codeChallenge: c.codeChallenge };
}
function createAuthCode(email, redirectUri, codeChallenge) {
  return sign("code", { sub: email, redirectUri, codeChallenge }, CODE_TTL_SEC);
}
function pkceMatches(verifier, challenge) {
  if (!verifier || !challenge) return false;
  return b64url((0, import_node_crypto.createHash)("sha256").update(verifier).digest()) === challenge;
}
function issueTokens(email) {
  return {
    access_token: sign("access", { sub: email, scope: "mcp" }, TOKEN_TTL_SEC),
    refresh_token: sign("refresh", { sub: email, scope: "mcp" }, TOKEN_TTL_SEC),
    token_type: "Bearer",
    expires_in: TOKEN_TTL_SEC,
    scope: "mcp"
  };
}
function exchangeCode(params) {
  const c = verify(params.code, "code");
  if (!c || !isEditorEmail(c.sub)) return null;
  if (params.redirectUri !== c.redirectUri) return null;
  if (!pkceMatches(params.codeVerifier, c.codeChallenge ?? "")) return null;
  return issueTokens(c.sub);
}
function refreshTokens(refreshToken) {
  const c = verify(refreshToken, "refresh");
  return c && isEditorEmail(c.sub) ? issueTokens(c.sub) : null;
}
function bearerEditor(token) {
  const c = verify(token, "access");
  return c && isEditorEmail(c.sub) ? c.sub : null;
}

// server/routes/mcp.ts
var router5 = (0, import_express6.Router)();
async function handle(req, res) {
  const header = req.headers.authorization ?? "";
  const email = bearerEditor(header.startsWith("Bearer ") ? header.slice(7) : "");
  if (!email) {
    res.setHeader(
      "WWW-Authenticate",
      `Bearer resource_metadata="${baseUrl(req)}/.well-known/oauth-protected-resource"`
    );
    res.status(401).json({ jsonrpc: "2.0", error: { code: -32001, message: "Unauthorized" }, id: null });
    return;
  }
  const server = createMcpServer(email, baseUrl(req));
  const transport = new import_streamableHttp.StreamableHTTPServerTransport({ sessionIdGenerator: void 0 });
  res.on("close", () => {
    void transport.close();
    void server.close();
  });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}
router5.post("/", (req, res, next) => {
  handle(req, res).catch(next);
});
router5.all("/", (_req, res) => {
  res.status(405).json({ jsonrpc: "2.0", error: { code: -32e3, message: "Method not allowed" }, id: null });
});
var mcp_default = router5;

// server/routes/mcpOAuth.ts
var import_express7 = require("express");
var import_express_rate_limit3 = __toESM(require("express-rate-limit"), 1);
var router6 = (0, import_express7.Router)();
var limiter = (0, import_express_rate_limit3.default)({
  windowMs: 15 * 60 * 1e3,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false
});
function editorEmail(req) {
  const user = readSession(req);
  return user && user.role === "editor" && isEditorEmail(user.email) ? user.email : null;
}
router6.post("/register", limiter, (req, res) => {
  const body = req.body ?? {};
  res.status(201).json({
    client_id: newClientId(),
    client_id_issued_at: Math.floor(Date.now() / 1e3),
    token_endpoint_auth_method: "none",
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    redirect_uris: Array.isArray(body.redirect_uris) ? body.redirect_uris : [],
    client_name: typeof body.client_name === "string" ? body.client_name : "MCP Client",
    scope: "mcp"
  });
});
var escapeHtml2 = (s) => s.replace(
  /[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
);
var PAGE_STYLE = `body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F4EBD9;color:#22293A;font:16px/1.5 system-ui,sans-serif;padding:16px}
.card{max-width:420px;width:100%;background:#FFFDF8;border:1px solid #E3D9C2;border-radius:14px;padding:24px;box-shadow:0 8px 24px rgba(34,41,58,.08)}
h1{font:600 22px/1.3 Georgia,serif;color:#1C2E50;margin:0 0 8px}p{color:#707788;margin:0 0 16px}
.row{display:flex;gap:12px}button{flex:1;border:0;border-radius:999px;padding:10px 14px;font-weight:600;font-size:15px;cursor:pointer}
.allow{background:#1C2E50;color:#FFFDF8}.deny{background:#E3D9C2;color:#22293A}`;
function htmlPage(title, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml2(title)}</title><style>${PAGE_STYLE}</style></head>
<body><div class="card">${body}</div></body></html>`;
}
function consentPage(email, host, consent) {
  return htmlPage(
    "Connect Claude",
    `<form method="post" action="/oauth/mcp/authorize">
<h1>Connect Claude to ${escapeHtml2(SITE_NAME)}?</h1>
<p>Signed in as <strong>${escapeHtml2(email)}</strong>. Claude (${escapeHtml2(host)}) will be able to read the cookbook and add and edit recipes and photos as you. It can't delete recipes.</p>
<input type="hidden" name="consent" value="${escapeHtml2(consent)}">
<div class="row"><button class="deny" name="decision" value="deny">Cancel</button>
<button class="allow" name="decision" value="allow" autofocus>Allow</button></div>
</form>`
  );
}
router6.get("/authorize", (req, res) => {
  const redirectUri = String(req.query.redirect_uri ?? "");
  const codeChallenge = typeof req.query.code_challenge === "string" ? req.query.code_challenge : "";
  if (!isAllowedRedirect(redirectUri)) {
    res.status(400).json({ error: "invalid_request", error_description: "redirect_uri not allowed" });
    return;
  }
  if (!codeChallenge || req.query.code_challenge_method !== "S256") {
    res.status(400).json({ error: "invalid_request", error_description: "PKCE (S256) is required" });
    return;
  }
  const user = readSession(req);
  if (!user) {
    res.redirect(`/admin?next=${encodeURIComponent(req.originalUrl)}`);
    return;
  }
  const email = editorEmail(req);
  if (!email) {
    res.status(403).type("html").send(
      htmlPage(
        "Editors only",
        `<h1>Only Tyler and Sarah can connect Claude</h1><p>You're signed in as <strong>${escapeHtml2(user.email)}</strong>, which can browse the cookbook but not edit it.</p>`
      )
    );
    return;
  }
  const consent = signConsent(email, {
    redirectUri,
    state: typeof req.query.state === "string" ? req.query.state : "",
    codeChallenge
  });
  res.setHeader(
    "Content-Security-Policy",
    `default-src 'none'; style-src 'unsafe-inline'; form-action ${formActionSources()}; frame-ancestors 'none'`
  );
  res.type("html").send(consentPage(email, new URL(redirectUri).host, consent));
});
router6.post("/authorize", (req, res) => {
  const email = editorEmail(req);
  if (!email) {
    res.status(401).json({ error: "Not signed in as an editor." });
    return;
  }
  const params = verifyConsent(String(req.body?.consent ?? ""), email);
  if (!params || !isAllowedRedirect(params.redirectUri)) {
    res.status(400).json({ error: "invalid_request", error_description: "Consent expired; try again" });
    return;
  }
  const url = new URL(params.redirectUri);
  if (params.state) url.searchParams.set("state", params.state);
  if (req.body?.decision !== "allow") {
    url.searchParams.set("error", "access_denied");
  } else {
    url.searchParams.set("code", createAuthCode(email, params.redirectUri, params.codeChallenge));
  }
  res.redirect(303, url.toString());
});
router6.post("/token", limiter, (req, res) => {
  const grant = req.body?.grant_type;
  if (grant !== "authorization_code" && grant !== "refresh_token") {
    res.status(400).json({ error: "unsupported_grant_type" });
    return;
  }
  const result = grant === "refresh_token" ? refreshTokens(String(req.body?.refresh_token ?? "")) : exchangeCode({
    code: String(req.body?.code ?? ""),
    codeVerifier: String(req.body?.code_verifier ?? ""),
    redirectUri: String(req.body?.redirect_uri ?? "")
  });
  if (!result) {
    res.status(400).json({ error: "invalid_grant" });
    return;
  }
  res.set("Cache-Control", "no-store").json(result);
});
function mountMcpDiscovery(app2) {
  const resourceMeta = (req, res) => {
    const base2 = baseUrl(req);
    res.json({
      resource: `${base2}/api/mcp`,
      authorization_servers: [base2],
      scopes_supported: ["mcp"],
      resource_name: `${SITE_NAME} MCP`
    });
  };
  app2.get("/.well-known/oauth-protected-resource", resourceMeta);
  app2.get("/.well-known/oauth-protected-resource/api/mcp", resourceMeta);
  const authServerMeta = (req, res) => {
    const base2 = baseUrl(req);
    res.json({
      issuer: base2,
      authorization_endpoint: `${base2}/oauth/mcp/authorize`,
      token_endpoint: `${base2}/oauth/mcp/token`,
      registration_endpoint: `${base2}/oauth/mcp/register`,
      scopes_supported: ["mcp"],
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      token_endpoint_auth_methods_supported: ["none"],
      code_challenge_methods_supported: ["S256"]
    });
  };
  app2.get("/.well-known/oauth-authorization-server", authServerMeta);
  app2.get("/.well-known/oauth-authorization-server/api/mcp", authServerMeta);
}
var mcpOAuth_default = router6;

// server/index.ts
var app = (0, import_express8.default)();
app.set("trust proxy", 1);
var CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";
app.use((0, import_helmet.default)({ contentSecurityPolicy: false }));
app.use(
  (0, import_cors.default)({
    origin: CLIENT_ORIGIN,
    credentials: true
  })
);
app.use(import_express8.default.json({ limit: "1mb" }));
app.use(import_express8.default.urlencoded({ extended: false, limit: "64kb" }));
app.use((0, import_cookie_parser.default)());
var DB_EXEMPT = ["/api/health", "/api/auth", "/oauth", "/.well-known"];
app.use(async (req, res, next) => {
  if (DB_EXEMPT.some((p) => req.path.startsWith(p))) return next();
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("DB connection failed:", err);
    res.status(503).json({ error: "Database unavailable. Try again shortly." });
  }
});
app.get("/api/health", async (_req, res) => {
  let db = "unknown";
  try {
    await connectDB();
    db = "connected";
  } catch {
    db = "disconnected";
  }
  res.json({ ok: true, db, time: (/* @__PURE__ */ new Date()).toISOString() });
});
app.use("/api/recipes", recipes_default);
app.use("/api/tags", tagsRouter);
app.use("/api/auth", auth_default);
app.use("/api/uploads", uploads_default);
app.use("/api/suggestions", suggestions_default);
app.use("/api/mcp", mcp_default);
app.use("/oauth/mcp", mcpOAuth_default);
mountMcpDiscovery(app);
app.use(ogRouter);
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found." });
});
app.use(
  (err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: "Unexpected server error." });
  }
);
var index_default = app;
if (module.exports && module.exports.default) { const d = module.exports.default; module.exports = d; module.exports.default = d; }
