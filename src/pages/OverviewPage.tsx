import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Briefcase,
  HardHat,
  UserCheck,
  Building2,
  CalendarCheck,
  Percent,
  Wallet,
  UserPlus,
  MapPinPlus,
  RefreshCw,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { adminFetch, buildQuery } from "../lib/api";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  getDaysAgoISTInput,
  getMonthStartISTInput,
  getTodayISTInput,
} from "../lib/format";
import type { AnalyticsTimeseries, OverviewStats } from "../lib/types";
import { StatCard } from "../components/ui/StatCard";
import { RoleBadge, StatusBadge } from "../components/ui/Badge";
import { SkeletonCardGrid, SkeletonChart } from "../components/ui/Skeleton";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

interface OverviewResponse {
  stats: OverviewStats;
  timeseries: AnalyticsTimeseries;
  recentRegistrations: Array<{
    id: string;
    name: string;
    email: string | null;
    phone: string;
    role: string;
    status: string | null;
    created_at: string;
  }>;
  recentSites: Array<{
    id: string;
    name: string;
    address: string | null;
    status: string | null;
    created_at: string;
  }>;
  recentAuditEvents: Array<{
    id: string;
    admin_email: string;
    action_type: string;
    target_resource: string;
    status: string;
    created_at: string;
  }>;
  recentAttendance: Array<{
    id: string;
    worker_name: string | null;
    status: string;
    date: string;
    shift: string;
    total_payment: number | null;
    created_at: string;
  }>;
}

export function OverviewPage() {
  const [startDate, setStartDate] = useState(getDaysAgoISTInput(30));
  const [endDate, setEndDate] = useState(getTodayISTInput());
  const [granularity, setGranularity] = useState<"day" | "week" | "month">("day");
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (bypassCache = false) => {
      setLoading(true);
      setError(null);
      try {
        const query = buildQuery({ startDate, endDate, tsStartDate: startDate, granularity });
        const res = await adminFetch<OverviewResponse>(`/overview${query}`, {
          useCache: !bypassCache,
        });
        setData(res);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load overview metrics");
      } finally {
        setLoading(false);
      }
    },
    [startDate, endDate, granularity]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const applyPreset = (preset: "month" | "30d" | "60d" | "90d") => {
    const today = getTodayISTInput();
    setEndDate(today);
    if (preset === "month") setStartDate(getMonthStartISTInput());
    else if (preset === "30d") setStartDate(getDaysAgoISTInput(30));
    else if (preset === "60d") setStartDate(getDaysAgoISTInput(60));
    else setStartDate(getDaysAgoISTInput(90));
  };

  const stats = data?.stats;
  const ts = data?.timeseries;

  return (
    <div className="space-y-6">
      {/* Header & Date Filter */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Executive Overview</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live operational telemetry aggregated directly from ConstLabour Supabase tables.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-medium">
            <button type="button" onClick={() => applyPreset("month")} className="rounded-md px-2.5 py-1 text-slate-600 hover:bg-slate-100">
              This Month
            </button>
            <button type="button" onClick={() => applyPreset("30d")} className="rounded-md px-2.5 py-1 text-slate-600 hover:bg-slate-100">
              30D
            </button>
            <button type="button" onClick={() => applyPreset("60d")} className="rounded-md px-2.5 py-1 text-slate-600 hover:bg-slate-100">
              60D
            </button>
            <button type="button" onClick={() => applyPreset("90d")} className="rounded-md px-2.5 py-1 text-slate-600 hover:bg-slate-100">
              90D
            </button>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs">
            <label className="text-slate-500 font-medium" htmlFor="ov-start">From</label>
            <input
              id="ov-start"
              type="date"
              value={startDate}
              max={endDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border-0 bg-transparent text-xs font-medium text-slate-800 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs">
            <label className="text-slate-500 font-medium" htmlFor="ov-end">To</label>
            <input
              id="ov-end"
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border-0 bg-transparent text-xs font-medium text-slate-800 focus:outline-none"
            />
          </div>
          <select
            value={granularity}
            onChange={(e) => setGranularity(e.target.value as "day" | "week" | "month")}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            aria-label="Chart granularity"
          >
            <option value="day">Daily</option>
            <option value="week">Weekly</option>
            <option value="month">Monthly</option>
          </select>
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={() => loadData(true)} />}

      {/* KPI Cards */}
      {loading && !data ? (
        <>
          <SkeletonCardGrid count={8} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SkeletonChart />
            <SkeletonChart />
          </div>
        </>
      ) : stats ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Total Users"
              value={formatNumber(stats.total_users)}
              subtitle={`${stats.active_users} active • ${stats.inactive_users} inactive`}
              icon={Users}
              tone="blue"
            />
            <StatCard
              title="Contractors"
              value={formatNumber(stats.total_contractors)}
              subtitle="Registered contracting accounts"
              icon={Briefcase}
              tone="indigo"
            />
            <StatCard
              title="Foremen"
              value={formatNumber(stats.total_foremen)}
              subtitle="Site supervisors"
              icon={UserCheck}
              tone="slate"
            />
            <StatCard
              title="Labourers"
              value={formatNumber(stats.total_labourers)}
              subtitle="Registered workforce"
              icon={HardHat}
              tone="blue"
            />

            <StatCard
              title="Total Sites"
              value={formatNumber(stats.total_sites)}
              subtitle={`${stats.active_sites} active construction sites`}
              icon={Building2}
              tone="emerald"
            />
            <StatCard
              title="Attendance Records"
              value={formatNumber(stats.total_attendance_records)}
              subtitle={`Today: ${stats.today_present_labourers} present, ${stats.today_half_day_labourers} half-day`}
              icon={CalendarCheck}
              tone="emerald"
            />
            <StatCard
              title="Today / Period Attendance"
              value={`${stats.today_attendance_percentage}% / ${stats.monthly_attendance_percentage}%`}
              subtitle={`Today IST (${stats.today_ist}) vs selected period`}
              icon={Percent}
              tone="amber"
            />
            <StatCard
              title="Period Wage Amount"
              value={formatCurrency(stats.monthly_wage_amount)}
              subtitle={`${stats.total_payroll_records} payroll batches • ${formatCurrency(stats.pending_advances_amount)} pending adv`}
              icon={Wallet}
              tone="emerald"
            />
          </div>

          {/* Secondary Growth Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <div>
                <p className="text-xs font-medium text-slate-500">New Users This Month</p>
                <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                  +{formatNumber(stats.new_users_this_month)}
                </p>
              </div>
              <UserPlus className="h-5 w-5 text-blue-600" />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <div>
                <p className="text-xs font-medium text-slate-500">New Sites This Month</p>
                <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                  +{formatNumber(stats.new_sites_this_month)}
                </p>
              </div>
              <MapPinPlus className="h-5 w-5 text-emerald-600" />
            </div>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <div>
                <p className="text-xs font-medium text-slate-500">Total Payroll Batches</p>
                <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                  {formatNumber(stats.total_payroll_records)}{" "}
                  <span className="text-xs font-normal text-slate-500">
                    ({stats.paid_payroll_records} paid / {stats.pending_payroll_records} pending)
                  </span>
                </p>
              </div>
              <Wallet className="h-5 w-5 text-indigo-600" />
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">User & Role Growth</h2>
                  <p className="text-xs text-slate-500">
                    Registrations grouped by role ({startDate} to {endDate})
                  </p>
                </div>
                <Link
                  to="/analytics"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  Deep Analytics <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              {ts && ts.user_growth.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={ts.user_growth}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#64748B" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#64748B" }} allowDecimals={false} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Area type="monotone" dataKey="contractors" name="Contractors" stackId="1" stroke="#4F46E5" fill="#6366F1" fillOpacity={0.25} />
                      <Area type="monotone" dataKey="foremen" name="Foremen" stackId="1" stroke="#7C3AED" fill="#8B5CF6" fillOpacity={0.25} />
                      <Area type="monotone" dataKey="labourers" name="Labourers" stackId="1" stroke="#2563EB" fill="#3B82F6" fillOpacity={0.25} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState title="No registrations in period" description="No user registration records found in this timeframe." />
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Attendance & Wage Trends</h2>
                  <p className="text-xs text-slate-500">Present, half-day, and absent breakdown</p>
                </div>
                <Link
                  to="/attendance"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  Attendance <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              {ts && ts.attendance_trends.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ts.attendance_trends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#64748B" }} />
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
                <EmptyState title="No attendance data" description="No attendance records found in this timeframe." />
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-slate-900">Site Growth</h2>
                <p className="text-xs text-slate-500">New construction sites added over time</p>
              </div>
              {ts && ts.site_growth.length > 0 ? (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ts.site_growth}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#64748B" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#64748B" }} allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="sites" name="New Sites" fill="#0F172A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState title="No site creation events" description="No new sites were created during the selected window." />
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Payroll & Wage Trends (₹)</h2>
                  <p className="text-xs text-slate-500">Computed attendance wages vs advances given</p>
                </div>
                <Link
                  to="/payroll"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  Payroll <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              {ts && ts.payroll_trends.length > 0 ? (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={ts.payroll_trends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#64748B" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Area type="monotone" dataKey="attendance_wages" name="Attendance Wages" stroke="#2563EB" fill="#3B82F6" fillOpacity={0.2} />
                      <Area type="monotone" dataKey="advances_given" name="Advances" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.15} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState title="No wage data" description="No wage or advance records found in this window." />
              )}
            </div>
          </div>

          {/* Bottom Activity Panels */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Recent Registrations */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">Recent Registrations</h3>
                <Link to="/users" className="text-xs font-medium text-blue-600 hover:text-blue-700">
                  View all
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {(data?.recentRegistrations || []).length === 0 ? (
                  <p className="p-5 text-xs text-slate-500">No recent registrations.</p>
                ) : (
                  data!.recentRegistrations.map((u) => (
                    <Link
                      key={u.id}
                      to={`/users/${u.id}`}
                      className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{u.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {u.phone} • {formatDate(u.created_at)}
                        </p>
                      </div>
                      <RoleBadge role={u.role} />
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* Recent Activities */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">Recent Attendance & Sites</h3>
                <Link to="/activity-logs" className="text-xs font-medium text-blue-600 hover:text-blue-700">
                  Activity feed
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {(data?.recentAttendance || []).slice(0, 4).map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">
                        {a.worker_name || "Worker"}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {a.date} • {a.shift} • {formatCurrency(a.total_payment)}
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                ))}
                {(data?.recentSites || []).slice(0, 2).map((s) => (
                  <Link
                    key={s.id}
                    to={`/sites/${s.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">Site: {s.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{s.address || "No address"}</p>
                    </div>
                    <StatusBadge status={s.status} />
                  </Link>
                ))}
              </div>
            </div>

            {/* Important System / Audit Events */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-slate-600" />
                  <h3 className="text-sm font-semibold text-slate-900">System & Audit Events</h3>
                </div>
                <Link to="/audit-logs" className="text-xs font-medium text-blue-600 hover:text-blue-700">
                  Audit log
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {(data?.recentAuditEvents || []).length === 0 ? (
                  <p className="p-5 text-xs text-slate-500">
                    No administrative events recorded yet. Password resets and status changes appear here.
                  </p>
                ) : (
                  data!.recentAuditEvents.map((ev) => (
                    <div key={ev.id} className="flex items-start justify-between gap-3 px-5 py-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 font-mono truncate">
                          {ev.action_type}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {ev.target_resource} • {formatDateTime(ev.created_at)}
                        </p>
                      </div>
                      <StatusBadge status={ev.status} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
