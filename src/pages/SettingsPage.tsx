import React, { useState } from "react";
import { ShieldCheck, KeyRound, Trash2, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { adminFetch, invalidateAdminCache } from "../lib/api";
import { supabase } from "../lib/supabase";
import { formatDateTime } from "../lib/format";
import { useToast } from "../components/ui/ToastProvider";

export function SettingsPage() {
  const { admin } = useAuth();
  const { showToast } = useToast();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updating, setUpdating] = useState(false);

  const handleUpdateSelfPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      showToast({
        type: "error",
        title: "Validation Error",
        description: "Super Admin password should be at least 8 characters long.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast({
        type: "error",
        title: "Validation Error",
        description: "Passwords do not match.",
      });
      return;
    }

    setUpdating(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      await adminFetch("/auth/audit-self-password", { method: "POST" }).catch(() => {});
      setNewPassword("");
      setConfirmPassword("");
      showToast({
        type: "success",
        title: "Password Updated",
        description: "Your Super Admin password has been updated via Supabase Auth.",
      });
    } catch (err: unknown) {
      showToast({
        type: "error",
        title: "Update Failed",
        description: err instanceof Error ? err.message : "Could not update password",
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleClearCache = () => {
    invalidateAdminCache();
    showToast({
      type: "info",
      title: "Cache Cleared",
      description: "Client-side API response cache has been cleared.",
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">Admin Console Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage your active Super Admin credentials, session posture, and client cache.
        </p>
      </div>

      {/* Super Admin Identity */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          <h2 className="text-sm font-semibold text-slate-900">Authorized Super Admin Profile</h2>
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
          <div>
            <dt className="text-slate-500">Authenticated Email</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">{admin?.email}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Authorization Role</dt>
            <dd className="mt-0.5 font-mono font-semibold text-emerald-700">{admin?.role}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Admin User UUID</dt>
            <dd className="mt-0.5 font-mono text-slate-700">{admin?.id}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Last Server Verification</dt>
            <dd className="mt-0.5 text-slate-800">{formatDateTime(admin?.lastVerifiedAt)}</dd>
          </div>
        </dl>
      </div>

      {/* Change Own Password */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-1">
          <KeyRound className="h-4 w-4 text-slate-700" />
          <h2 className="text-sm font-semibold text-slate-900">Change Super Admin Password</h2>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Updates your current authenticated Super Admin login password securely in Supabase Auth.
        </p>

        <form onSubmit={handleUpdateSelfPassword} className="space-y-4 max-w-md">
          <div>
            <label htmlFor="self-new-pass" className="block text-xs font-semibold text-slate-700">
              New Password (min 8 characters)
            </label>
            <input
              id="self-new-pass"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="self-confirm-pass" className="block text-xs font-semibold text-slate-700">
              Confirm New Password
            </label>
            <input
              id="self-confirm-pass"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={updating}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {updating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Update Password
          </button>
        </form>
      </div>

      {/* Cache & Security Posture */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Client API Cache</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            GET queries are cached in-memory for 30 seconds to minimize unnecessary round-trips.
          </p>
        </div>
        <button
          type="button"
          onClick={handleClearCache}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Cache
        </button>
      </div>
    </div>
  );
}
