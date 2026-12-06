import { Link } from "react-router-dom";
import { BennyMark } from "./Logo";

interface Props {
  title: string;
  line: string;
  /** Optional call-to-action (shown to editors on the gallery, etc.). */
  action?: { to: string; label: string };
  /** Optional button (e.g. "Clear filters"). */
  button?: { onClick: () => void; label: string };
}

export function EmptyState({ title, line, action, button }: Props) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border-2 border-dashed border-ink/40 bg-paper/60 px-6 py-14 text-center">
      <BennyMark className="h-16 w-16 -rotate-6" />
      <p className="mt-4 kicker">{line}</p>
      <h2 className="mt-2 font-display text-3xl uppercase leading-none">{title}</h2>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {button && (
          <button type="button" onClick={button.onClick} className="btn-secondary">
            {button.label}
          </button>
        )}
        {action && (
          <Link to={action.to} className="btn-primary">
            {action.label}
          </Link>
        )}
      </div>
    </div>
  );
}
