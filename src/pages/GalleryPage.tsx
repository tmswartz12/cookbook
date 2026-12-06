import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { RecipeSort } from "@shared/types";
import { useInfiniteRecipes } from "../api/client";
import { useAuth } from "../components/AuthProvider";
import { useDebounced } from "../hooks/useDebounced";
import { FeaturedCard, RecipeCard } from "../components/RecipeCard";
import { CardGridSkeleton } from "../components/CardSkeleton";
import { EmptyState } from "../components/EmptyState";
import { FilterBar, type Filters } from "../components/FilterBar";

const SORTS: RecipeSort[] = ["newest", "oldest", "rating", "title"];

/**
 * Filters live in the URL (?q=&tag=&sort=), so the back button returns you to
 * the same filtered list, and a filtered view can be shared as a link.
 */
function useUrlFilters(): [Filters, (next: Filters) => void] {
  const [params, setParams] = useSearchParams();
  const sortParam = params.get("sort") as RecipeSort | null;
  const filters: Filters = {
    search: params.get("q") ?? "",
    tag: params.get("tag") ?? undefined,
    sort: sortParam && SORTS.includes(sortParam) ? sortParam : "newest",
  };
  const setFilters = useCallback(
    (next: Filters) => {
      const p = new URLSearchParams();
      if (next.search) p.set("q", next.search);
      if (next.tag) p.set("tag", next.tag);
      if (next.sort !== "newest") p.set("sort", next.sort);
      // Typing shouldn't fill history with one entry per keystroke.
      setParams(p, { replace: true });
    },
    [setParams],
  );
  return [filters, setFilters];
}

export function GalleryPage() {
  const { isEditor } = useAuth();
  const [filters, setFilters] = useUrlFilters();
  const debouncedSearch = useDebounced(filters.search, 300);

  // Query key uses the debounced search so typing doesn't fire a request per keystroke.
  const query = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      tag: filters.tag,
      sort: filters.sort,
      limit: 24,
    }),
    [debouncedSearch, filters.tag, filters.sort],
  );

  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteRecipes(query);

  const items = data?.pages.flatMap((p) => p.items) ?? [];
  const total = data?.pages[0]?.total ?? 0;
  const isFiltered = Boolean(debouncedSearch) || Boolean(filters.tag);

  // The newest recipe gets the "Today's special" spot on the unfiltered home page.
  const showFeature = !isFiltered && filters.sort === "newest" && items.length > 1;
  const featured = showFeature ? items[0] : null;
  const gridItems = showFeature ? items.slice(1) : items;

  const clear = () => setFilters({ search: "", sort: filters.sort });

  return (
    <section>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="font-display text-[2.6rem] uppercase leading-[0.92] sm:text-7xl">
            What we've <span className="text-tomato [text-shadow:3px_3px_0_#141414]">cooked</span>
          </h1>
        </div>
        {data && (
          <p className="pb-1 text-sm font-bold text-muted">
            {isFiltered
              ? `${total} ${total === 1 ? "match" : "matches"}`
              : `${total} ${total === 1 ? "recipe" : "recipes"}, all with photos`}
          </p>
        )}
      </div>

      <FilterBar value={filters} onChange={setFilters} />

      {isLoading && <CardGridSkeleton />}

      {isError && (
        <div className="sticker p-8 text-center">
          <p className="kicker text-tomato">That didn't load</p>
          <p className="mt-2 text-muted">
            We couldn't reach the kitchen just now. Check your connection and try again.
          </p>
          <button type="button" onClick={() => refetch()} className="btn-secondary mt-5">
            Try again
          </button>
        </div>
      )}

      {data && items.length === 0 && (
        <EmptyState
          line={isFiltered ? "Nothing matches that" : "No recipes yet"}
          title={isFiltered ? "Try another search or tag" : "Cook something and add the first one"}
          button={isFiltered ? { onClick: clear, label: "Clear filters" } : undefined}
          action={!isFiltered && isEditor ? { to: "/new", label: "Add the first recipe" } : undefined}
        />
      )}

      {featured && <FeaturedCard recipe={featured} />}

      {gridItems.length > 0 && (
        <>
          {featured && (
            <h2 className="mb-4 flex items-center gap-3 font-display text-3xl uppercase leading-none">
              The rest of the menu
              <span className="h-0.5 flex-1 bg-ink" aria-hidden />
            </h2>
          )}
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {gridItems.map((recipe) => (
              <RecipeCard key={recipe._id} recipe={recipe} />
            ))}
          </div>

          {hasNextPage && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="btn-secondary"
              >
                {isFetchingNextPage ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
