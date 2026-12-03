"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cpu,
  Download,
  EyeOff,
  FileText,
  Users,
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
      <div className="mx-auto max-w-6xl">
        <div className="skeleton h-6 w-40 rounded-md" />
        <div className="skeleton mt-6 h-28 rounded-3xl" />
        <div className="skeleton mt-6 h-80 rounded-3xl" />
      </div>
    );
  }

  if (error || !job) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-3xl bg-warning/10">
            <AlertTriangle className="h-8 w-8 text-warning" aria-hidden />
          </div>
          <h1 className="mt-5 text-lg font-semibold text-foreground">
            {notFound ? "Screening not found" : "Couldn't load this screening"}
          </h1>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            {notFound
              ? "It may have been deleted, or it belongs to a different account."
              : error instanceof Error
                ? error.message
                : "Please try again."}
          </p>
          <Link href="/dashboard" className="mt-6">
            <Button>Back to dashboard</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const candidates = job.candidates ?? [];
  const qualifiedCount = candidates.filter((c) => isQualified(normalizeScore(c.overall_fit_score))).length;
  const revised = candidates.filter((c) => (c.verification?.revisions ?? 0) > 0).length;

  return (
    <div className="mx-auto max-w-6xl">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to dashboard
      </Link>

      <Card className="mt-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-foreground">{job.label}</h1>
              <StatusBadge status={running ? live.status : job.status} />
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" aria-hidden />
                {job.jd_file_name}
              </span>
              {job.model && (
                <span className="inline-flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5" aria-hidden />
                  {job.model} (local)
                </span>
              )}
              {job.blind_mode && (
                <span className="inline-flex items-center gap-1.5">
                  <EyeOff className="h-3.5 w-3.5" aria-hidden />
                  Blind mode
                </span>
              )}
            </p>
          </div>
          <div className="flex gap-2">
            {!running && candidates.length > 0 && (
              <Button variant="outline" size="sm" onClick={() => downloadCsv(job)}>
                <Download className="h-4 w-4" aria-hidden />
                Export CSV
              </Button>
            )}
            <Link href="/dashboard/new">
              <Button variant="outline" size="sm">New screening</Button>
            </Link>
          </div>
        </div>

        {!running && (
          <div className="mt-5 flex flex-wrap gap-3">
            <Stat icon={Users} label="Candidates" value={candidates.length} />
            <Stat icon={CheckCircle2} label="Qualified (8.0+)" value={qualifiedCount} accent />
            <Stat icon={AlertTriangle} label="Revised by Verifier" value={revised} />
            {job.duration_s != null && (
              <Stat icon={Clock} label="Run time" value={`${Math.round(job.duration_s)}s`} />
            )}
          </div>
        )}
      </Card>

      {job.errors?.length > 0 && (
        <Card className="mt-4 border-warning/30 bg-warning/5 p-4">
          <p className="text-sm font-semibold text-foreground">Some files could not be screened</p>
          <ul className="mt-1 space-y-0.5 text-sm text-muted-foreground">
            {job.errors.map((e, i) => (
              <li key={i}>
                <span className="font-medium text-foreground">{e.file}</span>: {e.error}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {running ? (
        <div className="mt-6">
          <LiveRun jobId={id} cvCount={job.cv_count} live={live} />
        </div>
      ) : job.status === "failed" || job.status === "cancelled" ? (
        <Card className="mt-6 flex items-start gap-3 p-5">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden />
          <div>
            <p className="font-semibold text-foreground">
              {job.status === "cancelled" ? "This screening was cancelled" : "This screening failed"}
            </p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {job.error ?? "No details were recorded."}
              {candidates.length > 0 && " Candidates finished before it stopped are shown below."}
            </p>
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
            <Card className="mt-6 p-5">
              <button
                onClick={() => setShowTrace((v) => !v)}
                className="flex w-full items-center justify-between text-left"
                aria-expanded={showTrace}
              >
                <span>
                  <span className="block text-sm font-semibold text-foreground">Agent trace</span>
                  <span className="block text-xs text-muted-foreground">
                    Every step the agents took, with timings ({job.events.length} events)
                  </span>
                </span>
                <ChevronDown
                  className={`h-5 w-5 text-muted-foreground transition-transform ${showTrace ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </button>
              {showTrace && <AgentTrace events={job.events} className="mt-4 max-h-[28rem]" />}
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "done") return <Badge variant="success">Complete</Badge>;
  if (status === "failed") return <Badge variant="danger">Failed</Badge>;
  if (status === "cancelled" || status === "cancelling") return <Badge variant="neutral">{status === "cancelling" ? "Stopping" : "Cancelled"}</Badge>;
  if (status === "queued") return <Badge variant="neutral">Queued</Badge>;
  return <Badge variant="brand">Running</Badge>;
}

function Stat({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: typeof Users;
  label: string;
  value: number | string;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface-muted px-4 py-2.5">
      <Icon className={`h-5 w-5 ${accent ? "text-success" : "text-muted-foreground"}`} aria-hidden />
      <div>
        <span className="tabular-nums text-lg font-bold text-foreground">{value}</span>
        <span className="ml-1.5 text-sm text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}
