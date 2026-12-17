import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex size-6 items-center justify-center rounded-md bg-gradient-to-br from-white to-white/70 text-background shadow-[0_0_0_1px_rgba(255,255,255,.1)]", className)}>
      <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
        <circle cx="8" cy="8" r="2.2" />
        <circle cx="16" cy="8" r="2.2" />
        <path d="M4 18c.6-2.6 2.2-4 4-4s3.4 1.4 4 4M12 18c.6-2.6 2.2-4 4-4s3.4 1.4 4 4" />
      </svg>
    </div>
  );
}
