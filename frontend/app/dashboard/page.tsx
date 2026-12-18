"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useUser } from "@clerk/nextjs";
import { AlertTriangle, FilePlus2, Inbox } from "lucide-react";
import type { JobSummary } from "@/lib/types";
import { useDeleteJob, useJobs } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScreeningCard } from "@/components/dashboard/screening-card";
import { useToast } from "@/components/ui/toast";

export default function DashboardPage() {
  useUser();
  const { toast } = useToast();
  const { data: jobs, error, isLoading, refetch } = useJobs();
  const del = useDeleteJob();

  const handleDelete = (job: JobSummary) => {
    if (!window.confirm(`Delete "${job.label}" and all its results? This can't be undone.`)) return;
    del.mutate(job.id, {
      onSuccess: () => toast({ title: "Screening deleted", variant: "info" }),
      onError: (err) => toast({ title: "Couldn't delete", description: err.message, variant: "error" }),
    });
  };

  const ready = !isLoading && !error;
  const totalCandidates = jobs?.reduce((sum, j) => sum + (j.summary?.ranked ?? 0), 0) ?? 0;
  const totalQualified = jobs?.reduce((sum, j) => sum + (j.summary?.qualified ?? 0), 0) ?? 0;

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="font-display text-[28px] font-medium leading-[1.15] tracking-[-0.025em] text-foreground sm:text-[32px]">
            Screenings
          </h1>
          <p className="mt-1.5 text-sm text-foreground-secondary">
            Upload a job description and CVs. Five agents score, verify, and rank each batch.
          </p>
        </div>
        <Link href="/dashboard/new">
          <Button size="md">
            <FilePlus2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            New screening
          </Button>
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Screenings" value={jobs?.length ?? 0} ready={ready} errored={!!error} />
        <StatCard label="Candidates evaluated" value={totalCandidates} ready={ready} errored={!!error} />
        <StatCard label="Qualified (8.0+)" value={totalQualified} ready={ready} errored={!!error} />
      </div>

      <section className="mt-10" aria-labelledby="recent-screenings-heading">
        <div className="flex items-center justify-between gap-3">
          <h2 id="recent-screenings-heading" className="text-[15px] font-medium text-foreground">
            Recent screenings
          </h2>
          {ready && jobs && jobs.length > 0 && (
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {jobs.length} {jobs.length === 1 ? "run" : "runs"}
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-36 rounded-xl border border-border" />
            ))}
          </div>
        ) : error ? (
          <Card className="mt-4 flex flex-col items-center px-6 py-12 text-center">
            <div className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-surface-muted">
              <AlertTriangle className="h-5 w-5 text-danger" strokeWidth={1.5} aria-hidden />
            </div>
            <p className="mt-4 text-[15px] font-medium text-foreground">
              Couldn&apos;t load screenings
            </p>
            <p className="mt-1.5 max-w-sm text-sm text-foreground-secondary">
              Check that the local Aptiv engine is running and refresh.
            </p>
            {error.message && (
              <p className="mt-2 max-w-md font-mono text-xs text-muted-foreground">
                {error.message}
              </p>
            )}
            <Button variant="outline" size="sm" className="mt-5" onClick={() => refetch()}>
              Try again
            </Button>
          </Card>
        ) : !jobs || jobs.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence>
              {jobs.map((job) => (
                <ScreeningCard key={job.id} job={job} onDelete={handleDelete} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  ready,
  errored,
}: {
  label: string;
  value: number;
  ready: boolean;
  errored?: boolean;
}) {
  return (
    <Card className="p-5">
      <p className="text-[13px] font-normal text-muted-foreground">{label}</p>
      {ready ? (
        <p className="mt-2 font-mono text-2xl font-medium tabular-nums tracking-[-0.02em] text-foreground sm:text-3xl">
          {value}
        </p>
      ) : errored ? (
        <p className="mt-2 font-mono text-2xl font-medium tabular-nums text-muted-foreground sm:text-3xl">
          —
        </p>
      ) : (
        <div className="skeleton mt-2.5 h-8 w-12 rounded-md" />
      )}
    </Card>
  );
}

function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="mt-4"
    >
      <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-surface-muted">
          <Inbox className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} aria-hidden />
        </div>
        <h3 className="mt-4 text-[15px] font-medium text-foreground">No screenings yet</h3>
        <p className="mt-1.5 max-w-sm text-sm text-foreground-secondary">
          Upload a job description and a batch of PDF CVs to run your first ranked screening.
        </p>
        <Link href="/dashboard/new" className="mt-6">
          <Button size="md">
            <FilePlus2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
            New screening
          </Button>
        </Link>
      </Card>
    </motion.div>
  );
}
