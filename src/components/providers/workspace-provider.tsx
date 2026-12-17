"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Socket } from "socket.io-client";
import { toast } from "sonner";
import { api, getSession, type Session } from "@/lib/api";
import { SOCKET_URL } from "@/lib/config";
import type { AlertEvent, Site } from "@/lib/types";
import { usePersistentString } from "@/hooks/use-persistent";

type ConnState = "connecting" | "live" | "offline";

type Ctx = {
  session: Session | null;
  sites: Site[];
  sitesLoading: boolean;
  sitesError: Error | null;
  site: Site | null;
  tz: string;
  setSiteId: (id: string) => void;
  conn: ConnState;
  liveOccupancy: number | null;
  liveUpdatedAt: number | null;
  alerts: AlertEvent[];
  unread: number;
  markRead: () => void;
};

const WorkspaceCtx = createContext<Ctx | null>(null);

const FALLBACK_TZ = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC";

/* ---------- socket payload helpers (event names/payloads are configurable) ---------- */
type Obj = Record<string, unknown>;
const str = (o: Obj, ...keys: string[]) => {
  for (const k of keys) if (typeof o[k] === "string" && o[k]) return o[k] as string;
  return undefined;
};
const numIn = (o: Obj, ...keys: string[]) => {
  for (const k of keys) if (typeof o[k] === "number") return o[k] as number;
  return undefined;
};
const unwrap = (p: unknown): Obj => {
  if (typeof p === "string") {
    try { return JSON.parse(p); } catch { return {}; }
  }
  const o = (p ?? {}) as Obj;
  return (o.data && typeof o.data === "object" ? (o.data as Obj) : o);
};

const ALERT_EVENTS = (process.env.NEXT_PUBLIC_ALERT_EVENTS ?? "alert,alerts").split(",").map((s) => s.trim());
const OCC_EVENTS = (process.env.NEXT_PUBLIC_OCCUPANCY_EVENTS ?? "live_occupancy,liveOccupancy,live-occupancy,occupancy").split(",").map((s) => s.trim());

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [siteId, setSiteId] = usePersistentString<string>("cms.siteId", "");
  const [conn, setConn] = useState<ConnState>("connecting");
  // live data is tagged with the site it belongs to, so switching sites never shows stale values
  const [live, setLive] = useState<{ site: string | null; occ: number | null; at: number | null }>({ site: null, occ: null, at: null });
  const [feed, setFeed] = useState<{ site: string | null; alerts: AlertEvent[]; unread: number }>({ site: null, alerts: [], unread: 0 });
  const zoneCounts = useRef(new Map<string, number>());
  const lastToast = useRef(0);

  useEffect(() => {
    let alive = true;
    getSession().then((s) => alive && setSession(s));
    return () => { alive = false; };
  }, []);

  const sitesQ = useQuery({ queryKey: ["sites"], queryFn: api.sites, staleTime: 5 * 60_000 });
  const sites = useMemo(() => sitesQ.data ?? [], [sitesQ.data]);
  const site = useMemo(() => sites.find((s) => s.siteId === siteId) ?? sites[0] ?? null, [sites, siteId]);
  const tz = site?.timezone ?? FALLBACK_TZ;
  const currentId = site?.siteId ?? null;
  const liveOccupancy = live.site === currentId ? live.occ : null;
  const liveUpdatedAt = live.site === currentId ? live.at : null;
  const alerts = feed.site === currentId ? feed.alerts : [];
  const unread = feed.site === currentId ? feed.unread : 0;

  /* ---------- Socket.IO ---------- */
  useEffect(() => {
    if (!session?.token || !site) return;
    const currentSite = site.siteId;
    zoneCounts.current.clear();
    const zoneNames = new Map((site.zones ?? []).map((z) => [z.zoneId, z.name]));

    let socket: Socket | null = null;
    let cancelled = false;
    const token = session.token;

    const connect = async () => {
      const { io } = await import("socket.io-client");
      if (cancelled) return;
      const sock = io(SOCKET_URL, {
        auth: { token },
        extraHeaders: { Authorization: `Bearer ${token}` },
        transports: ["polling", "websocket"],
        reconnectionDelayMax: 10_000,
      });
      socket = sock;
      sock.on("connect", () => {
        setConn("live");
        sock.emit("join", { siteId: currentSite });
        sock.emit("subscribe", { siteId: currentSite });
      });
      sock.on("disconnect", () => setConn("offline"));
      sock.on("connect_error", () => setConn("offline"));

      const forOtherSite = (o: Obj) => {
        const sid = str(o, "siteId", "site");
        return !!sid && sid !== currentSite;
      };

      const onOccupancy = (payload: unknown) => {
        const o = unwrap(payload);
        if (forOtherSite(o)) return;
        const siteTotal = numIn(o, "siteOccupancy", "totalOccupancy", "siteCount", "total");
        const value = numIn(o, "occupancy", "liveOccupancy", "count", "current", "currentOccupancy", "value", "people");
        const zone = str(o, "zoneId", "floorId", "zone");
        let next: number | undefined;
        if (siteTotal !== undefined) next = siteTotal;
        else if (zone && value !== undefined) {
          zoneCounts.current.set(zone, value);
          next = [...zoneCounts.current.values()].reduce((a, b) => a + b, 0);
        } else next = value;
        if (next !== undefined) setLive({ site: currentSite, occ: next, at: Date.now() });
      };

      const onAlert = (payload: unknown) => {
        const o = unwrap(payload);
        if (forOtherSite(o)) return;
        const zoneId = str(o, "zoneId", "zone");
        const ev: AlertEvent = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          receivedAt: Date.now(),
          action: (str(o, "actionType", "action", "type", "event") ?? "entry").toLowerCase(),
          zoneId,
          zoneName: str(o, "zoneName") ?? (zoneId ? zoneNames.get(zoneId) : undefined) ?? zoneId,
          siteId: str(o, "siteId"),
          severity: (str(o, "severity", "level", "securityLevel") ?? "low").toLowerCase(),
          personName: str(o, "personName", "name"),
          raw: o,
        };
        setFeed((prev) =>
          prev.site === currentSite
            ? { site: currentSite, alerts: [ev, ...prev.alerts].slice(0, 60), unread: prev.unread + 1 }
            : { site: currentSite, alerts: [ev], unread: 1 }
        );
        if (ev.severity === "high" && Date.now() - lastToast.current > 5000) {
          lastToast.current = Date.now();
          toast.warning(`High-severity ${ev.action} · ${ev.zoneName ?? "zone"}`, {
            description: ev.personName ? `${ev.personName} — ${new Date().toLocaleTimeString()}` : new Date().toLocaleTimeString(),
          });
        }
      };

      sock.onAny((event: string, payload: unknown) => {
        const e = event.toLowerCase();
        if (ALERT_EVENTS.includes(event) || e.includes("alert")) onAlert(payload);
        else if (OCC_EVENTS.includes(event) || e.includes("occupancy")) onOccupancy(payload);
      });

    };
    // defer until the browser is idle so realtime never competes with first paint
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    const idle = w.requestIdleCallback ? w.requestIdleCallback(() => void connect()) : window.setTimeout(() => void connect(), 300);

    return () => {
      cancelled = true;
      const wc = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (wc.cancelIdleCallback) wc.cancelIdleCallback(idle);
      window.clearTimeout(idle);
      socket?.removeAllListeners();
      socket?.disconnect();
    };
  }, [session?.token, site]);

  const markRead = useCallback(() => setFeed((f) => ({ ...f, unread: 0 })), []);

  const value: Ctx = {
    session,
    sites,
    sitesLoading: sitesQ.isLoading,
    sitesError: (sitesQ.error as Error) ?? null,
    site,
    tz,
    setSiteId,
    conn: session ? conn : "connecting",
    liveOccupancy,
    liveUpdatedAt,
    alerts,
    unread,
    markRead,
  };
  return <WorkspaceCtx.Provider value={value}>{children}</WorkspaceCtx.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceCtx);
  if (!ctx) throw new Error("useWorkspace must be used inside <WorkspaceProvider>");
  return ctx;
}
