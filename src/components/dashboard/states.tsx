import { AlertTriangle, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmptyState({ title = "No data for this period", hint }: { title?: string; hint?: string }) {
  return (
    <div className="flex h-full min-h-40 flex-col items-center justify-center gap-1.5 text-center">
      <BarChart3 className="size-4 text-muted-foreground/60" />
      <div className="text-xs font-medium">{title}</div>
      {hint && <div className="max-w-64 text-2xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-center">
      <AlertTriangle className="size-4 text-destructive" />
      <div className="text-xs">{message ?? "Couldn't load this data"}</div>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
