"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

const MOBILE_NAV = [
  { href: "/dashboard", label: "Overview", exact: true },
  { href: "/dashboard/new", label: "New", exact: false },
];

export function Topbar() {
  const pathname = usePathname();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3 lg:hidden">
        <Link
          href="/dashboard"
          aria-label="Aptiv dashboard"
          className="shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
        >
          <Logo size="sm" />
        </Link>
        <span className="h-4 w-px bg-border" aria-hidden />
        <nav className="flex items-center gap-1" aria-label="Dashboard">
          {MOBILE_NAV.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-8 items-center rounded-lg border px-2.5 text-[13px] font-medium transition-colors duration-150",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30",
                  active
                    ? "border-border bg-surface-muted text-foreground"
                    : "border-transparent text-foreground-secondary hover:bg-surface-muted/70 hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="hidden flex-1 items-center text-[13px] text-muted-foreground lg:flex">
        <span>Aptiv</span>
        <span className="mx-2 text-border-strong" aria-hidden>/</span>
        <span className="font-medium text-foreground">
          {pathname === "/dashboard"
            ? "Screenings"
            : pathname.startsWith("/dashboard/new")
              ? "New screening"
              : "Screening results"}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        <ThemeToggle />
        <UserButton
          appearance={{
            variables: {
              colorBackground: isDark ? "#111111" : "#FFFFFF",
              colorForeground: isDark ? "#FAFAFA" : "#0A0A0A",
              colorMuted: isDark ? "#171717" : "#F2F2F3",
              colorMutedForeground: isDark ? "#8C8C93" : "#63636B",
              colorBorder: isDark ? "rgba(255,255,255,0.08)" : "rgba(10,10,10,0.08)",
              colorNeutral: isDark ? "#FAFAFA" : "#0A0A0A",
              colorPrimary: isDark ? "#FAFAFA" : "#0A0A0A",
              colorPrimaryForeground: isDark ? "#0A0A0A" : "#FAFAFA",
              colorDanger: isDark ? "#F08A86" : "#B91C1C",
              borderRadius: "0.5rem",
              fontWeight: { normal: 400, medium: 500, semibold: 600, bold: 600 },
            },
            elements: {
              avatarBox: "h-8 w-8 rounded-full border border-border",
              userButtonTrigger:
                "rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              userButtonPopoverCard:
                "rounded-xl border border-border bg-surface shadow-soft dark:shadow-none",
              userButtonPopoverFooter: "bg-surface border-t border-border",
            },
          }}
        />
      </div>
    </header>
  );
}
