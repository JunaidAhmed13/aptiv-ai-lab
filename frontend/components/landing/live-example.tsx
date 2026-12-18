"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import {
  LiveExamplePanel,
  SAMPLE_CANDIDATES,
  SAMPLE_ROLE,
  SAMPLE_TOTAL_WEIGHT,
} from "@/components/results/live-example-panel";
import { cn } from "@/lib/utils";

/**
 * Interactive product preview of Aptiv's ranked shortlist and selected
 * candidate scorecard. Clicking or arrowing through rows updates the detail panel.
 * All data is fictional and labeled accordingly.
 */
export function LiveExample() {
  const [selectedId, setSelectedId] = useState(SAMPLE_CANDIDATES[0].id);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReducedMotion();

  const selected =
    SAMPLE_CANDIDATES.find((c) => c.id === selectedId) ?? SAMPLE_CANDIDATES[0];

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowDown") {
      nextIdx = (idx + 1) % SAMPLE_CANDIDATES.length;
    } else if (e.key === "ArrowUp") {
      nextIdx = (idx - 1 + SAMPLE_CANDIDATES.length) % SAMPLE_CANDIDATES.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = SAMPLE_CANDIDATES.length - 1;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      setSelectedId(SAMPLE_CANDIDATES[nextIdx].id);
      optionRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section id="example" className="relative pt-2 pb-20 sm:pb-24">
      <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
        <motion.div
          initial={reduce ? false : { opacity: 0.99, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="edge-hairline overflow-hidden rounded-2xl border border-border bg-surface shadow-soft dark:shadow-none"
        >
          {/* Quiet showcase chrome header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-muted/40 px-4 py-2.5 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="truncate text-[13px] font-medium text-foreground">
                {SAMPLE_ROLE}
              </span>
              <span className="hidden text-muted-foreground sm:inline" aria-hidden>
                ·
              </span>
              <span className="hidden font-mono text-xs tabular-nums text-muted-foreground sm:inline">
                {SAMPLE_CANDIDATES.length} ranked · weight {SAMPLE_TOTAL_WEIGHT}
              </span>
            </div>
            <span className="inline-flex items-center rounded-md border border-border bg-surface px-2 py-0.5 text-xs font-medium text-muted-foreground">
              Sample output · fictional data
            </span>
          </div>

          {/* Interactive split view */}
          <div className="grid lg:grid-cols-12">
            {/* Ranked shortlist */}
            <div className="flex flex-col border-b border-border lg:col-span-5 lg:border-b-0 lg:border-r">
              <div className="flex items-center justify-between border-b border-border px-4 py-2.5 text-xs font-medium text-muted-foreground sm:px-5">
                <div className="flex items-center gap-3">
                  <span className="w-5 font-mono">#</span>
                  <span>Candidate</span>
                </div>
                <span>Score</span>
              </div>

              <div
                role="listbox"
                aria-label="Sample ranked candidates"
                className="divide-y divide-border"
              >
                {SAMPLE_CANDIDATES.map((c, idx) => {
                  const isSelected = c.id === selected.id;
                  const highFit = c.score >= 8;

                  return (
                    <button
                      key={c.id}
                      ref={(el) => {
                        optionRefs.current[idx] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => setSelectedId(c.id)}
                      onKeyDown={(e) => handleKeyDown(e, idx)}
                      className={cn(
                        "relative flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors duration-150 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground/30 sm:px-5",
                        isSelected
                          ? "bg-surface-muted"
                          : "bg-surface hover:bg-surface-muted/60"
                      )}
                    >
                      {isSelected && (
                        <span
                          aria-hidden
                          className="absolute inset-y-2.5 left-0 w-0.5 rounded-r bg-foreground"
                        />
                      )}

                      <span className="w-5 shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                        0{c.rank}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {c.name}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {c.statusLabel}
                        </p>
                      </div>

                      <div className="hidden h-1 w-16 shrink-0 overflow-hidden rounded-full bg-surface-elevated sm:block lg:hidden xl:block">
                        <div
                          className={cn(
                            "h-full origin-left rounded-full",
                            highFit ? "ai-bar-gradient" : "bg-foreground/65"
                          )}
                          style={{
                            transform: `scaleX(${Math.max(0, Math.min(1, c.score / 10))})`,
                          }}
                        />
                      </div>

                      <span
                        className={cn(
                          "min-w-[44px] shrink-0 rounded-md border px-2 py-0.5 text-center font-mono text-[13px] font-medium tabular-nums text-foreground",
                          highFit
                            ? "border-ai-from/45 bg-surface-elevated ai-score-glow"
                            : "border-border bg-surface-muted/50"
                        )}
                      >
                        {c.score.toFixed(1)}
                      </span>

                      <ChevronRight
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 transition-colors duration-150",
                          isSelected
                            ? "text-foreground"
                            : "text-muted-foreground/50"
                        )}
                        strokeWidth={1.5}
                        aria-hidden
                      />
                    </button>
                  );
                })}
              </div>

              <div className="mt-auto border-t border-border px-4 py-3 text-xs leading-[1.45] text-muted-foreground sm:px-5">
                Select any row to inspect weighted scores, verbatim quotes, and
                deterministic rule checks.
              </div>
            </div>

            {/* Selected candidate scorecard */}
            <div className="lg:col-span-7">
              <LiveExamplePanel candidate={selected} />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
