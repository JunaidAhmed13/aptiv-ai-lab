"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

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
  const reducedMotion = useReducedMotion();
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
  const cancellingState = live.status === "cancelling";
  const running = !live.finished && !queued && !cancellingState;
  const scaleX = queued ? 0 : Math.min(1, Math.max(0.03, pct / 100));
  const eventCount = useMemo(() => live.trace.filter((e) => e.event !== "start").length, [live.trace]);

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
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 text-[13px] font-medium text-foreground-secondary">
              <span
                className={
                  running
                    ? "h-2 w-2 rounded-full ai-gradient animate-ai-pulse"
                    : cancellingState
                      ? "h-2 w-2 rounded-full bg-warning"
                      : "h-2 w-2 rounded-full bg-muted-foreground"
                }
                aria-hidden
              />
              {queued ? "Waiting in the queue" : cancellingState ? "Stopping…" : "Agents at work"}
            </p>
            <h2 className="mt-2 text-[26px] font-medium leading-[1.15] tracking-[-0.025em] text-foreground tabular-nums sm:text-[28px]">
              {queued
                ? live.queuePosition && live.queuePosition > 1
                  ? `${live.queuePosition - 1} screening${live.queuePosition > 2 ? "s" : ""} ahead of yours`
                  : "Starting shortly"
                : `${done} of ${total} candidates screened`}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              Running on a local AI model. Each CV is parsed, blinded, scored, and verified by the pipeline, so a batch
              takes a few minutes. You can leave this page: the screening keeps going and appears in your history.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface-muted/60 px-2.5 font-mono text-xs tabular-nums text-foreground-secondary">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.5} aria-hidden />
              {elapsed}
            </span>
            <Button variant="outline" size="sm" onClick={cancel} loading={cancelling} disabled={live.finished}>
              {!cancelling && <Square className="h-3 w-3" strokeWidth={1.5} aria-hidden />}
              Cancel
            </Button>
          </div>
        </div>

        <div
          className="mt-5 h-1.5 overflow-hidden rounded-full bg-surface-elevated"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          aria-label="Screening progress"
        >
          <motion.div
            className="h-full w-full origin-left rounded-full ai-bar-gradient"
            initial={false}
            animate={{ scaleX }}
            transition={{ duration: reducedMotion ? 0 : 0.45, ease: EASE_OUT }}
          />
        </div>

        <div className="mt-6">
          <AgentPipeline events={live.trace} finished={live.finished} />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-[15px] font-medium text-foreground">
              <Trophy className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} aria-hidden />
              Live ranking
            </h3>
            {done > 0 && (
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {done}/{total}
              </span>
            )}
          </div>
          {ranked.length === 0 ? (
            <div className="mt-4 flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-surface-muted/30 px-4 py-12 text-center">
              <Hourglass className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} aria-hidden />
              <p className="text-[13px] text-muted-foreground">The first result usually lands within a minute.</p>
            </div>
          ) : (
            <ol className="mt-3 space-y-2">
              <AnimatePresence initial={false}>
                {ranked.map((c, i) => (
                  <motion.li
                    key={c.source_file ?? i}
                    layout={!reducedMotion}
                    initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.22, ease: EASE_OUT }}
                    className="flex items-center gap-3 rounded-lg border border-border bg-surface-muted/30 px-3 py-2.5 transition-colors duration-150 hover:border-border-strong"
                  >
                    <span className="w-5 shrink-0 text-center font-mono text-xs font-medium tabular-nums text-muted-foreground">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {c.full_name || c.source_file}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">{c.recommendation}</span>
                    </span>
                    {(c.verification?.revisions ?? 0) > 0 && <Badge variant="warning">Revised</Badge>}
                    <ScoreBadge score={c.overall_fit_score} size="sm" />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>
          )}
        </Card>

        <Card className="p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[15px] font-medium text-foreground">Agent activity</h3>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              {eventCount} {eventCount === 1 ? "event" : "events"}
            </span>
          </div>
          <AgentTrace events={live.trace} live className="mt-3 h-[22rem]" />
        </Card>
      </div>
    </div>
  );
}
