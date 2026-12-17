import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function KpiCard({
  label,
  icon,
  value,
  change,
  compareLabel,
  loading,
  error,
  live,
  footnote,
}: {
  label: string;
  icon: React.ReactNode;
  value: React.ReactNode;
  change: number | null;
  compareLabel: string;
  loading?: boolean;
  error?: boolean;
  live?: boolean;
  footnote?: React.ReactNode;
}) {
  const up = change !== null && change > 0.05;
  const down = change !== null && change < -0.05;
  return (
    <Card className="relative overflow-hidden p-4">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5">
        {icon}
        {label}
        {live && (
          <span className="ml-auto flex items-center gap-1 rounded-[4px] bg-destructive/15 px-1.5 py-px text-[9.5px] font-semibold tracking-wider text-destructive uppercase">
            <span className="size-1 rounded-full bg-destructive" /> Live
          </span>
        )}
      </div>
      {loading ? (
        <>
          <Skeleton className="mt-3 h-7 w-24" />
          <Skeleton className="mt-2.5 h-3.5 w-36" />
        </>
      ) : error ? (
        <div className="mt-3 text-xs text-destructive">Unavailable</div>
      ) : (
        <>
          <div className="mt-2.5 font-mono text-[26px] leading-none font-medium tracking-tight tabular animate-fade-in">{value}</div>
          <div className="mt-2.5 flex items-center gap-1.5 text-2xs text-muted-foreground">
            {change === null ? (
              <span className="text-muted-foreground/70">No comparison data</span>
            ) : (
              <>
                <span
                  className={cn(
                    "inline-flex items-center gap-0.5 rounded-[4px] px-1 py-px font-medium",
                    up && "bg-success/10 text-success",
                    down && "bg-destructive/10 text-destructive",
                    !up && !down && "bg-white/5 text-muted-foreground"
                  )}
                >
                  {up ? <ArrowUpRight className="size-3" /> : down ? <ArrowDownRight className="size-3" /> : <Minus className="size-3" />}
                  {Math.abs(change).toFixed(1)}%
                </span>
                {up || down ? `${up ? "more" : "less"} ${compareLabel.replace(/^vs /, "than ")}` : `no change ${compareLabel}`}
              </>
            )}
          </div>
          {footnote && <div className="mt-1 text-[10.5px] text-muted-foreground/60">{footnote}</div>}
        </>
      )}
    </Card>
  );
}
