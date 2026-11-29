import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, ArrowUpDown, Eye, RefreshCw, Users, Download } from "lucide-react";
import { adminFetch, buildQuery } from "../lib/api";
import { downloadCsv } from "../lib/csv";
import { formatCurrency, formatDate } from "../lib/format";
import type { AdminUserRow, PaginationMeta } from "../lib/types";
import { RoleBadge, StatusBadge } from "../components/ui/Badge";
import { Pagination } from "../components/ui/Pagination";
import { SkeletonTable } from "../components/ui/Skeleton";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

interface UsersResponse {
  users: AdminUserRow[];
  pagination: PaginationMeta;
}

export function UsersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(searchParams.get("search") || "");
  const [debouncedSearch, setDebouncedSearch] = useState(searchInput);
  const [role, setRole] = useState(searchParams.get("role") || "all");
  const [status, setStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const [data, setData] = useState<UsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Sync URL ?search=... from TopBar quick search
  useEffect(() => {
    const q = searchParams.get("search") || "";
    if (q !== searchInput) {
      setSearchInput(q);
      setDebouncedSearch(q);
      setPage(1);
    }
  }, [searchParams]);

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadUsers = useCallback(
    async (bypassCache = false) => {
      setLoading(true);
      setError(null);
      try {
        const query = buildQuery({
          page,
          pageSize: 20,
          search: debouncedSearch,
          role: role === "all" ? "" : role,
          status: status === "all" ? "" : status,
          dateFrom,
          dateTo,
          sortBy,
          sortDir,
        });
        const res = await adminFetch<UsersResponse>(`/users${query}`, { useCache: !bypassCache });
        setData(res);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load users");
      } finally {
        setLoading(false);
      }
    },
    [page, debouncedSearch, role, status, dateFrom, dateTo, sortBy, sortDir]
  );

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const toggleSort = (col: string) => {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
    setPage(1);
  };

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setRole("all");
    setStatus("all");
    setDateFrom("");
    setDateTo("");
    setSortBy("created_at");
    setSortDir("desc");
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">User Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Search, inspect profiles, manage statuses, and perform secure password resets.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          {data && data.users.length > 0 && (
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  `constlabour-users-p${page}.csv`,
                  ["ID", "Name", "Phone", "Email", "Role", "Status", "Contractor", "Site", "Daily Wage", "Registered At"],
                  data.users.map((u) => [
                    u.id,
                    u.name,
                    u.phone,
                    u.email || "",
                    u.role,
                    u.status || "active",
                    u.contractor_name || "",
                    u.site_name || "",
                    u.role === "labour" ? u.daily_wage ?? 0 : "",
                    u.created_at,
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
            onClick={() => loadUsers(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, phone, or email..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
          aria-label="Filter by role"
        >
          <option value="all">All Roles</option>
          <option value="contractor">Contractors</option>
          <option value="foreman">Foremen</option>
          <option value="labour">Labourers</option>
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
          aria-label="Filter by status"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          aria-label="Registered from date"
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
        />

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            aria-label="Registered to date"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
          />
          <button
            type="button"
            onClick={resetFilters}
            className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Reset
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={() => loadUsers(true)} />}

      {loading && !data ? (
        <SkeletonTable rows={8} cols={7} />
      ) : data && data.users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching users found"
          description="Try clearing or adjusting your search terms or role/date filters."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              Clear Filters
            </button>
          }
        />
      ) : data ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort("name")}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      User <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">Phone / Email</th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort("role")}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Role <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">Contractor / Site</th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort("daily_wage")}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Daily Wage <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort("status")}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Status <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold">
                    <button
                      type="button"
                      onClick={() => toggleSort("created_at")}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Registered <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3">
                      <Link
                        to={`/users/${u.id}`}
                        className="font-semibold text-slate-900 hover:text-blue-600"
                      >
                        {u.name}
                      </Link>
                      <p className="text-[11px] font-mono text-slate-400">{u.id.slice(0, 8)}…</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-slate-800">{u.phone}</p>
                      <p className="text-[11px] text-slate-500">{u.email || "No email"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {u.contractor_name ? (
                        <p className="truncate max-w-[160px]" title={u.contractor_name}>
                          {u.contractor_name}
                        </p>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                      {u.site_name && (
                        <p className="text-[11px] text-slate-400 truncate max-w-[160px]">
                          Site: {u.site_name}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium tabular-nums text-slate-800">
                      {u.role === "labour" ? formatCurrency(u.daily_wage) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {formatDate(u.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/users/${u.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Profile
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
