"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, CalendarDays, Clock, RefreshCw, Users } from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { PageHeader, SectionTitle } from "@/components/page-header";
import { KpiCard } from "@/components/dashboard/kpi-card";
import dynamic from "next/dynamic";
import { Legend } from "@/components/dashboard/legend";

const chartFallback = () => <Skeleton className="h-full w-full" />;
const OccupancyChart = dynamic(() => import("@/components/dashboard/occupancy-chart").then((m) => m.OccupancyChart), { ssr: false, loading: chartFallback });
const DemographicsChart = dynamic(() => import("@/components/dashboard/demographics").then((m) => m.DemographicsChart), { ssr: false, loading: chartFallback });
const DemographicsDonut = dynamic(() => import("@/components/dashboard/demographics").then((m) => m.DemographicsDonut), { ssr: false, loading: chartFallback });
import { EmptyState, ErrorState } from "@/components/dashboard/states";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useRange } from "@/hooks/use-range";
import { api } from "@/lib/api";
import { normalizeDemographics, normalizeOccupancy } from "@/lib/normalize";
import { fmtDuration, fmtTime, pctChange, RANGE_OPTIONS } from "@/lib/time";

const DAY = 86_400_000;

export function DashboardView() {
  const { site, tz, sitesError, liveOccupancy, liveUpdatedAt } = useWorkspace();
  const { key, setKey, range: r, ready } = useRange(tz);
  const range = r ?? { from: 0, to: 0, prevFrom: 0, prevTo: 0, compareLabel: "" };
  const siteId = site?.siteId;
  const enabled = !!siteId && ready;
  const isToday = key === "today";
  const refetchInterval = isToday ? 60_000 : false;

  const cur = { siteId: siteId!, fromUtc: range.from, toUtc: range.to };
  const prev = { siteId: siteId!, fromUtc: range.prevFrom, toUtc: range.prevTo };

  const footfall = useQuery({ queryKey: ["footfall", cur], queryFn: () => api.footfall(cur), enabled, refetchInterval });
  const footfallPrev = useQuery({ queryKey: ["footfall", prev], queryFn: () => api.footfall(prev), enabled });
  const dwell = useQuery({ queryKey: ["dwell", cur], queryFn: () => api.dwell(cur), enabled, refetchInterval });
  const dwellPrev = useQuery({ queryKey: ["dwell", prev], queryFn: () => api.dwell(prev), enabled });
  const occ = useQuery({ queryKey: ["occupancy", cur], queryFn: () => api.occupancy(cur), enabled, refetchInterval, select: normalizeOccupancy });
  const occPrev = useQuery({ queryKey: ["occupancy", prev], queryFn: () => api.occupancy(prev), enabled, select: normalizeOccupancy });
  const demo = useQuery({ queryKey: ["demographics", cur], queryFn: () => api.demographics(cur), enabled, refetchInterval, select: normalizeDemographics });

  // Live occupancy: socket value when available, otherwise the latest hourly bucket.
  const occPoints = useMemo(() => occ.data ?? [], [occ.data]);
  const lastBucket = occPoints.at(-1);
  const occupancyNow = isToday && liveOccupancy !== null ? liveOccupancy : lastBucket?.value ?? null;
  const occupancyRef = useMemo(() => {
    if (!lastBucket || !occPrev.data?.length) return null;
    const target = lastBucket.t - (key === "7d" ? 7 * DAY : DAY);
    return occPrev.data.reduce((best, p) => (Math.abs(p.t - target) < Math.abs(best.t - target) ? p : best)).value;
  }, [lastBucket, occPrev.data, key]);

  // Chart series: when live, append the real-time point so the line meets the LIVE marker.
  const chartData = useMemo(() => {
    if (isToday && liveOccupancy !== null && liveUpdatedAt && lastBucket && liveUpdatedAt > lastBucket.t) {
      return [...occPoints, { t: liveUpdatedAt, value: liveOccupancy }];
    }
    return occPoints;
  }, [occPoints, isToday, liveOccupancy, liveUpdatedAt, lastBucket]);

  const demoTotals = useMemo(
    () => (demo.data ?? []).reduce((a, p) => ({ male: a.male + p.male, female: a.female + p.female }), { male: 0, female: 0 }),
    [demo.data]
  );

  const refreshAll = () => [footfall, footfallPrev, dwell, dwellPrev, occ, occPrev, demo].forEach((q) => q.refetch());
  const fetching = [footfall, dwell, occ, demo].some((q) => q.isFetching);
  const multiDay = key === "7d";

  if (sitesError) {
    return (
      <Card className="mt-10">
        <ErrorState message="Couldn't load your sites. Check your connection and try again." onRetry={() => location.reload()} />
      </Card>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Overview"
        description={site ? `${site.name}${site.city ? ` · ${site.city}` : ""} · times shown in ${tz}` : "Loading site…"}
        actions={
          <>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon-sm" onClick={refreshAll} aria-label="Refresh">
                  <RefreshCw className={fetching ? "animate-spin" : ""} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Refresh</TooltipContent>
            </Tooltip>
            <div className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-muted-foreground" />
              <Segmented value={key} onChange={setKey} options={RANGE_OPTIONS} />
            </div>
          </>
        }
      />

      <SectionTitle>Occupancy</SectionTitle>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          label={isToday ? "Live Occupancy" : "Occupancy (last hour of period)"}
          icon={<Users />}
          live={isToday && liveOccupancy !== null}
          value={occupancyNow !== null ? Math.round(occupancyNow).toLocaleString() : "—"}
          change={pctChange(occupancyNow, occupancyRef)}
          compareLabel={range.compareLabel}
          loading={!enabled || occ.isLoading}
          error={occ.isError && liveOccupancy === null}
          footnote={isToday && liveUpdatedAt ? `Updated ${fmtTime(liveUpdatedAt, tz, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : undefined}
        />
        <KpiCard
          label={isToday ? "Today's Footfall" : "Footfall"}
          icon={<Activity />}
          value={footfall.data ? footfall.data.footfall.toLocaleString() : "—"}
          change={pctChange(footfall.data?.footfall, footfallPrev.data?.footfall)}
          compareLabel={range.compareLabel}
          loading={!enabled || footfall.isLoading}
          error={footfall.isError}
        />
        <KpiCard
          label="Avg Dwell Time"
          icon={<Clock />}
          value={dwell.data ? fmtDuration(dwell.data.avgDwellMinutes) : "—"}
          change={pctChange(dwell.data?.avgDwellMinutes, dwellPrev.data?.avgDwellMinutes)}
          compareLabel={range.compareLabel}
          loading={!enabled || dwell.isLoading}
          error={dwell.isError}
          footnote={dwell.data ? `${dwell.data.dwellRecords.toLocaleString()} completed visits` : undefined}
        />
      </div>

      <Card className="mt-3">
        <CardHeader>
          <div>
            <CardTitle>Overall Occupancy</CardTitle>
            <CardDescription>Average people present per hour</CardDescription>
          </div>
          <Legend items={[{ label: "Occupancy", color: "var(--chart-1)" }]} />
        </CardHeader>
        <CardContent className="h-[280px]">
          {!enabled || occ.isLoading ? (
            <Skeleton className="h-full w-full" />
          ) : occ.isError ? (
            <ErrorState onRetry={() => occ.refetch()} />
          ) : chartData.length === 0 ? (
            <EmptyState hint="Occupancy data will appear once visitors are detected for this period." />
          ) : (
            <OccupancyChart data={chartData} tz={tz} multiDay={multiDay} showLive={isToday} />
          )}
        </CardContent>
      </Card>

      <SectionTitle>Demographics</SectionTitle>
      <div className="grid gap-3 lg:grid-cols-[minmax(260px,1fr)_2.4fr]">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Chart of Demographics</CardTitle>
              <CardDescription>Gender split for the period</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[280px]">
            {!enabled || demo.isLoading ? (
              <Skeleton className="h-full w-full" />
            ) : demo.isError ? (
              <ErrorState onRetry={() => demo.refetch()} />
            ) : demoTotals.male + demoTotals.female === 0 ? (
              <EmptyState />
            ) : (
              <DemographicsDonut male={demoTotals.male} female={demoTotals.female} />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Demographics Analysis</CardTitle>
              <CardDescription>Male vs female over time</CardDescription>
            </div>
            <Legend items={[{ label: "Male", color: "var(--chart-1)" }, { label: "Female", color: "var(--chart-2)" }]} />
          </CardHeader>
          <CardContent className="h-[280px]">
            {!enabled || demo.isLoading ? (
              <Skeleton className="h-full w-full" />
            ) : demo.isError ? (
              <ErrorState onRetry={() => demo.refetch()} />
            ) : !demo.data?.length ? (
              <EmptyState />
            ) : (
              <DemographicsChart data={demo.data} tz={tz} multiDay={multiDay} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
