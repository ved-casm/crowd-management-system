import { cn } from "@/lib/utils";

function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn(
        "pointer-events-none inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[4px] border border-border bg-white/[0.04] px-1 font-mono text-[10px] text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

export { Kbd };
