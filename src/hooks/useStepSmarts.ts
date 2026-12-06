import { useMemo, useState } from "react";
import { stepItems } from "@shared/sections";
import { matchIngredients, scheduleSteps } from "../lib/stepSmarts";

/** What the steps say beyond their text: which ingredients each uses, and when each starts. */
export function useStepSmarts(ingredients: string[], steps: string[]) {
  return useMemo(() => {
    const items = stepItems(steps);
    const uses = matchIngredients(items, ingredients);
    const schedule = scheduleSteps(items);
    return { items, uses, offsets: schedule.steps.map((s) => s.offset), total: schedule.total };
  }, [ingredients, steps]);
}

export type StepSmarts = ReturnType<typeof useStepSmarts>;

/** A "dinner at" time more than this far in the past means tomorrow. */
const PAST_GRACE_MS = 30 * 60_000;

/**
 * "Dinner at 7:00": counts back from when you want to eat to when each step
 * should start. `eatAt` is the time input's "HH:MM" ("" when unset).
 */
export function useDinnerPlan(totalSeconds: number) {
  const [eatAt, setEatAt] = useState("");
  const plan = useMemo(() => {
    const m = eatAt.match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const eat = new Date();
    eat.setHours(Number(m[1]), Number(m[2]), 0, 0);
    if (eat.getTime() < Date.now() - PAST_GRACE_MS) eat.setDate(eat.getDate() + 1);
    return { eat: eat.getTime(), start: eat.getTime() - totalSeconds * 1000 };
  }, [eatAt, totalSeconds]);

  /** When a step should start, given its offset from the first step. */
  const stepTime = (offsetSeconds: number) => (plan ? plan.start + offsetSeconds * 1000 : null);

  return { eatAt, setEatAt, plan, stepTime, totalSeconds };
}

export type DinnerPlan = ReturnType<typeof useDinnerPlan>;

export function clockTime(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function humanMinutes(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const rest = mins % 60;
  return rest ? `${h} hr ${rest} min` : `${h} hr`;
}
