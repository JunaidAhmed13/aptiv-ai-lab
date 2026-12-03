"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Health, Job, JobSummary, Rubric } from "./types";

/** Browser-side client. Every call goes to our own /api/aptiv proxy, never to the backend directly. */

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function messageFrom(body: unknown, status: number): string {
  if (body && typeof body === "object") {
    const b = body as Record<string, unknown>;
    if (typeof b.error === "string") return b.error;
    if (typeof b.detail === "string") return b.detail;
    if (b.detail && typeof b.detail === "object" && typeof (b.detail as { message?: unknown }).message === "string") {
      return (b.detail as { message: string }).message;
    }
  }
  if (status === 401) return "Your session expired. Please sign in again.";
  if (status === 503) return "The Aptiv AI engine is offline.";
  return `Request failed (${status}).`;
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/aptiv/${path}`, { cache: "no-store", ...init });
  } catch {
    throw new ApiError("Network error: could not reach Aptiv. Check your connection.", 0);
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // empty or non-JSON body
  }
  if (!res.ok) throw new ApiError(messageFrom(body, res.status), res.status);
  return body as T;
}

export const api = {
  health: () => call<Health>("health"),
  listJobs: () => call<{ jobs: JobSummary[] }>("jobs").then((r) => r.jobs),
  getJob: (id: string) => call<Job>(`jobs/${id}`),
  buildRubric: (jd: File) => {
    const form = new FormData();
    form.append("job_description", jd, jd.name);
    return call<{ rubric: Rubric }>("rubric", { method: "POST", body: form }).then((r) => r.rubric);
  },
  createJob: (input: { jd: File; cvs: File[]; label: string; blindMode: boolean; rubric: Rubric | null }) => {
    const form = new FormData();
    form.append("job_description", input.jd, input.jd.name);
    input.cvs.forEach((cv, i) => form.append(`CV_${i + 1}`, cv, cv.name));
    if (input.label) form.append("label", input.label);
    form.append("blind_mode", String(input.blindMode));
    if (input.rubric) form.append("rubric", JSON.stringify(input.rubric));
    return call<{ job_id: string; queue_position: number; unreadable: { file: string; error: string }[] }>(
      "jobs",
      { method: "POST", body: form }
    );
  },
  cancelJob: (id: string) => call<{ status: string }>(`jobs/${id}/cancel`, { method: "POST" }),
  deleteJob: (id: string) => call<{ deleted: string }>(`jobs/${id}`, { method: "DELETE" }),
};

export function useHealth() {
  return useQuery({ queryKey: ["health"], queryFn: api.health, refetchInterval: 30_000, retry: false });
}

export function useJobs() {
  return useQuery({
    queryKey: ["jobs"],
    queryFn: api.listJobs,
    // Refresh every 5 s only while a screening is still queued or running.
    refetchInterval: (q) =>
      q.state.data?.some((j) => j.status === "queued" || j.status === "running") ? 5000 : false,
  });
}

export function useJob(id: string) {
  return useQuery({ queryKey: ["job", id], queryFn: () => api.getJob(id), retry: (n, err) =>
    !(err instanceof ApiError && err.status === 404) && n < 2 });
}

export function useDeleteJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.deleteJob,
    onSuccess: (_, id) => {
      qc.setQueryData<JobSummary[]>(["jobs"], (prev) => prev?.filter((j) => j.id !== id));
      qc.removeQueries({ queryKey: ["job", id] });
    },
  });
}
