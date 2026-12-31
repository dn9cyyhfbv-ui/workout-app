"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Dumbbell } from "lucide-react";
import { cn } from "cn";

const NAV = [
  { href: "/", label: "Board", icon: CalendarDays },
  { href: "/session", label: "Session", icon: Dumbbell },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-border bg-black/90 px-4 pb-3 pt-[max(0.85rem,env(safe-area-inset-top))] backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 text-2xl font-bold tracking-tighter">
            <span className="brand" aria-hidden="true"><i/><i/><i/></span>Outwork
          </Link>
          <nav className="flex gap-1 rounded-full bg-neutral-900 p-1">
            {NAV.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-3 py-1.5 text-sm",
                    active ? "bg-black shadow-sm text-primary" : "text-muted-foreground",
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
