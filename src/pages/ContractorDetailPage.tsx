import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Building2, HardHat, UserCheck, CalendarCheck, Wallet, KeyRound, Search } from "lucide-react";
import { adminFetch } from "../lib/api";
import { formatCurrency, formatDate, formatNumber } from "../lib/format";
import { StatCard } from "../components/ui/StatCard";
import { StatusBadge } from "../components/ui/Badge";
import { SkeletonCardGrid, SkeletonTable } from "../components/ui/Skeleton";
import { ErrorState } from "../components/ui/ErrorState";

interface ContractorDetailResponse {
  contractor: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
    status: string | null;
    created_at: string;
  };
  sites: Array<{
    id: string;
    name: string;
    address: string | null;
    status: string | null;
    start_date: string | null;
    foreman_id: string | null;
  }>;
  foremen: Array<{
    id: string;
    name: string;
    phone: string;
    email: string | null;
    status: string | null;
  }>;
  labourers: Array<{
    id: string;
    name: string;
    phone: string;
    skill_level: string | null;
    daily_wage: number | null;
    status: string | null;
  }>;
  payrolls: Array<{
    id: string;
    start_date: string;
    end_date: string;
    total_gross: number;
    total_net: number;
    status: string;
    created_at: string;
  }>;
  attendanceStats: {
    totalRecords: number;
    presentCount: number;
    halfDayCount: number;
    absentCount: number;
    totalWages: number;
  };
}

export function ContractorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<ContractorDetailResponse | null>(null);
  const [labourSearch, setLabourSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<ContractorDetailResponse>(`/contractors/${id}`, { useCache: false });
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load contractor");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <SkeletonCardGrid count={4} />
        <SkeletonTable rows={6} cols={4} />
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error || "Contractor not found"} onRetry={load} />;
  }

  const { contractor, sites, foremen, labourers, payrolls, attendanceStats } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link to="/contractors" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Contractors
          </Link>
          <div className="mt-2 flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-slate-900">{contractor.name}</h1>
            <StatusBadge status={contractor.status} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Phone: <span className="font-mono text-slate-700">{contractor.phone}</span> •{" "}
            {contractor.email || "No email"} • Registered {formatDate(contractor.created_at)}
          </p>
        </div>

        <Link
          to={`/users/${contractor.id}`}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <KeyRound className="h-3.5 w-3.5" />
          Manage Account / Reset Password
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Sites" value={formatNumber(sites.length)} icon={Building2} tone="emerald" />
        <StatCard title="Assigned Foremen" value={formatNumber(foremen.length)} icon={UserCheck} tone="indigo" />
        <StatCard title="Assigned Labourers" value={formatNumber(labourers.length)} icon={HardHat} tone="blue" />
        <StatCard
          title="Total Attendance Wages"
          value={formatCurrency(attendanceStats.totalWages)}
          subtitle={`${attendanceStats.totalRecords} attendance entries`}
          icon={Wallet}
          tone="amber"
        />
      </div>

      {/* Attendance Breakdown */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <CalendarCheck className="h-4 w-4 text-emerald-600" />
          <h2 className="text-sm font-semibold text-slate-900">Operational Attendance Statistics</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
            <p className="text-lg font-bold text-slate-900 tabular-nums">{attendanceStats.totalRecords}</p>
            <p className="text-xs text-slate-500">Total Records</p>
          </div>
          <div className="rounded-lg bg-emerald-50/70 p-3 border border-emerald-100">
            <p className="text-lg font-bold text-emerald-700 tabular-nums">{attendanceStats.presentCount}</p>
            <p className="text-xs text-emerald-700">Present</p>
          </div>
          <div className="rounded-lg bg-amber-50/70 p-3 border border-amber-100">
            <p className="text-lg font-bold text-amber-700 tabular-nums">{attendanceStats.halfDayCount}</p>
            <p className="text-xs text-amber-700">Half-Day</p>
          </div>
          <div className="rounded-lg bg-red-50/70 p-3 border border-red-100">
            <p className="text-lg font-bold text-red-700 tabular-nums">{attendanceStats.absentCount}</p>
            <p className="text-xs text-red-700">Absent</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Associated Sites */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3.5">
            <h3 className="text-sm font-semibold text-slate-900">Associated Sites ({sites.length})</h3>
          </div>
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {sites.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No sites created by this contractor.</p>
            ) : (
              sites.map((s) => (
                <Link
                  key={s.id}
                  to={`/sites/${s.id}`}
                  className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{s.name}</p>
                    <p className="text-[11px] text-slate-500">{s.address || "No location specified"}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Assigned Foremen */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3.5">
            <h3 className="text-sm font-semibold text-slate-900">Assigned Foremen ({foremen.length})</h3>
          </div>
          <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {foremen.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No foremen linked to this contractor.</p>
            ) : (
              foremen.map((f) => (
                <Link
                  key={f.id}
                  to={`/users/${f.id}`}
                  className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{f.name}</p>
                    <p className="text-[11px] font-mono text-slate-500">{f.phone}</p>
                  </div>
                  <StatusBadge status={f.status} />
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Labourers Table */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden lg:col-span-2">
          <div className="border-b border-slate-100 px-5 py-3.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Assigned Labourers ({labourers.length})</h3>
            {labourers.length > 0 && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={labourSearch}
                  onChange={(e) => setLabourSearch(e.target.value)}
                  placeholder="Filter by name or phone..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
            )}
          </div>
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            {labourers.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No labourers assigned.</p>
            ) : (
              <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 sticky top-0">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Name</th>
                    <th className="px-4 py-2.5 font-semibold">Phone</th>
                    <th className="px-4 py-2.5 font-semibold">Skill Level</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Daily Wage</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {labourers
                    .filter((l) => {
                      const q = labourSearch.trim().toLowerCase();
                      if (!q) return true;
                      return l.name.toLowerCase().includes(q) || l.phone.includes(q);
                    })
                    .map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5">
                        <Link to={`/users/${l.id}`} className="font-medium text-blue-600 hover:underline">
                          {l.name}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-700">{l.phone}</td>
                      <td className="px-4 py-2.5 capitalize text-slate-600">{l.skill_level || "unskilled"}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-medium">{formatCurrency(l.daily_wage)}</td>
                      <td className="px-4 py-2.5"><StatusBadge status={l.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Payroll Batches */}
        {payrolls.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden lg:col-span-2">
            <div className="border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900">Recorded Payroll Batches ({payrolls.length})</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {payrolls.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-5 py-3 text-xs">
                  <div>
                    <p className="font-medium text-slate-900">{p.start_date} to {p.end_date}</p>
                    <p className="text-[11px] text-slate-500">Created {formatDate(p.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold tabular-nums">{formatCurrency(p.total_gross)}</span>
                    <StatusBadge status={p.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
