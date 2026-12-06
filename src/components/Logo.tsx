import { COOKBOOK, MONOGRAM, SARAH, TYLER, WORD_H, WORD_W } from "./logoPaths";

const INK = "#141414";
const TOMATO = "#E63B2E";
const MUSTARD = "#F2B705";
const TILE = "#1F5FBF";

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
 * Header logo (option B, stacked): Benny beside "TYLER & / SARAH'S /
 * COOKBOOK" on a white shop sign. The three lines are set to one width.
 */
export function Wordmark({ className = "h-14 w-auto" }: { className?: string }) {
  // Sign: 16 padding, Benny 150 wide, 14 gap, text block, 18 padding.
  const pad = 16;
  const benny = 150;
  const textX = pad + benny + 10;
  const w = textX + WORD_W + 20;
  const h = WORD_H + pad * 2 + 4;
  return (
    <svg viewBox={`0 0 ${w + 8} ${h + 8}`} className={className} role="img" aria-label="Tyler & Sarah's Cookbook">
      <rect x="8" y="8" width={w} height={h} rx="18" fill={INK} />
      <rect x="2" y="2" width={w} height={h} rx="18" fill="#fff" stroke={INK} strokeWidth="5" />
      <g transform={`translate(${pad - 2} ${(h - benny) / 2 + 2}) scale(${benny / 120})`}>
        <BennyArt />
      </g>
      <g transform={`translate(${textX} ${pad + 4})`} strokeLinejoin="round">
        <path d={TYLER} fill={TOMATO} stroke={INK} strokeWidth="5" paintOrder="stroke" />
        <path d={SARAH} fill={TILE} stroke={INK} strokeWidth="5" paintOrder="stroke" />
        <path d={COOKBOOK} fill={INK} />
      </g>
    </svg>
  );
}

/** Monogram stamp (option D): T&S on mustard in a tile-blue frame, Benny in the corner. */
export function Monogram({ className = "h-12 w-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 300" className={className} aria-hidden>
      <rect x="26" y="26" width="256" height="256" rx="30" fill={INK} />
      <rect x="20" y="20" width="256" height="256" rx="30" fill={TILE} stroke={INK} strokeWidth="5" />
      <rect x="44" y="44" width="208" height="208" rx="18" fill={MUSTARD} stroke={INK} strokeWidth="5" />
      <path d={MONOGRAM} fill={TOMATO} stroke={INK} strokeWidth="8" strokeLinejoin="round" paintOrder="stroke" />
      <g transform="translate(196 168) scale(.62)">
        <BennyArt />
      </g>
    </svg>
  );
}
