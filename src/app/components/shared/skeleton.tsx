type SkeletonProps = { className?: string; label?: string }

export function Skeleton({ className = '', label }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={`block animate-pulse rounded-lg bg-slate-200/80 ${className}`}
      data-skeleton-label={label}
    />
  )
}

export function ElectionListSkeleton() {
  return (
    <div role="status" aria-label="Loading elections" className="space-y-4">
      <span className="sr-only">Loading elections…</span>
      {[0, 1, 2].map((item) => (
        <div key={item} className="rounded-2xl border border-slate-200 bg-white p-5">
          <Skeleton className="h-5 w-2/5" />
          <Skeleton className="mt-3 h-4 w-3/4" />
          <Skeleton className="mt-5 h-10 w-32" />
        </div>
      ))}
    </div>
  )
}

export function OrganizationPageSkeleton() {
  return (
    <div role="status" aria-label="Loading organization" className="space-y-6">
      <span className="sr-only">Loading organization…</span>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="mt-4 h-4 w-1/3" />
        <Skeleton className="mt-8 h-24 w-full" />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="mt-5 h-16 w-full" />
      </div>
    </div>
  )
}
