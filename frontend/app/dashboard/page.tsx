"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useUser } from "@clerk/nextjs";
import { AlertTriangle, FilePlus2, Inbox, Users, CheckCircle2 } from "lucide-react";
import type { JobSummary } from "@/lib/types";
import { useDeleteJob, useJobs } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScreeningCard } from "@/components/dashboard/screening-card";
import { useToast } from "@/components/ui/toast";

export default function DashboardPage() {
  const { user, isLoaded } = useUser();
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
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">
            {isLoaded && user?.firstName ? `Welcome back, ${user.firstName}` : "Your screenings"}
          </h1>
          <p className="mt-1 text-muted-foreground">
            Upload a job description and a batch of CVs. Five AI agents rank them for you.
          </p>
        </div>
        <Link href="/dashboard/new">
          <Button size="md">
            <FilePlus2 className="h-4 w-4" aria-hidden />
            New screening
          </Button>
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <StatCard icon={Inbox} label="Screenings" value={jobs?.length ?? 0} ready={ready} />
        <StatCard icon={Users} label="Candidates evaluated" value={totalCandidates} ready={ready} />
        <StatCard icon={CheckCircle2} label="Qualified (8.0+)" value={totalQualified} ready={ready} accent />
      </div>

      <div className="mt-10">
        <h2 className="text-lg font-semibold text-foreground">Recent screenings</h2>

        {isLoading ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <div key={i} className="skeleton h-40 rounded-3xl" />)}
          </div>
        ) : error ? (
          <Card className="mt-4 flex flex-col items-center px-6 py-12 text-center">
            <AlertTriangle className="h-8 w-8 text-warning" aria-hidden />
            <p className="mt-3 font-semibold text-foreground">Couldn&apos;t load your screenings</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">{error.message}</p>
            <Button variant="outline" size="sm" className="mt-5" onClick={() => refetch()}>Try again</Button>
          </Card>
        ) : !jobs || jobs.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence>
              {jobs.map((job) => <ScreeningCard key={job.id} job={job} onDelete={handleDelete} />)}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, ready, accent }: {
  icon: typeof Inbox; label: string; value: number; ready: boolean; accent?: boolean;
}) {
  return (
    <Card className="flex items-center gap-4 p-5">
      <div className={`grid h-12 w-12 place-items-center rounded-2xl ${accent ? "bg-gradient-to-br from-coral-100 to-indigo-100 dark:from-muted dark:to-muted text-primary" : "bg-muted text-muted-foreground"}`}>
        <Icon className="h-6 w-6" aria-hidden />
      </div>
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        {ready ? <p className="tabular-nums text-2xl font-bold text-foreground">{value}</p> : <div className="skeleton mt-1 h-7 w-10 rounded-md" />}
      </div>
    </Card>
  );
}

function EmptyState() {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
      <Card className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-coral-100 to-indigo-100 dark:from-muted dark:to-muted">
          <Inbox className="h-8 w-8 text-primary" aria-hidden />
        </div>
        <h3 className="mt-5 text-lg font-semibold text-foreground">No screenings yet</h3>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          Upload a job description and a batch of candidate CVs. You can watch the agents work live, and the
          results are saved to your account.
        </p>
        <Link href="/dashboard/new" className="mt-6">
          <Button><FilePlus2 className="h-4 w-4" aria-hidden />New screening</Button>
        </Link>
      </Card>
    </motion.div>
  );
}
