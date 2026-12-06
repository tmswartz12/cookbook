/** Loading placeholder shaped like a RecipeCard. */
export function CardSkeleton() {
  return (
    <div className="rounded-card border-2 border-ink/20 bg-paper" aria-hidden>
      <div className="aspect-[4/5] animate-pulse rounded-t-[16px] bg-line" />
      <div className="p-3 sm:p-4">
        <div className="h-5 w-3/4 animate-pulse rounded bg-line" />
        <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-line/70" />
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}
