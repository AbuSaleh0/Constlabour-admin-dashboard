import { useCallback, useEffect, useState } from "react";
import { Activity, RefreshCw, Info } from "lucide-react";
import { adminFetch, buildQuery } from "../lib/api";
import { formatDateTime } from "../lib/format";
import { Badge, StatusBadge } from "../components/ui/Badge";
import { SkeletonTable } from "../components/ui/Skeleton";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

interface ActivityEvent {
  id: string;
  category: string;
  eventType: string;
  title: string;
  subtitle: string;
  timestamp: string;
  status: string;
}

interface ActivitiesResponse {
  events: ActivityEvent[];
  note: string;
}

const CATEGORIES = [
  { key: "all", label: "All Events" },
  { key: "registrations", label: "Registrations" },
  { key: "sites", label: "Sites" },
  { key: "attendance", label: "Attendance" },
  { key: "payroll", label: "Payroll" },
  { key: "advances", label: "Advances" },
  { key: "admin", label: "Admin Actions" },
];

export function ActivityLogsPage() {
  const [category, setCategory] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [data, setData] = useState<ActivitiesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (force = false) => {
      setLoading(true);
      setError(null);
      try {
        const res = await adminFetch<ActivitiesResponse>(
          `/activities${buildQuery({ category, dateFrom, dateTo, limit: 80 })}`,
          { useCache: !force }
        );
        setData(res);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load activity stream");
      } finally {
        setLoading(false);
      }
    },
    [category, dateFrom, dateTo]
  );

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Activity Monitoring</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Chronological feed of real events recorded across database tables and admin operations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => load(true)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Category Pills & Date Filter */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategory(c.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                category === c.key
                  ? "bg-[#0F172A] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={dateFrom}
            max={dateTo || undefined}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="Activity from date"
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          />
          <input
            type="date"
            value={dateTo}
            min={dateFrom || undefined}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="Activity to date"
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          />
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {data?.note && (
        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-100/70 px-3.5 py-2 text-xs text-slate-600">
          <Info className="h-4 w-4 shrink-0 text-slate-500" />
          <span>{data.note}</span>
        </div>
      )}

      {error && <ErrorState message={error} onRetry={() => load(true)} />}

      {loading && !data ? (
        <SkeletonTable rows={8} cols={4} />
      ) : data && data.events.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="No events found"
          description="No recorded activity events matched this category."
        />
      ) : data ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="divide-y divide-slate-100">
            {data.events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="slate" className="font-mono text-[10px]">
                      {ev.eventType}
                    </Badge>
                    <p className="text-xs font-semibold text-slate-900">{ev.title}</p>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{ev.subtitle}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <StatusBadge status={ev.status} />
                  <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                    {formatDateTime(ev.timestamp)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
