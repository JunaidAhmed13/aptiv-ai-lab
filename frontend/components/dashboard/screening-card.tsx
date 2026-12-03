"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { FileText, Users, ChevronRight, Trash2, Loader2 } from "lucide-react";
import type { JobSummary } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown date";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export function ScreeningCard({ job, onDelete }: { job: JobSummary; onDelete: (job: JobSummary) => void }) {
  const running = job.status === "queued" || job.status === "running";
  const qualified = job.summary?.qualified ?? 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="group relative h-full p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-card">
        <Link
          href={`/dashboard/results/${job.id}`}
          className="absolute inset-0 z-0 rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={`Open screening: ${job.label}`}
        />
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-foreground">{job.label}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(job.created_at)}</p>
          </div>
          {!running && (
            <button
              onClick={(e) => {
                e.preventDefault();
                onDelete(job);
              }}
              className="relative z-20 grid h-9 w-9 place-items-center rounded-lg text-muted-foreground transition-all hover:bg-danger/10 hover:text-danger focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
              aria-label={`Delete screening ${job.label}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="relative z-10 mt-4 flex flex-wrap items-center gap-2">
          {running ? (
            <Badge variant="brand">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
              {job.status === "queued" ? "Queued" : "Screening…"}
            </Badge>
          ) : job.status === "failed" ? (
            <Badge variant="danger">Failed</Badge>
          ) : job.status === "cancelled" ? (
            <Badge variant="neutral">Cancelled</Badge>
          ) : null}
          <Badge variant="neutral">
            <Users className="h-3 w-3" aria-hidden />
            {job.cv_count} {job.cv_count === 1 ? "candidate" : "candidates"}
          </Badge>
          {qualified > 0 && <Badge variant="success">{qualified} qualified</Badge>}
          {job.summary?.top_score != null && !running && (
            <span className="text-xs tabular-nums text-muted-foreground">top {job.summary.top_score.toFixed(1)}</span>
          )}
        </div>

        <div className="relative z-10 mt-3 flex items-center gap-1 text-xs text-muted-foreground">
          <FileText className="h-3 w-3" aria-hidden />
          <span className="max-w-[14rem] truncate">{job.jd_file_name}</span>
        </div>

        <div className="relative z-10 mt-4 flex items-center justify-end text-sm font-medium text-primary">
          {running ? "Watch live" : "View results"}
          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </div>
      </Card>
    </motion.div>
  );
}
