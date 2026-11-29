import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, CheckCircle2, Clock, XCircle, Percent, RefreshCw, Download } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { adminFetch, buildQuery } from "../lib/api";
import { downloadCsv } from "../lib/csv";
import {
  formatCurrency,
  formatNumber,
  getMonthStartISTInput,
  getTodayISTInput,
} from "../lib/format";
import type { PaginationMeta } from "../lib/types";
import { StatCard } from "../components/ui/StatCard";
import { StatusBadge } from "../components/ui/Badge";
import { Pagination } from "../components/ui/Pagination";
import { SkeletonCardGrid, SkeletonChart, SkeletonTable } from "../components/ui/Skeleton";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

interface AttendanceResponse {
  analytics: {
    summary: {
      total_records: number;
      present_count: number;
      half_day_count: number;
      absent_count: number;
      day_shift_count: number;
      night_shift_count: number;
      total_overtime_hours: number;
      total_daily_payment: number;
      total_overtime_payment: number;
      total_wage_amount: number;
      attendance_percentage: number;
    };
    by_site: Array<{
      site_id: string | null;
      site_name: string;
      total_records: number;
      present_count: number;
      half_day_count: number;
      absent_count: number;
      overtime_hours: number;
      total_wages: number;
      attendance_pct: number;
    }>;
    by_contractor: Array<{
      contractor_id: string | null;
      contractor_name: string;
      total_records: number;
      present_count: number;
      half_day_count: number;
      absent_count: number;
      total_wages: number;
      attendance_pct: number;
    }>;
    daily: Array<{
      date: string;
      present: number;
      half_day: number;
      absent: number;
      total: number;
      attendance_pct: number;
    }>;
  };
  records: Array<{
    id: string;
    worker_id: string;
    worker_name: string;
    worker_phone: string | null;
    site_id: string | null;
    site_name: string;
    date: string;
    shift: string;
    status: string;
    overtime_hours: number;
    daily_payment: number;
    overtime_payment: number;
    total_payment: number;
  }>;
  pagination: PaginationMeta;
  filterOptions?: {
    contractors: Array<{ id: string; name: string }>;
    foremen: Array<{ id: string; name: string }>;
    labourers: Array<{ id: string; name: string }>;
    sites: Array<{ id: string; name: string }>;
  };
}

export function AttendancePage() {
  const [startDate, setStartDate] = useState(getMonthStartISTInput());
  const [endDate, setEndDate] = useState(getTodayISTInput());
  const [contractorId, setContractorId] = useState("");
  const [siteId, setSiteId] = useState("");
  const [foremanId, setForemanId] = useState("");
  const [workerId, setWorkerId] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState<AttendanceResponse["filterOptions"] | null>(null);
  const [data, setData] = useState<AttendanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (force = false) => {
      setLoading(true);
      setError(null);
      try {
        const res = await adminFetch<AttendanceResponse>(
          `/attendance${buildQuery({
            startDate,
            endDate,
            contractorId,
            siteId,
            foremanId,
            workerId,
            status: status === "all" ? "" : status,
            page,
            pageSize: 25,
            includeFilters: filters ? "" : "1",
          })}`,
          { useCache: !force }
        );
        setData(res);
        if (res.filterOptions) setFilters(res.filterOptions);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load attendance analytics");
      } finally {
        setLoading(false);
      }
    },
    [startDate, endDate, contractorId, siteId, foremanId, workerId, status, page, filters]
  );

  useEffect(() => {
    load();
  }, [load]);

  const summary = data?.analytics.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Attendance Analytics</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Calculated with mobile app rules: Present = 1.0 day, Half-Day = 0.5 day, Overtime tracked independently.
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

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-7">
        <input
          type="date"
          value={startDate}
          max={endDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"
          aria-label="Start date"
        />
        <input
          type="date"
          value={endDate}
          min={startDate}
          onChange={(e) => {
            setEndDate(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"
          aria-label="End date"
        />
        <select
          value={contractorId}
          onChange={(e) => {
            setContractorId(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"
          aria-label="Contractor filter"
        >
          <option value="">All Contractors</option>
          {(filters?.contractors || []).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          value={siteId}
          onChange={(e) => {
            setSiteId(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"
          aria-label="Site filter"
        >
          <option value="">All Sites</option>
          {(filters?.sites || []).map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <select
          value={foremanId}
          onChange={(e) => {
            setForemanId(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"
          aria-label="Foreman filter"
        >
          <option value="">All Foremen</option>
          {(filters?.foremen || []).map((f) => (
            <option key={f.id} value={f.id}>{f.name}</option>
          ))}
        </select>
        <select
          value={workerId}
          onChange={(e) => {
            setWorkerId(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"
          aria-label="Labourer filter"
        >
          <option value="">All Labourers</option>
          {(filters?.labourers || []).map((w) => (
            <option key={w.id} value={w.id}>{w.name}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"
          aria-label="Status filter"
        >
          <option value="all">All Statuses</option>
          <option value="present">Present</option>
          <option value="half-day">Half-Day</option>
          <option value="absent">Absent</option>
        </select>
      </div>

      {error && <ErrorState message={error} onRetry={() => load(true)} />}

      {loading && !data ? (
        <>
          <SkeletonCardGrid count={5} />
          <SkeletonChart />
          <SkeletonTable rows={6} cols={6} />
        </>
      ) : summary && data ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              title="Total Records"
              value={formatNumber(summary.total_records)}
              subtitle={`Day: ${summary.day_shift_count} • Night: ${summary.night_shift_count}`}
              icon={CalendarCheck}
              tone="blue"
            />
            <StatCard
              title="Present"
              value={formatNumber(summary.present_count)}
              subtitle={`OT: ${summary.total_overtime_hours} hrs`}
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              title="Half-Day"
              value={formatNumber(summary.half_day_count)}
              subtitle="Credited 0.5 day each"
              icon={Clock}
              tone="amber"
            />
            <StatCard
              title="Absent"
              value={formatNumber(summary.absent_count)}
              subtitle="Zero daily wage"
              icon={XCircle}
              tone="red"
            />
            <StatCard
              title="Attendance %"
              value={`${summary.attendance_percentage}%`}
              subtitle={`Wages: ${formatCurrency(summary.total_wage_amount)}`}
              icon={Percent}
              tone="indigo"
            />
          </div>

          {/* Daily Chart */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Daily Attendance Distribution</h2>
            <p className="text-xs text-slate-500 mb-4">Present, half-day, and absent counts across selected dates</p>
            {data.analytics.daily.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.analytics.daily}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748B" }} allowDecimals={false} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar dataKey="present" name="Present" stackId="a" fill="#10B981" />
                    <Bar dataKey="half_day" name="Half-Day" stackId="a" fill="#F59E0B" />
                    <Bar dataKey="absent" name="Absent" stackId="a" fill="#EF4444" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No attendance entries in range" />
            )}
          </div>

          {/* Site-wise & Contractor-wise Breakdown */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">Site-wise Attendance</h3>
              </div>
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Site</th>
                      <th className="px-4 py-2.5 font-semibold text-right">P / HD / A</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Rate %</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Wages</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.analytics.by_site.map((s, idx) => (
                      <tr key={s.site_id || idx} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          {s.site_id ? (
                            <Link to={`/sites/${s.site_id}`} className="text-blue-600 hover:underline">
                              {s.site_name}
                            </Link>
                          ) : (
                            s.site_name
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                          {s.present_count} / {s.half_day_count} / {s.absent_count}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{s.attendance_pct}%</td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-medium">{formatCurrency(s.total_wages)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">Contractor-wise Attendance</h3>
              </div>
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Contractor</th>
                      <th className="px-4 py-2.5 font-semibold text-right">P / HD / A</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Rate %</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Wages</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.analytics.by_contractor.map((c, idx) => (
                      <tr key={c.contractor_id || idx} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          {c.contractor_id ? (
                            <Link to={`/contractors/${c.contractor_id}`} className="text-blue-600 hover:underline">
                              {c.contractor_name}
                            </Link>
                          ) : (
                            c.contractor_name
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                          {c.present_count} / {c.half_day_count} / {c.absent_count}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{c.attendance_pct}%</td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-medium">{formatCurrency(c.total_wages)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Historical Attendance Ledger */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-3.5 flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900">Historical Attendance Ledger</h3>
              {data.records.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      `constlabour-attendance-${startDate}-to-${endDate}-p${page}.csv`,
                      ["Date", "Shift", "Labourer", "Phone", "Site", "Status", "OT Hours", "Daily Pay", "OT Pay", "Total Pay"],
                      data.records.map((r) => [
                        r.date,
                        r.shift,
                        r.worker_name,
                        r.worker_phone || "",
                        r.site_name,
                        r.status,
                        r.overtime_hours || 0,
                        r.daily_payment || 0,
                        r.overtime_payment || 0,
                        r.total_payment || 0,
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Date / Shift</th>
                    <th className="px-4 py-3 font-semibold">Labourer</th>
                    <th className="px-4 py-3 font-semibold">Site</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">OT Hours</th>
                    <th className="px-4 py-3 font-semibold text-right">Daily Pay</th>
                    <th className="px-4 py-3 font-semibold text-right">OT Pay</th>
                    <th className="px-4 py-3 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.records.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <p className="font-medium text-slate-900">{r.date}</p>
                        <p className="text-[11px] text-slate-500 capitalize">{r.shift}</p>
                      </td>
                      <td className="px-4 py-2.5">
                        <Link to={`/users/${r.worker_id}`} className="font-medium text-blue-600 hover:underline">
                          {r.worker_name}
                        </Link>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{r.site_name}</td>
                      <td className="px-4 py-2.5"><StatusBadge status={r.status} /></td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{r.overtime_hours || 0}h</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatCurrency(r.daily_payment)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatCurrency(r.overtime_payment)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-slate-900">
                        {formatCurrency(r.total_payment)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={data.pagination} onPageChange={setPage} />
          </div>
        </>
      ) : null}
    </div>
  );
}
