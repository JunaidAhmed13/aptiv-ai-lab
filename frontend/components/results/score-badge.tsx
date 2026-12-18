"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { normalizeScore } from "@/lib/score";
import { QUALIFIED_THRESHOLD } from "@/lib/types";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Compact monochrome fit-score chip with restrained AI glow for high-fit scores (>= 8.0). */
export function ScoreBadge({
  score,
  size = "md",
  className,
}: {
  score: unknown;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const n = normalizeScore(score);
  const highFit = n !== null && n >= QUALIFIED_THRESHOLD;

  const sizeCls =
    size === "lg"
      ? "h-11 min-w-[3.25rem] rounded-lg px-2.5 text-base"
      : size === "sm"
        ? "h-7 min-w-[2.5rem] rounded-md px-1.5 text-xs"
        : "h-8 min-w-[2.75rem] rounded-md px-2 text-[13px]";

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center border font-mono font-medium tabular-nums leading-none",
        highFit
          ? "ai-score-glow border-ai-from/45 bg-surface-elevated text-foreground"
          : n === null
            ? "border-border bg-surface-muted text-muted-foreground"
            : n >= 6
              ? "border-border-strong bg-surface-muted text-foreground"
              : "border-border bg-surface-muted text-foreground-secondary",
        sizeCls,
        className
      )}
      aria-label={n === null ? "No score" : `Fit score ${n.toFixed(1)} out of 10`}
    >
      {n === null ? "-" : n.toFixed(1)}
    </span>
  );
}

/** Circular SVG progress ring with animated arc and AI gradient stroke for scores >= 8.0. */
export function ScoreRing({
  score,
  size = 56,
  className,
}: {
  score: unknown;
  size?: number;
  className?: string;
}) {
  const rawId = useId();
  const gradientId = `score-ring-${rawId.replace(/:/g, "")}`;
  const reduced = useReducedMotion();

  const n = normalizeScore(score);
  const clamped = n === null ? 0 : Math.max(0, Math.min(10, n));
  const highFit = n !== null && n >= QUALIFIED_THRESHOLD;

  const strokeWidth = Math.max(2.5, Math.round(size * 0.065 * 2) / 2);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference * (1 - clamped / 10);
  const center = size / 2;
  const fontSize = Math.max(11, Math.round(size * 0.27));

  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full bg-surface",
        highFit && "ai-score-glow",
        className
      )}
      style={{ width: size, height: size }}
      role="img"
      aria-label={n === null ? "No fit score" : `Fit score ${n.toFixed(1)} out of 10`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden
      >
        {highFit && (
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--ai-from))" />
              <stop offset="100%" stopColor="rgb(var(--ai-to))" />
            </linearGradient>
          </defs>
        )}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-foreground/10"
        />
        {n !== null && (
          <motion.circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={highFit ? `url(#${gradientId})` : "currentColor"}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={reduced ? { strokeDashoffset: targetOffset } : { strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: targetOffset }}
            transition={{ duration: reduced ? 0 : 0.55, ease: EASE_OUT }}
            className={highFit ? undefined : "text-foreground/65"}
          />
        )}
      </svg>
      <span
        className={cn(
          "absolute font-mono font-medium tabular-nums leading-none tracking-tight",
          n === null ? "text-muted-foreground" : "text-foreground"
        )}
        style={{ fontSize }}
        aria-hidden
      >
        {n === null ? "-" : n.toFixed(1)}
      </span>
    </div>
  );
}
