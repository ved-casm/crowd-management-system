"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, LogOut, MapPin, ArrowDownRight, ArrowUpRight, LayoutDashboard, Users } from "lucide-react";
import { useWorkspace } from "@/components/providers/workspace-provider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { logout } from "@/lib/api";
import { relTime } from "@/lib/time";
import { cn } from "@/lib/utils";

export function Topbar() {
  const { sites, site, setSiteId, sitesLoading, conn, session } = useWorkspace();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") return;
      if (e.shiftKey && e.key.toLowerCase() === "q") logout();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center gap-2 border-b border-border bg-background/80 px-3 sm:gap-3 sm:px-5 backdrop-blur-md lg:px-7">
      <div className="flex items-center gap-2 text-[12.5px]">
        <MobileNav />
        {sitesLoading ? (
          <Skeleton className="h-7 w-40" />
        ) : (
          <Select value={site?.siteId} onValueChange={setSiteId}>
            <SelectTrigger className="min-w-0 max-w-44 sm:min-w-40 sm:max-w-none" aria-label="Select site">
              <MapPin className="size-3 text-muted-foreground" />
              <SelectValue placeholder="Select site" />
            </SelectTrigger>
            <SelectContent align="start">
              {sites.map((s) => (
                <SelectItem key={s.siteId} value={s.siteId}>
                  {s.name}
                  {s.city ? <span className="ml-1.5 text-muted-foreground">· {s.city}</span> : null}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex h-7 items-center gap-1.5 rounded-md border border-border px-2 text-2xs text-muted-foreground">
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  conn === "live" ? "bg-success animate-pulse-dot" : conn === "connecting" ? "bg-warning" : "bg-muted-foreground/50"
                )}
              />
              {conn === "live" ? "Live" : conn === "connecting" ? "Connecting" : "Offline"}
            </div>
          </TooltipTrigger>
          <TooltipContent>{conn === "live" ? "Receiving real-time updates" : "Real-time updates unavailable — data refreshes periodically"}</TooltipContent>
        </Tooltip>

        <AlertsBell />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="ml-1 flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-info/80 to-chart-2/80 text-2xs font-semibold text-white uppercase ring-1 ring-border outline-none">
              {(session?.user.name ?? "U").slice(0, 1)}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>
              <div className="text-[12.5px] font-medium text-foreground">{session?.user.name ?? "User"}</div>
              <div className="truncate">{session?.user.email}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={logout}>
              <LogOut /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

const SEV: Record<string, "destructive" | "warning" | "outline"> = { high: "destructive", medium: "warning", low: "outline" };

function AlertsBell() {
  const { alerts, unread, markRead } = useWorkspace();
  return (
    <Popover onOpenChange={(o) => o && markRead()}>
      <PopoverTrigger asChild>
        <button aria-label="Alerts" className="relative flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
          <Bell className="size-3.5" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-destructive px-1 font-mono text-[9px] font-medium text-white tabular">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[340px] p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <span className="text-[12.5px] font-medium">Alerts</span>
          <span className="text-2xs text-muted-foreground">{alerts.length} recent</span>
        </div>
        <div className="max-h-[360px] overflow-y-auto">
          {alerts.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-muted-foreground">No alerts yet. Entry and exit activity will appear here live.</div>
          ) : (
            alerts.map((a) => (
              <div key={a.id} className="flex items-start gap-2.5 border-b border-border px-3 py-2 last:border-0">
                <div className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md", a.action === "exit" ? "bg-chart-2/10 text-chart-2" : "bg-success/10 text-success")}>
                  {a.action === "exit" ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="font-medium capitalize">{a.action}</span>
                    <span className="truncate text-muted-foreground">· {a.zoneName ?? "Unknown zone"}</span>
                  </div>
                  {a.personName && <div className="truncate text-2xs text-muted-foreground">{a.personName}</div>}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge variant={SEV[a.severity] ?? "outline"} className="capitalize">{a.severity}</Badge>
                  <span className="text-[10px] text-muted-foreground/70">{relTime(a.receivedAt)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function MobileNav() {
  const pathname = usePathname();
  const items = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/entries", label: "Entries", icon: Users },
  ];
  return (
    <nav className="flex items-center gap-0.5 md:hidden" aria-label="Main">
      {items.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-label={label}
          className={cn(
            "flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground",
            pathname.startsWith(href) && "bg-accent text-foreground"
          )}
        >
          <Icon className="size-3.5" />
        </Link>
      ))}
    </nav>
  );
}
