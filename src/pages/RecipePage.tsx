import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { CloudImage } from "@shared/types";
import { SITE_NAME, recipeShareMeta } from "@shared/share";
import { errorMessage, useDeleteRecipe, useRecipe } from "../api/client";
import { useAuth } from "../components/AuthProvider";
import { RecipeImage } from "../components/RecipeImage";
import { StarRating } from "../components/StarRating";
import { ShareButton } from "../components/ShareButton";
import { Lightbox } from "../components/Lightbox";
import { IngredientList } from "../components/IngredientList";
import { StepList } from "../components/StepList";
import { CookingSlides } from "../components/CookingSlides";
import { useIngredientChecklist } from "../hooks/useIngredientChecklist";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useWakeLock } from "../hooks/useWakeLock";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { DETAIL_HERO, GALLERY_THUMB } from "../api/cloudinary";

export function RecipePage() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const { isEditor } = useAuth();
  const { data: recipe, isLoading, isError } = useRecipe(slug);
  const del = useDeleteRecipe();
  const [cooking, setCooking] = useState(false);
  const { supported: wakeLockSupported } = useWakeLock(cooking);
  const checklist = useIngredientChecklist();
  // Phones cook in full-screen slides; desktop highlights steps inline.
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [slide, setSlide] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // Per-recipe browser-tab title (resets to the site title on unmount).
  useDocumentTitle(recipe ? `${recipe.title} — ${SITE_NAME}` : null);

  if (isLoading) return <DetailSkeleton />;

  if (isError || !recipe) {
    return (
      <div className="rounded-card border border-line bg-paper p-10 text-center">
        <p className="font-hand text-2xl text-berry">we couldn't find that recipe</p>
        <Link to="/" className="btn-secondary mt-4">
          Back to the cookbook
        </Link>
      </div>
    );
  }

  async function handleDelete() {
    if (!recipe) return;
    const ok = window.confirm(`Delete "${recipe.title}"? This also removes its photos and can't be undone.`);
    if (!ok) return;
    try {
      await del.mutateAsync(recipe._id);
      navigate("/");
    } catch (err) {
      window.alert(errorMessage(err));
    }
  }

  const meta = buildMeta(recipe.dateCooked, recipe.prepMinutes, recipe.cookMinutes, recipe.servings);

  const share = recipeShareMeta(recipe, {
    siteOrigin: window.location.origin,
    siteName: SITE_NAME,
  });

  // The full browsable photo set: hero first, then any gallery shots.
  const photos = [recipe.heroImage, ...recipe.gallery].filter(Boolean) as CloudImage[];

  return (
    <article className="mx-auto max-w-3xl">
      {/* Title + details — sit above the hero photo */}
      <header className="mb-5">
        {recipe.makeAgain && (
          <span className="inline-flex items-center gap-1 text-berry" title="We'd make this again">
            ♥ <span className="text-sm font-semibold">we'd make this again</span>
          </span>
        )}
        <h1 className="mt-1 font-display text-4xl font-semibold leading-tight">{recipe.title}</h1>
        {recipe.description && <p className="mt-2 text-lg text-muted">{recipe.description}</p>}

        {recipe.recommendedBy && (
          <p className="mt-2 text-sm text-muted">
            Recommended by{" "}
            {recipe.recommendedBy.instagram ? (
              <a
                href={`https://instagram.com/${recipe.recommendedBy.instagram}`}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-herbsoft underline"
              >
                {recipe.recommendedBy.name}
                <span className="text-muted"> @{recipe.recommendedBy.instagram}</span>
              </a>
            ) : (
              <span className="font-semibold text-ink">{recipe.recommendedBy.name}</span>
            )}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          {meta.map((m) => (
            <span key={m}>{m}</span>
          ))}
          {typeof recipe.rating === "number" && <StarRating value={recipe.rating} />}
        </div>

        {recipe.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {recipe.tags.map((t) => (
              <span key={t} className="chip">
                #{t}
              </span>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <ShareButton title={share.title} text={share.description} url={share.url} />
          <button
            type="button"
            onClick={() => setCooking((c) => !c)}
            aria-pressed={cooking}
            className={cooking ? "btn-primary" : "btn-secondary"}
          >
            {cookButtonLabel(cooking, isDesktop, slide)}
          </button>
          {isEditor && (
            <>
              <Link to={`/recipe/${recipe.slug}/edit`} className="btn-secondary">
                Edit
              </Link>
              <button
                type="button"
                onClick={handleDelete}
                className="btn-danger"
                disabled={del.isPending}
              >
                {del.isPending ? "Deleting…" : "Delete"}
              </button>
            </>
          )}
        </div>
        {cooking && isDesktop && (
          <p className="mt-2 text-sm text-muted">
            {wakeLockSupported
              ? "Cooking mode is on: your screen stays awake. Tap a step when it's done."
              : "Cooking mode is on. Tap a step when it's done. (This browser may still dim the screen.)"}
          </p>
        )}
      </header>

      {/* Hero */}
      <div className="overflow-hidden rounded-card border border-line bg-paper shadow-card">
        {recipe.heroImage ? (
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            className="block aspect-[16/10] w-full"
            aria-label="View photo full size"
          >
            <RecipeImage image={recipe.heroImage} transform={DETAIL_HERO} alt={recipe.title} />
          </button>
        ) : (
          <div className="aspect-[16/10] w-full">
            <RecipeImage image={recipe.heroImage} transform={DETAIL_HERO} alt={recipe.title} />
          </div>
        )}
      </div>

      {/* Photo strip — sits directly under the hero; opens the fullscreen viewer */}
      {recipe.gallery.length > 0 && (
        <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6">
          {recipe.gallery.map((img, i) => {
            // Index into `photos` — hero (if any) occupies slot 0.
            const photoIndex = recipe.heroImage ? i + 1 : i;
            return (
              <button
                key={img.publicId}
                type="button"
                onClick={() => setLightboxIndex(photoIndex)}
                className="aspect-square overflow-hidden rounded-lg border border-line transition hover:opacity-90"
                aria-label="View photo full size"
              >
                <RecipeImage image={img} transform={GALLERY_THUMB} alt={recipe.title} />
              </button>
            );
          })}
        </div>
      )}

      {/* Body */}
      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_1.4fr]">
        <IngredientList
          ingredients={recipe.ingredients}
          servings={recipe.servings}
          checklist={checklist}
        />
        <StepList steps={recipe.steps} cooking={cooking && isDesktop} />
      </div>

      {/* Cooked for — who we made this for */}
      {recipe.cookedFor.length > 0 && (
        <aside className="mt-8 rounded-card border border-line bg-paper p-5">
          <p className="font-hand text-xl text-herbsoft">cooked for</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {recipe.cookedFor.map((n) => (
              <span key={n} className="chip">
                {n}
              </span>
            ))}
          </div>
        </aside>
      )}

      {/* Notes — handwritten callout */}
      {recipe.notes && (
        <aside className="mt-8 rounded-card border border-saffron/40 bg-saffron/10 p-5">
          <p className="font-hand text-xl text-herbsoft">our notes</p>
          <p className="mt-1 font-hand text-2xl leading-snug text-ink">{recipe.notes}</p>
        </aside>
      )}

      {/* Source */}
      {recipe.sourceUrl && (
        <p className="mt-6 text-sm text-muted">
          Adapted from{" "}
          <a
            href={recipe.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="text-herbsoft underline"
          >
            the original
          </a>
          .
        </p>
      )}

      {cooking && !isDesktop && (
        <CookingSlides
          title={recipe.title}
          ingredients={recipe.ingredients}
          steps={recipe.steps}
          servings={recipe.servings}
          checklist={checklist}
          index={slide}
          onIndexChange={setSlide}
          onClose={() => {
            setCooking(false);
            // Finished: the next "Start cooking" begins again at the ingredients.
            if (slide > recipe.steps.length) setSlide(0);
          }}
          wakeLockSupported={wakeLockSupported}
        />
      )}

      {lightboxIndex !== null && photos.length > 0 && (
        <Lightbox
          images={photos}
          startIndex={lightboxIndex}
          alt={recipe.title}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </article>
  );
}

/** Phones resume where they left off; desktop toggles inline cooking mode. */
function cookButtonLabel(cooking: boolean, isDesktop: boolean, slide: number): string {
  if (isDesktop) return cooking ? "Done cooking" : "Start cooking";
  return slide > 0 ? `Resume cooking (step ${slide})` : "Start cooking";
}

function buildMeta(
  dateCooked: string,
  prep?: number,
  cook?: number,
  servings?: number,
): string[] {
  const out: string[] = [];
  const d = new Date(dateCooked);
  if (!Number.isNaN(d.getTime())) {
    // dateCooked is a calendar day stored as UTC midnight ("2026-11-03" →
    // 2026-11-03T00:00Z). Read it back in UTC, or US viewers see the day before.
    const day = d.toLocaleDateString(undefined, {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
    out.push(`Cooked ${day}`);
  }
  const time = (prep ?? 0) + (cook ?? 0);
  if (time > 0) out.push(`${time} min`);
  if (servings) out.push(`Serves ${servings}`);
  return out;
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-3xl" aria-hidden>
      <div className="aspect-[16/10] w-full animate-pulse rounded-card bg-line/60" />
      <div className="mt-5 h-9 w-2/3 animate-pulse rounded bg-line/60" />
      <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-line/50" />
    </div>
  );
}
