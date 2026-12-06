import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { CloudImage } from "@shared/types";
import { withoutTitles } from "@shared/sections";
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
import { useTimers } from "../hooks/useTimers";
import { useDinnerPlan, useStepSmarts } from "../hooks/useStepSmarts";
import { TimerTray } from "../components/TimerTray";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useWakeLock } from "../hooks/useWakeLock";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { DETAIL_HERO, GALLERY_THUMB } from "../api/cloudinary";
import { Icon, type IconName } from "../components/Icon";
import { MakeAgainBadge, shortDate } from "../components/RecipeCard";
import { NutritionPanel, hasNutrition } from "../components/NutritionPanel";

const NONE: string[] = [];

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
  const smarts = useStepSmarts(recipe?.ingredients ?? NONE, recipe?.steps ?? NONE);
  const timers = useTimers();
  const dinner = useDinnerPlan(smarts.total);

  // Per-recipe browser-tab title (resets to the site title on unmount).
  useDocumentTitle(recipe ? `${recipe.title} — ${SITE_NAME}` : null);

  if (isLoading) return <DetailSkeleton />;

  if (isError || !recipe) {
    return (
      <div className="sticker mx-auto max-w-lg p-10 text-center">
        <p className="kicker text-tomato">86'd</p>
        <h1 className="mt-2 font-display text-4xl uppercase leading-none">We couldn't find that recipe</h1>
        <Link to="/" className="btn-secondary mt-6">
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

  const share = recipeShareMeta(recipe, {
    siteOrigin: window.location.origin,
    siteName: SITE_NAME,
  });

  // The full browsable photo set: hero first, then any gallery shots.
  const photos = [recipe.heroImage, ...recipe.gallery].filter(Boolean) as CloudImage[];

  const mins = (recipe.prepMinutes ?? 0) + (recipe.cookMinutes ?? 0);

  return (
    <article className="mx-auto max-w-6xl">
      <Link to="/" className="mb-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-ink hover:text-tomato">
        <Icon name="arrowLeft" className="h-4 w-4" /> All recipes
      </Link>

      {/* Top: portrait photo + title card side by side on desktop; photo first on phones. */}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10">
        <div className="md:sticky md:top-28">
          <div className="relative overflow-hidden rounded-card border-2 border-ink bg-paper shadow-sticker-lg">
            {recipe.heroImage ? (
              <button
                type="button"
                onClick={() => setLightboxIndex(0)}
                className="block aspect-[4/5] w-full"
                aria-label="View photo full size"
              >
                <RecipeImage image={recipe.heroImage} transform={DETAIL_HERO} alt={recipe.title} />
              </button>
            ) : (
              <div className="aspect-[4/5] w-full">
                <RecipeImage image={recipe.heroImage} transform={DETAIL_HERO} alt={recipe.title} />
              </div>
            )}
            {recipe.makeAgain && (
              <span className="pointer-events-none absolute right-3 top-3">
                <MakeAgainBadge size="lg" />
              </span>
            )}
          </div>

          {/* Photo strip — opens the fullscreen viewer */}
          {recipe.gallery.length > 0 && (
            <div className="-mx-4 mt-4 flex gap-2.5 overflow-x-auto px-4 pb-2 no-scrollbar md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0">
              {recipe.gallery.map((img, i) => {
                // Index into `photos` — hero (if any) occupies slot 0.
                const photoIndex = recipe.heroImage ? i + 1 : i;
                return (
                  <button
                    key={img.publicId}
                    type="button"
                    onClick={() => setLightboxIndex(photoIndex)}
                    className="aspect-square w-20 flex-none overflow-hidden rounded-xl border-2 border-ink transition
                      hover:-translate-y-0.5 hover:shadow-sticker-sm md:w-auto"
                    aria-label={`View photo ${photoIndex + 1} of ${photos.length}`}
                  >
                    <RecipeImage image={img} transform={GALLERY_THUMB} alt="" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <header>
          <p className="kicker">Cooked {shortDate(recipe.dateCooked, true)}</p>
          <h1 className="mt-2 font-display text-[2.75rem] uppercase leading-[0.93] sm:text-6xl lg:text-7xl">
            {recipe.title}
          </h1>
          {recipe.description && (
            <p className="mt-3 text-xl font-semibold text-ink/80">{recipe.description}</p>
          )}

          {recipe.recommendedBy && (
            <p className="mt-3 text-sm text-muted">
              Recommended by{" "}
              {recipe.recommendedBy.instagram ? (
                <a
                  href={`https://instagram.com/${recipe.recommendedBy.instagram}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-tile underline decoration-2 underline-offset-2"
                >
                  {recipe.recommendedBy.name}
                  <span className="font-semibold text-muted"> @{recipe.recommendedBy.instagram}</span>
                </a>
              ) : (
                <span className="font-bold text-ink">{recipe.recommendedBy.name}</span>
              )}
            </p>
          )}

          {/* Order-ticket stats */}
          <dl className="mt-5 grid grid-cols-3 overflow-hidden rounded-2xl border-2 border-ink bg-mustard shadow-sticker">
            <TicketStat icon="clock" label={mins > 0 ? "minutes" : "time"} value={mins > 0 ? String(mins) : "–"} />
            <TicketStat
              icon="users"
              label="serves"
              value={recipe.servings ? String(recipe.servings) : "–"}
              border
            />
            <div className="border-l-2 border-ink px-3 py-3 sm:px-4">
              <dd className="flex h-9 items-center">
                {typeof recipe.rating === "number" && recipe.rating > 0 ? (
                  <StarRating value={recipe.rating} tone="ink" className="[&_svg]:h-[18px] [&_svg]:w-[18px] sm:[&_svg]:h-6 sm:[&_svg]:w-6" />
                ) : (
                  <span className="font-display text-4xl leading-none">–</span>
                )}
              </dd>
              <dt className="mt-1 text-xs font-extrabold uppercase tracking-wide">Our rating</dt>
            </div>
          </dl>

          {recipe.tags.length > 0 && (
            // Hashtags, not buttons: one swipeable row on phones, wrapping on desktop.
            <div className="no-scrollbar -ml-1.5 mt-4 flex gap-x-1 overflow-x-auto pr-6 [mask-image:linear-gradient(to_right,black_85%,transparent)] sm:flex-wrap sm:overflow-visible sm:pr-0 sm:[mask-image:none]">
              {recipe.tags.map((t) => (
                <Link
                  key={t}
                  to={`/?tag=${encodeURIComponent(t)}`}
                  className="shrink-0 whitespace-nowrap rounded-md px-1.5 py-1 text-[0.95rem] font-bold text-muted transition hover:bg-mustard/40 hover:text-ink"
                >
                  <span className="text-tomato">#</span>
                  {t}
                </Link>
              ))}
            </div>
          )}

          {/* Phones: cook button full width, the rest in one even row. */}
          <div className="mt-5 grid grid-cols-3 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
            <button
              type="button"
              onClick={() => setCooking((c) => !c)}
              aria-pressed={cooking}
              className={`${cooking ? "btn-mustard" : "btn-primary"} col-span-3 min-h-[52px] w-full justify-center px-6 text-lg sm:w-auto`}
            >
              <Icon name="flame" className="h-5 w-5" />
              {cookButtonLabel(cooking, isDesktop, slide)}
            </button>
            <ShareButton
              title={share.title}
              text={share.description}
              url={share.url}
              className={`justify-center px-2 sm:px-5 ${isEditor ? "" : "col-span-3"}`}
            />
            {isEditor && (
              <>
                <Link to={`/recipe/${recipe.slug}/edit`} className="btn-secondary justify-center px-2 sm:px-5">
                  <Icon name="pencil" className="h-4 w-4" /> Edit
                </Link>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="btn-danger justify-center px-2 sm:px-5"
                  disabled={del.isPending}
                >
                  <Icon name="trash" className="h-4 w-4" />
                  {del.isPending ? "Deleting…" : "Delete"}
                </button>
              </>
            )}
          </div>
          {cooking && isDesktop && (
            <p className="mt-3 rounded-xl border-2 border-ink bg-paper px-3 py-2 text-sm font-semibold" role="status">
              {wakeLockSupported
                ? "Cooking mode is on: your screen stays awake. Tap a step when it's done."
                : "Cooking mode is on. Tap a step when it's done. (This browser may still dim the screen.)"}
            </p>
          )}

          {hasNutrition(recipe.nutrition) && (
            <NutritionPanel
              nutrition={recipe.nutrition}
              ingredients={recipe.ingredients}
              lines={recipe.ingredientNutrition}
              servings={recipe.servings}
            />
          )}

          {/* Notes — a ticket pinned under the title */}
          {recipe.notes && (
            <aside className="mt-6 rotate-[-0.6deg] rounded-2xl border-2 border-ink bg-paper p-4 shadow-sticker-sm">
              <p className="inline-block -rotate-2 rounded border-2 border-tomato px-2 py-0.5 text-xs font-extrabold uppercase tracking-[0.12em] text-tomato">
                Our notes
              </p>
              <p className="mt-2 text-lg font-medium italic leading-snug text-ink">{recipe.notes}</p>
            </aside>
          )}

          {/* Cooked for — who we made this for */}
          {recipe.cookedFor.length > 0 && (
            <div className="mt-5">
              <p className="kicker">Cooked for</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {recipe.cookedFor.map((n) => (
                  <span key={n} className="chip bg-mustard/30">
                    {n}
                  </span>
                ))}
              </div>
            </div>
          )}
        </header>
      </div>

      {/* Body */}
      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10">
        <IngredientList
          ingredients={recipe.ingredients}
          servings={recipe.servings}
          checklist={checklist}
        />
        <StepList
          steps={recipe.steps}
          ingredients={recipe.ingredients}
          scale={checklist.scale}
          {...{ smarts, timers, dinner }}
          cooking={cooking && isDesktop}
        />
      </div>

      {/* Source */}
      {recipe.sourceUrl && (
        <p className="mt-8 text-sm text-muted">
          Adapted from{" "}
          <a
            href={recipe.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-bold text-tile underline decoration-2 underline-offset-2"
          >
            the original <Icon name="external" className="h-3.5 w-3.5" />
          </a>
        </p>
      )}

      {cooking && !isDesktop && (
        <CookingSlides
          title={recipe.title}
          ingredients={recipe.ingredients}
          servings={recipe.servings}
          {...{ checklist, smarts, timers, dinner }}
          index={slide}
          onIndexChange={setSlide}
          onClose={() => {
            setCooking(false);
            // Finished: the next "Start cooking" begins again at the ingredients.
            if (slide > withoutTitles(recipe.steps).length) setSlide(0);
          }}
          wakeLockSupported={wakeLockSupported}
        />
      )}

      <TimerTray timers={timers} raised={cooking && !isDesktop} />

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

function TicketStat(props: { icon: IconName; label: string; value: string; border?: boolean }) {
  return (
    <div className={`px-3 py-3 sm:px-4 ${props.border ? "border-l-2 border-ink" : ""}`}>
      <dd className="flex h-9 items-center gap-1.5 font-display text-4xl leading-none">
        <Icon name={props.icon} className="hidden h-5 w-5 sm:inline-block" />
        {props.value}
      </dd>
      <dt className="mt-1 text-xs font-extrabold uppercase tracking-wide">{props.label}</dt>
    </div>
  );
}

/** Phones resume where they left off; desktop toggles inline cooking mode. */
function cookButtonLabel(cooking: boolean, isDesktop: boolean, slide: number): string {
  if (isDesktop) return cooking ? "Done cooking" : "Start cooking";
  return slide > 0 ? `Resume cooking (step ${slide})` : "Start cooking";
}

function DetailSkeleton() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10" aria-hidden>
      <div className="aspect-[4/5] w-full animate-pulse rounded-card bg-line" />
      <div>
        <div className="h-3 w-32 animate-pulse rounded bg-line" />
        <div className="mt-4 h-14 w-5/6 animate-pulse rounded bg-line" />
        <div className="mt-3 h-14 w-2/3 animate-pulse rounded bg-line" />
        <div className="mt-6 h-20 w-full animate-pulse rounded-2xl bg-line/70" />
      </div>
    </div>
  );
}
