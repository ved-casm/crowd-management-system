/**
 * The occupancy/demographics endpoints document only "buckets" without a
 * schema, so these helpers accept the common shapes defensively.
 */
import type { DemoPoint, OccupancyPoint } from "./types";

type Obj = Record<string, unknown>;

export function extractArray(res: unknown): Obj[] {
  if (Array.isArray(res)) return res as Obj[];
  if (res && typeof res === "object") {
    const o = res as Obj;
    for (const k of ["buckets", "data", "series", "items", "records", "result", "hours", "timeseries"]) {
      if (Array.isArray(o[k])) return o[k] as Obj[];
      if (o[k] && typeof o[k] === "object") {
        const inner = extractArray(o[k]);
        if (inner.length) return inner;
      }
    }
    for (const v of Object.values(o)) if (Array.isArray(v) && v.length && typeof v[0] === "object") return v as Obj[];
  }
  return [];
}

const TIME_KEYS = ["utc", "bucketStartUtc", "bucketUtc", "hourUtc", "fromUtc", "startUtc", "bucketStart", "timestamp", "ts", "time", "hour", "bucket", "date", "local"];

export function readTime(item: Obj): number | null {
  for (const k of TIME_KEYS) {
    const v = item[k];
    if (typeof v === "number") return v < 1e11 ? v * 1000 : v;
    if (typeof v === "string") {
      const d = Date.parse(v);
      if (!Number.isNaN(d)) return d;
    }
  }
  for (const [k, v] of Object.entries(item)) {
    if (/utc|time|hour|bucket|date/i.test(k) && typeof v === "number" && v > 1e9) return v < 1e11 ? v * 1000 : v;
  }
  return null;
}

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) return Number(v);
  if (v && typeof v === "object") {
    const o = v as Obj;
    for (const k of ["count", "value", "avg", "total"]) if (num(o[k]) !== null) return num(o[k]);
  }
  return null;
}

const OCC_KEYS = ["avg", "avgOccupancy", "averageOccupancy", "occupancy", "avgCount", "count", "value", "people", "total"];

export function normalizeOccupancy(res: unknown): OccupancyPoint[] {
  return extractArray(res)
    .map((it) => {
      const t = readTime(it);
      let value: number | null = null;
      for (const k of OCC_KEYS) if ((value = num(it[k])) !== null) break;
      if (value === null) {
        for (const [k, v] of Object.entries(it)) {
          if (!/utc|time|hour|bucket|date|ts|id/i.test(k) && (value = num(v)) !== null) break;
        }
      }
      return t !== null && value !== null ? { t, value: Math.round(value * 10) / 10 } : null;
    })
    .filter((p): p is OccupancyPoint => !!p)
    .sort((a, b) => a.t - b.t);
}

export function normalizeDemographics(res: unknown): DemoPoint[] {
  return extractArray(res)
    .map((it) => {
      const t = readTime(it);
      let male: number | null = null;
      let female: number | null = null;
      for (const [k, v] of Object.entries(it)) {
        const key = k.toLowerCase();
        if (key.includes("female")) female ??= num(v);
        else if (key.includes("male")) male ??= num(v);
      }
      const nested = (it.gender ?? it.genders ?? it.counts) as Obj | undefined;
      if (nested && typeof nested === "object") {
        male ??= num(nested.male ?? nested.Male ?? nested.M);
        female ??= num(nested.female ?? nested.Female ?? nested.F);
      }
      return t !== null && (male !== null || female !== null) ? { t, male: male ?? 0, female: female ?? 0 } : null;
    })
    .filter((p): p is DemoPoint => !!p)
    .sort((a, b) => a.t - b.t);
}
