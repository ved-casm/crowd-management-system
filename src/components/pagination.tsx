"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function pages(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) out.push("…");
  for (let i = start; i <= end; i++) out.push(i);
  if (end < total - 1) out.push("…");
  out.push(total);
  return out;
}

export function Pagination({ page, totalPages, onChange, disabled }: { page: number; totalPages: number; onChange: (p: number) => void; disabled?: boolean }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center gap-0.5">
      <Button variant="ghost" size="icon-sm" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
        <ChevronLeft />
      </Button>
      {pages(page, totalPages).map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="w-7 text-center text-xs text-muted-foreground">…</span>
        ) : (
          <button
            key={p}
            disabled={disabled}
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              "h-7 min-w-7 rounded-md px-1.5 font-mono text-xs tabular text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50",
              p === page && "bg-accent text-foreground ring-1 ring-border"
            )}
          >
            {p}
          </button>
        )
      )}
      <Button variant="ghost" size="icon-sm" disabled={disabled || page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Next page">
        <ChevronRight />
      </Button>
    </nav>
  );
}
