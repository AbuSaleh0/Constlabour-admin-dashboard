import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { adminFetch, buildQuery } from "../lib/api";
import { formatCurrency, getDaysAgoISTInput, getTodayISTInput } from "../lib/format";
import type { AnalyticsTimeseries, OverviewStats } from "../lib/types";
import { SkeletonChart } from "../components/ui/Skeleton";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

interface AnalyticsResponse {
  stats: OverviewStats;
  timeseries: AnalyticsTimeseries;
  startDate: string;
  endDate: string;
}

const PIE_COLORS = ["#2563EB", "#10B981", "#F59E0B", "#6366F1", "#EC4899"];

export function AnalyticsPage() {
  const [startDate, setStartDate] = useState(getDaysAgoISTInput(90));
  const [endDate, setEndDate] = useState(getTodayISTInput());
  const [granularity, setGranularity] = useState<"day" | "week" | "month">("week");
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (force = false) => {
      setLoading(true);
      setError(null);
      try {
        const res = await adminFetch<AnalyticsResponse>(
          `/analytics${buildQuery({ startDate, endDate, granularity })}`,
          { useCache: !force }
        );
        setData(res);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load analytics");
      } finally {
        setLoading(false);
      }
    },
    [startDate, endDate, granularity]
  );

  useEffect(() => {
    load();
  }, [load]);

  const ts = data?.timeseries;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Growth & Platform Analytics</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Time-series trends computed via PostgreSQL date-bucket aggregation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            max={endDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            aria-label="Start date"
          />
          <input
            type="date"
            value={endDate}
            min={startDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            aria-label="End date"
          />
          <select
            value={granularity}
            onChange={(e) => setGranularity(e.target.value as "day" | "week" | "month")}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            aria-label="Granularity"
          >
            <option value="day">Daily</option>
            <option value="week">Weekly</option>
            <option value="month">Monthly</option>
          </select>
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

      {error && <ErrorState message={error} onRetry={() => load(true)} />}

      {loading && !data ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SkeletonChart />
          <SkeletonChart />
          <SkeletonChart />
          <SkeletonChart />
        </div>
      ) : ts ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Contractor & Labourer Growth */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Contractor & Labourer Growth</h2>
            <p className="text-xs text-slate-500 mb-4">New account registrations over time</p>
            {ts.user_growth.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={ts.user_growth}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748B" }} allowDecimals={false} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Line type="monotone" dataKey="contractors" name="Contractors" stroke="#4F46E5" strokeWidth={2} />
                    <Line type="monotone" dataKey="labourers" name="Labourers" stroke="#2563EB" strokeWidth={2} />
                    <Line type="monotone" dataKey="foremen" name="Foremen" stroke="#7C3AED" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No growth events" description="No users registered in selected date range." />
            )}
          </div>

          {/* Site Growth */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Site Expansion Trend</h2>
            <p className="text-xs text-slate-500 mb-4">New sites onboarded per period</p>
            {ts.site_growth.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ts.site_growth}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748B" }} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="sites" name="New Sites" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No new sites" description="No sites created in selected date range." />
            )}
          </div>

          {/* Attendance Turnout % Trend */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Attendance Rate & Overtime Hours</h2>
            <p className="text-xs text-slate-500 mb-4">Attendance % computed as (present + 0.5×half-day) / total</p>
            {ts.attendance_trends.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={ts.attendance_trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Area type="monotone" dataKey="attendance_pct" name="Attendance %" stroke="#10B981" fill="#10B981" fillOpacity={0.2} />
                    <Area type="monotone" dataKey="overtime_hours" name="Overtime Hrs" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.15} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No attendance records" description="No attendance records in selected date range." />
            )}
          </div>

          {/* Payroll & Wage Breakdown */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Wage & Advance Volume (₹)</h2>
            <p className="text-xs text-slate-500 mb-4">Base wages, overtime pay, and advances</p>
            {ts.payroll_trends.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ts.payroll_trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar dataKey="base_wages" name="Base Wages" stackId="w" fill="#2563EB" />
                    <Bar dataKey="overtime_wages" name="Overtime Pay" stackId="w" fill="#6366F1" />
                    <Bar dataKey="advances_given" name="Advances" fill="#F59E0B" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No payroll activity" description="No wage or advance entries in selected date range." />
            )}
          </div>

          {/* Workforce Skill Distribution */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
            <h2 className="text-sm font-semibold text-slate-900">Labour Workforce Skill Distribution</h2>
            <p className="text-xs text-slate-500 mb-4">Breakdown of registered labourers by skill_level</p>
            {ts.skill_distribution.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-6">
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={ts.skill_distribution}
                        dataKey="count"
                        nameKey="skill_level"
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        label
                      >
                        {ts.skill_distribution.map((_, idx) => (
                          <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2.5">
                  {ts.skill_distribution.map((s, idx) => (
                    <div
                      key={s.skill_level}
                      className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-4 py-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        <span className="text-xs font-medium capitalize text-slate-800">{s.skill_level}</span>
                      </div>
                      <span className="text-sm font-bold text-slate-900 tabular-nums">{s.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState title="No labour data" />
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
