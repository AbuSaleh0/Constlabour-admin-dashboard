import React from "react";

type BadgeVariant = "slate" | "blue" | "emerald" | "amber" | "red" | "indigo" | "purple";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  slate: "bg-slate-100 text-slate-700 border-slate-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  red: "bg-red-50 text-red-700 border-red-200",
  indigo: "bg-indigo-50 text-indigo-700 border-indigo-200",
  purple: "bg-purple-50 text-purple-700 border-purple-200",
};

export function Badge({
  children,
  variant = "slate",
  className = "",
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize whitespace-nowrap ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function RoleBadge({ role }: { role?: string | null }) {
  const r = (role || "").toLowerCase();
  if (r === "contractor") return <Badge variant="indigo">Contractor</Badge>;
  if (r === "foreman") return <Badge variant="purple">Foreman</Badge>;
  if (r === "labour") return <Badge variant="blue">Labour</Badge>;
  if (r === "super_admin") return <Badge variant="emerald">Super Admin</Badge>;
  return <Badge variant="slate">{role || "Unknown"}</Badge>;
}

export function StatusBadge({ status }: { status?: string | null }) {
  const s = (status || "active").toLowerCase();
  if (s === "active" || s === "paid" || s === "success" || s === "present" || s === "healthy" || s === "connected" || s === "completed") {
    return <Badge variant="emerald">{s}</Badge>;
  }
  if (s === "pending" || s === "half-day" || s === "half_day" || s === "inactive" || s === "warning") {
    return <Badge variant="amber">{s}</Badge>;
  }
  if (s === "suspended" || s === "absent" || s === "failure" || s === "cancelled" || s === "error" || s === "unreachable") {
    return <Badge variant="red">{s}</Badge>;
  }
  if (s === "deducted") {
    return <Badge variant="blue">{s}</Badge>;
  }
  return <Badge variant="slate">{s}</Badge>;
}
