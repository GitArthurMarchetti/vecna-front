function SkeletonCard() {
  return (
    <div className="flex-shrink-0 w-32 sm:w-40 md:w-48 lg:w-56">
      <div className="w-full h-48 sm:h-56 md:h-72 lg:h-80 rounded-xl bg-zinc-800 mb-2" />
      <div className="h-3 w-3/4 rounded bg-zinc-800 mb-1.5" />
      <div className="h-2.5 w-1/2 rounded bg-zinc-900" />
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div>
      <div className="h-5 w-36 rounded bg-zinc-800 mb-4" />
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 7 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    </div>
  );
}

export function SkeletonHero() {
  return (
    <div className="relative w-full h-[65vh] sm:h-[75vh] lg:h-[90vh] -mt-16 bg-zinc-900">
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black to-transparent" />
    </div>
  );
}
