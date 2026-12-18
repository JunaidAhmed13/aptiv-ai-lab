import { ClipboardList } from "lucide-react";
import type { Rubric } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** The rubric the agents scored against (built by the JD Analyst or edited by the recruiter). */
export function RubricPanel({ rubric }: { rubric: Rubric }) {
  const total = rubric.criteria.reduce((s, c) => s + c.weight, 0) || 1;

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
          <ClipboardList className="h-4 w-4 text-muted-foreground" aria-hidden />
          Scoring rubric
        </h2>
        <p className="text-xs text-muted-foreground">
          <span className="text-foreground-secondary">{rubric.role_title}</span>
          <span className="mx-1.5 text-border-strong">·</span>
          <span>{rubric.seniority}</span>
          {rubric.min_years_experience > 0 && (
            <>
              <span className="mx-1.5 text-border-strong">·</span>
              <span className="font-mono tabular-nums">{rubric.min_years_experience}+ yrs</span>
            </>
          )}
        </p>
      </div>

      <ul
        className={cn(
          "mt-4 grid gap-2.5 sm:grid-cols-2",
          rubric.criteria.length === 3 || rubric.criteria.length === 5 || rubric.criteria.length === 6
            ? "lg:grid-cols-3"
            : "lg:grid-cols-4"
        )}
      >
        {rubric.criteria.map((c) => {
          const isMust = c.kind === "must";
          return (
            <li
              key={c.name}
              className="rounded-lg border border-border bg-surface-muted/50 px-3.5 py-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-none",
                    isMust
                      ? "border-border-strong bg-surface-elevated text-foreground"
                      : "border-border bg-surface-muted text-muted-foreground"
                  )}
                >
                  {isMust ? "Must" : "Nice"}
                </span>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {Math.round((c.weight / total) * 100)}%
                </span>
              </div>
              <p className="mt-2 text-sm font-medium leading-snug text-foreground">{c.name}</p>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-xs text-muted-foreground">
        Overall score is the weighted average of criterion scores. Any must-have below{" "}
        <span className="font-mono tabular-nums text-foreground-secondary">4/10</span> caps the
        overall score at{" "}
        <span className="font-mono tabular-nums text-foreground-secondary">5.9</span>.
      </p>
    </Card>
  );
}
