"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  Cpu,
  Download,
  EyeOff,
  FileText,
  XCircle,
} from "lucide-react";
import { ApiError, useJob } from "@/lib/api";
import { useJobStream } from "@/lib/use-job-stream";
import { normalizeScore, isQualified } from "@/lib/score";
import { downloadCsv } from "@/lib/export";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ResultsTable } from "@/components/results/results-table";
import { RubricPanel } from "@/components/results/rubric-panel";
import { LiveRun } from "@/components/run/live-run";
import { AgentTrace } from "@/components/run/agent-trace";
import { cn } from "@/lib/utils";

export default function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const { data: job, error, isLoading } = useJob(id);
  const running = job?.status === "queued" || job?.status === "running";
  const live = useJobStream(id, !!running);
  const [showTrace, setShowTrace] = useState(false);

  // When the live feed reports the end, reload the saved result and the history list.
  useEffect(() => {
    if (live.finished) {
      qc.invalidateQueries({ queryKey: ["job", id] });
      qc.invalidateQueries({ queryKey: ["jobs"] });
    }
  }, [live.finished, id, qc]);

  if (isLoading) {
    return (
      <div className="w-full space-y-4">
        <div className="skeleton h-5 w-36 rounded-md" />
        <div className="skeleton h-28 rounded-xl border border-border" />
        <div className="skeleton h-20 rounded-xl border border-border" />
        <div className="skeleton h-80 rounded-xl border border-border" />
      </div>
    );
  }

  if (error || !job) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="grid h-11 w-11 place-items-center rounded-lg border border-border bg-surface-muted">
            <AlertTriangle className="h-5 w-5 text-warning" aria-hidden />
          </div>
          <h1 className="mt-4 text-lg font-medium tracking-[-0.015em] text-foreground">
            {notFound ? "Screening not found" : "Couldn't load this screening"}
          </h1>
          <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
            {notFound
              ? "It may have been deleted, or it belongs to a different account. Return to the dashboard to pick another screening."
              : error instanceof Error
                ? `${error.message} Check your connection and reload the page.`
                : "Return to the dashboard or reload the page to try again."}
          </p>
          <div className="mt-6 flex items-center gap-2">
            <Link href="/dashboard">
              <Button variant="primary" size="sm">Back to dashboard</Button>
            </Link>
            <Link href="/dashboard/new">
              <Button variant="outline" size="sm">New screening</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const candidates = job.candidates ?? [];
  const qualifiedCount = candidates.filter((c) =>
    isQualified(normalizeScore(c.overall_fit_score))
  ).length;
  const revised = candidates.filter((c) => (c.verification?.revisions ?? 0) > 0).length;

  return (
    <div className="w-full">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to dashboard
      </Link>

      {/* Header panel */}
      <Card className="mt-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-medium tracking-[-0.025em] text-foreground">
                {job.label}
              </h1>
              <StatusBadge status={running ? live.status : job.status} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-xs tabular-nums text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {job.jd_file_name}
              </span>
              {job.model && (
                <span className="inline-flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  {job.model}
                </span>
              )}
              {job.blind_mode && (
                <span className="inline-flex items-center gap-1.5">
                  <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  Blind mode
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {!running && candidates.length > 0 && (
              <Button variant="primary" size="sm" onClick={() => downloadCsv(job)}>
                <Download className="h-3.5 w-3.5" aria-hidden />
                Export CSV
              </Button>
            )}
            <Link href="/dashboard/new">
              <Button variant="outline" size="sm">New screening</Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* 4-column compact KPI strip */}
      {!running && (
        <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-surface lg:grid-cols-4">
          <KpiCell
            label="Candidates"
            value={candidates.length}
            className="border-b border-r border-border lg:border-b-0"
          />
          <KpiCell
            label="Qualified (8.0+)"
            value={qualifiedCount}
            className="border-b border-border lg:border-b-0 lg:border-r"
          />
          <KpiCell
            label="Revised by Verifier"
            value={revised}
            className="border-r border-border"
          />
          <KpiCell
            label="Run time"
            value={job.duration_s != null ? `${Math.round(job.duration_s)}s` : "—"}
          />
        </div>
      )}

      {/* Skipped file errors */}
      {job.errors?.length > 0 && (
        <Card className="mt-4 border-danger/30 bg-surface p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden />
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">
                Some files could not be screened
              </p>
              <ul className="mt-1.5 space-y-1 text-sm text-foreground-secondary">
                {job.errors.map((e, i) => (
                  <li key={i}>
                    <span className="font-mono text-xs text-foreground">{e.file}</span>
                    <span className="mx-1.5 text-muted-foreground">—</span>
                    <span>{e.error}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted-foreground">
                Confirm each skipped file is a readable text-based PDF CV, then start a new
                screening to include it.
              </p>
            </div>
          </div>
        </Card>
      )}

      {running ? (
        <div className="mt-6">
          <LiveRun jobId={id} cvCount={job.cv_count} live={live} />
        </div>
      ) : job.status === "failed" || job.status === "cancelled" ? (
        <Card className="mt-6 border-danger/30 bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {job.status === "cancelled"
                    ? "This screening was cancelled"
                    : "This screening failed"}
                </p>
                <p className="mt-1 text-sm text-foreground-secondary">
                  {job.error ?? "No details were recorded."}
                  {candidates.length > 0 &&
                    " Candidates finished before it stopped are shown below."}
                </p>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {job.status === "cancelled"
                    ? "Start a new screening whenever you are ready to run these files again."
                    : "Check that the local backend and Ollama model are running, then start a new screening."}
                </p>
              </div>
            </div>
            <Link href="/dashboard/new">
              <Button variant="outline" size="sm">Run a new screening</Button>
            </Link>
          </div>
        </Card>
      ) : null}

      {!running && (
        <>
          {job.rubric && (
            <div className="mt-6">
              <RubricPanel rubric={job.rubric} />
            </div>
          )}

          {candidates.length > 0 || job.status === "done" ? (
            <div className="mt-6">
              <ResultsTable candidates={candidates} />
            </div>
          ) : null}

          {job.events?.length > 0 && (
            <Card className="mt-6 overflow-hidden p-0">
              <button
                type="button"
                onClick={() => setShowTrace((v) => !v)}
                className="flex w-full items-center justify-between px-5 py-4 text-left transition-colors duration-150 hover:bg-surface-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground/20"
                aria-expanded={showTrace}
              >
                <span className="flex items-center gap-2.5">
                  <span className="text-sm font-medium text-foreground">Agent trace</span>
                  <span className="rounded-md border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] tabular-nums leading-none text-muted-foreground">
                    {job.events.length} events
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-muted-foreground transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    showTrace && "rotate-180"
                  )}
                  aria-hidden
                />
              </button>
              {showTrace && (
                <div className="border-t border-border p-5">
                  <AgentTrace events={job.events} className="max-h-[28rem]" />
                </div>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "done") {
    return (
      <Badge variant="success">
        <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
        Complete
      </Badge>
    );
  }
  if (status === "failed") {
    return (
      <Badge variant="danger">
        <span className="h-1.5 w-1.5 rounded-full bg-danger" aria-hidden />
        Failed
      </Badge>
    );
  }
  if (status === "cancelled" || status === "cancelling") {
    return (
      <Badge variant="neutral">
        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" aria-hidden />
        {status === "cancelling" ? "Stopping" : "Cancelled"}
      </Badge>
    );
  }
  if (status === "queued") {
    return (
      <Badge variant="neutral">
        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" aria-hidden />
        Queued
      </Badge>
    );
  }
  return (
    <Badge variant="brand" className="ai-border-active">
      <span className="h-1.5 w-1.5 rounded-full ai-gradient animate-ai-pulse" aria-hidden />
      Running
    </Badge>
  );
}

function KpiCell({
  label,
  value,
  className,
}: {
  label: string;
  value: number | string;
  className?: string;
}) {
  return (
    <div className={cn("px-5 py-4", className)}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-2xl font-medium tabular-nums leading-none text-foreground">
        {value}
      </p>
    </div>
  );
}
