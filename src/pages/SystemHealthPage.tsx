import { useCallback, useEffect, useState } from "react";
import {
  Database,
  Server,
  Activity,
  RefreshCw,
  AlertCircle,
  Info,
  Clock,
} from "lucide-react";
import { adminFetch } from "../lib/api";
import { formatBytes, formatDateTime, formatNumber } from "../lib/format";
import { StatCard } from "../components/ui/StatCard";
import { StatusBadge } from "../components/ui/Badge";
import { SkeletonCardGrid, SkeletonTable } from "../components/ui/Skeleton";
import { ErrorState } from "../components/ui/ErrorState";

interface SystemHealthResponse {
  supabaseConnectivity: {
    status: string;
    authService: string;
    authLatencyMs: number;
  };
  database: {
    status: string;
    latencyMs: number;
    db_size_bytes: number;
    postgres_version: string;
    server_time_utc: string;
    connections: {
      total: number;
      active: number;
      idle: number;
    };
    index_count: number;
    tables: Array<{
      table_name: string;
      live_rows: number;
      dead_rows: number;
      seq_scan: number;
      idx_scan: number;
      last_autovacuum: string | null;
    }>;
  };
  edgeFunctions: {
    adminApi: { status: string; runtime: string };
    mobileServer: { slug: string; status: string; latencyMs: number | null };
    historicalInvocationLogs: { available: boolean; reason: string };
  };
  recentFailures: Array<{
    id: string;
    action_type: string;
    target_resource: string;
    admin_email: string;
    details: Record<string, unknown>;
    created_at: string;
  }>;
  checkedAt: string;
}

export function SystemHealthPage() {
  const [data, setData] = useState<SystemHealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<SystemHealthResponse>("/system-health", { useCache: false });
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to inspect system health");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">System Health & Telemetry</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live database metrics, Edge Function probes, and Postgres table statistics.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Run Health Probe
        </button>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}

      {loading && !data ? (
        <>
          <SkeletonCardGrid count={4} />
          <SkeletonTable rows={6} cols={5} />
        </>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Database Size"
              value={formatBytes(data.database.db_size_bytes)}
              subtitle={`${data.database.index_count} public indexes`}
              icon={Database}
              tone="blue"
            />
            <StatCard
              title="DB Query Latency"
              value={`${data.database.latencyMs} ms`}
              subtitle={`Active conn: ${data.database.connections.active} / ${data.database.connections.total}`}
              icon={Activity}
              tone="emerald"
            />
            <StatCard
              title="Auth Service Latency"
              value={`${data.supabaseConnectivity.authLatencyMs} ms`}
              subtitle={`Status: ${data.supabaseConnectivity.authService}`}
              icon={Server}
              tone="indigo"
            />
            <StatCard
              title="Mobile Edge Server"
              value={
                data.edgeFunctions.mobileServer.latencyMs !== null
                  ? `${data.edgeFunctions.mobileServer.latencyMs} ms`
                  : "N/A"
              }
              subtitle={`Status: ${data.edgeFunctions.mobileServer.status}`}
              icon={Clock}
              tone={data.edgeFunctions.mobileServer.status === "healthy" ? "emerald" : "amber"}
            />
          </div>

          {/* Service Status Cards */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">Service Connectivity Probes</h2>
              <div className="divide-y divide-slate-100 text-xs">
                <div className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-700">Supabase Project Connectivity</span>
                  <StatusBadge status={data.supabaseConnectivity.status} />
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-700">Supabase Auth Admin API</span>
                  <StatusBadge status={data.supabaseConnectivity.authService} />
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-700">Admin Edge API (`admin-api`)</span>
                  <StatusBadge status={data.edgeFunctions.adminApi.status} />
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-700">
                    Mobile API (`{data.edgeFunctions.mobileServer.slug}`)
                  </span>
                  <StatusBadge status={data.edgeFunctions.mobileServer.status} />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 pt-1">
                PostgreSQL Engine: <span className="font-mono">{data.database.postgres_version.split(" on ")[0]}</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">Plan & Runtime Telemetry Availability</h2>
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
                <Info className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-semibold">Edge Function Historical Error Logs Unavailable</p>
                  <p className="mt-1 text-[11px] text-amber-800">
                    {data.edgeFunctions.historicalInvocationLogs.reason} Check the Supabase Dashboard &rarr; Edge Functions &rarr; Logs for raw invocation traces.
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Last probe executed: {formatDateTime(data.checkedAt)}
              </p>
            </div>
          </div>

          {/* Postgres Table Performance */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900">Public Schema Table Statistics (`pg_stat_user_tables`)</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Table Name</th>
                    <th className="px-4 py-3 font-semibold text-right">Live Tuples</th>
                    <th className="px-4 py-3 font-semibold text-right">Dead Tuples</th>
                    <th className="px-4 py-3 font-semibold text-right">Seq Scans</th>
                    <th className="px-4 py-3 font-semibold text-right">Index Scans</th>
                    <th className="px-4 py-3 font-semibold">Last Autovacuum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.database.tables.map((t) => (
                    <tr key={t.table_name} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono font-semibold text-slate-900">{t.table_name}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatNumber(t.live_rows)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-500">{formatNumber(t.dead_rows)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatNumber(t.seq_scan)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-emerald-700 font-medium">
                        {formatNumber(t.idx_scan)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                        {formatDateTime(t.last_autovacuum)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Operational Failures */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3.5">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <h3 className="text-sm font-semibold text-slate-900">Recent Admin Operation Failures</h3>
            </div>
            {data.recentFailures.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No failed admin operations recorded in `admin_audit_logs`.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.recentFailures.map((f) => (
                  <div key={f.id} className="flex items-center justify-between px-5 py-3 text-xs">
                    <div>
                      <p className="font-mono font-semibold text-red-700">{f.action_type}</p>
                      <p className="text-[11px] text-slate-500">
                        {f.target_resource} • {JSON.stringify(f.details)}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">{formatDateTime(f.created_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
