"use client";

import { fmtDateTime } from "@/lib/time";

type Item = { name?: string | number; value?: number | string; color?: string; dataKey?: string | number };

export function ChartTooltip({ active, payload, label, tz, unit }: { active?: boolean; payload?: Item[]; label?: number; tz: string; unit?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-36 rounded-lg border border-border bg-popover/95 px-2.5 py-2 text-xs shadow-2xl shadow-black/50 backdrop-blur">
      <div className="mb-1.5 text-2xs text-muted-foreground">{typeof label === "number" ? fmtDateTime(label, tz) : label}</div>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="flex items-center gap-2 py-0.5">
          <span className="size-2 rounded-[2px]" style={{ background: p.color }} />
          <span className="capitalize text-muted-foreground">{p.name}</span>
          <span className="ml-auto pl-3 font-mono font-medium text-foreground tabular">
            {typeof p.value === "number" ? p.value.toLocaleString() : p.value}
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
}
