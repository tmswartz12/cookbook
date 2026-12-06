import { Icon } from "../components/Icon";
import { macroCalories } from "../components/NutritionPanel";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { CloudImage, LineNutrition, RecipeInput } from "@shared/types";
import { missingLines } from "@shared/nutritionMath";
import {
  errorMessage,
  useCreateRecipe,
  useRecipe,
  useUpdateRecipe,
} from "../api/client";
import { ImageUploader } from "../components/ImageUploader";
import { StarRating } from "../components/StarRating";

interface Props {
  mode: "create" | "edit";
}

interface FormState {
  title: string;
  description: string;
  dateCooked: string;
  cuisine: string;
  prepMinutes: string;
  cookMinutes: string;
  servings: string;
  calories: string; // per serving
  protein: string; // g per serving
  carbs: string;
  fat: string;
  rating: number;
  makeAgain: boolean;
  notes: string;
  sourceUrl: string;
  recommendedByName: string;
  recommendedByInstagram: string;
  ingredients: string; // textarea, one per line
  steps: string; // textarea, one per line
}

const EMPTY: FormState = {
  title: "",
  description: "",
  // Today on the cook's own clock (toISOString would be UTC: tomorrow after ~7pm ET).
  dateCooked: new Date().toLocaleDateString("en-CA"),
  cuisine: "",
  prepMinutes: "",
  cookMinutes: "",
  servings: "",
  calories: "",
  protein: "",
  carbs: "",
  fat: "",
  rating: 0,
  makeAgain: false,
  notes: "",
  sourceUrl: "",
  recommendedByName: "",
  recommendedByInstagram: "",
  ingredients: "",
  steps: "",
};

export function RecipeFormPage({ mode }: Props) {
  const navigate = useNavigate();
  const { slug = "" } = useParams();
  const { data: existing, isLoading } = useRecipe(mode === "edit" ? slug : "");

  const create = useCreateRecipe();
  const update = useUpdateRecipe();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [hero, setHero] = useState<CloudImage[]>([]);
  const [gallery, setGallery] = useState<CloudImage[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [cookedFor, setCookedFor] = useState<string[]>([]);
  const [cookedForDraft, setCookedForDraft] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Hydrate the form when editing.
  useEffect(() => {
    if (mode === "edit" && existing) {
      setForm({
        title: existing.title,
        description: existing.description ?? "",
        dateCooked: existing.dateCooked.slice(0, 10),
        cuisine: existing.cuisine ?? "",
        prepMinutes: existing.prepMinutes?.toString() ?? "",
        cookMinutes: existing.cookMinutes?.toString() ?? "",
        servings: existing.servings?.toString() ?? "",
        calories: existing.nutrition?.calories?.toString() ?? "",
        protein: existing.nutrition?.protein?.toString() ?? "",
        carbs: existing.nutrition?.carbs?.toString() ?? "",
        fat: existing.nutrition?.fat?.toString() ?? "",
        rating: existing.rating ?? 0,
        makeAgain: existing.makeAgain,
        notes: existing.notes ?? "",
        sourceUrl: existing.sourceUrl ?? "",
        recommendedByName: existing.recommendedBy?.name ?? "",
        recommendedByInstagram: existing.recommendedBy?.instagram ?? "",
        ingredients: existing.ingredients.join("\n"),
        steps: existing.steps.join("\n"),
      });
      setHero(existing.heroImage ? [existing.heroImage] : []);
      setGallery(existing.gallery);
      setTags(existing.tags);
      setCookedFor(existing.cookedFor ?? []);
    }
  }, [mode, existing]);

  const saving = create.isPending || update.isPending;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function addTag(raw: string) {
    const t = raw.trim().toLowerCase().replace(/,$/, "");
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setTagDraft("");
  }

  function addCookedFor(raw: string) {
    // Names keep their original casing; only the trailing comma is stripped.
    const n = raw.trim().replace(/,$/, "").trim();
    if (n && !cookedFor.some((x) => x.toLowerCase() === n.toLowerCase())) {
      setCookedFor([...cookedFor, n]);
    }
    setCookedForDraft("");
  }

  function buildPayload(): RecipeInput {
    const lines = (s: string) =>
      s
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
    const num = (s: string) => (s.trim() === "" ? undefined : Number(s));

    const recName = form.recommendedByName.trim();
    const recIg = form.recommendedByInstagram.trim().replace(/^@+/, "");
    const recommendedBy = recName
      ? { name: recName, instagram: recIg || undefined }
      : undefined;

    const nutritionValues = {
      calories: num(form.calories),
      protein: num(form.protein),
      carbs: num(form.carbs),
      fat: num(form.fat),
    };
    const anyNutrition = Object.values(nutritionValues).some((v) => v !== undefined);
    // Editing with every box cleared sends {} so the old values are removed.
    const nutrition = anyNutrition ? nutritionValues : mode === "edit" ? {} : undefined;

    return {
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      dateCooked: form.dateCooked,
      heroImage: hero[0],
      gallery,
      ingredients: lines(form.ingredients),
      steps: lines(form.steps),
      tags,
      cuisine: form.cuisine.trim() || undefined,
      prepMinutes: num(form.prepMinutes),
      cookMinutes: num(form.cookMinutes),
      servings: num(form.servings),
      nutrition,
      rating: form.rating || undefined,
      makeAgain: form.makeAgain,
      notes: form.notes.trim() || undefined,
      sourceUrl: form.sourceUrl.trim() || undefined,
      recommendedBy,
      cookedFor,
    };
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setSubmitError(null);
    const payload = buildPayload();
    try {
      if (mode === "create") {
        const recipe = await create.mutateAsync(payload);
        navigate(`/recipe/${recipe.slug}`);
      } else if (existing) {
        const recipe = await update.mutateAsync({ id: existing._id, input: payload });
        navigate(`/recipe/${recipe.slug}`);
      }
    } catch (err) {
      // Surface per-field validation errors when present.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fields = (err as any)?.response?.data?.fields;
      if (fields) setFieldErrors(fields);
      setSubmitError(errorMessage(err));
    }
  }

  const heading = mode === "create" ? "Add a recipe" : "Edit recipe";

  if (mode === "edit" && isLoading) {
    return <p className="py-10 text-center font-bold text-muted">Loading the recipe…</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-display text-5xl uppercase leading-none sm:text-6xl">{heading}</h1>

      <Field label="Title" error={fieldErrors.title}>
        <input
          className="field"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="What did you make?"
          required
        />
      </Field>

      <Field label="One-line teaser">
        <input
          className="field"
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="A sentence to tempt a friend"
        />
      </Field>

      <ImageUploader label="Hero photo" mode="single" value={hero} onChange={setHero} />

      <ImageUploader
        label="More photos (optional)"
        mode="multiple"
        value={gallery}
        onChange={setGallery}
      />

      <Field label="Date cooked" error={fieldErrors.dateCooked}>
        <input
          type="date"
          className="field"
          value={form.dateCooked}
          onChange={(e) => set("dateCooked", e.target.value)}
          required
        />
      </Field>

      <Field label='Ingredients (one per line; a line ending in ":" starts a section)' error={fieldErrors.ingredients}>
        <textarea
          className="field min-h-32"
          value={form.ingredients}
          onChange={(e) => set("ingredients", e.target.value)}
          placeholder={"200g spaghetti\n6 cloves garlic\nSauce:\n…"}
        />
      </Field>

      <Field label='Steps (one per line; a line ending in ":" starts a section)' error={fieldErrors.steps}>
        <textarea
          className="field min-h-32"
          value={form.steps}
          onChange={(e) => set("steps", e.target.value)}
          placeholder={"Boil the pasta\nFry the garlic\n…"}
        />
      </Field>

      {/* Tags */}
      <div>
        <span className="label">Tags</span>
        {tags.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {tags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTags(tags.filter((x) => x !== t))}
                className="chip chip-active"
              >
                {t} <Icon name="close" className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
        )}
        <input
          className="field"
          value={tagDraft}
          onChange={(e) => setTagDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              addTag(tagDraft);
            }
          }}
          onBlur={() => tagDraft && addTag(tagDraft)}
          placeholder="Type a tag, press Enter (e.g. pasta, weeknight)"
        />
      </div>

      {/* Meta grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Field label="Cuisine">
          <input className="field" value={form.cuisine} onChange={(e) => set("cuisine", e.target.value)} />
        </Field>
        <Field label="Prep (min)">
          <input
            type="number"
            min={0}
            className="field"
            value={form.prepMinutes}
            onChange={(e) => set("prepMinutes", e.target.value)}
          />
        </Field>
        <Field label="Cook (min)">
          <input
            type="number"
            min={0}
            className="field"
            value={form.cookMinutes}
            onChange={(e) => set("cookMinutes", e.target.value)}
          />
        </Field>
        <Field label="Servings">
          <input
            type="number"
            min={0}
            className="field"
            value={form.servings}
            onChange={(e) => set("servings", e.target.value)}
          />
        </Field>
      </div>

      {/* Nutrition — per serving, all optional */}
      <fieldset className="rounded-2xl border-2 border-ink bg-paper p-4">
        <legend className="px-1 font-display text-2xl uppercase leading-none">Nutrition per serving</legend>
        <p className="mb-3 text-sm text-muted">Optional. Fill in what you know.</p>
        <LineNutritionNote lines={existing?.ingredientNutrition} ingredients={form.ingredients} />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <NumberField label="Calories" value={form.calories} onChange={(v) => set("calories", v)} />
          <NumberField label="Protein (g)" value={form.protein} onChange={(v) => set("protein", v)} />
          <NumberField label="Carbs (g)" value={form.carbs} onChange={(v) => set("carbs", v)} />
          <NumberField label="Fat (g)" value={form.fat} onChange={(v) => set("fat", v)} />
        </div>
        {Object.entries(fieldErrors)
          .filter(([k]) => k.startsWith("nutrition"))
          .map(([k, msg]) => (
            <p key={k} className="mt-2 text-sm text-tomato">
              {k.replace("nutrition.", "")}: {msg}
            </p>
          ))}
        <MacroCheck form={form} />
      </fieldset>

      {/* Rating + make again */}
      <div className="flex flex-wrap items-center gap-8">
        <div>
          <span className="label">Our rating</span>
          <StarRating value={form.rating} size="md" onChange={(v) => set("rating", v)} />
        </div>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={form.makeAgain}
            onChange={(e) => set("makeAgain", e.target.checked)}
            className="h-5 w-5 accent-tomato"
          />
          <span className="inline-flex items-center gap-1.5 font-body text-sm font-extrabold">
            <Icon name="heart" filled className="h-4 w-4 text-tomato" /> We'd make this again
          </span>
        </label>
      </div>

      <Field label="Notes (tweaks, commentary)">
        <textarea
          className="field min-h-24"
          value={form.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="Add more garlic. Always more garlic."
        />
      </Field>

      {/* Recommended by — credit a person + optional Instagram */}
      <div>
        <span className="label">Recommended by</span>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input
            className="field"
            value={form.recommendedByName}
            onChange={(e) => set("recommendedByName", e.target.value)}
            placeholder="Their name"
          />
          <div className="flex items-center gap-2">
            <span className="font-body text-lg text-muted">@</span>
            <input
              className="field"
              value={form.recommendedByInstagram}
              onChange={(e) => set("recommendedByInstagram", e.target.value)}
              placeholder="instagram handle (optional)"
            />
          </div>
        </div>
        {fieldErrors["recommendedBy.name"] && (
          <p className="mt-1 text-sm text-tomato">{fieldErrors["recommendedBy.name"]}</p>
        )}
      </div>

      {/* Cooked for — names of the people we made this for */}
      <div>
        <span className="label">Cooked for</span>
        {cookedFor.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {cookedFor.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setCookedFor(cookedFor.filter((x) => x !== n))}
                className="chip chip-active"
              >
                {n} <Icon name="close" className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
        )}
        <input
          className="field"
          value={cookedForDraft}
          onChange={(e) => setCookedForDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              addCookedFor(cookedForDraft);
            }
          }}
          onBlur={() => cookedForDraft && addCookedFor(cookedForDraft)}
          placeholder="Type a name, press Enter (e.g. Alex, Sam)"
        />
      </div>

      <Field label="Source URL (if adapted)" error={fieldErrors.sourceUrl}>
        <input
          className="field"
          value={form.sourceUrl}
          onChange={(e) => set("sourceUrl", e.target.value)}
          placeholder="https://…"
        />
      </Field>

      {submitError && (
        <p className="rounded-xl border-2 border-tomato bg-tomato/10 px-3 py-2 text-sm font-semibold text-tomato">
          {submitError}
        </p>
      )}

      <div className="flex gap-3 pb-4">
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? "Saving…" : "Save recipe"}
        </button>
        <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      {/* Wrapping label associates the control without needing matching ids. */}
      <label className="block">
        <span className="label">{label}</span>
        {children}
      </label>
      {error && <p className="mt-1 text-sm text-tomato">{error}</p>}
    </div>
  );
}

function NumberField(props: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="label">{props.label}</span>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        className="field"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </label>
  );
}

/** "Macros add up to ~X cal" — a quick sanity check against the calories box. */
/**
 * When Claude has estimated each ingredient line, the per-serving numbers are
 * worked out from those lines on save, so say so (and which lines lost theirs).
 */
function LineNutritionNote(props: { lines?: LineNutrition[]; ingredients: string }) {
  if (!props.lines?.length) return null;
  const ingredients = props.ingredients
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const missing = missingLines(ingredients, props.lines).length;
  return (
    <p className="mb-3 rounded-xl border-2 border-ink bg-mustard/30 px-3 py-2 text-sm font-semibold">
      {missing === 0
        ? "These are worked out from each ingredient line's estimate and update with servings when you save."
        : `${missing} ingredient ${missing === 1 ? "line has" : "lines have"} no estimate yet, so these numbers stay as typed. Ask Claude to estimate the new lines.`}
    </p>
  );
}

function MacroCheck({ form }: { form: FormState }) {
  const n = (s: string) => (s.trim() === "" ? undefined : Number(s));
  const fromMacros = macroCalories({ protein: n(form.protein), carbs: n(form.carbs), fat: n(form.fat) });
  if (fromMacros === undefined) return null;
  const cal = n(form.calories);
  const off = cal !== undefined && cal > 0 && Math.abs(fromMacros - cal) / cal > 0.15;
  return (
    <p className={`mt-3 text-sm font-semibold ${off ? "text-tomato" : "text-muted"}`}>
      Protein, carbs and fat add up to about {fromMacros} cal
      {off ? `, more than 15% away from ${cal}. Worth a double-check.` : "."}
    </p>
  );
}
