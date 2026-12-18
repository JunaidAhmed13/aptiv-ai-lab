"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  ClipboardList,
  EyeOff,
  Files,
  FileText,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { UploadZone } from "./upload-zone";
import { FileList } from "./file-list";
import { RubricEditor, cleanRubric, rubricIsValid } from "./rubric-editor";
import { api } from "@/lib/api";
import { validatePdfs, MAX_CV_COUNT, MAX_BATCH_BYTES, formatBytes } from "@/lib/file-validation";
import type { Rubric } from "@/lib/types";

export function UploadForm() {
  const router = useRouter();
  const qc = useQueryClient();
  const { toast } = useToast();

  const [jd, setJd] = useState<File | null>(null);
  const [cvs, setCvs] = useState<File[]>([]);
  const [label, setLabel] = useState("");
  const [blindMode, setBlindMode] = useState(true);
  const [rubric, setRubric] = useState<Rubric | null>(null);
  const [rubricLoading, setRubricLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const rubricOk = rubric === null || rubricIsValid(rubric);
  const totalBytes = (jd?.size ?? 0) + cvs.reduce((s, f) => s + f.size, 0);
  const sizeOk = totalBytes <= MAX_BATCH_BYTES;
  const canSubmit = jd !== null && cvs.length > 0 && !submitting && !rubricLoading && rubricOk && sizeOk;

  const defaultLabel = useMemo(() => (jd ? jd.name.replace(/\.pdf$/i, "") : ""), [jd]);

  function handleJd(files: File[]) {
    const { accepted, rejected } = validatePdfs(files);
    rejected.forEach((r) =>
      toast({
        title: `Couldn't add ${r.file.name}`,
        description: `${r.reason}. Job descriptions must be a PDF under 10 MB.`,
        variant: "error",
      })
    );
    if (accepted[0]) {
      setJd(accepted[0]); // only one JD
      setRubric(null); // a new JD needs a new rubric
    }
  }

  function handleCvs(files: File[]) {
    const { accepted, rejected } = validatePdfs(files);
    rejected.forEach((r) =>
      toast({
        title: `Skipped ${r.file.name}`,
        description: `${r.reason}. CVs must be PDFs under 10 MB.`,
        variant: "error",
      })
    );
    setCvs((prev) => {
      const seen = new Set(prev.map((f) => `${f.name}:${f.size}`));
      const merged = [...prev];
      for (const f of accepted) {
        const key = `${f.name}:${f.size}`;
        if (!seen.has(key)) {
          seen.add(key);
          merged.push(f);
        }
      }
      if (merged.length > MAX_CV_COUNT) {
        toast({
          title: "Batch limit reached",
          description: `You can screen up to ${MAX_CV_COUNT} CVs at once. Extra files were not added.`,
          variant: "info",
        });
      }
      return merged.slice(0, MAX_CV_COUNT);
    });
  }

  async function generateRubric() {
    if (!jd) return;
    setRubricLoading(true);
    try {
      setRubric(await api.buildRubric(jd));
    } catch (err) {
      toast({
        title: "Couldn't build the rubric",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setRubricLoading(false);
    }
  }

  async function handleSubmit() {
    if (!jd || cvs.length === 0) return;
    setSubmitting(true);
    try {
      const res = await api.createJob({
        jd,
        cvs,
        label: label.trim() || defaultLabel,
        blindMode,
        rubric: rubric ? cleanRubric(rubric) : null,
      });
      if (res.unreadable.length) {
        toast({
          title: `${res.unreadable.length} CV${res.unreadable.length === 1 ? "" : "s"} couldn't be read`,
          description: res.unreadable.map((u) => u.file).join(", "),
          variant: "info",
        });
      }
      qc.invalidateQueries({ queryKey: ["jobs"] });
      router.push(`/dashboard/results/${res.job_id}`);
    } catch (err) {
      setSubmitting(false);
      toast({
        title: "Couldn't start the screening",
        description: err instanceof Error ? err.message : "Something went wrong. Please try again.",
        variant: "error",
      });
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: uploads + rubric */}
      <div className="space-y-5 lg:col-span-7">
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <FileText className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
            <h2 className="text-[15px] font-medium text-foreground">Job description</h2>
          </div>
          {jd ? (
            <FileList files={[jd]} onRemove={() => { setJd(null); setRubric(null); }} />
          ) : (
            <UploadZone label="Drop a JD here, or click to browse" hint="One PDF, up to 10 MB" onFiles={handleJd} />
          )}
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Files className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
              <h2 className="text-[15px] font-medium text-foreground">Candidate CVs</h2>
            </div>
            {cvs.length > 0 && (
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {cvs.length}/{MAX_CV_COUNT}
              </span>
            )}
          </div>
          <UploadZone
            label="Drop CVs here, or click to browse"
            hint={`Multiple PDFs, up to ${MAX_CV_COUNT} files · 10 MB each`}
            multiple
            onFiles={handleCvs}
          />
          <FileList files={cvs} onRemove={(i) => setCvs((prev) => prev.filter((_, idx) => idx !== i))} />
        </Card>

        <Card className="p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex min-w-0 items-start gap-2.5">
              <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
              <div className="min-w-0">
                <h2 className="text-[15px] font-medium text-foreground">
                  Scoring rubric <span className="font-normal text-muted-foreground">(optional)</span>
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  The JD Analyst agent builds one automatically. Preview it to edit criteria and weights.
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 self-start sm:self-center"
              onClick={generateRubric}
              loading={rubricLoading}
              disabled={!jd || submitting}
            >
              {!rubricLoading &&
                (rubric ? (
                  <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                ) : (
                  <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                ))}
              {rubricLoading ? "Reading the JD…" : rubric ? "Rebuild" : "Preview rubric"}
            </Button>
          </div>
          {rubricLoading && (
            <div className="mt-4 space-y-2" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="ai-shimmer h-16 rounded-lg border border-border" />
              ))}
            </div>
          )}
          {rubric && !rubricLoading && (
            <div className="mt-4">
              <RubricEditor rubric={rubric} onChange={setRubric} />
            </div>
          )}
        </Card>
      </div>

      {/* Right: details + submit */}
      <div className="lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
        <Card className="p-6">
          <h2 className="text-[15px] font-medium text-foreground">Screening details</h2>

          <label htmlFor="job-label" className="mt-5 block text-[13px] font-medium text-foreground">
            Label <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            id="job-label"
            type="text"
            value={label}
            maxLength={120}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={defaultLabel || "e.g. Senior Backend Engineer, June"}
            className="mt-1.5 w-full rounded-lg border border-border bg-surface-muted/60 px-3 py-2 text-sm text-foreground outline-none transition-colors duration-150 placeholder:text-muted-foreground focus:border-border-strong focus:bg-surface focus:ring-2 focus:ring-foreground/15"
          />

          <div className="mt-5 flex items-start justify-between gap-4 rounded-lg border border-border bg-surface-muted/40 p-3.5">
            <div className="flex gap-2.5">
              <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden />
              <div>
                <p id="blind-label" className="text-[13px] font-medium text-foreground">Blind mode</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  Hide names, contact details and gender words from the scoring agents to reduce bias.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={blindMode}
              aria-labelledby="blind-label"
              onClick={() => setBlindMode((v) => !v)}
              className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                blindMode
                  ? "bg-foreground"
                  : "bg-surface-elevated ring-1 ring-inset ring-border-strong"
              }`}
            >
              <span
                className={`pointer-events-none block h-4 w-4 rounded-full transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  blindMode
                    ? "translate-x-4 bg-background"
                    : "translate-x-0 bg-muted-foreground"
                }`}
              />
            </button>
          </div>

          <div className="mt-5 space-y-2.5 rounded-lg border border-border bg-surface-muted/40 p-4 text-[13px]">
            <Row label="Job description" value={jd ? jd.name : "Not added"} ok={!!jd} />
            <Row
              label="Candidate CVs"
              value={cvs.length > 0 ? `${cvs.length} file${cvs.length === 1 ? "" : "s"}` : "None added"}
              ok={cvs.length > 0}
              mono={cvs.length > 0}
            />
            <Row
              label="Rubric"
              value={rubric ? `Custom (${rubric.criteria.length})` : "Automatic"}
              ok
              mono={!!rubric}
            />
            {cvs.length > 0 && (
              <Row
                label="Estimated time"
                value={`~${Math.max(1, Math.ceil((20 + cvs.length * 25) / 60))} min`}
                ok
                mono
              />
            )}
          </div>

          <Button onClick={handleSubmit} disabled={!canSubmit} loading={submitting} className="mt-5 w-full" size="lg">
            Run screening
            {!submitting && <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />}
          </Button>

          {!canSubmit && !submitting && (
            <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" strokeWidth={1.5} aria-hidden />
              {!sizeOk
                ? `The files add up to ${formatBytes(totalBytes)}. One screening can upload at most ${formatBytes(MAX_BATCH_BYTES)}; remove a few CVs and run them in a second batch.`
                : !rubricOk
                  ? "Every rubric criterion needs a name, and the rubric needs 3 to 8 criteria."
                  : "Add a job description and at least one CV to run a screening."}
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}

function Row({ label, value, ok, mono }: { label: string; value: string; ok: boolean; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={`max-w-[60%] truncate font-medium ${mono ? "font-mono tabular-nums" : ""} ${
          ok ? "text-foreground" : "text-muted-foreground"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
