import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, Search, RefreshCw, Lock, Download, Eye } from "lucide-react";
import { adminFetch, buildQuery } from "../lib/api";
import { downloadCsv } from "../lib/csv";
import { formatDateTime } from "../lib/format";
import type { AuditLogRow, PaginationMeta } from "../lib/types";
import { Badge, StatusBadge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import { Pagination } from "../components/ui/Pagination";
import { SkeletonTable } from "../components/ui/Skeleton";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

interface AuditLogsResponse {
  logs: AuditLogRow[];
  pagination: PaginationMeta;
}

export function AuditLogsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [actionType, setActionType] = useState("all");
  const [status, setStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<AuditLogsResponse | null>(null);
  const [selectedLog, setSelectedLog] = useState<AuditLogRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(
    async (force = false) => {
      setLoading(true);
      setError(null);
      try {
        const res = await adminFetch<AuditLogsResponse>(
          `/audit-logs${buildQuery({
            page,
            pageSize: 25,
            search: debouncedSearch,
            actionType: actionType === "all" ? "" : actionType,
            status: status === "all" ? "" : status,
            dateFrom,
            dateTo,
          })}`,
          { useCache: !force }
        );
        setData(res);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load audit logs");
      } finally {
        setLoading(false);
      }
    },
    [page, debouncedSearch, actionType, status, dateFrom, dateTo]
  );

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Administrative Audit Logs</h1>
            <Badge variant="emerald">
              <Lock className="h-3 w-3" /> Immutable
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Append-only security trail protected by database triggers. Records cannot be edited or deleted.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          {data && data.logs.length > 0 && (
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  `constlabour-audit-logs-p${page}.csv`,
                  ["ID", "Timestamp", "Action Type", "Admin Email", "Target Resource", "Status", "IP", "Details"],
                  data.logs.map((l) => [
                    l.id,
                    l.created_at,
                    l.action_type,
                    l.admin_email,
                    l.target_resource,
                    l.status,
                    l.ip_address || "",
                    JSON.stringify(l.details),
                  ])
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => load(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search admin, target, action..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900"
          />
        </div>

        <select
          value={actionType}
          onChange={(e) => {
            setActionType(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
          aria-label="Action type filter"
        >
          <option value="all">All Action Types</option>
          <option value="USER_PASSWORD_RESET">USER_PASSWORD_RESET</option>
          <option value="USER_STATUS_CHANGE">USER_STATUS_CHANGE</option>
          <option value="ADMIN_SELF_PASSWORD_CHANGE">ADMIN_SELF_PASSWORD_CHANGE</option>
          <option value="ADMIN_LOGIN_VERIFIED">ADMIN_LOGIN_VERIFIED</option>
          <option value="ADMIN_ACCESS_DENIED">ADMIN_ACCESS_DENIED</option>
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
          aria-label="Result filter"
        >
          <option value="all">All Results</option>
          <option value="success">Success</option>
          <option value="failure">Failure</option>
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"
          aria-label="From date"
        />

        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"
          aria-label="To date"
        />
      </div>

      {error && <ErrorState message={error} onRetry={() => load(true)} />}

      {loading && !data ? (
        <SkeletonTable rows={8} cols={6} />
      ) : data && data.logs.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No audit records yet"
          description="Privileged operations such as password resets and account status updates will appear here."
        />
      ) : data ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Admin Identity</th>
                  <th className="px-4 py-3 font-semibold">Target Resource</th>
                  <th className="px-4 py-3 font-semibold">Result</th>
                  <th className="px-4 py-3 font-semibold">Details / IP</th>
                  <th className="px-4 py-3 font-semibold text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-slate-600">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                      {log.action_type}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{log.admin_email}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                      {log.target_resource}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={log.status} />
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-500 max-w-xs">
                      <p className="truncate font-mono">{JSON.stringify(log.details)}</p>
                      {log.ip_address && <p className="text-[10px] text-slate-400">IP: {log.ip_address}</p>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(log)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={data.pagination} onPageChange={setPage} />
        </div>
      ) : null}

      <Modal
        open={selectedLog !== null}
        onClose={() => setSelectedLog(null)}
        title="Audit Event Details"
        description={selectedLog ? `${selectedLog.action_type} • ${formatDateTime(selectedLog.created_at)}` : undefined}
        maxWidthClass="max-w-xl"
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Event ID</dt>
                <dd className="mt-0.5 font-mono text-slate-800 break-all">{selectedLog.id}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Result</dt>
                <dd className="mt-0.5"><StatusBadge status={selectedLog.status} /></dd>
              </div>
              <div>
                <dt className="text-slate-500">Admin Identity</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{selectedLog.admin_email}</dd>
              </div>
              <div>
                <dt className="text-slate-500">IP Address</dt>
                <dd className="mt-0.5 font-mono text-slate-800">{selectedLog.ip_address || "—"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Target Resource</dt>
                <dd className="mt-0.5 font-mono text-slate-900">{selectedLog.target_resource}</dd>
              </div>
            </dl>
            <div>
              <p className="text-slate-500 mb-1.5 font-medium">Metadata Payload</p>
              <pre className="max-h-64 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-800">
                {JSON.stringify(selectedLog.details, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
