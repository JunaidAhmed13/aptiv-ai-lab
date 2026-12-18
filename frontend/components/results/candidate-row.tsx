"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ChevronRight, RotateCcw, ShieldCheck } from "lucide-react";
import type { Candidate } from "@/lib/types";
import { normalizeScore, isQualified } from "@/lib/score";
import { ScoreBadge } from "./score-badge";
import { Badge } from "@/components/ui/badge";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function CandidateRow({
  candidate,
  rank,
  onClick,
  index,
}: {
  candidate: Partial<Candidate>;
  rank: number;
  onClick: () => void;
  index: number;
}) {
  const reduced = useReducedMotion();
  const score = normalizeScore(candidate.overall_fit_score);
  const qualified = isQualified(score);
  const name = candidate.full_name?.trim() || "Unnamed candidate";
  const initials =
    name === "Unnamed candidate"
      ? "?"
      : name
          .split(" ")
          .filter(Boolean)
          .slice(0, 2)
          .map((n) => n[0]?.toUpperCase())
          .join("");

  const barScale = score === null ? 0 : Math.max(0.04, Math.min(1, score / 10));
  const staggerDelay = reduced ? 0 : Math.min(index * 0.035, 0.24);

  return (
    <motion.button
      type="button"
      data-candidate-row
      initial={reduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: staggerDelay, duration: reduced ? 0 : 0.24, ease: EASE_OUT }}
      onClick={onClick}
      className="group flex w-full items-center gap-4 px-4 py-3 text-left transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground/25"
    >
      <span className="w-6 shrink-0 text-center font-mono text-xs font-medium tabular-nums text-muted-foreground sm:w-10">
        {rank}
      </span>

      <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-full border border-border bg-surface-muted text-xs font-medium text-foreground-secondary sm:grid">
        {initials}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 sm:gap-2">
          <span className="truncate text-sm font-medium text-foreground">{name}</span>
          {qualified && (
            <Badge variant="success" className="hidden shrink-0 px-1.5 py-0 text-[11px] leading-[18px] sm:inline-flex">
              Qualified
            </Badge>
          )}
          {(candidate.verification?.revisions ?? 0) > 0 ? (
            <RotateCcw
              className="h-3.5 w-3.5 shrink-0 text-warning"
              aria-label="Revised after Verifier feedback"
            />
          ) : candidate.verification?.first_pass ? (
            <ShieldCheck
              className="h-3.5 w-3.5 shrink-0 text-success"
              aria-label="Passed verification"
            />
          ) : null}
        </span>
        <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground sm:truncate">
          {qualified && <span className="text-success sm:hidden">Qualified · </span>}
          {candidate.recommendation || candidate.position?.trim() || "Position not specified"}
        </span>
      </span>

      {/* Slim score bar (desktop) animated strictly via scaleX */}
      <span className="hidden h-1 w-32 shrink-0 overflow-hidden rounded-full bg-surface-elevated md:block">
        <motion.span
          className={
            qualified
              ? "ai-bar-gradient block h-full w-full origin-left rounded-full"
              : "block h-full w-full origin-left rounded-full bg-foreground/45"
          }
          initial={reduced ? { scaleX: barScale } : { scaleX: 0 }}
          animate={{ scaleX: barScale }}
          transition={{
            delay: reduced ? 0 : staggerDelay + 0.08,
            duration: reduced ? 0 : 0.45,
            ease: EASE_OUT,
          }}
        />
      </span>

      <span className="flex w-12 shrink-0 justify-end">
        <ScoreBadge score={candidate.overall_fit_score} size="sm" />
      </span>

      <ChevronRight
        className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
        aria-hidden
      />
    </motion.button>
  );
}
