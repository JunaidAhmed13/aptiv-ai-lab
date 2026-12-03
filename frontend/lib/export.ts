import type { Job } from "./types";

function cell(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  // Neutralise spreadsheet formula injection, then quote.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Download the ranked shortlist as a CSV file. */
export function downloadCsv(job: Job) {
  const criteria = job.rubric?.criteria.map((c) => c.name) ?? [];
  const header = ["Rank", "Name", "Email", "Phone", "Score", "Recommendation", ...criteria,
    "Strengths", "Concerns", "Notes", "Source file"];
  const rows = [...job.candidates]
    .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
    .map((c) => [
      c.rank, c.full_name, c.email, c.phone, c.overall_fit_score, c.recommendation,
      ...criteria.map((name) => c.criteria?.find((r) => r.criterion === name)?.score ?? ""),
      c.strengths, c.concerns_or_gaps, c.final_notes, c.source_file,
    ]);
  const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${job.label.replace(/[^\w\- ]+/g, "").trim() || "aptiv-screening"}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
