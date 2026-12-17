"use client";

import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "./chart-tooltip";
import { fmtTime } from "@/lib/time";
import type { OccupancyPoint } from "@/lib/types";

export function OccupancyChart({ data, tz, multiDay, showLive }: { data: OccupancyPoint[]; tz: string; multiDay: boolean; showLive?: boolean }) {
  const lastT = data.at(-1)?.t;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 18, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="occFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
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
        <Area
          type="monotone"
          dataKey="value"
          name="Occupancy"
          stroke="var(--chart-1)"
          strokeWidth={1.75}
          fill="url(#occFill)"
          dot={false}
          activeDot={{ r: 3.5, strokeWidth: 0, fill: "var(--chart-1)" }}
          isAnimationActive
          animationDuration={600}
        />
        {showLive && lastT && (
          <ReferenceLine
            x={lastT}
            stroke="var(--destructive)"
            strokeDasharray="3 3"
            label={{ value: "LIVE", position: "top", fill: "var(--destructive)", fontSize: 9.5, fontWeight: 600 }}
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}
