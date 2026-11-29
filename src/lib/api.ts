import { ADMIN_API_FUNCTION, SUPABASE_URL, supabase } from "./supabase";

export class AdminApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
    this.code = code;
  }
}

interface CacheEntry {
  expiresAt: number;
  data: unknown;
}

const CACHE_TTL_MS = 30_000; // 30 seconds lightweight GET cache
const responseCache = new Map<string, CacheEntry>();

type AuthFailureListener = (reason: "expired" | "forbidden", message: string) => void;
let authFailureListener: AuthFailureListener | null = null;

export function setAuthFailureListener(listener: AuthFailureListener | null) {
  authFailureListener = listener;
}

export function invalidateAdminCache(prefix?: string) {
  if (!prefix) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (key.startsWith(prefix)) {
      responseCache.delete(key);
    }
  }
}

async function getAccessToken(): Promise<string> {
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) {
    throw new AdminApiError("Session expired. Please log in again.", 401);
  }
  return data.session.access_token;
}

export async function adminFetch<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    useCache?: boolean;
    skipAuthFailureNotify?: boolean;
    overrideToken?: string;
  } = {}
): Promise<T> {
  const method = options.method || "GET";
  const cacheKey = `${method}:${path}`;

  if (method === "GET" && options.useCache !== false) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
  }

  const token = options.overrideToken || (await getAccessToken());
  const url = `${SUPABASE_URL}/functions/v1/${ADMIN_API_FUNCTION}${path}`;

  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const payload = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message = payload?.error || `Request failed (${res.status})`;
    const code = payload?.code;

    if (!options.skipAuthFailureNotify) {
      if (res.status === 401) {
        authFailureListener?.("expired", message);
      } else if (res.status === 403) {
        authFailureListener?.("forbidden", message);
      }
    }

    throw new AdminApiError(message, res.status, code);
  }

  if (method === "GET" && options.useCache !== false) {
    responseCache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      data: payload,
    });
  } else if (method !== "GET") {
    invalidateAdminCache();
  }

  return payload as T;
}

export function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") {
      sp.set(k, String(v));
    }
  }
  const str = sp.toString();
  return str ? `?${str}` : "";
}
