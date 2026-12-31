"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Mic } from "lucide-react";
import { cn } from "cn";

const NAV = [
  { href: "/", label: "Board", icon: CalendarDays },
  { href: "/session", label: "Session", icon: Mic },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0c0d10]/85 px-4 pb-3 pt-[max(0.85rem,env(safe-area-inset-top))] backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
          <Link href="/">
            <p className="font-heading text-3xl leading-none tracking-tight">Meso</p>
            <p className="mt-1 whitespace-nowrap text-[10px] tracking-[0.14em] text-amber-300 uppercase sm:text-[11px] sm:tracking-[0.2em]">Lift more than last time</p>
          </Link>
          <nav className="flex gap-1 rounded-full bg-white/5 p-1">
            {NAV.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-3 py-1.5 text-sm",
                    active ? "bg-amber-300 text-black" : "text-zinc-300",
                  )}
                >
                  <Icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</main>
    </div>
  );
}
