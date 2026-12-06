import type { RecipeSort } from "@shared/types";
import { useTags } from "../api/client";

export interface Filters {
  search: string;
  tag?: string;
  sort: RecipeSort;
}

interface Props {
  value: Filters;
  onChange: (next: Filters) => void;
}

const SORTS: { value: RecipeSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "rating", label: "Top rated" },
  { value: "title", label: "A–Z" },
];

export function FilterBar({ value, onChange }: Props) {
  const { data: tags = [] } = useTags();

  function patch(p: Partial<Filters>) {
    onChange({ ...value, ...p });
  }

  return (
    <div className="mb-6 space-y-3">
      {/* Search + sort row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search recipes</span>
          <input
            type="search"
            className="field pl-9"
            placeholder="Search recipes, ingredients, tags…"
            value={value.search}
            onChange={(e) => patch({ search: e.target.value })}
          />
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden>
            ⌕
          </span>
        </label>

        {/* Sort */}
        {/* Native select arrows sit flush against the right edge (and differ per
            browser), so draw our own chevron with a consistent inset. */}
        <label className="relative self-start sm:self-auto">
          <span className="sr-only">Sort recipes</span>
          <select
            className="field w-auto cursor-pointer appearance-none py-2 pr-9"
            value={value.sort}
            onChange={(e) => patch({ sort: e.target.value as RecipeSort })}
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted" aria-hidden>
            ▾
          </span>
        </label>
      </div>

      {/* Tag chips */}
      {tags.length > 0 && (
        // Phones: one row that swipes sideways, so the recipes stay on the first
        // screen. sm and up: chips wrap as before.
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          {value.tag && (
            <button type="button" onClick={() => patch({ tag: undefined })} className="chip chip-active">
              #{value.tag} ✕
            </button>
          )}
          {tags
            .filter((t) => t !== value.tag)
            .map((t) => (
              <button key={t} type="button" onClick={() => patch({ tag: t })} className="chip">
                #{t}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
