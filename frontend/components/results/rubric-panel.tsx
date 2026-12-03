import { ClipboardList } from "lucide-react";
import type { Rubric } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

/** The rubric the agents scored against (built by the JD Analyst or edited by the recruiter). */
export function RubricPanel({ rubric }: { rubric: Rubric }) {
  const total = rubric.criteria.reduce((s, c) => s + c.weight, 0) || 1;
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <ClipboardList className="h-4 w-4 text-accent" aria-hidden />
          Scoring rubric
        </h2>
        <p className="text-xs text-muted-foreground">
          {rubric.role_title} ({rubric.seniority}
          {rubric.min_years_experience > 0 && `, ${rubric.min_years_experience}+ yrs`})
        </p>
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {rubric.criteria.map((c) => (
          <li key={c.name} className="rounded-2xl border border-border bg-surface-muted/60 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <Badge variant={c.kind === "must" ? "brand" : "neutral"}>{c.kind === "must" ? "Must" : "Nice"}</Badge>
              <span className="text-xs tabular-nums text-muted-foreground">
                {Math.round((c.weight / total) * 100)}% weight
              </span>
            </div>
            <p className="mt-1.5 text-sm font-medium leading-snug text-foreground">{c.name}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">
        Overall score = weighted average of criterion scores. Missing any must-have (below 4/10) caps the
        overall at 5.9.
      </p>
    </Card>
  );
}
