import { Link } from "react-router-dom";
import { BennyMark } from "../components/Logo";

export function NotFoundPage() {
  return (
    <section className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <BennyMark className="h-24 w-24 -rotate-6" />
      <p className="mt-5 kicker">Hmm, nothing's cooking here</p>
      <h1 className="mt-2 font-display text-6xl uppercase leading-none sm:text-7xl">
        Page <span className="text-tomato [text-shadow:3px_3px_0_#141414]">86'd</span>
      </h1>
      <p className="mt-4 max-w-md text-muted">
        That recipe may have been moved, or it never existed. Benny will walk you back to the kitchen.
      </p>
      <Link to="/" className="btn-primary mt-7">
        Back to the cookbook
      </Link>
    </section>
  );
}
