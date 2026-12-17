"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogOut, PanelLeft, Users } from "lucide-react";
import { Logo } from "./logo";
import { Kbd } from "@/components/ui/kbd";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { logout } from "@/lib/api";
import { usePersistentString } from "@/hooks/use-persistent";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, key: "1" },
  { href: "/entries", label: "Crowd Entries", icon: Users, key: "2" },
];

export function Sidebar() {
  const pathname = usePathname();
  const [flag, setFlag] = usePersistentString<"0" | "1">("cms.sidebar", "0", (v): v is "0" | "1" => v === "0" || v === "1");
  const collapsed = flag === "1";
  const toggle = () => setFlag(collapsed ? "0" : "1");

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-sidebar transition-[width] duration-200 md:flex",
        collapsed ? "w-[52px]" : "w-[216px]"
      )}
    >
      <div className={cn("flex h-12 items-center gap-2 border-b border-border px-3", collapsed && "justify-center px-0")}>
        {!collapsed && (
          <>
            <Logo />
            <span className="truncate text-[13px] font-semibold tracking-tight">Crowd Solutions</span>
          </>
        )}
        <button
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={cn("flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground", !collapsed && "ml-auto")}
        >
          <PanelLeft className="size-3.5" />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 p-2">
        {!collapsed && <div className="px-2 pt-1 pb-1.5 text-2xs font-medium uppercase tracking-wider text-muted-foreground/70">Analytics</div>}
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          const link = (
            <Link
              key={href}
              href={href}
              className={cn(
                "group relative flex h-7 items-center gap-2 rounded-md px-2 text-[12.5px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                active && "bg-accent text-foreground",
                collapsed && "justify-center px-0"
              )}
            >
              {active && <span className="absolute -left-2 h-4 w-0.5 rounded-r bg-foreground" />}
              <Icon className="size-3.5 shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </Link>
          );
          return collapsed ? (
            <Tooltip key={href}>
              <TooltipTrigger asChild>{link}</TooltipTrigger>
              <TooltipContent side="right">{label}</TooltipContent>
            </Tooltip>
          ) : (
            link
          );
        })}
      </nav>

      <div className="border-t border-border p-2">
        <button
          onClick={logout}
          className={cn(
            "flex h-7 w-full items-center gap-2 rounded-md px-2 text-[12.5px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
            collapsed && "justify-center px-0"
          )}
        >
          <LogOut className="size-3.5" />
          {!collapsed && (
            <>
              Logout
              <Kbd className="ml-auto">⇧Q</Kbd>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
