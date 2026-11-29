import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  KeyRound,
  ShieldAlert,
  UserCheck,
  Building2,
  CalendarCheck,
  Wallet,
  Eye,
  EyeOff,
  CheckCircle2,
  Wand2,
  Copy,
} from "lucide-react";
import { adminFetch } from "../lib/api";
import { formatCurrency, formatDate, formatDateTime } from "../lib/format";
import { RoleBadge, StatusBadge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ErrorState } from "../components/ui/ErrorState";
import { SkeletonCardGrid, SkeletonTable } from "../components/ui/Skeleton";
import { useToast } from "../components/ui/ToastProvider";

interface UserDetailResponse {
  user: {
    id: string;
    name: string;
    email: string | null;
    phone: string;
    role: string;
    status: string | null;
    skill_level?: string | null;
    daily_wage?: number | null;
    overtime_rate?: number | null;
    mess_charge?: number | null;
    upi_id?: string | null;
    wage_unit?: string | null;
    hours_per_day?: number | null;
    created_at: string;
    updated_at?: string;
    auth: {
      email: string | null;
      last_sign_in_at: string | null;
      email_confirmed_at: string | null;
      banned_until: string | null;
      created_at: string;
    } | null;
  };
  associatedContractor: { id: string; name: string; phone: string; email: string | null } | null;
  assignedSite: { id: string; name: string; address: string | null; status: string | null } | null;
  assignedForeman: { id: string; name: string; phone: string; email: string | null } | null;
  foremanSites: Array<{ id: string; name: string; address: string | null; status: string | null }>;
  contractorStats: { sitesCount: number; foremenCount: number; labourersCount: number } | null;
  attendanceSummary: {
    totalRecords: number;
    presentCount: number;
    halfDayCount: number;
    absentCount: number;
    totalOvertimeHours: number;
    totalEarnings: number;
  };
  recentAttendance: Array<{
    id: string;
    date: string;
    status: string;
    shift: string;
    overtime_hours: number;
    total_payment: number;
  }>;
  payrollSummary: {
    pendingAdvances: number;
    deductedAdvances: number;
    recentAdvances: Array<{ id: string; amount: number; date: string; reason: string | null; status: string }>;
    contractorPayrolls: Array<{
      id: string;
      start_date: string;
      end_date: string;
      total_gross: number;
      total_net: number;
      status: string;
      created_at: string;
    }>;
  };
}

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();

  const [data, setData] = useState<UserDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Reset Password Modal State
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  // Status Change State
  const [pendingStatus, setPendingStatus] = useState<"active" | "inactive" | "suspended" | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadUser = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<UserDetailResponse>(`/users/${id}`, { useCache: false });
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load user profile");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const generateStrongPassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%";
    const arr = new Uint32Array(12);
    crypto.getRandomValues(arr);
    const pwd = Array.from(arr, (n) => chars[n % chars.length]).join("");
    setNewPassword(pwd);
    setConfirmPassword(pwd);
    setShowNewPass(true);
    setPassError(null);
  };

  const getPasswordStrength = (pwd: string): { label: string; color: string; width: string } => {
    if (!pwd) return { label: "", color: "bg-slate-200", width: "w-0" };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    if (pwd.length < 6) return { label: "Too short", color: "bg-red-500", width: "w-1/4" };
    if (score <= 1) return { label: "Weak", color: "bg-amber-500", width: "w-2/4" };
    if (score <= 2) return { label: "Fair", color: "bg-blue-500", width: "w-3/4" };
    return { label: "Strong", color: "bg-emerald-500", width: "w-full" };
  };

  const strength = getPasswordStrength(newPassword);

  const validateAndAskConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    if (newPassword.length < 6) {
      setPassError("Password must be at least 6 characters long.");
      return;
    }
    if (newPassword.length > 128) {
      setPassError("Password cannot exceed 128 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError("New password and confirmation do not match.");
      return;
    }
    setConfirmResetOpen(true);
  };

  const executePasswordReset = async () => {
    if (!id) return;
    setResetting(true);
    try {
      await adminFetch<{ success: boolean; message: string }>(`/users/${id}/reset-password`, {
        method: "POST",
        body: { password: newPassword, confirmPassword },
      });
      setConfirmResetOpen(false);
      setResetModalOpen(false);
      setNewPassword("");
      setConfirmPassword("");
      showToast({
        type: "success",
        title: "Password Reset Successful",
        description: "Password updated via Auth Admin API, active refresh sessions revoked, and action logged.",
      });
    } catch (err: unknown) {
      showToast({
        type: "error",
        title: "Password Reset Failed",
        description: err instanceof Error ? err.message : "Unable to reset password",
      });
      setConfirmResetOpen(false);
    } finally {
      setResetting(false);
    }
  };

  const executeStatusChange = async () => {
    if (!id || !pendingStatus) return;
    setUpdatingStatus(true);
    try {
      await adminFetch(`/users/${id}/status`, {
        method: "PATCH",
        body: { status: pendingStatus },
      });
      showToast({
        type: "success",
        title: "Account Status Updated",
        description: `User status set to ${pendingStatus} and recorded in audit log.`,
      });
      setPendingStatus(null);
      await loadUser();
    } catch (err: unknown) {
      showToast({
        type: "error",
        title: "Status Update Failed",
        description: err instanceof Error ? err.message : "Failed to update account status",
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <SkeletonCardGrid count={4} />
        <SkeletonTable rows={5} cols={4} />
      </div>
    );
  }

  if (error || !data) {
    return <ErrorState message={error || "User not found"} onRetry={loadUser} />;
  }

  const { user, associatedContractor, assignedSite, assignedForeman, foremanSites, contractorStats, attendanceSummary, recentAttendance, payrollSummary } = data;
  const currentStatus = (user.status || "active").toLowerCase();

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb + Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/users"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Users
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">{user.name}</h1>
            <RoleBadge role={user.role} />
            <StatusBadge status={currentStatus} />
          </div>
          <p className="mt-1 font-mono text-xs text-slate-500">ID: {user.id}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {currentStatus !== "active" && (
            <button
              type="button"
              onClick={() => setPendingStatus("active")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Activate Account
            </button>
          )}
          {currentStatus === "active" && (
            <button
              type="button"
              onClick={() => setPendingStatus("suspended")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Suspend Account
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setPassError(null);
              setNewPassword("");
              setConfirmPassword("");
              setResetModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Reset Password
          </button>
        </div>
      </div>

      {/* Profile Metadata + Relationships */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Profile & Authentication Details</h2>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div>
              <dt className="text-slate-500">Full Name</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">{user.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Mobile Phone</dt>
              <dd className="mt-0.5 font-mono font-semibold text-slate-900">{user.phone}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Profile Email</dt>
              <dd className="mt-0.5 text-slate-900">{user.email || "Not provided"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Auth Login Email</dt>
              <dd className="mt-0.5 font-mono text-slate-700">{user.auth?.email || "—"}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Registration Date</dt>
              <dd className="mt-0.5 text-slate-900">{formatDateTime(user.created_at)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Last Sign-In</dt>
              <dd className="mt-0.5 text-slate-900">{formatDateTime(user.auth?.last_sign_in_at)}</dd>
            </div>

            {user.role === "labour" && (
              <>
                <div>
                  <dt className="text-slate-500">Skill Level</dt>
                  <dd className="mt-0.5 capitalize font-medium text-slate-900">{user.skill_level || "unskilled"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Daily Wage / OT Rate / Mess</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                    {formatCurrency(user.daily_wage)} / {formatCurrency(user.overtime_rate)}/hr / {formatCurrency(user.mess_charge)}/day
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">UPI ID</dt>
                  <dd className="mt-0.5 font-mono text-slate-800">{user.upi_id || "—"}</dd>
                </div>
              </>
            )}
          </dl>
        </div>

        {/* Organizational Relationships */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Organization & Assignment</h2>

          {associatedContractor && (
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Associated Contractor
              </p>
              <Link
                to={`/contractors/${associatedContractor.id}`}
                className="mt-1 block text-xs font-semibold text-blue-600 hover:underline"
              >
                {associatedContractor.name}
              </Link>
              <p className="text-[11px] font-mono text-slate-500">{associatedContractor.phone}</p>
            </div>
          )}

          {assignedSite && (
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Assigned Site
              </p>
              <Link
                to={`/sites/${assignedSite.id}`}
                className="mt-1 block text-xs font-semibold text-blue-600 hover:underline"
              >
                {assignedSite.name}
              </Link>
              <p className="text-[11px] text-slate-500">{assignedSite.address || "No address"}</p>
            </div>
          )}

          {assignedForeman && (
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Site Foreman
              </p>
              <Link
                to={`/users/${assignedForeman.id}`}
                className="mt-1 block text-xs font-semibold text-blue-600 hover:underline"
              >
                {assignedForeman.name}
              </Link>
              <p className="text-[11px] font-mono text-slate-500">{assignedForeman.phone}</p>
            </div>
          )}

          {user.role === "foreman" && foremanSites.length > 0 && (
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 mb-1.5">
                Supervised Sites ({foremanSites.length})
              </p>
              <ul className="space-y-1">
                {foremanSites.map((s) => (
                  <li key={s.id}>
                    <Link to={`/sites/${s.id}`} className="text-xs font-medium text-blue-600 hover:underline">
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {contractorStats && (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <p className="text-base font-bold text-slate-900 tabular-nums">{contractorStats.sitesCount}</p>
                <p className="text-[10px] text-slate-500">Sites</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <p className="text-base font-bold text-slate-900 tabular-nums">{contractorStats.foremenCount}</p>
                <p className="text-[10px] text-slate-500">Foremen</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                <p className="text-base font-bold text-slate-900 tabular-nums">{contractorStats.labourersCount}</p>
                <p className="text-[10px] text-slate-500">Labourers</p>
              </div>
            </div>
          )}

          {!associatedContractor && !assignedSite && !assignedForeman && !contractorStats && foremanSites.length === 0 && (
            <p className="text-xs text-slate-500">No organizational links recorded for this profile.</p>
          )}
        </div>
      </div>

      {/* Attendance & Payroll Overview */}
      {user.role === "labour" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Attendance */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <CalendarCheck className="h-4 w-4 text-emerald-600" />
                <h3 className="text-sm font-semibold text-slate-900">Attendance Summary</h3>
              </div>
              <span className="text-xs font-medium text-slate-500">
                Total: {attendanceSummary.totalRecords} entries
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 border-b border-slate-100 bg-slate-50/60 p-4 text-center">
              <div>
                <p className="text-sm font-bold text-emerald-700 tabular-nums">{attendanceSummary.presentCount}</p>
                <p className="text-[10px] text-slate-500">Present</p>
              </div>
              <div>
                <p className="text-sm font-bold text-amber-600 tabular-nums">{attendanceSummary.halfDayCount}</p>
                <p className="text-[10px] text-slate-500">Half-Day</p>
              </div>
              <div>
                <p className="text-sm font-bold text-red-600 tabular-nums">{attendanceSummary.absentCount}</p>
                <p className="text-[10px] text-slate-500">Absent</p>
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 tabular-nums">{formatCurrency(attendanceSummary.totalEarnings)}</p>
                <p className="text-[10px] text-slate-500">Total Earned</p>
              </div>
            </div>
            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
              {recentAttendance.length === 0 ? (
                <p className="p-5 text-xs text-slate-500">No attendance entries recorded.</p>
              ) : (
                recentAttendance.map((a) => (
                  <div key={a.id} className="flex items-center justify-between px-5 py-2.5 text-xs">
                    <div>
                      <p className="font-medium text-slate-900">{a.date}</p>
                      <p className="text-[11px] text-slate-500">
                        {a.shift} • OT: {a.overtime_hours}h
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-medium tabular-nums text-slate-800">
                        {formatCurrency(a.total_payment)}
                      </span>
                      <StatusBadge status={a.status} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Advances */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-slate-900">Advances & Deductions</h3>
              </div>
              <span className="text-xs font-medium text-amber-700">
                Pending: {formatCurrency(payrollSummary.pendingAdvances)}
              </span>
            </div>
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {payrollSummary.recentAdvances.length === 0 ? (
                <p className="p-5 text-xs text-slate-500">No advances recorded for this worker.</p>
              ) : (
                payrollSummary.recentAdvances.map((adv) => (
                  <div key={adv.id} className="flex items-center justify-between px-5 py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900 tabular-nums">{formatCurrency(adv.amount)}</p>
                      <p className="text-[11px] text-slate-500">
                        {adv.date} {adv.reason ? `• ${adv.reason}` : ""}
                      </p>
                    </div>
                    <StatusBadge status={adv.status} />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {user.role === "contractor" && payrollSummary.contractorPayrolls.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-indigo-600" />
              <h3 className="text-sm font-semibold text-slate-900">Contractor Payroll Batches</h3>
            </div>
            <Link to={`/contractors/${user.id}`} className="text-xs font-medium text-blue-600 hover:underline">
              Open Contractor View
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {payrollSummary.contractorPayrolls.map((p) => (
              <div key={p.id} className="flex items-center justify-between px-5 py-3 text-xs">
                <div>
                  <p className="font-medium text-slate-900">
                    {p.start_date} to {p.end_date}
                  </p>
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

      {/* Password Reset Form Modal */}
      <Modal
        open={resetModalOpen}
        onClose={() => !resetting && setResetModalOpen(false)}
        title="Set New User Password"
        description={`Directly update authentication password for ${user.name} (${user.phone}).`}
      >
        <form onSubmit={validateAndAskConfirm} className="space-y-4">
          <div className="rounded-lg border border-blue-100 bg-blue-50/70 p-3 text-xs text-blue-800">
            Updates are executed server-side via Supabase Auth Admin API. Existing refresh sessions will be revoked and the operation will be recorded in the immutable audit log.
          </div>

          {passError && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {passError}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="new-pass" className="block text-xs font-semibold text-slate-700">
                New Password (minimum 6 characters)
              </label>
              <div className="flex items-center gap-2">
                {newPassword && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(newPassword);
                      showToast({ type: "info", title: "Copied", description: "New password copied to clipboard." });
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                )}
                <button
                  type="button"
                  onClick={generateStrongPassword}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700"
                >
                  <Wand2 className="h-3 w-3" /> Generate Strong
                </button>
              </div>
            </div>
            <div className="relative mt-1.5">
              <input
                id="new-pass"
                type={showNewPass ? "text" : "password"}
                required
                minLength={6}
                maxLength={128}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-10 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNewPass((p) => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Toggle password visibility"
              >
                {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {newPassword && (
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 rounded-full bg-slate-100 overflow-hidden">
                  <div className={`h-full transition-all ${strength.color} ${strength.width}`} />
                </div>
                <span className="text-[11px] font-medium text-slate-600">{strength.label}</span>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="confirm-pass" className="block text-xs font-semibold text-slate-700">
              Confirm New Password
            </label>
            <input
              id="confirm-pass"
              type={showNewPass ? "text" : "password"}
              required
              minLength={6}
              maxLength={128}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Continue to Confirm
            </button>
          </div>
        </form>
      </Modal>

      {/* Final Password Reset Confirmation Dialog */}
      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => !resetting && setConfirmResetOpen(false)}
        onConfirm={executePasswordReset}
        loading={resetting}
        title="Confirm Password Reset"
        message={`Are you sure you want to overwrite the password for ${user.name} (${user.phone})? Active refresh tokens for this user will be invalidated immediately.`}
        confirmLabel={resetting ? "Updating..." : "Confirm Password Reset"}
        variant="danger"
      />

      {/* Account Status Confirmation Dialog */}
      <ConfirmDialog
        open={pendingStatus !== null}
        onClose={() => !updatingStatus && setPendingStatus(null)}
        onConfirm={executeStatusChange}
        loading={updatingStatus}
        title="Confirm Account Status Change"
        message={`Change ${user.name}'s account status from "${currentStatus}" to "${pendingStatus}"? ${
          pendingStatus === "suspended"
            ? "Suspending will ban sign-in and revoke active sessions."
            : ""
        }`}
        confirmLabel={updatingStatus ? "Updating..." : "Update Status"}
        variant={pendingStatus === "suspended" ? "danger" : "primary"}
      />
    </div>
  );
}
