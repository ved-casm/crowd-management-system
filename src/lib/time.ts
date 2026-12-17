/** Timezone-aware helpers — all API calls use UTC epoch-millis. */

function partsIn(tz: string, d: Date) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second };
}

/** Offset (ms) of `tz` from UTC at instant `d`. */
export function tzOffset(tz: string, d = new Date()) {
  const p = partsIn(tz, d);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(d.getTime() / 1000) * 1000;
}

export function startOfDay(tz: string, now = Date.now()) {
  const p = partsIn(tz, new Date(now));
  const localMidnightAsUtc = Date.UTC(p.y, p.m - 1, p.d);
  return localMidnightAsUtc - tzOffset(tz, new Date(localMidnightAsUtc));
}

export type RangeKey = "today" | "yesterday" | "7d";
export const RANGE_OPTIONS: { value: RangeKey; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7d", label: "7 days" },
];

const DAY = 86_400_000;

/** Current window plus the equivalent previous window for comparisons. */
export function getRange(key: RangeKey, tz: string, now = Date.now()) {
  const sod = startOfDay(tz, now);
  switch (key) {
    case "today":
      return { from: sod, to: now, prevFrom: sod - DAY, prevTo: now - DAY, compareLabel: "vs yesterday" };
    case "yesterday":
      return { from: sod - DAY, to: sod - 1, prevFrom: sod - 2 * DAY, prevTo: sod - DAY - 1, compareLabel: "vs day before" };
    case "7d":
      return { from: sod - 6 * DAY, to: now, prevFrom: sod - 13 * DAY, prevTo: now - 7 * DAY, compareLabel: "vs previous 7 days" };
  }
}

export function fmtTime(ms: number, tz?: string, opts: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" }) {
  return new Intl.DateTimeFormat(opts.hour12 ? "en-US" : "en-GB", { timeZone: tz, ...opts }).format(ms);
}
export function fmtDateTime(ms: number, tz?: string) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: tz, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(ms);
}
export function fmtDuration(min: number | null | undefined) {
  if (min === null || min === undefined || Number.isNaN(min)) return "—";
  if (min < 1) return `${Math.round(min * 60)}s`;
  const totalSec = Math.round(min * 60);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h) return `${h}h ${String(m).padStart(2, "0")}m`;
  return s ? `${m}m ${String(s).padStart(2, "0")}s` : `${m}m`;
}
export function relTime(ms: number) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}
export function pctChange(cur?: number | null, prev?: number | null) {
  if (cur == null || prev == null || prev === 0) return null;
  return ((cur - prev) / prev) * 100;
}
