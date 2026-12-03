"use client";

import { useEffect, useState } from "react";
import type { Candidate, JobStatus, Rubric, TraceEvent } from "./types";

export interface LiveState {
  status: JobStatus | "cancelling" | "connecting";
  queuePosition: number | null;
  rubric: Rubric | null;
  trace: TraceEvent[];
  candidates: Record<string, Partial<Candidate>>; // by source_file
  progress: { done: number; total: number } | null;
  finished: boolean;
  error: string | null;
}

const INITIAL: LiveState = {
  status: "connecting",
  queuePosition: null,
  rubric: null,
  trace: [],
  candidates: {},
  progress: null,
  finished: false,
  error: null,
};

/**
 * Subscribes to the live Server-Sent Events feed of a job.
 * EventSource reconnects by itself and resends Last-Event-ID, which the proxy
 * forwards, so a dropped connection resumes without losing events.
 */
export function useJobStream(jobId: string, enabled: boolean): LiveState {
  const [state, setState] = useState<LiveState>(INITIAL);

  useEffect(() => {
    if (!enabled) return;
    setState(INITIAL);
    const es = new EventSource(`/api/aptiv/jobs/${jobId}/events`);
    const parse = (e: MessageEvent) => JSON.parse(e.data) as Record<string, unknown>;

    es.addEventListener("status", (e) => {
      const d = parse(e as MessageEvent);
      setState((s) => ({
        ...s,
        status: d.status as LiveState["status"],
        queuePosition: typeof d.queue_position === "number" ? d.queue_position : s.queuePosition,
      }));
    });
    es.addEventListener("rubric", (e) => {
      const d = parse(e as MessageEvent);
      setState((s) => ({ ...s, rubric: d.rubric as Rubric }));
    });
    es.addEventListener("trace", (e) => {
      const d = parse(e as MessageEvent) as unknown as TraceEvent;
      setState((s) => {
        const data = d.data ?? {};
        let progress = s.progress;
        if (typeof data.total === "number") {
          progress = { done: progress?.done ?? 0, total: data.total };
        }
        return { ...s, status: s.status === "connecting" ? "running" : s.status, trace: [...s.trace, d], progress };
      });
    });
    es.addEventListener("candidate", (e) => {
      const d = parse(e as MessageEvent);
      const c = d.candidate as Partial<Candidate>;
      setState((s) => {
        const key = c.source_file ?? c.full_name ?? String(Object.keys(s.candidates).length);
        const candidates = { ...s.candidates, [key]: c };
        const done = Object.keys(candidates).length;
        return { ...s, candidates, progress: s.progress ? { ...s.progress, done } : s.progress };
      });
    });
    es.addEventListener("done", (e) => {
      const d = parse(e as MessageEvent);
      setState((s) => ({
        ...s,
        status: d.status as JobStatus,
        finished: true,
        error: (d.error as string | null) ?? null,
      }));
      es.close();
    });
    es.onerror = () => {
      // EventSource retries on its own; only give up if the server closed it for good.
      if (es.readyState === EventSource.CLOSED) {
        setState((s) => (s.finished ? s : { ...s, error: "Lost connection to the live feed. Refresh to retry." }));
      }
    };
    return () => es.close();
  }, [jobId, enabled]);

  return state;
}
