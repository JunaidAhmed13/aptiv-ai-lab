"use client";

import { ArrowUpDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export type SortDir = "desc" | "asc";

export function FilterBar({
  query,
  onQuery,
  qualifiedOnly,
  onQualifiedOnly,
  sortDir,
  onSortDir,
  total,
  shown,
}: {
  query: string;
  onQuery: (v: string) => void;
  qualifiedOnly: boolean;
  onQualifiedOnly: (v: boolean) => void;
  sortDir: SortDir;
  onSortDir: (v: SortDir) => void;
  total: number;
  shown: number;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full max-w-xs flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Search candidates"
          aria-label="Search candidates by name or position"
          className="h-9 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm text-foreground outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground focus:border-border-strong focus-visible:ring-2 focus-visible:ring-foreground/15"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="flex items-center justify-between gap-2 sm:justify-start">
          <span className="mr-1 font-mono text-xs tabular-nums text-muted-foreground">
            {shown} of {total}
          </span>

          {/* Qualified-only toggle */}
          <button
            type="button"
            onClick={() => onQualifiedOnly(!qualifiedOnly)}
            role="switch"
            aria-checked={qualifiedOnly}
            className={cn(
              "inline-flex h-9 items-center gap-2.5 rounded-lg border px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/20",
              qualifiedOnly
                ? "border-border-strong bg-surface-elevated text-foreground"
                : "border-border bg-surface text-foreground-secondary hover:border-border-strong hover:bg-surface-muted hover:text-foreground"
            )}
          >
            <span
              className={cn(
                "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-150",
                qualifiedOnly
                  ? "bg-foreground"
                  : "bg-surface-elevated ring-1 ring-inset ring-border-strong"
              )}
              aria-hidden
            >
              <span
                className={cn(
                  "block h-4 w-4 rounded-full transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  qualifiedOnly
                    ? "translate-x-4 bg-background"
                    : "translate-x-0 bg-foreground-secondary"
                )}
              />
            </span>
            Qualified only
          </button>
        </div>

        {/* Sort toggle */}
        <button
          type="button"
          onClick={() => onSortDir(sortDir === "desc" ? "asc" : "desc")}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-foreground-secondary transition-colors duration-150 hover:border-border-strong hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/20 sm:w-auto"
          aria-label={`Sort by score ${sortDir === "desc" ? "descending" : "ascending"}`}
        >
          <ArrowUpDown className="h-3.5 w-3.5" aria-hidden />
          Score {sortDir === "desc" ? "high to low" : "low to high"}
        </button>
      </div>
    </div>
  );
}
