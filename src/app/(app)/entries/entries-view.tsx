"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CalendarDays, Search } from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { PageHeader } from "@/components/page-header";
import { Pagination } from "@/components/pagination";
import { EmptyState, ErrorState } from "@/components/dashboard/states";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useRange } from "@/hooks/use-range";
import { api } from "@/lib/api";
import { fmtTime, RANGE_OPTIONS } from "@/lib/time";
import type { EntryRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

const PAGE_SIZES = [10, 25, 50];

/** Dwell as HH:MM, as in the design. */
function dwellHHMM(min: number | null) {
  if (min === null || min === undefined) return null;
  const total = Math.round(min);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase() || "?";
}

const HUES = [245, 340, 155, 75, 290, 200, 20];
function hueFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return HUES[h % HUES.length];
}

function genderOf(r: EntryRecord): string | null {
  const g = (r.gender ?? (r as unknown as Record<string, string>).sex ?? "").toString().toLowerCase();
  if (g.startsWith("f")) return "Female";
  if (g.startsWith("m")) return "Male";
  return null;
}

export function EntriesView() {
  const { site, tz } = useWorkspace();
  const { key, setKey, range: r, ready } = useRange(tz);
  const range = r ?? { from: 0, to: 0 };
  const [pageSize, setPageSize] = useState(10);
  const [filter, setFilter] = useState("");
  // page resets to 1 whenever range, site or page size changes
  const resetKey = `${key}|${site?.siteId}|${pageSize}`;
  const [pageState, setPageState] = useState({ k: resetKey, p: 1 });
  const page = pageState.k === resetKey ? pageState.p : 1;
  const setPage = (p: number) => setPageState({ k: resetKey, p });

  const body = { siteId: site?.siteId ?? "", fromUtc: range.from, toUtc: range.to, pageNumber: page, pageSize };
  const q = useQuery({
    queryKey: ["entries", body],
    queryFn: () => api.entries(body),
    enabled: !!site && ready,
    placeholderData: keepPreviousData,
    refetchInterval: key === "today" ? 60_000 : false,
  });

  const rows = useMemo(() => {
    const recs = q.data?.records ?? [];
    const f = filter.trim().toLowerCase();
    return f ? recs.filter((r) => `${r.personName} ${r.zoneName ?? ""}`.toLowerCase().includes(f)) : recs;
  }, [q.data, filter]);

  const total = q.data?.totalRecords ?? 0;
  const totalPages = q.data?.totalPages ?? 1;
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, total);
  const insideOnPage = (q.data?.records ?? []).filter((r) => !r.exitUtc).length;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Crowd Entries"
        description="Entry and exit records with dwell time per visitor"
        actions={
          <div className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5 text-muted-foreground" />
            <Segmented value={key} onChange={setKey} options={RANGE_OPTIONS} />
          </div>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2.5">
          <div className="relative w-full max-w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter this page by name or zone" className="h-7 pl-8 text-xs" />
          </div>
          <div className="ml-auto flex items-center gap-3 text-2xs text-muted-foreground">
            {q.data && (
              <span>
                <span className="font-mono text-foreground tabular">{total.toLocaleString()}</span> records
                {insideOnPage > 0 && (
                  <>
                    {" "}· <span className="text-success">{insideOnPage} still inside</span> on this page
                  </>
                )}
              </span>
            )}
          </div>
        </div>

        <div className={cn("transition-opacity", q.isFetching && q.isPlaceholderData && "opacity-60")}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Name</TableHead>
                <TableHead>Sex</TableHead>
                <TableHead>Zone</TableHead>
                <TableHead>Entry</TableHead>
                <TableHead>Exit</TableHead>
                <TableHead className="pr-4 text-right">Dwell Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!site || !ready || q.isLoading ? (
                Array.from({ length: pageSize > 10 ? 10 : pageSize }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 6 }).map((__, j) => (
                      <TableCell key={j} className={j === 0 ? "pl-4" : ""}>
                        <Skeleton className={cn("h-3.5", j === 0 ? "w-36" : "w-16")} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : q.isError ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <ErrorState message={(q.error as Error).message} onRetry={() => q.refetch()} />
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <EmptyState title={filter ? "No matches on this page" : "No visits in this period"} />
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((r) => {
                  const gender = genderOf(r);
                  const hue = hueFor(r.personId ?? r.personName);
                  const dwell = dwellHHMM(r.dwellMinutes);
                  return (
                    <TableRow key={`${r.personId}-${r.entryUtc}`}>
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="flex size-6 shrink-0 items-center justify-center rounded-full text-[9.5px] font-semibold"
                            style={{ background: `oklch(0.72 0.12 ${hue} / 0.16)`, color: `oklch(0.82 0.12 ${hue})` }}
                          >
                            {initials(r.personName ?? "?")}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-medium">{r.personName ?? "Unknown"}</div>
                            <div className="font-mono text-[10px] text-muted-foreground">{r.personId}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {gender ? <Badge variant={gender === "Male" ? "info" : "pink"}>{gender}</Badge> : <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{r.zoneName ?? r.zoneId ?? "—"}</TableCell>
                      <TableCell className="font-mono text-xs tabular">{fmtTime(r.entryUtc, tz, { hour: "2-digit", minute: "2-digit", hour12: true })}</TableCell>
                      <TableCell className="font-mono text-xs tabular">
                        {r.exitUtc ? (
                          fmtTime(r.exitUtc, tz, { hour: "2-digit", minute: "2-digit", hour12: true })
                        ) : (
                          <Badge variant="success">
                            <span className="size-1 rounded-full bg-success" /> Inside
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="pr-4 text-right font-mono text-xs tabular">{dwell ?? <span className="text-muted-foreground">--</span>}</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-3 py-2">
          <div className="flex items-center gap-2 text-2xs text-muted-foreground">
            Rows
            <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
              <SelectTrigger className="h-6 w-16 text-2xs" aria-label="Rows per page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((s) => (
                  <SelectItem key={s} value={String(s)}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {total > 0 && (
              <span className="font-mono tabular">
                {from}–{to} of {total.toLocaleString()}
              </span>
            )}
          </div>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} disabled={q.isFetching && q.isPlaceholderData} />
        </div>
      </Card>
    </div>
  );
}
