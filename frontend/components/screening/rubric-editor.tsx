"use client";

import { Plus, Trash2 } from "lucide-react";
import type { Rubric, RubricCriterion } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAX_CRITERIA = 8;
const MIN_CRITERIA = 3;

/** Edit the JD Analyst's rubric before screening: rename, re-weight, toggle must/nice, add, remove. */
export function RubricEditor({ rubric, onChange }: { rubric: Rubric; onChange: (r: Rubric) => void }) {
  const set = (i: number, patch: Partial<RubricCriterion>) =>
    onChange({ ...rubric, criteria: rubric.criteria.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  const remove = (i: number) => onChange({ ...rubric, criteria: rubric.criteria.filter((_, j) => j !== i) });

  const add = () =>
    onChange({
      ...rubric,
      criteria: [...rubric.criteria, { name: "", description: "", kind: "nice", weight: 2 }],
    });

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <div>
          <label htmlFor="role-title" className="text-xs font-medium text-muted-foreground">Role title</label>
          <input
            id="role-title"
            value={rubric.role_title}
            onChange={(e) => onChange({ ...rubric, role_title: e.target.value })}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none transition-colors duration-150 focus:border-border-strong focus:ring-2 focus:ring-foreground/15"
          />
        </div>
        <div>
          <label htmlFor="min-years" className="text-xs font-medium text-muted-foreground">Min. years</label>
          <input
            id="min-years"
            type="number"
            min={0}
            max={40}
            value={rubric.min_years_experience}
            onChange={(e) => onChange({ ...rubric, min_years_experience: Math.max(0, Number(e.target.value) || 0) })}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm tabular-nums text-foreground outline-none transition-colors duration-150 focus:border-border-strong focus:ring-2 focus:ring-foreground/15 sm:w-24"
          />
        </div>
      </div>

      <ul className="space-y-2">
        {rubric.criteria.map((c, i) => (
          <li key={i} className="rounded-lg border border-border bg-surface-muted/40 p-3">
            <div className="flex items-center gap-2">
              <input
                aria-label={`Criterion ${i + 1} name`}
                value={c.name}
                placeholder="Criterion, e.g. 3+ years of React"
                onChange={(e) => set(i, { name: e.target.value })}
                className={cn(
                  "min-w-0 flex-1 rounded-md border bg-surface px-2.5 py-1.5 text-sm font-medium text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-border-strong focus:ring-2 focus:ring-foreground/15",
                  c.name.trim() ? "border-border" : "border-danger/50"
                )}
              />
              <button
                type="button"
                onClick={() => remove(i)}
                disabled={rubric.criteria.length <= MIN_CRITERIA}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-danger/10 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 disabled:pointer-events-none disabled:opacity-40"
                aria-label={`Remove ${c.name || "criterion"}`}
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="inline-flex rounded-md border border-border bg-surface p-0.5" role="radiogroup" aria-label="Requirement type">
                {(["must", "nice"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={c.kind === k}
                    onClick={() => set(i, { kind: k })}
                    className={cn(
                      "rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30",
                      c.kind === k
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {k === "must" ? "Must-have" : "Nice-to-have"}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                Weight
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={c.weight}
                  onChange={(e) => set(i, { weight: Number(e.target.value) })}
                  className="w-24 cursor-pointer accent-foreground"
                  aria-label={`Weight for ${c.name || "criterion"}`}
                />
                <span className="w-4 text-right font-mono text-xs font-medium tabular-nums text-foreground">
                  {c.weight}
                </span>
              </label>
            </div>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={add}
        disabled={rubric.criteria.length >= MAX_CRITERIA}
        className="inline-flex items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-1.5 text-[13px] font-medium text-foreground-secondary transition-colors duration-150 hover:border-border hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 disabled:pointer-events-none disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden /> Add criterion
      </button>
      <p className="text-xs text-muted-foreground tabular-nums">
        {MIN_CRITERIA}–{MAX_CRITERIA} criteria. Must-haves cap the overall score at 5.9 if a candidate misses one.
      </p>
    </div>
  );
}

export function rubricIsValid(r: Rubric | null): boolean {
  return !!r && r.role_title.trim() !== "" && r.criteria.length >= MIN_CRITERIA &&
    r.criteria.length <= MAX_CRITERIA && r.criteria.every((c) => c.name.trim() !== "");
}

/** Fill empty descriptions so the backend schema is satisfied. */
export function cleanRubric(r: Rubric): Rubric {
  return {
    ...r,
    role_title: r.role_title.trim(),
    criteria: r.criteria.map((c) => ({ ...c, name: c.name.trim(), description: c.description.trim() || c.name.trim() })),
  };
}
