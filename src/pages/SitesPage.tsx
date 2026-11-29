import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Eye, RefreshCw, Building2, MapPin } from "lucide-react";
import { adminFetch, buildQuery } from "../lib/api";
import { formatDate, formatNumber } from "../lib/format";
import type { PaginationMeta, SiteRow } from "../lib/types";
import { StatusBadge } from "../components/ui/Badge";
import { Pagination } from "../components/ui/Pagination";
import { SkeletonTable } from "../components/ui/Skeleton";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

interface SitesResponse {
  sites: SiteRow[];
  pagination: PaginationMeta;
  filterOptions?: {
    contractors: Array<{ id: string; name: string }>;
    foremen: Array<{ id: string; name: string }>;
  };
}

export function SitesPage() {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [contractorId, setContractorId] = useState("");
  const [foremanId, setForemanId] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [contractors, setContractors] = useState<Array<{ id: string; name: string }>>([]);
  const [foremen, setForemen] = useState<Array<{ id: string; name: string }>>([]);
  const [data, setData] = useState<SitesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadSites = useCallback(
    async (force = false) => {
      setLoading(true);
      setError(null);
      try {
        const includeFilters = contractors.length === 0 ? "1" : "";
        const res = await adminFetch<SitesResponse>(
          `/sites${buildQuery({
            page,
            pageSize: 20,
            search: debouncedSearch,
            contractorId,
            foremanId,
            status: status === "all" ? "" : status,
            includeFilters,
          })}`,
          { useCache: !force }
        );
        setData(res);
        if (res.filterOptions) {
          setContractors(res.filterOptions.contractors);
          setForemen(res.filterOptions.foremen);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load sites");
      } finally {
        setLoading(false);
      }
    },
    [page, debouncedSearch, contractorId, foremanId, status, contractors.length]
  );

  useEffect(() => {
    loadSites();
  }, [loadSites]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Site Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            All registered construction sites with contractor, foreman, and assigned labourer counts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadSites(true)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search site name or location/address..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={contractorId}
          onChange={(e) => {
            setContractorId(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
          aria-label="Filter by contractor"
        >
          <option value="">All Contractors</option>
          {contractors.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={foremanId}
          onChange={(e) => {
            setForemanId(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
          aria-label="Filter by foreman"
        >
          <option value="">All Foremen</option>
          {foremen.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
          aria-label="Filter by site status"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {error && <ErrorState message={error} onRetry={() => loadSites(true)} />}

      {loading && !data ? (
        <SkeletonTable rows={8} cols={7} />
      ) : data && data.sites.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No sites found"
          description="Try clearing your location search or contractor/foreman filter."
        />
      ) : data ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">Site Name & Location</th>
                  <th className="px-4 py-3 font-semibold">Associated Contractor</th>
                  <th className="px-4 py-3 font-semibold">Assigned Foreman</th>
                  <th className="px-4 py-3 font-semibold text-right">Labourers</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.sites.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3">
                      <Link to={`/sites/${s.id}`} className="font-semibold text-slate-900 hover:text-blue-600">
                        {s.name}
                      </Link>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[220px]">{s.address || "Address not provided"}</span>
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/contractors/${s.contractor_id}`} className="font-medium text-blue-600 hover:underline">
                        {s.contractor_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {s.foreman_id ? (
                        <Link to={`/users/${s.foreman_id}`} className="hover:text-blue-600 hover:underline">
                          {s.foreman_name}
                        </Link>
                      ) : (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-800">
                      {formatNumber(s.labourers_count)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{formatDate(s.created_at)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/sites/${s.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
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
