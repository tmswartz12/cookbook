/**
 * Reading a recipe's steps: the times they mention, the ingredients they use,
 * and a backwards schedule from when you want to eat.
 *
 * Plain heuristics over the text as written. Good enough to help at the stove;
 * a step that says nothing parseable simply gets no timer and no chips.
 */
import { sectionTitle, type StepItem } from "@shared/sections";

// ---------------------------------------------------------------- durations

const WORD_NUMBERS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, "twenty-five": 25,
  thirty: 30, forty: 40, "forty-five": 45, fifty: 50, sixty: 60, ninety: 90, "half an": 0.5,
};
const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };
const UNIT_SECONDS: [RegExp, number][] = [
  [/^sec/i, 1],
  [/^min/i, 60],
  [/^h/i, 3600],
];

// Longest words first so "forty-five" wins over "forty".
const WORDS = Object.keys(WORD_NUMBERS)
  .sort((a, b) => b.length - a.length)
  .join("|");
const NUM = `(?:\\d+(?:\\.\\d+)?\\s?[½¼¾⅓⅔]?|[½¼¾⅓⅔]|${WORDS})`;
const UNIT = `(?:sec(?:ond)?s?|min(?:ute)?s?|hours?|hrs?)\\b`;
// "10–12 minutes", "four to five minutes", "5–8 more minutes", "thirty minutes to four hours".
const DURATION = new RegExp(
  `(^|[^\\w.])(${NUM})(?:\\s*(?:–|-|to)\\s*(${NUM}))?\\s*(?:more\\s+)?(${UNIT})(?:\\s+to\\s+(${NUM})\\s*(${UNIT}))?`,
  "gi",
);

export interface Duration {
  /** Where the phrase sits in the step text. */
  start: number;
  end: number;
  /** The words as written, e.g. "10–12 minutes". */
  label: string;
  /** Shortest time the step names, in seconds: when to check. */
  seconds: number;
  /** "per side" / "a side": the time happens twice. */
  perSide: boolean;
}

function parseNumber(raw: string): number {
  const text = raw.trim().toLowerCase();
  if (text in WORD_NUMBERS) return WORD_NUMBERS[text];
  if (text in FRACTIONS) return FRACTIONS[text];
  const frac = text.slice(-1);
  if (frac in FRACTIONS) return (parseFloat(text) || 0) + FRACTIONS[frac];
  return parseFloat(text);
}

function unitSeconds(unit: string): number {
  return UNIT_SECONDS.find(([re]) => re.test(unit))?.[1] ?? 60;
}

/** Every time a step mentions ("simmer 10–12 minutes"), in order. */
export function findDurations(text: string): Duration[] {
  const out: Duration[] = [];
  for (const m of text.matchAll(DURATION)) {
    const prefix = m[1] ?? "";
    const start = (m.index ?? 0) + prefix.length;
    const label = m[0].slice(prefix.length);
    const seconds = Math.round(parseNumber(m[2]) * unitSeconds(m[4]));
    if (!(seconds > 0)) continue;
    const after = text.slice(start + label.length, start + label.length + 16);
    // "no more than thirty minutes before serving" is a deadline, not a timer.
    if (/^\s*(before|ahead|in advance|earlier|ago)\b/i.test(after)) continue;
    out.push({ start, end: start + label.length, label, seconds, perSide: /^\s*(per|a|each) side/i.test(after) });
  }
  return out;
}

/** "12:30" style for a countdown. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

// -------------------------------------------------------------- ingredients

const UNITS = new Set(
  ("cup cups c tbsp tbsps tablespoon tablespoons tb tsp tsps teaspoon teaspoons lb lbs pound pounds oz " +
    "ounce ounces g gram grams kg ml l liter liters can cans jar jars clove cloves slice slices stick sticks " +
    "pinch pinches handful handfuls bunch bunches head heads pack packs packet packets sachet sachets " +
    "piece pieces link links dash dashes splash squeeze drop drops x").split(" "),
);
const FILLER = new Set(
  ("large small medium fresh freshly finely thinly roughly chopped diced minced sliced grated shredded crushed " +
    "ground boneless skinless cooked dried plain whole organic good store bought jarred toasted about divided " +
    "optional extra virgin lean pre packed peeled softened melted room temperature cold and or of for the a an " +
    "to taste into cut half halves in with plus each your choice usually we used it if you can get only rest " +
    "few some more spare long thin thick firm ripe block style better than not low sodium reduced fat free").split(" "),
);
// Too common to pin a step to an ingredient on their own.
const GENERIC = new Set("sauce powder juice leaf paste base water stock oil seasoning mix pepper salt".split(" "));
/** Shorter words ("hot", "red") are too easy to hit by accident. */
const MIN_DISTINCTIVE = 4;

function stem(word: string): string {
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(oes|ches|shes|sses|xes)$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function tokens(text: string): string[] {
  return (text.toLowerCase().match(/[a-zà-ÿ]+/g) ?? []).map(stem);
}

/** The ingredient's name(s): "Salt and black pepper" -> ["salt"], ["black","pepper"]. */
function ingredientNames(line: string): string[][] {
  const base = line
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .split(/[,—:]/)[0];
  return base
    .split(/\s+(?:and|or|\+)\s+/)
    .map((part) => tokens(part).filter((w) => !UNITS.has(w) && !FILLER.has(w)))
    .filter((words) => words.length > 0);
}

const lastTwo = (name: string[]) => name.slice(-2).join(" ");

function containsPhrase(hay: string[], phrase: string[]): boolean {
  outer: for (let i = 0; i + phrase.length <= hay.length; i++) {
    for (let j = 0; j < phrase.length; j++) if (hay[i + j] !== phrase[j]) continue outer;
    return true;
  }
  return false;
}

/** One ingredient name, shared by every line that has it ("shallot" in the sauce and the chimichurri). */
interface Group {
  names: string[][];
  members: { index: number; line: string; section?: string }[];
}

function buildGroups(ingredients: string[]): Group[] {
  const byKey = new Map<string, Group>();
  let section: string | undefined;
  ingredients.forEach((line, index) => {
    const title = sectionTitle(line);
    if (title) {
      section = title.toLowerCase();
      return;
    }
    const names = ingredientNames(line);
    if (names.length === 0) return;
    const key = names.map((n) => n.join(" ")).join("|");
    const group = byKey.get(key) ?? { names, members: [] };
    group.members.push({ index, line, section });
    byKey.set(key, group);
  });
  return [...byKey.values()];
}

/** Which of a group's lines a step means: the one it quotes, the one in a section it names, else the first. */
function pickMember(group: Group, stepLower: string): number {
  if (group.members.length === 1) return group.members[0].index;
  const quoted = group.members.find((m) =>
    stepLower.includes(m.line.toLowerCase().replace(/\([^)]*\)/g, "").split(",")[0].trim()),
  );
  if (quoted) return quoted.index;
  const bySection = group.members.find((m) => m.section && stepLower.includes(m.section));
  return (bySection ?? group.members[0]).index;
}

/**
 * For each step, the indexes (into `ingredients`) of the lines it uses.
 * A step uses an ingredient when it names a word only that ingredient has
 * ("parmesan"), the last two words of its name ("sesame oil"), or its head
 * noun when no other ingredient ends in it and it isn't part of another
 * ingredient's name right there ("chicken", but not in "chicken broth").
 */
export function matchIngredients(steps: StepItem[], ingredients: string[]): number[][] {
  const groups = buildGroups(ingredients);
  const wordOwners = new Map<string, Set<number>>();
  const headOwners = new Map<string, Set<number>>();
  const phraseOwner = new Map<string, number>();
  groups.forEach((g, gi) => {
    for (const name of g.names) {
      for (const w of name) wordOwners.set(w, (wordOwners.get(w) ?? new Set()).add(gi));
      const head = name[name.length - 1];
      headOwners.set(head, (headOwners.get(head) ?? new Set()).add(gi));
      if (name.length > 1) phraseOwner.set(lastTwo(name), gi);
    }
  });

  return steps.map((step) => {
    const words = tokens(step.text);
    const lower = step.text.toLowerCase();
    // The head noun counts only where it isn't half of another ingredient's name.
    const freeHead = (head: string, gi: number) =>
      words.some((w, i) => {
        if (w !== head) return false;
        const after = phraseOwner.get(`${w} ${words[i + 1]}`);
        const before = phraseOwner.get(`${words[i - 1]} ${w}`);
        return (after === undefined || after === gi) && (before === undefined || before === gi);
      });

    const hits = new Set<number>();
    groups.forEach((g, gi) => {
      const matched = g.names.some((name) => {
        const head = name[name.length - 1];
        const distinctive = name.some(
          (w) =>
            w.length >= MIN_DISTINCTIVE &&
            !GENERIC.has(w) &&
            wordOwners.get(w)?.size === 1 &&
            words.includes(w),
        );
        const phrase = name.length > 1 && containsPhrase(words, name.slice(-2));
        const headAlone =
          (name.length === 1 || !GENERIC.has(head)) &&
          headOwners.get(head)?.size === 1 &&
          freeHead(head, gi);
        return distinctive || phrase || headAlone;
      });
      if (matched) hits.add(pickMember(g, lower));
    });
    return [...hits].sort((a, b) => a - b);
  });
}

// ----------------------------------------------------------------- schedule

/** Seconds for a step with no time in it (reading, chopping one thing, plating). */
const DEFAULT_STEP_SECONDS = 2 * 60;
/** Waiting, not working: the cook can move on to another section meanwhile. */
const PASSIVE =
  /\b(refrigerat|fridge|chill|marinat|unattended|soak|let (?:\w+ )?(?:sit|rest|stand|drain)|rest(?:s)? (?:a |for )?(?:full )?\w+ minutes?)/i;

export interface ScheduledStep {
  number: number;
  /** Seconds from the start of cooking. */
  offset: number;
}

/** A step's own time: each different duration once, "per side" twice. */
function stepSeconds(step: StepItem, skip: Set<number>): number {
  const seen = new Set<number>();
  let seconds = 0;
  for (const d of findDurations(step.text)) {
    if (seen.has(d.seconds) || skip.has(d.seconds)) continue; // "(20 min) ... Twenty minutes is enough"
    seen.add(d.seconds);
    seconds += d.seconds * (d.perSide ? 2 : 1);
  }
  return seconds || DEFAULT_STEP_SECONDS;
}

/**
 * When each step starts, counted from the first, plus the total. Steps run in
 * order, except: one that begins "While" or "Meanwhile" overlaps the step
 * before; a wait (fridge, marinade, "unattended") takes the cook only a couple
 * of minutes, then holds up just the rest of its own section, and the last
 * step (serving) waits for every wait to finish; and a time mentioned twice
 * in a section ("needs an hour in the fridge" ... "Refrigerate an hour")
 * counts once, where it happens last.
 */
export function scheduleSteps(steps: StepItem[]): { steps: ScheduledStep[]; total: number } {
  // Durations that come up again later in the same section: count the later one.
  const repeats = steps.map((step, i) => {
    const later = steps.slice(i + 1).filter((s) => s.section === step.section);
    const laterSeconds = new Set(later.flatMap((s) => findDurations(s.text).map((d) => d.seconds)));
    return new Set(
      findDurations(step.text)
        .map((d) => d.seconds)
        .filter((x) => laterSeconds.has(x)),
    );
  });

  let clock = 0;
  let prevStart = 0;
  let waitsDone = 0;
  const readyAt = new Map<string, number>();
  const out: ScheduledStep[] = [];
  steps.forEach((step, i) => {
    const seconds = stepSeconds(step, repeats[i]);
    const overlaps = /^\W*(while|meanwhile)\b/i.test(step.text);
    const isLast = i === steps.length - 1;
    let start = overlaps ? prevStart : clock;
    if (step.section) start = Math.max(start, readyAt.get(step.section) ?? 0);
    if (isLast) start = Math.max(start, waitsDone);
    out.push({ number: step.number, offset: start });
    if (PASSIVE.test(step.text) && !isLast) {
      const done = start + seconds;
      waitsDone = Math.max(waitsDone, done);
      if (step.section) readyAt.set(step.section, done);
      clock = Math.max(clock, start + Math.min(seconds, DEFAULT_STEP_SECONDS));
    } else {
      clock = Math.max(clock, start + seconds);
    }
    prevStart = start;
  });
  return { steps: out, total: Math.max(clock, waitsDone) };
}
