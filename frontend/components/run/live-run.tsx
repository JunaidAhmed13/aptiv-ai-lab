"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Hourglass, Square, Trophy } from "lucide-react";
import type { LiveState } from "@/lib/use-job-stream";
import { api } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { ScoreBadge } from "@/components/results/score-badge";
import { AgentPipeline } from "./agent-pipeline";
import { AgentTrace } from "./agent-trace";

function useElapsed(running: boolean) {
  const [start] = useState(() => Date.now());
  const [now, setNow] = useState(start);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);
  const s = Math.floor((now - start) / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function LiveRun({ jobId, cvCount, live }: { jobId: string; cvCount: number; live: LiveState }) {
  const { toast } = useToast();
  const [cancelling, setCancelling] = useState(false);
  const elapsed = useElapsed(!live.finished);

  const ranked = useMemo(
    () => Object.values(live.candidates).sort((a, b) => (b.overall_fit_score ?? 0) - (a.overall_fit_score ?? 0)),
    [live.candidates]
  );
  const total = live.progress?.total ?? cvCount;
  const done = ranked.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const queued = live.status === "queued";

  async function cancel() {
    setCancelling(true);
    try {
      await api.cancelJob(jobId);
      toast({ title: "Stopping the screening", description: "Agents finish their current step, then stop.", variant: "info" });
    } catch (err) {
      setCancelling(false);
      toast({ title: "Couldn't cancel", description: err instanceof Error ? err.message : undefined, variant: "error" });
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-primary">
              {queued ? "Waiting in the queue" : live.status === "cancelling" ? "Stopping…" : "Agents at work"}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-foreground">
              {queued
                ? live.queuePosition && live.queuePosition > 1
                  ? `${live.queuePosition - 1} screening${live.queuePosition > 2 ? "s" : ""} ahead of yours`
                  : "Starting shortly"
                : `${done} of ${total} candidates screened`}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Running on a local AI model. Each CV is parsed, scored and verified by three agents, so a batch
              takes a few minutes. You can leave this page: the screening keeps going and appears in your history.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-surface-muted px-3 py-2 text-sm tabular-nums text-muted-foreground">
              <Clock className="h-4 w-4" aria-hidden /> {elapsed}
            </span>
            <Button variant="outline" size="sm" onClick={cancel} loading={cancelling} disabled={live.finished}>
              {!cancelling && <Square className="h-3.5 w-3.5" aria-hidden />}
              Cancel
            </Button>
          </div>
        </div>

        <div
          className="mt-5 h-2 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Screening progress"
        >
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-coral-500 to-indigo-500 dark:from-foreground/50 dark:to-foreground/50"
            initial={false}
            animate={{ width: `${Math.max(queued ? 0 : 3, pct)}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>

        <div className="mt-6">
          <AgentPipeline events={live.trace} finished={live.finished} />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Card className="p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Trophy className="h-4 w-4 text-accent" aria-hidden /> Live ranking
          </h3>
          {ranked.length === 0 ? (
            <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-10 text-center">
              <Hourglass className="h-6 w-6 text-muted-foreground" aria-hidden />
              <p className="text-sm text-muted-foreground">The first result usually lands within a minute.</p>
            </div>
          ) : (
            <ol className="mt-3 space-y-2">
              <AnimatePresence initial={false}>
                {ranked.map((c, i) => (
                  <motion.li
                    key={c.source_file ?? i}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-3 py-2.5"
                  >
                    <span className="w-5 text-center text-sm font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-foreground">
                        {c.full_name || c.source_file}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">{c.recommendation}</span>
                    </span>
                    {(c.verification?.revisions ?? 0) > 0 && <Badge variant="warning">revised</Badge>}
                    <ScoreBadge score={c.overall_fit_score} size="sm" />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>
          )}
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-semibold text-foreground">Agent activity</h3>
          <AgentTrace events={live.trace} live className="mt-3 h-[22rem]" />
        </Card>
      </div>
    </div>
  );
}
