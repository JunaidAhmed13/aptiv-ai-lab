"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight, ClipboardList, EyeOff, FileText, RefreshCw, Sparkles } from "lucide-react";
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
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      {/* Left: uploads + rubric */}
      <div className="space-y-6">
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent/10 text-accent">
              <FileText className="h-4.5 w-4.5" aria-hidden />
            </span>
            <h2 className="text-base font-semibold text-foreground">Job description</h2>
          </div>
          {jd ? (
            <FileList files={[jd]} onRemove={() => { setJd(null); setRubric(null); }} />
          ) : (
            <UploadZone label="Drop a JD here, or click to browse" hint="One PDF, up to 10 MB" onFiles={handleJd} />
          )}
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
                <Sparkles className="h-4.5 w-4.5" aria-hidden />
              </span>
              <h2 className="text-base font-semibold text-foreground">Candidate CVs</h2>
            </div>
            {cvs.length > 0 && (
              <span className="text-sm tabular-nums text-muted-foreground">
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
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent/10 text-accent">
                <ClipboardList className="h-4.5 w-4.5" aria-hidden />
              </span>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Scoring rubric <span className="font-normal text-muted-foreground">(optional)</span>
                </h2>
                <p className="text-xs text-muted-foreground">
                  The JD Analyst agent builds one automatically. Preview it to edit criteria and weights.
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={generateRubric}
              loading={rubricLoading}
              disabled={!jd || submitting}
            >
              {!rubricLoading && (rubric ? <RefreshCw className="h-3.5 w-3.5" aria-hidden /> : <Sparkles className="h-3.5 w-3.5" aria-hidden />)}
              {rubricLoading ? "Reading the JD…" : rubric ? "Rebuild" : "Preview rubric"}
            </Button>
          </div>
          {rubricLoading && (
            <div className="mt-4 space-y-2" aria-hidden>
              {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-16 rounded-2xl" />)}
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
      <div className="lg:sticky lg:top-24 lg:self-start">
        <Card className="p-6">
          <h2 className="text-base font-semibold text-foreground">Screening details</h2>

          <label htmlFor="job-label" className="mt-5 block text-sm font-medium text-foreground">
            Label <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            id="job-label"
            type="text"
            value={label}
            maxLength={120}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={defaultLabel || "e.g. Senior Backend Engineer, June"}
            className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/40 focus:ring-2 focus:ring-primary/15"
          />

          <div className="mt-5 flex items-start justify-between gap-4 rounded-2xl border border-border p-4">
            <div className="flex gap-3">
              <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
              <div>
                <p id="blind-label" className="text-sm font-medium text-foreground">Blind mode</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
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
              className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${blindMode ? "bg-cta" : "bg-border"}`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-soft transition-transform ${blindMode ? "translate-x-5" : "translate-x-0.5"}`}
              />
            </button>
          </div>

          <div className="mt-5 space-y-2 rounded-2xl bg-surface-muted p-4 text-sm">
            <Row label="Job description" value={jd ? jd.name : "Not added"} ok={!!jd} />
            <Row
              label="Candidate CVs"
              value={cvs.length > 0 ? `${cvs.length} file${cvs.length === 1 ? "" : "s"}` : "None added"}
              ok={cvs.length > 0}
            />
            <Row label="Rubric" value={rubric ? `Custom, ${rubric.criteria.length} criteria` : "Automatic"} ok />
            {cvs.length > 0 && (
              <Row label="Estimated time" value={`~${Math.max(1, Math.ceil((20 + cvs.length * 25) / 60))} min`} ok />
            )}
          </div>

          <Button onClick={handleSubmit} disabled={!canSubmit} loading={submitting} className="mt-6 w-full" size="lg">
            Run screening
            {!submitting && <ArrowRight className="h-4 w-4" aria-hidden />}
          </Button>

          {!canSubmit && !submitting && (
            <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" aria-hidden />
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

function Row({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className={`max-w-[60%] truncate font-medium ${ok ? "text-foreground" : "text-muted-foreground"}`}>
        {value}
      </span>
    </div>
  );
}
