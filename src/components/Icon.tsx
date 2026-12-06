/**
 * One small stroke-icon set, so icons look the same on every phone (the old
 * unicode glyphs like ♥ ▦ ⌕ rendered differently per platform).
 */
const PATHS = {
  heart:
    "M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z",
  photos: "M4 7h11v11H4zM8 4h12v12M4 15l3.5-3.5L11 15l2-2 2 2",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  pencil: "M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6L6 18",
  chevronDown: "M6 9l6 6 6-6",
  chevronLeft: "M15 6l-6 6 6 6",
  chevronRight: "M9 6l6 6-6 6",
  arrowLeft: "M19 12H5M11 6l-6 6 6 6",
  arrowRight: "M5 12h14M13 6l6 6-6 6",
  share: "M12 3v12M7 8l5-5 5 5M5 13v6h14v-6",
  check: "M5 12.5l4.5 4.5L19 7",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14a6 6 0 0 1 3.5 6",
  flame:
    "M12 21c3.9 0 6.5-2.6 6.5-6.2 0-4.3-3.6-6.2-4.6-10.3-2.5 1.6-3.6 4-3.4 6.4-1.1-.6-1.9-1.7-2.2-2.9C6.6 9.6 5.5 11.8 5.5 14.8 5.5 18.4 8.1 21 12 21z",
  list: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  reset: "M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4",
} as const;

export type IconName = keyof typeof PATHS;

interface Props {
  name: IconName;
  className?: string;
  /** Filled shape (heart) instead of outline. */
  filled?: boolean;
  label?: string;
}

export function Icon({ name, className = "h-5 w-5", filled = false, label }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`inline-block flex-none ${className}`}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
