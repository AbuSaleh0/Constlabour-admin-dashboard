import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MapPin, HardHat, Briefcase, UserCheck, CalendarCheck } from "lucide-react";
import { adminFetch } from "../lib/api";
import { formatCurrency, formatDate } from "../lib/format";
import { StatusBadge } from "../components/ui/Badge";
import { SkeletonCardGrid, SkeletonTable } from "../components/ui/Skeleton";
import { ErrorState } from "../components/ui/ErrorState";

interface SiteDetailResponse {
  site: {
    id: string;
    name: string;
    address: string | null;
    status: string | null;
    start_date: string | null;
    end_date: string | null;
    created_at: string;
  };
  contractor: { id: string; name: string; phone: string; email: string | null; status: string | null } | null;
  foreman: { id: string; name: string; phone: string; email: string | null; status: string | null } | null;
  labourers: Array<{
    id: string;
    name: string;
    phone: string;
    skill_level: string | null;
    daily_wage: number | null;
    overtime_rate: number | null;
    mess_charge: number | null;
    status: string | null;
  }>;
  attendanceSummary: {
    sampleSize: number;
    presentCount: number;
    halfDayCount: number;
    absentCount: number;
    totalWages: number;
  };
  recentAttendance: Array<{
    id: string;
    worker_id: string;
    worker_name: string | null;
    date: string;
    status: string;
    shift: string;
    overtime_hours: number;
    total_payment: number;
  }>;
}

export function SiteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<SiteDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<SiteDetailResponse>(`/sites/${id}`, { useCache: false });
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load site details");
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
        <SkeletonCardGrid count={3} />
        <SkeletonTable rows={6} cols={5} />
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error || "Site not found"} onRetry={load} />;
  }

  const { site, contractor, foreman, labourers, attendanceSummary, recentAttendance } = data;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/sites" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Sites
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-bold text-slate-900">{site.name}</h1>
          <StatusBadge status={site.status} />
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5" />
          {site.address || "Address not recorded"} • Created {formatDate(site.created_at)}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Briefcase className="h-4 w-4 text-indigo-600" /> Associated Contractor
          </div>
          {contractor ? (
            <div className="mt-2">
              <Link to={`/contractors/${contractor.id}`} className="text-sm font-bold text-blue-600 hover:underline">
                {contractor.name}
              </Link>
              <p className="text-xs font-mono text-slate-500 mt-0.5">{contractor.phone}</p>
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500">Unknown contractor</p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <UserCheck className="h-4 w-4 text-purple-600" /> Assigned Foreman
          </div>
          {foreman ? (
            <div className="mt-2">
              <Link to={`/users/${foreman.id}`} className="text-sm font-bold text-blue-600 hover:underline">
                {foreman.name}
              </Link>
              <p className="text-xs font-mono text-slate-500 mt-0.5">{foreman.phone}</p>
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-500">No foreman assigned</p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <HardHat className="h-4 w-4 text-blue-600" /> Assigned Labourers
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{labourers.length}</p>
          <p className="text-xs text-slate-500">Recent sample wages: {formatCurrency(attendanceSummary.totalWages)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Site Labourers */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Site Labourers ({labourers.length})</h2>
          </div>
          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            {labourers.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No labourers currently assigned to this site.</p>
            ) : (
              <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Worker</th>
                    <th className="px-4 py-2.5 font-semibold">Skill</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Wage</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {labourers.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5">
                        <Link to={`/users/${l.id}`} className="font-medium text-blue-600 hover:underline">
                          {l.name}
                        </Link>
                        <p className="text-[11px] font-mono text-slate-400">{l.phone}</p>
                      </td>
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

        {/* Recent Site Attendance */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-900">Recent Site Attendance</h2>
            </div>
            <span className="text-[11px] text-slate-500">
              P: {attendanceSummary.presentCount} • HD: {attendanceSummary.halfDayCount} • A: {attendanceSummary.absentCount}
            </span>
          </div>
          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {recentAttendance.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No attendance logs recorded for this site.</p>
            ) : (
              recentAttendance.map((a) => (
                <div key={a.id} className="flex items-center justify-between px-5 py-2.5 text-xs">
                  <div>
                    <Link to={`/users/${a.worker_id}`} className="font-semibold text-slate-900 hover:text-blue-600">
                      {a.worker_name || "Worker"}
                    </Link>
                    <p className="text-[11px] text-slate-500">
                      {a.date} • {a.shift} • OT: {a.overtime_hours}h
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-medium tabular-nums">{formatCurrency(a.total_payment)}</span>
                    <StatusBadge status={a.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
