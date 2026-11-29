export function SkeletonCardGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm animate-pulse">
          <div className="h-3 w-24 rounded bg-slate-200" />
          <div className="mt-3 h-7 w-20 rounded bg-slate-200" />
          <div className="mt-2 h-3 w-32 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
        <div className="h-4 w-48 rounded bg-slate-200 animate-pulse" />
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="flex items-center gap-4 px-4 py-3.5 animate-pulse">
            {Array.from({ length: cols }).map((__, c) => (
              <div
                key={c}
                className="h-3.5 flex-1 rounded bg-slate-200/80"
                style={{ maxWidth: c === 0 ? "180px" : undefined }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonChart() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm animate-pulse">
      <div className="h-4 w-44 rounded bg-slate-200" />
      <div className="mt-2 h-3 w-64 rounded bg-slate-100" />
      <div className="mt-6 h-56 w-full rounded-lg bg-slate-100" />
    </div>
  );
}
