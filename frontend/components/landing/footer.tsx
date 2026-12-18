import Link from "next/link";
import { Logo } from "@/components/logo";

const ANCHOR_LINKS = [
  { label: "Preview", href: "#example" },
  { label: "Pipeline", href: "#how-it-works" },
  { label: "Capabilities", href: "#features" },
];

const APP_LINKS = [
  { label: "Sign in", href: "/sign-in" },
  { label: "Sign up", href: "/sign-up" },
  { label: "Dashboard", href: "/dashboard" },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="w-full px-5 py-10 sm:px-8 lg:px-12 xl:px-16">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <Link
              href="/"
              aria-label="Aptiv home"
              className="inline-flex rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Logo size="sm" />
            </Link>
            <p className="mt-2 text-[13px] text-muted-foreground">
              Multi-agent CV screening with verifiable evidence.
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-foreground-secondary"
          >
            {ANCHOR_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="link-underline rounded-sm transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                {l.label}
              </a>
            ))}
            {APP_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="link-underline rounded-sm transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} Aptiv</p>
          <p>Local-first screening · PDFs parsed in memory</p>
        </div>
      </div>
    </footer>
  );
}
