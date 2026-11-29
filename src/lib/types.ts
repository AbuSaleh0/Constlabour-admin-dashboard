export type UserRole = "contractor" | "foreman" | "labour";
export type AccountStatus = "active" | "inactive" | "suspended";

export interface AdminUserInfo {
  id: string;
  email: string;
  role: "super_admin";
  isActive: boolean;
  createdAt: string;
  lastVerifiedAt: string | null;
  lastSignInAt: string | null;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface OverviewStats {
  today_ist: string;
  range_start: string;
  range_end: string;
  total_users: number;
  total_contractors: number;
  total_foremen: number;
  total_labourers: number;
  active_users: number;
  inactive_users: number;
  new_users_this_month: number;
  total_sites: number;
  active_sites: number;
  new_sites_this_month: number;
  total_attendance_records: number;
  today_present_labourers: number;
  today_half_day_labourers: number;
  today_absent_labourers: number;
  today_attendance_percentage: number;
  monthly_attendance_percentage: number;
  monthly_wage_amount: number;
  total_payroll_records: number;
  paid_payroll_records: number;
  pending_payroll_records: number;
  payroll_table_gross_total: number;
  pending_advances_amount: number;
  deducted_advances_amount: number;
}

export interface AnalyticsTimeseries {
  granularity: "day" | "week" | "month";
  user_growth: Array<{
    period: string;
    contractors: number;
    foremen: number;
    labourers: number;
    total: number;
  }>;
  site_growth: Array<{
    period: string;
    sites: number;
  }>;
  attendance_trends: Array<{
    period: string;
    present: number;
    half_day: number;
    absent: number;
    total: number;
    overtime_hours: number;
    total_wages: number;
    attendance_pct: number;
  }>;
  payroll_trends: Array<{
    period: string;
    base_wages: number;
    overtime_wages: number;
    attendance_wages: number;
    payroll_count: number;
    payroll_gross: number;
    advances_given: number;
  }>;
  skill_distribution: Array<{
    skill_level: string;
    count: number;
  }>;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  role: UserRole;
  status: string | null;
  skill_level?: string | null;
  daily_wage?: number | null;
  overtime_rate?: number | null;
  mess_charge?: number | null;
  contractor_id?: string | null;
  site_id?: string | null;
  upi_id?: string | null;
  contractor_name?: string | null;
  site_name?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface ContractorRow {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  status: string | null;
  created_at: string;
  total_sites: number;
  active_sites: number;
  total_foremen: number;
  total_labourers: number;
}

export interface SiteRow {
  id: string;
  contractor_id: string;
  contractor_name?: string;
  foreman_id?: string | null;
  foreman_name?: string | null;
  name: string;
  address?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  status?: string | null;
  labourers_count?: number;
  created_at: string;
}

export interface AuditLogRow {
  id: string;
  admin_id: string | null;
  admin_email: string;
  target_user_id: string | null;
  target_resource: string;
  action_type: string;
  status: "success" | "failure";
  details: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}
