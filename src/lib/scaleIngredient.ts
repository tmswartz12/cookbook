/**
 * Scale the leading quantity of a free-text ingredient line.
 *
 *   scaleIngredient("1 1/2 cups flour", 2)    → "3 cups flour"
 *   scaleIngredient("2–3 cups chicken", 0.5)  → "1–1 ½ cups chicken"
 *   scaleIngredient("½ tsp salt", 3)          → "1 ½ tsp salt"
 *   scaleIngredient("Salt, to taste", 2)      → "Salt, to taste" (no number, unchanged)
 *
 * Only the number at the very start is scaled, so "1 (14 oz) can tomatoes"
 * doubles the cans, not the ounces.
 */

const UNICODE_FRACTIONS: Record<string, number> = {
  "½": 1 / 2,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "¼": 1 / 4,
  "¾": 3 / 4,
  "⅛": 1 / 8,
  "⅜": 3 / 8,
  "⅝": 5 / 8,
  "⅞": 7 / 8,
};

const FRACTION_CHARS = Object.keys(UNICODE_FRACTIONS).join("");

// One amount: "1 1/2", "1½", "1 ½", "3/4", "½", "0.8", "2".
const AMOUNT = `(?:\\d+\\s*[${FRACTION_CHARS}]|\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|[${FRACTION_CHARS}]|\\d+(?:\\.\\d+)?)`;
// A leading amount, optionally a range ("2-3", "2–3", "2 to 3").
const LEADING = new RegExp(`^(\\s*)(${AMOUNT})(?:(\\s*(?:-|–|—|to)\\s*)(${AMOUNT}))?`);

function parseAmount(raw: string): number | null {
  const s = raw.trim();
  const mixedUnicode = s.match(new RegExp(`^(\\d+)\\s*([${FRACTION_CHARS}])$`));
  if (mixedUnicode) return Number(mixedUnicode[1]) + UNICODE_FRACTIONS[mixedUnicode[2]];
  if (UNICODE_FRACTIONS[s] !== undefined) return UNICODE_FRACTIONS[s];
  const mixed = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const frac = s.match(/^(\d+)\/(\d+)$/);
  if (frac) return Number(frac[2]) === 0 ? null : Number(frac[1]) / Number(frac[2]);
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

// Fractions a cook would actually write, in the order we prefer them.
const NICE_FRACTIONS: [number, string][] = [
  [1 / 8, "⅛"],
  [1 / 4, "¼"],
  [1 / 3, "⅓"],
  [3 / 8, "⅜"],
  [1 / 2, "½"],
  [5 / 8, "⅝"],
  [2 / 3, "⅔"],
  [3 / 4, "¾"],
  [7 / 8, "⅞"],
];

/** Format a quantity the way a recipe would print it: "1 ½", "¾", "1.6", "16". */
export function formatAmount(value: number): string {
  if (value <= 0) return "0";
  const whole = Math.floor(value + 1e-9);
  const rest = value - whole;
  if (rest < 0.03) return String(whole);
  if (rest > 0.97) return String(whole + 1);
  const nice = NICE_FRACTIONS.find(([f]) => Math.abs(rest - f) < 0.02);
  if (nice) return whole > 0 ? `${whole} ${nice[1]}` : nice[1];
  // No clean fraction (e.g. 1.6): one decimal place, trailing zero dropped.
  return String(Math.round(value * 10) / 10);
}

export function scaleIngredient(line: string, factor: number): string {
  if (factor === 1) return line;
  const m = line.match(LEADING);
  if (!m) return line;
  const [whole, lead, first, sep, second] = m;
  const a = parseAmount(first);
  if (a === null) return line;
  let scaled = formatAmount(a * factor);
  if (second !== undefined) {
    const b = parseAmount(second);
    if (b === null) return line;
    scaled += `${sep}${formatAmount(b * factor)}`;
  }
  return lead + scaled + line.slice(whole.length);
}
