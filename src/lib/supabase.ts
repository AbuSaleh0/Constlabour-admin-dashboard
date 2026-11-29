import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Configure admin-dashboard/.env.local before running."
  );
}

export const SUPABASE_URL = supabaseUrl.replace(/\/$/, "");
export const ADMIN_API_FUNCTION =
  (import.meta.env.VITE_ADMIN_API_FUNCTION as string | undefined)?.trim() || "admin-api";

export const supabase = createClient(SUPABASE_URL, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    storageKey: "constlabour_super_admin_auth",
  },
});
