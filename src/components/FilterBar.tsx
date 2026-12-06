import type { RecipeSort } from "@shared/types";
import { useState } from "react";
import { useTags } from "../api/client";
import { Icon } from "./Icon";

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
  // sm and up: tags wrap, so long lists fold to two rows behind "All tags".
  const [allTags, setAllTags] = useState(false);

  function patch(p: Partial<Filters>) {
    onChange({ ...value, ...p });
  }

  return (
    <div className="mb-6 space-y-3">
      {/* Search + sort row */}
      <div className="flex gap-2 sm:gap-3">
        <label className="relative flex-1">
          <span className="sr-only">Search recipes</span>
          <Icon
            name="search"
            className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink"
          />
          <input
            type="search"
            className="field h-12 rounded-full pl-11 pr-10"
            placeholder="Search recipes, ingredients, tags…"
            value={value.search}
            onChange={(e) => patch({ search: e.target.value })}
            enterKeyHint="search"
          />
          {value.search && (
            <button
              type="button"
              onClick={() => patch({ search: "" })}
              className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full hover:bg-line"
              aria-label="Clear search"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          )}
        </label>

        {/* Sort — our own chevron, consistently inset. */}
        <label className="relative shrink-0">
          <span className="sr-only">Sort recipes</span>
          <select
            className="field h-12 w-auto cursor-pointer appearance-none rounded-full pr-10 font-bold"
            value={value.sort}
            onChange={(e) => patch({ sort: e.target.value as RecipeSort })}
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <Icon
            name="chevronDown"
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
          />
        </label>
      </div>

      {/* Tag stickers. Phones: one row that swipes sideways so recipes stay on
          the first screen. sm and up: they wrap. */}
      {tags.length > 0 && (
        <div className="relative">
        <div
          id="tag-list"
          className={`-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 pt-0.5 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0 ${
            allTags ? "sm:overflow-visible" : "sm:max-h-[86px] sm:overflow-hidden sm:pr-36"
          }`}
          role="group"
          aria-label="Filter by tag"
        >
          <button
            type="button"
            onClick={() => patch({ tag: undefined })}
            className={value.tag ? "chip" : "chip chip-active"}
            aria-pressed={!value.tag}
          >
            Everything
          </button>
          {tags.map((t) => {
            const on = t === value.tag;
            return (
              <button
                key={t}
                type="button"
                onClick={() => patch({ tag: on ? undefined : t })}
                className={on ? "chip chip-active" : "chip"}
                aria-pressed={on}
              >
                {t}
                {on && <Icon name="close" className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
        {tags.length > 12 && (
          <button
            type="button"
            onClick={() => setAllTags((v) => !v)}
            aria-expanded={allTags}
            aria-controls="tag-list"
            className={`chip absolute right-0 hidden bg-mustard sm:inline-flex ${allTags ? "-bottom-10" : "top-[46px]"}`}
          >
            {allTags ? "Fewer tags" : `All ${tags.length} tags`}
            <Icon name="chevronDown" className={`h-4 w-4 transition-transform ${allTags ? "rotate-180" : ""}`} />
          </button>
        )}
        </div>
      )}
    </div>
  );
}
