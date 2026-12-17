import type { DwellRes, EntriesRes, FootfallRes, RangeBody, Site } from "./types";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/backend${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
    cache: "no-store",
  });

  if (res.status === 401) {
    if (typeof window !== "undefined") {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.replace(`/login?next=${next}&expired=1`);
    }
    throw new ApiError(401, "Session expired");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, (data as { errorMessage?: string; error?: string })?.errorMessage ?? (data as { error?: string })?.error ?? `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  sites: () => request<Site[] | { sites: Site[] }>("/sites").then((r) => (Array.isArray(r) ? r : r?.sites ?? [])),
  footfall: (b: RangeBody) => request<FootfallRes>("/analytics/footfall", b),
  dwell: (b: RangeBody) => request<DwellRes>("/analytics/dwell", b),
  occupancy: (b: RangeBody) => request<unknown>("/analytics/occupancy", b),
  demographics: (b: RangeBody) => request<unknown>("/analytics/demographics", b),
  entries: (b: RangeBody & { pageNumber: number; pageSize: number }) => request<EntriesRes>("/analytics/entry-exit", b),
};

export async function login(email: string, password: string) {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data?.error ?? "Login failed");
  return data;
}

export async function logout() {
  await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
  window.location.replace("/login");
}

export type Session = { user: { email: string; name: string; role: string | null }; token: string };
export async function getSession(): Promise<Session | null> {
  const res = await fetch("/api/auth/session", { cache: "no-store" });
  if (!res.ok) return null;
  return res.json();
}
