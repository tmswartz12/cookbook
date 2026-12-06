/**
 * Section titles inside ingredient and step lists.
 *
 * A line ending in a colon ("Sauce:", "Lamb Meatballs:") starts a section. It
 * is shown as a heading: never a checkbox, never a numbered step, never sent
 * to Google as an ingredient or instruction.
 */

const MAX_TITLE = 60;

/** The section name if this line is a title ("Sauce:" -> "Sauce"), else null. */
export function sectionTitle(line: string): string | null {
  const text = line.trim();
  if (!text.endsWith(":") || text.length > MAX_TITLE) return null;
  const name = text.slice(0, -1).trim();
  return name || null;
}

export interface StepItem {
  /** The step's text. */
  text: string;
  /** 1-based number among real steps (titles don't count). */
  number: number;
  /** The section this step sits under, if any. */
  section?: string;
}

/** The real steps, numbered, each with the section it falls under. */
export function stepItems(steps: string[]): StepItem[] {
  const out: StepItem[] = [];
  let section: string | undefined;
  for (const line of steps) {
    const title = sectionTitle(line);
    if (title) section = title;
    else out.push({ text: line, number: out.length + 1, section });
  }
  return out;
}

/** The lines that aren't section titles. */
export function withoutTitles(lines: string[]): string[] {
  return lines.filter((line) => sectionTitle(line) === null);
}
