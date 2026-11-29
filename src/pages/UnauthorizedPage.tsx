import { ShieldBan, LogOut, RefreshCw } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function UnauthorizedPage({ mode = "forbidden" }: { mode?: "forbidden" | "schema_missing" }) {
  const { authError, logout, revalidate } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
          <ShieldBan className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900">
          {mode === "schema_missing" ? "Admin Schema Initialization Required" : "Access Denied"}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {authError ||
            (mode === "schema_missing"
              ? "Please run admin-dashboard/supabase/002_admin_tables.sql in your Supabase SQL Editor."
              : "Your account does not have Super Admin authorization to access this console.")}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          {mode === "schema_missing" && (
            <button
              type="button"
              onClick={revalidate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Re-check Schema
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
