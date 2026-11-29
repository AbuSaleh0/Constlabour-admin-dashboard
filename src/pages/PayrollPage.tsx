import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Wallet, Receipt, Clock, Banknote, RefreshCw, Download } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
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
import { downloadCsv } from "../lib/csv";
import {
  formatCurrency,
  formatDate,
  formatNumber,
  getDaysAgoISTInput,
  getTodayISTInput,
} from "../lib/format";
import type { PaginationMeta } from "../lib/types";
import { StatCard } from "../components/ui/StatCard";
import { StatusBadge } from "../components/ui/Badge";
import { Pagination } from "../components/ui/Pagination";
import { SkeletonCardGrid, SkeletonChart, SkeletonTable } from "../components/ui/Skeleton";
import { ErrorState } from "../components/ui/ErrorState";
import { EmptyState } from "../components/ui/EmptyState";

interface PayrollResponse {
  analytics: {
    summary: {
      attendance_base_wages: number;
      attendance_overtime_pay: number;
      attendance_total_wages: number;
      payroll_records_count: number;
      payroll_paid_count: number;
      payroll_pending_count: number;
      payroll_total_gross: number;
      payroll_total_net: number;
      advances_total_count: number;
      advances_pending_amt: number;
      advances_deducted_amt: number;
      payments_count: number;
      payments_total_amt: number;
    };
    by_contractor: Array<{
      contractor_id: string | null;
      contractor_name: string;
      workers_count: number;
      base_wages: number;
      overtime_pay: number;
      total_wages: number;
    }>;
    by_site: Array<{
      site_id: string | null;
      site_name: string;
      workers_count: number;
      base_wages: number;
      overtime_pay: number;
      total_wages: number;
    }>;
    monthly_trends: Array<{
      month: string;
      base_wages: number;
      overtime_pay: number;
      total_wages: number;
      attendance_entries: number;
    }>;
    status_distribution: Array<{
      status: string;
      count: number;
      total_gross: number;
    }>;
  };
  payrollRecords: Array<{
    id: string;
    contractor_name: string;
    site_name: string;
    start_date: string;
    end_date: string;
    total_gross: number;
    total_net: number;
    status: string;
    created_at: string;
  }>;
  pagination: PaginationMeta;
  advances: Array<{
    id: string;
    worker_id: string;
    worker_name: string;
    worker_phone?: string | null;
    site_name?: string | null;
    amount: number;
    date: string;
    reason: string | null;
    status: string;
  }>;
  payments?: Array<{
    id: string;
    worker_id: string;
    worker_name: string;
    amount: number;
    payment_method: string | null;
    transaction_ref: string | null;
    date: string;
    status: string | null;
  }>;
  labourerPayrollHistory: Array<{
    worker_id: string;
    worker_name: string;
    worker_phone: string | null;
    site_name: string;
    present_days: number;
    half_days: number;
    absent_days: number;
    overtime_hours: number;
    base_wages: number;
    overtime_pay: number;
    gross_wages: number;
    mess_deduction: number;
    pending_advances: number;
    estimated_net_payable: number;
  }>;
  filterOptions?: {
    contractors: Array<{ id: string; name: string }>;
    sites: Array<{ id: string; name: string }>;
  };
}

const STATUS_COLORS = ["#10B981", "#F59E0B", "#6366F1"];

export function PayrollPage() {
  const [startDate, setStartDate] = useState(getDaysAgoISTInput(90));
  const [endDate, setEndDate] = useState(getTodayISTInput());
  const [contractorId, setContractorId] = useState("");
  const [siteId, setSiteId] = useState("");
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState<PayrollResponse["filterOptions"] | null>(null);
  const [data, setData] = useState<PayrollResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (force = false) => {
      setLoading(true);
      setError(null);
      try {
        const res = await adminFetch<PayrollResponse>(
          `/payroll${buildQuery({
            startDate,
            endDate,
            contractorId,
            siteId,
            page,
            pageSize: 20,
            includeFilters: filters ? "" : "1",
          })}`,
          { useCache: !force }
        );
        setData(res);
        if (res.filterOptions) setFilters(res.filterOptions);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load payroll analytics");
      } finally {
        setLoading(false);
      }
    },
    [startDate, endDate, contractorId, siteId, page, filters]
  );

  useEffect(() => {
    load();
  }, [load]);

  const summary = data?.analytics.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Payroll & Wage Analytics</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Restricted financial overview combining attendance-derived wages, advances, and saved payroll batches.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            max={endDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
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
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
            aria-label="End date"
          />
          <select
            value={contractorId}
            onChange={(e) => {
              setContractorId(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
            aria-label="Filter contractor"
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
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
            aria-label="Filter site"
          >
            <option value="">All Sites</option>
            {(filters?.sites || []).map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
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
        <>
          <SkeletonCardGrid count={4} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <SkeletonChart />
            <SkeletonChart />
          </div>
          <SkeletonTable rows={6} cols={6} />
        </>
      ) : summary && data ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Attendance Gross Wages"
              value={formatCurrency(summary.attendance_total_wages)}
              subtitle={`Base ${formatCurrency(summary.attendance_base_wages)} + OT ${formatCurrency(summary.attendance_overtime_pay)}`}
              icon={Wallet}
              tone="emerald"
            />
            <StatCard
              title="Payroll Batch Records"
              value={formatNumber(summary.payroll_records_count)}
              subtitle={`${summary.payroll_paid_count} paid • ${summary.payroll_pending_count} pending (${formatCurrency(summary.payroll_total_gross)})`}
              icon={Receipt}
              tone="indigo"
            />
            <StatCard
              title="Pending Advances"
              value={formatCurrency(summary.advances_pending_amt)}
              subtitle={`Deducted: ${formatCurrency(summary.advances_deducted_amt)} (${summary.advances_total_count} entries)`}
              icon={Clock}
              tone="amber"
            />
            <StatCard
              title="Recorded Disbursals"
              value={formatCurrency(summary.payments_total_amt)}
              subtitle={`${summary.payments_count} rows in payments table`}
              icon={Banknote}
              tone="blue"
            />
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
              <h2 className="text-sm font-semibold text-slate-900">Monthly Wage Trends (₹)</h2>
              <p className="text-xs text-slate-500 mb-4">Base daily wages and overtime pay computed from attendance</p>
              {data.analytics.monthly_trends.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.analytics.monthly_trends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748B" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="base_wages" name="Base Wages" stackId="w" fill="#2563EB" />
                      <Bar dataKey="overtime_pay" name="Overtime Pay" stackId="w" fill="#10B981" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState title="No wage data in range" />
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-900">Payroll Status Distribution</h2>
              <p className="text-xs text-slate-500 mb-4">From `payroll` table records</p>
              {data.analytics.status_distribution.length > 0 ? (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.analytics.status_distribution}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label
                      >
                        {data.analytics.status_distribution.map((_, idx) => (
                          <Cell key={idx} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState title="No payroll records" />
              )}
            </div>
          </div>

          {/* Contractor-wise & Site-wise Wage Breakdown */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">Contractor-wise Payroll Summary</h3>
              </div>
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Contractor</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Workers</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Base + OT</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Gross Wages</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.analytics.by_contractor.map((c, idx) => (
                      <tr key={c.contractor_id || idx} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-medium">
                          {c.contractor_id ? (
                            <Link to={`/contractors/${c.contractor_id}`} className="text-blue-600 hover:underline">
                              {c.contractor_name}
                            </Link>
                          ) : (
                            c.contractor_name
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{c.workers_count}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                          {formatCurrency(c.base_wages)} + {formatCurrency(c.overtime_pay)}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{formatCurrency(c.total_wages)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">Site-wise Payroll Summary</h3>
              </div>
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Site</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Workers</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Base + OT</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Gross Wages</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.analytics.by_site.map((s, idx) => (
                      <tr key={s.site_id || idx} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-medium">
                          {s.site_id ? (
                            <Link to={`/sites/${s.site_id}`} className="text-blue-600 hover:underline">
                              {s.site_name}
                            </Link>
                          ) : (
                            s.site_name
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{s.workers_count}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                          {formatCurrency(s.base_wages)} + {formatCurrency(s.overtime_pay)}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{formatCurrency(s.total_wages)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Labourer-wise Payroll History */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-3.5 flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Labourer-wise Payroll Summary (Top 100 in Selected Period)
              </h3>
              {data.labourerPayrollHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      `constlabour-payroll-${startDate}-to-${endDate}.csv`,
                      ["Worker", "Phone", "Site", "Present", "Half-Day", "Absent", "OT Hours", "Base Wages", "OT Pay", "Gross Wages", "Mess Deduction", "Pending Advances", "Est Net Payable"],
                      data.labourerPayrollHistory.map((w) => [
                        w.worker_name,
                        w.worker_phone || "",
                        w.site_name,
                        w.present_days,
                        w.half_days,
                        w.absent_days,
                        w.overtime_hours,
                        w.base_wages,
                        w.overtime_pay,
                        w.gross_wages,
                        w.mess_deduction,
                        w.pending_advances,
                        w.estimated_net_payable,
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
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              {data.labourerPayrollHistory.length === 0 ? (
                <p className="p-5 text-xs text-slate-500">No worker wage activity in selected period.</p>
              ) : (
                <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 sticky top-0">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Worker</th>
                      <th className="px-4 py-2.5 font-semibold">Site</th>
                      <th className="px-4 py-2.5 font-semibold text-right">P / HD / A</th>
                      <th className="px-4 py-2.5 font-semibold text-right">OT Hrs</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Gross Wages</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Mess Ded.</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Pending Adv.</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Est. Net</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.labourerPayrollHistory.map((w) => (
                      <tr key={w.worker_id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5">
                          <Link to={`/users/${w.worker_id}`} className="font-medium text-blue-600 hover:underline">
                            {w.worker_name}
                          </Link>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{w.site_name}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                          {w.present_days} / {w.half_days} / {w.absent_days}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">{w.overtime_hours}h</td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-medium">{formatCurrency(w.gross_wages)}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-slate-500">{formatCurrency(w.mess_deduction)}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-amber-700">{formatCurrency(w.pending_advances)}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-bold text-slate-900">
                          {formatCurrency(w.estimated_net_payable)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Saved Payroll Table Batches */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-slate-900">Stored Payroll Table Records</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Period</th>
                    <th className="px-4 py-3 font-semibold">Contractor</th>
                    <th className="px-4 py-3 font-semibold">Site</th>
                    <th className="px-4 py-3 font-semibold text-right">Gross</th>
                    <th className="px-4 py-3 font-semibold text-right">Net</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.payrollRecords.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {p.start_date} → {p.end_date}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">{p.contractor_name}</td>
                      <td className="px-4 py-2.5 text-slate-600">{p.site_name}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatCurrency(p.total_gross)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{formatCurrency(p.total_net)}</td>
                      <td className="px-4 py-2.5"><StatusBadge status={p.status} /></td>
                      <td className="px-4 py-2.5 text-slate-500">{formatDate(p.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={data.pagination} onPageChange={setPage} />
          </div>

          {/* Filtered Advances History */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Advances Ledger ({data.advances.length} in Selected Period)
              </h3>
            </div>
            {data.advances.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No advances recorded for the selected filters.</p>
            ) : (
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 sticky top-0">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Date</th>
                      <th className="px-4 py-2.5 font-semibold">Worker</th>
                      <th className="px-4 py-2.5 font-semibold">Site</th>
                      <th className="px-4 py-2.5 font-semibold">Reason</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Amount</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.advances.map((adv) => (
                      <tr key={adv.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 whitespace-nowrap text-slate-700">{adv.date}</td>
                        <td className="px-4 py-2.5">
                          <Link to={`/users/${adv.worker_id}`} className="font-medium text-blue-600 hover:underline">
                            {adv.worker_name}
                          </Link>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{adv.site_name || "Unassigned"}</td>
                        <td className="px-4 py-2.5 text-slate-500 max-w-xs truncate">{adv.reason || "—"}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-slate-900">
                          {formatCurrency(adv.amount)}
                        </td>
                        <td className="px-4 py-2.5"><StatusBadge status={adv.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {data.payments && data.payments.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-3.5">
                <h3 className="text-sm font-semibold text-slate-900">Recorded Payment Disbursals</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Date</th>
                      <th className="px-4 py-2.5 font-semibold">Worker</th>
                      <th className="px-4 py-2.5 font-semibold">Method / Ref</th>
                      <th className="px-4 py-2.5 font-semibold text-right">Amount</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.payments.map((pm) => (
                      <tr key={pm.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 whitespace-nowrap">{pm.date}</td>
                        <td className="px-4 py-2.5">
                          <Link to={`/users/${pm.worker_id}`} className="font-medium text-blue-600 hover:underline">
                            {pm.worker_name}
                          </Link>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 uppercase">
                          {pm.payment_method || "—"} {pm.transaction_ref ? `(${pm.transaction_ref})` : ""}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{formatCurrency(pm.amount)}</td>
                        <td className="px-4 py-2.5"><StatusBadge status={pm.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
