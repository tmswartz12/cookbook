interface Props {
  value: number; // 1–5
  size?: "sm" | "md";
  /** When set, renders interactive buttons and reports the chosen value. */
  onChange?: (value: number) => void;
  className?: string;
  /** "ink" for stars sitting on a mustard background. */
  tone?: Tone;
}

type Tone = "mustard" | "ink";

const STARS = [1, 2, 3, 4, 5];

function Star({ on, className, tone }: { on: boolean; className: string; tone: Tone }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"
        fill={on ? (tone === "ink" ? "#141414" : "#F2B705") : tone === "ink" ? "transparent" : "#FFFFFF"}
        stroke="#141414"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Mustard stars with an ink outline — read-only, or interactive when onChange is given. */
export function StarRating({ value, size = "sm", onChange, className, tone = "mustard" }: Props) {
  const px = size === "sm" ? "h-4 w-4" : "h-8 w-8";

  if (!onChange) {
    return (
      <span
        className={`inline-flex items-center gap-px ${className ?? ""}`}
        role="img"
        aria-label={`Rated ${value} out of 5`}
        title={`${value}/5`}
      >
        {STARS.map((s) => (
          <Star key={s} on={s <= value} className={px} tone={tone} />
        ))}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1 ${className ?? ""}`} role="group" aria-label="Our rating">
      {STARS.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s === value ? 0 : s)}
          className="rounded-md p-0.5 transition-transform hover:scale-110 active:scale-95"
          aria-label={`${s} star${s > 1 ? "s" : ""}`}
          aria-pressed={s <= value}
        >
          <Star on={s <= value} className={px} tone={tone} />
        </button>
      ))}
    </span>
  );
}
