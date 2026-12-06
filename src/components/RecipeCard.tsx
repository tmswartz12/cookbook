import { Link } from "react-router-dom";
import type { Recipe } from "@shared/types";
import { CARD_THUMB, FEATURE_IMG } from "../api/cloudinary";
import { RecipeImage } from "./RecipeImage";
import { StarRating } from "./StarRating";
import { Icon } from "./Icon";

/** "Aug 29" — dateCooked is a calendar day stored as UTC midnight. */
export function shortDate(iso: string, withYear = false): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });
}

export function totalMinutes(r: Pick<Recipe, "prepMinutes" | "cookMinutes">): number {
  return (r.prepMinutes ?? 0) + (r.cookMinutes ?? 0);
}

/** Round "MAKE AGAIN" sticker slapped on the corner of a photo. */
export function MakeAgainBadge({ size = "sm" }: { size?: "sm" | "lg" }) {
  const box = size === "lg" ? "h-20 w-20 text-[0.8rem]" : "h-12 w-12 text-[0.55rem]";
  return (
    <span
      className={`grid ${box} rotate-[-10deg] place-items-center rounded-full border-2 border-ink bg-tomato text-center font-body font-extrabold uppercase leading-[1.05] text-paper shadow-sticker-sm`}
      title="We'd make this again"
    >
      <span>
        <Icon name="heart" filled className={size === "lg" ? "mx-auto mb-0.5 h-5 w-5" : "mx-auto h-3 w-3"} />
        Make
        <br />
        again
      </span>
      <span className="sr-only">We'd make this again</span>
    </span>
  );
}

/** A grid card: portrait photo in a sticker frame, sign-lettered title. */
export function RecipeCard({ recipe }: { recipe: Recipe }) {
  const mins = totalMinutes(recipe);
  return (
    <Link
      to={`/recipe/${recipe.slug}`}
      className="group block rounded-card border-2 border-ink bg-paper shadow-sticker transition duration-150
        hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-sticker-lg
        active:translate-x-1 active:translate-y-1 active:shadow-none"
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-t-[16px] border-b-2 border-ink bg-line">
        <RecipeImage
          image={recipe.heroImage}
          transform={CARD_THUMB}
          alt=""
          className="transition duration-500 group-hover:scale-[1.04]"
        />
        {recipe.makeAgain && (
          <span className="absolute right-2 top-2">
            <MakeAgainBadge />
          </span>
        )}
        {recipe.gallery.length > 0 && (
          <span
            className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full border-2 border-ink
              bg-paper px-2 py-0.5 text-xs font-extrabold text-ink"
            aria-label={`${recipe.gallery.length + 1} photos`}
          >
            <Icon name="photos" className="h-3.5 w-3.5" /> {recipe.gallery.length + 1}
          </span>
        )}
      </div>

      <div className="p-3 sm:p-4">
        <h3 className="font-display text-lg uppercase leading-[1.02] sm:text-2xl">{recipe.title}</h3>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-muted sm:text-sm">
          <span>{shortDate(recipe.dateCooked)}</span>
          {mins > 0 && (
            <span className="inline-flex items-center gap-1">
              <Icon name="clock" className="h-3.5 w-3.5" />
              {mins} min
            </span>
          )}
          {typeof recipe.nutrition?.calories === "number" && (
            <span className="whitespace-nowrap">{Math.round(recipe.nutrition.calories)} cal</span>
          )}
          {typeof recipe.rating === "number" && recipe.rating > 0 && (
            <StarRating value={recipe.rating} className="hidden sm:inline-flex" />
          )}
        </div>
      </div>
    </Link>
  );
}

/** The newest recipe, front and center: "Today's special" on the home page. */
export function FeaturedCard({ recipe }: { recipe: Recipe }) {
  const mins = totalMinutes(recipe);
  return (
    <Link
      to={`/recipe/${recipe.slug}`}
      className="group mb-8 grid overflow-hidden rounded-card border-2 border-ink bg-paper shadow-sticker-lg transition
        duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_0_#141414]
        active:translate-x-1 active:translate-y-1 active:shadow-sticker
        sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]"
    >
      <div className="relative aspect-square overflow-hidden border-b-2 border-ink bg-line sm:aspect-[4/5] sm:border-b-0 sm:border-r-2">
        <RecipeImage
          image={recipe.heroImage}
          transform={FEATURE_IMG}
          alt=""
          className="transition duration-700 group-hover:scale-[1.03]"
        />
        {recipe.makeAgain && (
          <span className="absolute right-3 top-3">
            <MakeAgainBadge size="lg" />
          </span>
        )}
      </div>

      <div className="flex flex-col justify-between gap-6 bg-mustard p-5 sm:p-8">
        <div>
          <span className="inline-block -rotate-2 rounded-md border-2 border-ink bg-paper px-2.5 py-1 font-body text-xs font-extrabold uppercase tracking-[0.12em] shadow-sticker-sm">
            Today's special · cooked {shortDate(recipe.dateCooked)}
          </span>
          <h2 className="mt-4 font-display text-[2.5rem] uppercase leading-[0.95] sm:text-6xl lg:text-7xl">
            {recipe.title}
          </h2>
          {recipe.description && (
            <p className="mt-3 max-w-prose text-lg font-semibold text-ink/80">{recipe.description}</p>
          )}
        </div>

        <div>
          <dl className="grid grid-cols-3 gap-2">
            <Stat label="minutes" value={mins > 0 ? String(mins) : "–"} />
            <Stat label="serves" value={recipe.servings ? String(recipe.servings) : "–"} />
            <Stat label="our rating" value={recipe.rating ? `${recipe.rating}★` : "–"} />
          </dl>
          <span className="btn-primary mt-5 w-full sm:w-auto">
            Get the recipe <Icon name="arrowRight" className="h-5 w-5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border-2 border-ink bg-paper px-3 py-2">
      <dd className="font-display text-3xl leading-none">{value}</dd>
      <dt className="mt-1 text-xs font-extrabold uppercase tracking-wide text-muted">{label}</dt>
    </div>
  );
}
