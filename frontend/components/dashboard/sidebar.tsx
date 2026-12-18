"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, FilePlus2, LayoutGrid } from "lucide-react";
import { Logo } from "@/components/logo";
import { EngineStatus } from "./engine-status";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/dashboard/new", label: "New screening", icon: FilePlus2, exact: false },
];

export function Sidebar() {
  const pathname = usePathname();

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <aside className="hidden w-60 shrink-0 border-r border-border bg-surface lg:block">
      <div className="sticky top-0 flex h-dvh flex-col">
      <div className="flex h-14 items-center border-b border-border px-5">
        <Link
          href="/"
          aria-label="Aptiv home"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <Logo size="md" />
        </Link>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Dashboard">
        {NAV.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-9 items-center gap-2.5 rounded-lg border px-3 text-[13px] font-medium transition-colors duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
                active
                  ? "border-border bg-surface-muted text-foreground"
                  : "border-transparent text-foreground-secondary hover:bg-surface-muted/70 hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-border p-3">
        <Link
          href="/"
          className="flex h-8 items-center gap-2 rounded-lg px-2.5 text-[13px] text-muted-foreground transition-colors duration-150 hover:bg-surface-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
          Back to site
        </Link>
        <EngineStatus />
      </div>
      </div>
    </aside>
  );
}
