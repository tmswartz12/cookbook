import { Fragment, useId } from "react";
import { findDurations, formatClock, type Duration } from "../lib/stepSmarts";
import { scaleIngredient } from "../lib/scaleIngredient";
import type { Timers } from "../hooks/useTimers";
import { clockTime, humanMinutes, type DinnerPlan } from "../hooks/useStepSmarts";
import { Icon } from "./Icon";

/** A time in a step ("10–12 minutes") as a tap-to-start timer; shows the countdown once running. */
export function TimerButton(props: { step: number; duration: Duration; timers: Timers; large?: boolean }) {
  const { step, duration, timers, large } = props;
  const running = timers.timers.find((t) => t.id === `${step}:${duration.label}`);
  const left = running ? timers.secondsLeft(running) : null;
  const label = left === null ? duration.label : left > 0 ? formatClock(left) : "Done!";
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        timers.start(step, duration.label, duration.seconds);
      }}
      className={`mx-0.5 inline-flex items-center gap-1 whitespace-nowrap rounded-full border-2 border-ink px-2 align-baseline font-bold shadow-sticker-sm transition active:translate-x-px active:translate-y-px active:shadow-none ${
        running ? "bg-ink text-mustard" : "bg-mustard text-ink"
      } ${large ? "py-0 text-[0.9em]" : "py-0.5 text-sm"}`}
      aria-label={
        running ? `Step ${step} timer: ${label}` : `Start a timer for ${duration.label}, step ${step}`
      }
    >
      <Icon name="clock" className={large ? "h-[0.9em] w-[0.9em]" : "h-3.5 w-3.5"} />
      <span className="tabular-nums">{label}</span>
    </button>
  );
}

/** The step's text with each time in it turned into a timer button. */
export function StepText(props: { text: string; step: number; timers: Timers }) {
  const { text, step, timers } = props;
  const durations = findDurations(text);
  let at = 0;
  return (
    <>
      {durations.map((d) => {
        const before = text.slice(at, d.start);
        at = d.end;
        return (
          <Fragment key={d.start}>
            {before}
            <TimerButton step={step} duration={d} timers={timers} large />
          </Fragment>
        );
      })}
      {text.slice(at)}
    </>
  );
}

/** "You'll need": the ingredient lines a step uses, at the chosen batch size. */
export function StepNeeds(props: { lines: string[]; scale: number; large?: boolean }) {
  if (props.lines.length === 0) return null;
  return (
    <div className={props.large ? "mt-8" : "mt-2"}>
      <p className="kicker">You'll need</p>
      <ul className={`mt-2 flex flex-wrap gap-2 ${props.large ? "text-base" : "text-sm"}`}>
        {props.lines.map((line) => (
          <li key={line} className="rounded-xl border-2 border-ink bg-paper px-3 py-1.5 font-semibold">
            {scaleIngredient(line, props.scale)}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** "Eat at [7:00]" and the time to start, counted back through the steps. */
export function DinnerPlanner({ dinner }: { dinner: DinnerPlan }) {
  const id = useId();
  const now = Date.now();
  const { plan, totalSeconds } = dinner;
  const late = plan !== null && plan.start < now;
  return (
    <div className="rounded-2xl border-2 border-ink bg-paper p-3 shadow-sticker-sm">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <label htmlFor={id} className="font-extrabold">
          Eat at
        </label>
        <input
          id={id}
          type="time"
          value={dinner.eatAt}
          onChange={(e) => dinner.setEatAt(e.target.value)}
          className="field w-auto py-1"
        />
        {plan && !late && (
          <p className="font-display text-2xl uppercase leading-none text-tomato">
            Start by {clockTime(plan.start)}
          </p>
        )}
        {dinner.eatAt && (
          <button
            type="button"
            onClick={() => dinner.setEatAt("")}
            className="text-sm font-bold text-muted underline decoration-2 underline-offset-2"
          >
            Clear
          </button>
        )}
      </div>
      <p className="mt-2 text-sm text-muted">
        {late
          ? `That's tight. Start now and you'll eat around ${clockTime(now + totalSeconds * 1000)}.`
          : `About ${humanMinutes(totalSeconds)} from the first step to the table, counting the waits.`}
      </p>
    </div>
  );
}
