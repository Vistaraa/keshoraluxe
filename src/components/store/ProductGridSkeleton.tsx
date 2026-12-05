export function ProductGridSkeleton() {
  return (
    <div className="container-royal grid gap-10 py-10 lg:grid-cols-[240px_1fr] lg:py-14" aria-busy="true">
      <div className="hidden space-y-6 lg:block">
        <div className="h-8 w-36 animate-pulse bg-sandal/80" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2 border-b border-line pb-5">
            <div className="h-4 w-24 animate-pulse bg-sandal/80" />
            <div className="h-4 w-40 animate-pulse bg-sandal/60" />
            <div className="h-4 w-32 animate-pulse bg-sandal/60" />
          </div>
        ))}
      </div>
      <div>
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="h-10 w-32 animate-pulse bg-sandal/80" />
          <div className="h-10 w-40 animate-pulse bg-sandal/80" />
        </div>
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <div className="mask-arch aspect-[4/5] w-full animate-pulse bg-sandal/70" />
              <div className="mx-auto h-3 w-20 animate-pulse bg-sandal/80" />
              <div className="mx-auto h-5 w-36 animate-pulse bg-sandal/80" />
              <div className="mx-auto h-4 w-24 animate-pulse bg-sandal/60" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
