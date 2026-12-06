import { useCallback, useEffect, useRef, useState } from "react";
import type { StepItem } from "@shared/sections";
import { formatAmount } from "../lib/scaleIngredient";
import type { IngredientChecklist } from "../hooks/useIngredientChecklist";
import type { Timers } from "../hooks/useTimers";
import { clockTime, type DinnerPlan, type StepSmarts } from "../hooks/useStepSmarts";
import { DinnerPlanner, StepNeeds, StepText } from "./StepAids";
import { useSwipe } from "../hooks/useSwipe";
import { IngredientItems, ScaleChips } from "./IngredientList";
import { Icon } from "./Icon";
import { BennyMark } from "./Logo";

interface Props {
  title: string;
  ingredients: string[];
  servings?: number;
  checklist: IngredientChecklist;
  smarts: StepSmarts;
  timers: Timers;
  dinner: DinnerPlan;
  /** 0 = ingredients, 1..N = that step (section titles don't count), N + 1 = done. */
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  wakeLockSupported: boolean;
}

/**
 * Phone cooking mode: full screen, one slide at a time (ingredients, each
 * step, done). Swipe or tap Back/Next; the phone's back gesture closes it.
 */
export function CookingSlides(props: Props) {
  const { title, ingredients, servings, checklist, smarts, timers, dinner, index, onIndexChange } = props;
  // Section titles ("Sauce:") aren't slides; each step shows its section instead.
  const { items } = smarts;
  const last = items.length + 1;
  const close = useCloseOnBack(props.onClose);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Slide in from the side we're moving towards.
  const prevIndex = useRef(index);
  const forward = index >= prevIndex.current;
  useEffect(() => {
    prevIndex.current = index;
  }, [index]);

  const go = useCallback(
    (delta: number) => onIndexChange(Math.min(last, Math.max(0, index + delta))),
    [index, last, onIndexChange],
  );
  const swipe = useSwipe(
    () => go(1),
    () => go(-1),
  );
  useSlideKeys(go, close, sheetOpen ? () => setSheetOpen(false) : null);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-bun"
      role="dialog"
      aria-modal="true"
      aria-label={`Cooking ${title}`}
    >
      <header className="px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex gap-1" aria-hidden>
          {Array.from({ length: last + 1 }, (_, i) => (
            <span
              key={i}
              className={`h-2 flex-1 rounded-full border-2 border-ink ${i <= index ? "bg-tomato" : "bg-paper"}`}
            />
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <p className="min-w-0 flex-1 truncate font-display text-xl uppercase leading-none text-ink">
            {title}
          </p>
          {index > 0 && index < last && (
            <button type="button" onClick={() => setSheetOpen(true)} className="chip">
              <Icon name="list" className="h-4 w-4" /> Ingredients
            </button>
          )}
          <button
            type="button"
            onClick={close}
            className="icon-btn"
            aria-label="Close cooking mode"
          >
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main
        key={index}
        {...swipe}
        className={`flex-1 overflow-y-auto px-5 py-6 ${
          forward ? "animate-[stepfromright_0.22s_ease-out]" : "animate-[stepfromleft_0.22s_ease-out]"
        }`}
        aria-live="polite"
      >
        {index === 0 && (
          <IngredientsSlide
            {...{ ingredients, servings, checklist, dinner }}
            wakeLock={props.wakeLockSupported}
          />
        )}
        {index > 0 && index < last && (
          <StepSlide
            item={items[index - 1]}
            total={items.length}
            timers={timers}
            startsAt={dinner.stepTime(smarts.offsets[index - 1])}
            needs={smarts.uses[index - 1].map((k) => ingredients[k])}
            scale={checklist.scale}
          />
        )}
        {index === last && (
          <DoneSlide onRestart={() => onIndexChange(1)} onClose={close} />
        )}
      </main>

      {index < last && (
        <footer className="flex gap-3 border-t-2 border-ink bg-paper px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={index === 0}
            className="btn-secondary min-h-[56px] flex-1 disabled:opacity-40"
          >
            <Icon name="arrowLeft" className="h-5 w-5" /> Back
          </button>
          <button type="button" onClick={() => go(1)} className="btn-primary min-h-[56px] flex-[2] text-lg">
            {index === 0 ? "Start step 1" : index === items.length ? "Finish" : "Next step"}
            <Icon name="arrowRight" className="h-5 w-5" />
          </button>
        </footer>
      )}

      {sheetOpen && (
        <IngredientSheet {...{ ingredients, checklist }} onClose={() => setSheetOpen(false)} />
      )}
    </div>
  );
}

function IngredientsSlide(props: {
  ingredients: string[];
  servings?: number;
  checklist: IngredientChecklist;
  dinner: DinnerPlan;
  wakeLock: boolean;
}) {
  const { ingredients, servings, checklist } = props;
  return (
    <>
      <p className="kicker">First, gather everything</p>
      <h2 className="mt-1 font-display text-5xl uppercase leading-none">Ingredients</h2>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <ScaleChips scale={checklist.scale} setScale={checklist.setScale} />
        {servings ? (
          <span className="text-muted">Serves {formatAmount(servings * checklist.scale)}</span>
        ) : null}
      </div>
      <div className="mt-4">
        <DinnerPlanner dinner={props.dinner} />
      </div>
      <div className="mt-5">
        <IngredientItems ingredients={ingredients} checklist={checklist} large />
      </div>
      <p className="mt-6 text-sm text-muted">
        {props.wakeLock
          ? "Your screen stays on while you cook. Swipe or tap Next to move through the steps."
          : "Swipe or tap Next to move through the steps. (This browser may still dim the screen.)"}
      </p>
    </>
  );
}

function StepSlide(props: {
  item: StepItem;
  total: number;
  timers: Timers;
  /** When to start this step for the chosen dinner time, if one is set. */
  startsAt: number | null;
  needs: string[];
  scale: number;
}) {
  const { number, text, section } = props.item;
  return (
    <>
      {section && (
        <p className="mb-4 font-display text-2xl uppercase leading-none tracking-wide text-tomato">
          {section}
        </p>
      )}
      <div className="flex items-end gap-3">
        <span className="grid h-20 w-20 flex-none place-items-center rounded-full border-[3px] border-ink bg-tomato font-display text-5xl leading-none text-paper shadow-sticker">
          {number}
        </span>
        <div className="pb-1">
          {props.startsAt !== null && (
            <p className="font-display text-2xl uppercase leading-none text-tomato">
              {clockTime(props.startsAt)}
            </p>
          )}
          <p className="text-sm font-extrabold uppercase tracking-[0.12em] text-muted">
            of {props.total} steps
          </p>
        </div>
      </div>
      <p className="mt-6 text-[1.65rem] font-medium leading-snug text-ink">
        <StepText text={text} step={number} timers={props.timers} />
      </p>
      <StepNeeds lines={props.needs} scale={props.scale} large />
    </>
  );
}

function DoneSlide(props: { onRestart: () => void; onClose: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <BennyMark className="h-28 w-28 -rotate-6" />
      <p className="mt-5 font-display text-7xl uppercase leading-none text-tomato [text-shadow:4px_4px_0_#141414]">
        Order up!
      </p>
      <p className="mt-3 text-xl font-semibold text-ink">Time to eat. Enjoy!</p>
      <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
        <button type="button" onClick={props.onClose} className="btn-primary py-3 text-lg">
          Back to the recipe
        </button>
        <button type="button" onClick={props.onRestart} className="btn-secondary py-3">
          Go back to step 1
        </button>
      </div>
    </div>
  );
}

function IngredientSheet(props: {
  ingredients: string[];
  checklist: IngredientChecklist;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-10 flex flex-col justify-end bg-ink/50" onClick={props.onClose}>
      <div
        className="max-h-[75vh] animate-[sheetup_0.2s_ease-out] overflow-y-auto rounded-t-3xl border-x-2 border-t-2 border-ink bg-paper px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Ingredients"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-3xl uppercase leading-none">Ingredients</h2>
          <button type="button" onClick={props.onClose} className="chip">
            Done
          </button>
        </div>
        <IngredientItems ingredients={props.ingredients} checklist={props.checklist} large />
      </div>
    </div>
  );
}

/**
 * Give the overlay its own history entry, so the phone's back gesture closes
 * it instead of leaving the recipe. Returns the close action for buttons,
 * which pops that entry (the popstate then calls onClose once).
 */
function useCloseOnBack(onClose: () => void): () => void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!window.history.state?.cookbookCooking) {
      window.history.pushState({ ...window.history.state, cookbookCooking: true }, "");
    }
    const onPop = () => onCloseRef.current();
    window.addEventListener("popstate", onPop);
    // Lock the page behind (html too, or its scrollbar still shows).
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("popstate", onPop);
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    };
  }, []);

  return useCallback(() => {
    if (window.history.state?.cookbookCooking) window.history.back();
    else onCloseRef.current();
  }, []);
}

/**
 * ←/→ move between slides (handy on a tablet keyboard); Escape closes. While
 * the ingredients sheet is open, Escape closes just the sheet and arrows wait.
 */
function useSlideKeys(
  go: (delta: number) => void,
  close: () => void,
  closeSheet: (() => void) | null,
) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (closeSheet) {
        if (e.key === "Escape") closeSheet();
        return;
      }
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") close();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [go, close, closeSheet]);
}
