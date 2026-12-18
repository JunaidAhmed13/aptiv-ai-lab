"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight, FileText, Trash2, Users } from "lucide-react";
import type { JobSummary } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown date";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ScreeningCard({
  job,
  onDelete,
}: {
  job: JobSummary;
  onDelete: (job: JobSummary) => void;
}) {
  const running = job.status === "queued" || job.status === "running";
  const qualified = job.summary?.qualified ?? 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="h-full"
    >
      <Card
        className={cn(
          "group relative flex h-full flex-col p-5 transition-[border-color,background-color] duration-150",
          running ? "ai-border-active" : "hover:border-border-strong"
        )}
      >
        <Link
          href={`/dashboard/results/${job.id}`}
          className="absolute inset-0 z-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          aria-label={`Open screening: ${job.label}`}
        />

        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-medium leading-[1.35] text-foreground">
              {job.label}
            </h3>
            <p className="mt-1 font-mono text-xs tabular-nums text-muted-foreground">
              {formatDate(job.created_at)}
            </p>
          </div>
          {!running && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onDelete(job);
              }}
              className="relative z-20 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-[opacity,background-color,color] duration-150 hover:bg-danger/10 hover:text-danger focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 lg:opacity-0 lg:group-hover:opacity-100"
              aria-label={`Delete screening ${job.label}`}
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            </button>
          )}
        </div>

        <div className="relative z-10 mt-4 flex flex-wrap items-center gap-1.5">
          {running ? (
            <Badge className="ai-border-active bg-surface text-foreground">
              <span
                className="ai-gradient h-1.5 w-1.5 shrink-0 animate-ai-pulse rounded-full"
                aria-hidden
              />
              {job.status === "queued" ? "Queued" : "Screening"}
            </Badge>
          ) : job.status === "failed" ? (
            <Badge variant="danger">Failed</Badge>
          ) : job.status === "cancelled" ? (
            <Badge variant="neutral">Cancelled</Badge>
          ) : null}
          <Badge variant="neutral" className="font-mono tabular-nums">
            <Users className="h-3 w-3" strokeWidth={1.5} aria-hidden />
            {job.cv_count} {job.cv_count === 1 ? "candidate" : "candidates"}
          </Badge>
          {qualified > 0 && (
            <Badge variant="success" className="font-mono tabular-nums">
              {qualified} qualified
            </Badge>
          )}
        </div>

        <div className="relative z-10 mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex min-w-0 items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
            <span className="truncate">{job.jd_file_name ?? "Untitled job description"}</span>
          </div>
          {job.summary?.top_score != null && !running && (
            <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-foreground-secondary">
              top {job.summary.top_score.toFixed(1)}
            </span>
          )}
        </div>

        <div className="relative z-10 mt-auto pt-4">
          <div className="flex items-center justify-between border-t border-border pt-3 text-[13px] font-medium text-foreground-secondary transition-colors duration-150 group-hover:text-foreground">
            <span>{running ? "Watch live" : "View results"}</span>
            <ChevronRight
              className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
              strokeWidth={1.5}
              aria-hidden
            />
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
