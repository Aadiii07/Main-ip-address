const SkeletonBlock = ({ className = '' }) => (
  <div className={`animate-pulse bg-slate-200 dark:bg-slate-700/60 rounded-xl ${className}`} />
);

export const ResultsSkeleton = () => (
  <div className="glass w-full rounded-2xl p-6 md:p-8 space-y-6">
    <SkeletonBlock className="h-8 w-48" />
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex gap-4 p-4">
          <SkeletonBlock className="h-10 w-10 shrink-0" />
          <div className="flex-1 space-y-2">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-5 w-full" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const CardSkeleton = () => (
  <div className="glass w-full rounded-2xl p-6 md:p-8 space-y-4">
    <SkeletonBlock className="h-6 w-40" />
    <SkeletonBlock className="h-4 w-full" />
    <SkeletonBlock className="h-4 w-3/4" />
    <SkeletonBlock className="h-4 w-1/2" />
  </div>
);

export const MapSkeleton = () => (
  <div className="glass w-full rounded-2xl p-4">
    <SkeletonBlock className="h-[400px] w-full" />
  </div>
);

export default ResultsSkeleton;
