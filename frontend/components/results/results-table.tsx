"use client";

import { useMemo, useRef, useState } from "react";
import type { Candidate } from "@/lib/types";
import { normalizeScore, isQualified } from "@/lib/score";
import { Card } from "@/components/ui/card";
import { FilterBar, type SortDir } from "./filter-bar";
import { CandidateRow } from "./candidate-row";
import { CandidateDetail } from "./candidate-detail";
import { NoCandidates, NoMatches } from "./empty-state";

export function ResultsTable({ candidates }: { candidates: Partial<Candidate>[] }) {
  const [query, setQuery] = useState("");
  const [qualifiedOnly, setQualifiedOnly] = useState(false);
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [selected, setSelected] = useState<Partial<Candidate> | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = candidates.filter((c) => {
      if (qualifiedOnly && !isQualified(normalizeScore(c.overall_fit_score))) return false;
      if (!q) return true;
      const haystack = `${c.full_name ?? ""} ${c.position ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });

    return [...list].sort((a, b) => {
      // Missing scores always sort to the bottom regardless of direction.
      const sa = normalizeScore(a.overall_fit_score);
      const sb = normalizeScore(b.overall_fit_score);
      if (sa === null && sb === null) return 0;
      if (sa === null) return 1;
      if (sb === null) return -1;
      return sortDir === "desc" ? sb - sa : sa - sb;
    });
  }, [candidates, query, qualifiedOnly, sortDir]);

  const resetFilters = () => {
    setQuery("");
    setQualifiedOnly(false);
  };

  const handleListKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const container = listRef.current;
    if (!container) return;
    const rows = Array.from(container.querySelectorAll<HTMLButtonElement>("[data-candidate-row]"));
    const idx = rows.indexOf(document.activeElement as HTMLButtonElement);
    if (idx === -1) return;
    e.preventDefault();
    const next = e.key === "ArrowDown" ? Math.min(idx + 1, rows.length - 1) : Math.max(idx - 1, 0);
    rows[next]?.focus();
  };

  if (candidates.length === 0) {
    return <NoCandidates />;
  }

  return (
    <div className="space-y-4">
      <FilterBar
        query={query}
        onQuery={setQuery}
        qualifiedOnly={qualifiedOnly}
        onQualifiedOnly={setQualifiedOnly}
        sortDir={sortDir}
        onSortDir={setSortDir}
        total={candidates.length}
        shown={filtered.length}
      />

      {filtered.length === 0 ? (
        <NoMatches onReset={resetFilters} />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="hidden items-center gap-4 border-b border-border bg-surface-muted/60 px-4 py-2.5 text-xs font-medium text-muted-foreground sm:flex">
            <span className="w-10 text-center">Rank</span>
            <span className="w-9" aria-hidden />
            <span className="flex-1">Candidate</span>
            <span className="hidden w-32 md:block">Fit</span>
            <span className="w-12 text-right">Score</span>
            <span className="w-4" aria-hidden />
          </div>
          <div ref={listRef} onKeyDown={handleListKeyDown} className="divide-y divide-border">
            {filtered.map((c, i) => (
              <CandidateRow
                key={`${c.full_name ?? "x"}-${c.email ?? i}-${i}`}
                candidate={c}
                rank={i + 1}
                index={i}
                onClick={() => setSelected(c)}
              />
            ))}
          </div>
        </Card>
      )}

      <CandidateDetail candidate={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
