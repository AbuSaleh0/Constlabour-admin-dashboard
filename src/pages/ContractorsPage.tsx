import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, ArrowUpDown, Eye, RefreshCw, Briefcase } from "lucide-react";
import { adminFetch, buildQuery } from "../lib/api";
import { formatDate, formatNumber } from "../lib/format";
import type { ContractorRow, PaginationMeta } from "../lib/types";
import { StatusBadge } from "../components/ui/Badge";
import { Pagination } from "../components/ui/Pagination";
import { SkeletonTable } from "../components/ui/Skeleton";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

interface ContractorsResponse {
  contractors: ContractorRow[];
  pagination: PaginationMeta;
}

export function ContractorsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<ContractorsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadContractors = useCallback(
    async (force = false) => {
      setLoading(true);
      setError(null);
      try {
        const res = await adminFetch<ContractorsResponse>(
          `/contractors${buildQuery({
            page,
            pageSize: 20,
            search: debouncedSearch,
            status: status === "all" ? "" : status,
            sortBy,
            sortDir,
          })}`,
          { useCache: !force }
        );
        setData(res);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load contractors");
      } finally {
        setLoading(false);
      }
    },
    [page, debouncedSearch, status, sortBy, sortDir]
  );

  useEffect(() => {
    loadContractors();
  }, [loadContractors]);

  const toggleSort = (col: string) => {
    if (sortBy === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortBy(col);
      setSortDir("asc");
    }
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Contractor Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect contractor accounts, associated sites, assigned foremen, and workforce totals.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadContractors(true)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search contractors by name, phone, or email..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
          aria-label="Filter contractor status"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {error && <ErrorState message={error} onRetry={() => loadContractors(true)} />}

      {loading && !data ? (
        <SkeletonTable rows={8} cols={7} />
      ) : data && data.contractors.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No contractors found"
          description="No contractor records matched your filters."
        />
      ) : data ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">
                    <button type="button" onClick={() => toggleSort("name")} className="inline-flex items-center gap-1 hover:text-slate-900">
                      Contractor <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">Contact</th>
                  <th className="px-4 py-3 font-semibold text-right">Sites (Active)</th>
                  <th className="px-4 py-3 font-semibold text-right">Foremen</th>
                  <th className="px-4 py-3 font-semibold text-right">Labourers</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">
                    <button type="button" onClick={() => toggleSort("created_at")} className="inline-flex items-center gap-1 hover:text-slate-900">
                      Registered <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.contractors.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3">
                      <Link to={`/contractors/${c.id}`} className="font-semibold text-slate-900 hover:text-blue-600">
                        {c.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-slate-800">{c.phone}</p>
                      <p className="text-[11px] text-slate-500">{c.email || "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-800">
                      {formatNumber(c.total_sites)}{" "}
                      <span className="text-emerald-600">({c.active_sites})</span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-800">
                      {formatNumber(c.total_foremen)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums text-slate-800">
                      {formatNumber(c.total_labourers)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {formatDate(c.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/contractors/${c.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={data.pagination} onPageChange={setPage} />
        </div>
      ) : null}
    </div>
  );
}
