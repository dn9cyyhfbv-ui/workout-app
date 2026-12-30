"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Dumbbell, History, Layers, Settings, Timer } from "lucide-react";
import { cn } from "cn";
import { useTraining } from "./training-provider";

const NAV = [
  { href: "/", label: "Today", icon: Timer },
  { href: "/block", label: "Block", icon: Layers },
  { href: "/programs", label: "Programs", icon: Dumbbell },
  { href: "/history", label: "Log", icon: History },
  { href: "/lifts", label: "Lifts", icon: Activity },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { snapshot } = useTraining();
  const inWorkout = pathname.startsWith("/workout");

  return (
    <div className="flex min-h-full flex-1 flex-col md:flex-row">
      <aside className="hidden w-60 shrink-0 border-r border-white/10 bg-black/20 p-5 md:flex md:flex-col">
        <Link href="/" className="mb-8">
          <p className="font-heading text-3xl leading-none">Meso</p>
          <p className="mt-1 text-xs tracking-[0.18em] text-primary uppercase">Train the block</p>
        </Link>
        <nav className="flex flex-col gap-1">
          {NAV.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm",
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
                )}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-xl bg-white/5 p-3 text-xs text-muted-foreground">
          {snapshot?.meso ? (
            <>
              <p className="text-foreground">{snapshot.meso.name}</p>
              <p>
                Week {snapshot.meso.currentWeek} of {snapshot.meso.weeks}
              </p>
            </>
          ) : (
            <p>No block running. Pick a program and start a mesocycle.</p>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-white/10 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] md:hidden">
          <div>
            <p className="font-heading text-2xl leading-none">Meso</p>
            <p className="text-[11px] tracking-[0.16em] text-primary uppercase">Train the block</p>
          </div>
          {snapshot?.activeSession ? (
            <Link href="/workout" className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
              Resume
            </Link>
          ) : null}
        </header>
        <main className={cn("mx-auto w-full max-w-5xl flex-1 px-4 py-5", inWorkout ? "pb-[calc(7rem+env(safe-area-inset-bottom))]" : "pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-8")}>
          {children}
        </main>
        {!inWorkout ? (
          <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t border-white/10 bg-[#161410]/95 px-1 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
            {NAV.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg py-1 text-[11px]",
                    active ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}
      </div>
    </div>
  );
}
