import { useId } from "react";

const INK = "#141414";
const TOMATO = "#E63B2E";
const MUSTARD = "#F2B705";

/** Benny, the red golden, in his chef's hat — drawn in a 120×120 box. */
export function BennyArt() {
  return (
    <g stroke={INK} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round">
      <path d="M36 54C22 56 17 78 23 92c4 8 15 5 16-5 1-12 1-22 3-28z" fill="#8F3F1C" />
      <path d="M84 54c14 2 19 24 13 38-4 8-15 5-16-5-1-12-1-22-3-28z" fill="#8F3F1C" />
      <ellipse cx="60" cy="72" rx="25" ry="26" fill="#C9662F" />
      <ellipse cx="60" cy="86" rx="14" ry="11" fill="#EEB07A" />
      <path d="M53 80q7-4 14 0q-2 7-7 7t-7-7z" fill={INK} />
      <path d="M60 87v4M54 92q6 5 12 0" fill="none" />
      <circle cx="50" cy="68" r="3.4" fill={INK} stroke="none" />
      <circle cx="70" cy="68" r="3.4" fill={INK} stroke="none" />
      <circle cx="47" cy="34" r="11" fill="#fff" />
      <circle cx="73" cy="34" r="11" fill="#fff" />
      <circle cx="60" cy="27" r="13" fill="#fff" />
      <rect x="44" y="30" width="32" height="12" fill="#fff" stroke="none" />
      <rect x="42" y="40" width="36" height="11" rx="2" fill="#fff" />
    </g>
  );
}

/** Compact mark: Benny on a mustard disc. Used in the header and as the icon. */
export function BennyMark({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <circle cx="60" cy="60" r="57" fill={MUSTARD} stroke={INK} strokeWidth={4} />
      <g transform="translate(6 8) scale(.9)">
        <BennyArt />
      </g>
    </svg>
  );
}

/**
 * The full sticker logo (option A): name on a tomato ring, Benny in the
 * middle. Inline SVG so it uses the page's Anton font and stays crisp.
 */
export function StickerLogo({ className = "h-40 w-40" }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 300 300" className={className} role="img" aria-label="Tyler & Sarah's Cookbook">
      <defs>
        <path id={`${id}t`} d="M38 150a112 112 0 0 1 224 0" fill="none" />
        <path id={`${id}b`} d="M38 150a112 112 0 0 0 224 0" fill="none" />
      </defs>
      <circle cx="154" cy="154" r="140" fill={INK} />
      <circle cx="150" cy="150" r="140" fill={TOMATO} stroke={INK} strokeWidth={5} />
      <circle cx="150" cy="150" r="92" fill={MUSTARD} stroke={INK} strokeWidth={5} />
      <text fontFamily="Anton, Impact, sans-serif" fontSize="30" fill="#fff" letterSpacing="1.5" textAnchor="middle">
        <textPath href={`#${id}t`} startOffset="50%">
          TYLER &amp; SARAH'S
        </textPath>
      </text>
      <text fontFamily="Anton, Impact, sans-serif" fontSize="26" fill="#fff" letterSpacing="3" textAnchor="middle" dy="20">
        <textPath href={`#${id}b`} startOffset="50%">
          ★ COOKBOOK ★
        </textPath>
      </text>
      <g transform="translate(78 72) scale(1.2)">
        <BennyArt />
      </g>
    </svg>
  );
}
