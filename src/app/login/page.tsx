import type { Metadata } from "next";
import { Suspense } from "react";
import { Activity, Clock, Users } from "lucide-react";
import { Logo } from "@/components/shell/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="relative grid min-h-full lg:grid-cols-[1fr_1.1fr]">
      {/* Left: form */}
      <section className="relative z-10 flex flex-col px-6 py-6 sm:px-10">
        <div className="flex items-center gap-2">
          <Logo />
          <span className="text-[13px] font-medium">Crowd Management</span>
        </div>

        <div className="mx-auto flex w-full max-w-[340px] flex-1 flex-col justify-center py-12 animate-fade-in">
          <h1 className="text-xl font-semibold tracking-tight">Welcome to the Crowd Management System</h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">Sign in to view live occupancy and visitor analytics.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>

        <p className="text-2xs text-muted-foreground/70">© Crowd Management System</p>
      </section>

      {/* Right: product visual */}
      <aside className="relative hidden overflow-hidden border-l border-border bg-sidebar lg:block">
        <div className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        <div className="absolute -top-40 left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-info/10 blur-[120px]" />
        <div className="relative flex h-full flex-col justify-center gap-4 px-14">
          <PreviewCard icon={<Users />} label="Live occupancy" value="1,248" delta="+8.2%" />
          <PreviewCard icon={<Activity />} label="Today's footfall" value="9,431" delta="+3.1%" className="ml-10" />
          <PreviewCard icon={<Clock />} label="Avg dwell time" value="42m" delta="-1.4%" negative />
          <p className="mt-6 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
            One place to answer <span className="text-foreground">how crowded is it right now</span>, how today compares, and who is still inside.
          </p>
        </div>
      </aside>
    </main>
  );
}

function PreviewCard({ icon, label, value, delta, negative, className = "" }: { icon: React.ReactNode; label: string; value: string; delta: string; negative?: boolean; className?: string }) {
  return (
    <div className={`w-72 rounded-lg border border-border bg-card/80 p-3.5 shadow-2xl shadow-black/40 backdrop-blur ${className}`}>
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3.5">
        {icon}
        {label}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="font-mono text-xl font-medium tabular">{value}</span>
        <span className={`text-2xs ${negative ? "text-destructive" : "text-success"}`}>{delta}</span>
      </div>
    </div>
  );
}
