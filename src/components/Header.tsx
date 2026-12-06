import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "./AuthProvider";
import { SuggestRecipeDrawer } from "./SuggestRecipeDrawer";
import { BennyMark } from "./Logo";
import { Icon } from "./Icon";

export function Header() {
  const { isEditor } = useAuth();
  const [suggestOpen, setSuggestOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-20 border-b-2 border-ink bg-tomato text-paper">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link to="/" className="group flex min-w-0 items-center gap-2.5 sm:gap-3" aria-label="Tyler & Sarah's Cookbook, home">
            <BennyMark className="h-11 w-11 shrink-0 transition-transform duration-200 group-hover:-rotate-12 sm:h-14 sm:w-14" />
            <span className="flex min-w-0 flex-col leading-none">
              <span className="truncate font-display text-[1.6rem] uppercase leading-none [text-shadow:2px_2px_0_#141414] sm:text-[2.1rem]">
                Tyler &amp; Sarah's
              </span>
              <span className="mt-1 font-body text-[0.7rem] font-extrabold uppercase tracking-[0.18em] text-mustard sm:text-xs">
                Cookbook<span className="hidden sm:inline"> · Benny approved</span>
              </span>
            </span>
          </Link>

          <nav className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSuggestOpen(true)}
              className="btn min-h-[40px] border-paper bg-transparent px-3 text-paper shadow-none
                hover:translate-x-0 hover:translate-y-0 hover:bg-paper hover:text-tomato hover:shadow-none sm:px-4"
              aria-label="Suggest a recipe"
            >
              <Icon name="pencil" className="h-4 w-4" />
              <span className="hidden sm:inline">Suggest a recipe</span>
              <span className="sm:hidden">Suggest</span>
            </button>

            {isEditor && (
              <Link to="/new" className="btn-mustard min-h-[40px] px-3 sm:px-4" aria-label="Add a recipe">
                <Icon name="plus" className="h-4 w-4" />
                <span className="hidden sm:inline">Add recipe</span>
              </Link>
            )}
          </nav>
        </div>
        <div className="checker h-2.5 border-t-2 border-ink" aria-hidden />
      </header>
      <SuggestRecipeDrawer open={suggestOpen} onClose={() => setSuggestOpen(false)} />
    </>
  );
}
