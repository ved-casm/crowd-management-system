"use client";

import { useMemo } from "react";
import { getRange, type RangeKey } from "@/lib/time";
import { useMinuteClock, usePersistentString } from "./use-persistent";

const isRange = (v: string): v is RangeKey => v === "today" || v === "yesterday" || v === "7d";

/** Range preset shared across pages (persisted); "now" refreshes every minute. */
export function useRange(tz: string) {
  const [key, setKey] = usePersistentString<RangeKey>("cms.range", "today", isRange);
  const now = useMinuteClock();
  const range = useMemo(() => (now === null ? null : getRange(key, tz, now)), [key, tz, now]);
  return { key, setKey, range, ready: range !== null };
}
