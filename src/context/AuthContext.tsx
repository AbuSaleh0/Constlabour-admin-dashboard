import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AdminApiError, adminFetch, invalidateAdminCache, setAuthFailureListener } from "../lib/api";
import { supabase } from "../lib/supabase";
import type { AdminUserInfo } from "../lib/types";

type AuthStatus = "loading" | "unauthenticated" | "unauthorized" | "schema_missing" | "authenticated";

interface AuthContextValue {
  status: AuthStatus;
  admin: AdminUserInfo | null;
  authError: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  revalidate: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [admin, setAdmin] = useState<AdminUserInfo | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const verifyServerAdmin = useCallback(async (token: string, logLogin = false) => {
    try {
      const res = await adminFetch<{ authorized: boolean; admin: AdminUserInfo }>(
        `/auth/verify${logLogin ? "?logLogin=1" : ""}`,
        {
          overrideToken: token,
          useCache: false,
          skipAuthFailureNotify: true,
        }
      );
      if (res.authorized && res.admin) {
        setAdmin(res.admin);
        setAuthError(null);
        setStatus("authenticated");
      } else {
        setAdmin(null);
        setStatus("unauthorized");
      }
    } catch (err) {
      setAdmin(null);
      if (err instanceof AdminApiError) {
        if (err.code === "ADMIN_SCHEMA_MISSING" || err.status === 503) {
          setAuthError(err.message);
          setStatus("schema_missing");
          return;
        }
        if (err.status === 403) {
          setAuthError("This account does not have Super Admin privileges.");
          setStatus("unauthorized");
          return;
        }
        if (err.status === 401) {
          await supabase.auth.signOut().catch(() => {});
          setAuthError("Your session has expired. Please sign in again.");
          setStatus("unauthenticated");
          return;
        }
        setAuthError(err.message);
        setStatus("unauthenticated");
      } else {
        setAuthError("Unable to reach authorization server. Check your connection.");
        setStatus("unauthenticated");
      }
    }
  }, []);

  const revalidate = useCallback(async () => {
    setStatus("loading");
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.access_token) {
      setAdmin(null);
      setStatus("unauthenticated");
      return;
    }
    await verifyServerAdmin(data.session.access_token, false);
  }, [verifyServerAdmin]);

  useEffect(() => {
    revalidate();

    const { data: authSub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session?.access_token) {
        invalidateAdminCache();
        setAdmin(null);
        setStatus("unauthenticated");
      } else if (event === "TOKEN_REFRESHED") {
        // Keep active authenticated state; token is fetched dynamically from getSession()
      }
    });

    setAuthFailureListener((reason, message) => {
      if (reason === "expired") {
        invalidateAdminCache();
        supabase.auth.signOut().catch(() => {});
        setAdmin(null);
        setAuthError(message || "Session expired. Please log in again.");
        setStatus("unauthenticated");
      } else if (reason === "forbidden") {
        setAdmin(null);
        setAuthError(message || "Forbidden: Super Admin access required.");
        setStatus("unauthorized");
      }
    });

    return () => {
      authSub.subscription.unsubscribe();
      setAuthFailureListener(null);
    };
  }, [revalidate]);

  // Re-verify active super_admin authorization when returning to an idle tab
  useEffect(() => {
    if (status !== "authenticated") return;
    let lastCheckedAt = Date.now();
    const onVisible = async () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastCheckedAt < 60_000) return;
      lastCheckedAt = Date.now();
      const { data } = await supabase.auth.getSession();
      if (!data.session?.access_token) {
        setAdmin(null);
        setStatus("unauthenticated");
        return;
      }
      await verifyServerAdmin(data.session.access_token, false);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [status, verifyServerAdmin]);

  const login = async (email: string, password: string) => {
    setAuthError(null);
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data.session?.access_token) {
      throw new Error(error?.message || "Invalid login credentials");
    }

    await verifyServerAdmin(data.session.access_token, true);
  };

  const logout = async () => {
    invalidateAdminCache();
    await supabase.auth.signOut().catch(() => {});
    setAdmin(null);
    setAuthError(null);
    setStatus("unauthenticated");
  };

  return (
    <AuthContext.Provider value={{ status, admin, authError, login, logout, revalidate }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
