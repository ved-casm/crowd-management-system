"use client";

import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "./chart-tooltip";
import { fmtTime } from "@/lib/time";
import type { DemoPoint } from "@/lib/types";

const MALE = "var(--chart-1)";
const FEMALE = "var(--chart-2)";

export function DemographicsDonut({ male, female }: { male: number; female: number }) {
  const total = male + female;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const data = [
    { name: "Male", value: male, color: MALE },
    { name: "Female", value: female, color: FEMALE },
  ];
  return (
    <div className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius="68%" outerRadius="92%" paddingAngle={2} cornerRadius={4} stroke="none" startAngle={90} endAngle={-270}>
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xs text-muted-foreground">Total crowd</span>
          <span className="font-mono text-lg font-medium tabular">{total.toLocaleString()}</span>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {data.map((d) => (
          <div key={d.name} className="rounded-md border border-border bg-white/[0.015] px-2.5 py-1.5">
            <div className="flex items-center gap-1.5 text-2xs text-muted-foreground">
              <span className="size-2 rounded-[2px]" style={{ background: d.color }} />
              {d.name}s
            </div>
            <div className="mt-0.5 font-mono text-[13px] font-medium tabular">
              {pct(d.value)}% <span className="text-2xs font-normal text-muted-foreground">· {d.value.toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DemographicsChart({ data, tz, multiDay }: { data: DemoPoint[]; tz: string; multiDay: boolean }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="mFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={MALE} stopOpacity={0.22} />
            <stop offset="100%" stopColor={MALE} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="fFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={FEMALE} stopOpacity={0.22} />
            <stop offset="100%" stopColor={FEMALE} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis
          dataKey="t"
          type="number"
          scale="time"
          domain={["dataMin", "dataMax"]}
          tickFormatter={(t) => (multiDay ? fmtTime(t, tz, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : fmtTime(t, tz))}
          tick={{ fill: "var(--muted-foreground)", fontSize: 10.5 }}
          tickLine={false}
          axisLine={false}
          minTickGap={multiDay ? 56 : 28}
          tickMargin={8}
        />
        <YAxis
          tick={{ fill: "var(--muted-foreground)", fontSize: 10.5 }}
          tickLine={false}
          axisLine={false}
          width={40}
          allowDecimals={false}
          label={{ value: "Count", angle: -90, position: "insideLeft", offset: 0, dx: -6, fill: "var(--muted-foreground)", fontSize: 10.5 }}
        />
        <Tooltip content={<ChartTooltip tz={tz} />} cursor={{ stroke: "rgba(255,255,255,.15)", strokeDasharray: "3 3" }} />
        <Area type="monotone" dataKey="male" name="Male" stroke={MALE} strokeWidth={1.75} fill="url(#mFill)" dot={false} activeDot={{ r: 3.5, strokeWidth: 0 }} />
        <Area type="monotone" dataKey="female" name="Female" stroke={FEMALE} strokeWidth={1.75} fill="url(#fFill)" dot={false} activeDot={{ r: 3.5, strokeWidth: 0 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex items-center gap-3">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5 text-2xs text-muted-foreground">
          <span className="size-2 rounded-full" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}
