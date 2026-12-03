"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  Check,
  Mail,
  Phone,
  Briefcase,
  CheckCircle2,
  AlertCircle,
  StickyNote,
  Copy,
  Quote,
  ShieldCheck,
  ShieldAlert,
  RotateCcw,
  EyeOff,
  MessagesSquare,
  Lightbulb,
} from "lucide-react";
import type { Candidate, CriterionResult, VerificationPass } from "@/lib/types";
import { normalizeScore, isQualified, splitPhrases, scoreTone } from "@/lib/score";
import { ScoreBadge } from "./score-badge";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

type Tab = "overview" | "scorecard" | "verification" | "interview";

/** Slide-over detail panel for a single candidate. */
export function CandidateDetail({
  candidate,
  onClose,
}: {
  candidate: Partial<Candidate> | null;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("overview");
  const open = candidate !== null;

  useEffect(() => {
    if (!open) return;
    setTab("overview");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, candidate, onClose]);

  const score = normalizeScore(candidate?.overall_fit_score);
  const qualified = isQualified(score);
  const name = candidate?.full_name?.trim() || "Unnamed candidate";

  const copy = async (value: string | undefined, label: string) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      toast({ title: `${label} copied`, variant: "success" });
    } catch (err) {
      console.error("[aptiv] clipboard write failed:", err);
      toast({ title: "Couldn't copy", description: "Your browser blocked clipboard access.", variant: "error" });
    }
  };

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "scorecard", label: "Scorecard", count: candidate?.criteria?.length },
    { id: "verification", label: "Verification" },
    { id: "interview", label: "Interview", count: candidate?.interview_questions?.length || undefined },
  ];

  return (
    <AnimatePresence>
      {open && candidate && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-foreground/40 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col bg-surface shadow-card"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            role="dialog"
            aria-modal="true"
            aria-label={`Candidate detail: ${name}`}
          >
            {/* Header */}
            <div className="border-b border-border p-6 pb-0">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <ScoreBadge score={candidate.overall_fit_score} size="lg" />
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-bold text-foreground">{name}</h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Briefcase className="h-3.5 w-3.5" aria-hidden />
                      <span className="truncate">
                        {candidate.profile?.headline || candidate.position || "Position not specified"}
                      </span>
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {score === null ? (
                        <Badge variant="neutral">No score</Badge>
                      ) : qualified ? (
                        <Badge variant="success">Qualified</Badge>
                      ) : (
                        <Badge variant="warning">Below threshold</Badge>
                      )}
                      {candidate.recommendation && <Badge variant="brand">{candidate.recommendation}</Badge>}
                      {candidate.must_have_cap_applied && <Badge variant="danger">Missing a must-have</Badge>}
                    </div>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="grid h-10 w-10 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  aria-label="Close detail"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="-mb-px mt-5 flex gap-1 overflow-x-auto no-scrollbar" role="tablist">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
                      tab === t.id
                        ? "border-cta text-foreground"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {t.label}
                    {t.count ? (
                      <span className="rounded-full bg-muted px-1.5 text-[11px] tabular-nums text-muted-foreground">{t.count}</span>
                    ) : null}
                  </button>
                ))}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6" role="tabpanel">
              {tab === "overview" && <Overview candidate={candidate} copy={copy} />}
              {tab === "scorecard" && <Scorecard rows={candidate.criteria ?? []} />}
              {tab === "verification" && <Verification candidate={candidate} />}
              {tab === "interview" && <Interview candidate={candidate} />}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ tabs */

function Overview({
  candidate,
  copy,
}: {
  candidate: Partial<Candidate>;
  copy: (v: string | undefined, label: string) => void;
}) {
  const strengths = splitPhrases(candidate.strengths);
  const concerns = splitPhrases(candidate.concerns_or_gaps);
  const p = candidate.profile;
  return (
    <div className="space-y-6">
      <Section title="Strengths" icon={<CheckCircle2 className="h-4 w-4 text-success" />}>
        {strengths.length ? (
          <ul className="flex flex-wrap gap-2">
            {strengths.map((s, i) => (
              <li key={i}><Badge variant="success">{s}</Badge></li>
            ))}
          </ul>
        ) : <Empty />}
      </Section>

      <Section title="Concerns & gaps" icon={<AlertCircle className="h-4 w-4 text-warning" />}>
        {concerns.length ? (
          <ul className="flex flex-wrap gap-2">
            {concerns.map((c, i) => (
              <li key={i}><Badge variant="warning">{c}</Badge></li>
            ))}
          </ul>
        ) : <Empty />}
      </Section>

      {candidate.final_notes && (
        <Section title="Final notes" icon={<StickyNote className="h-4 w-4 text-muted-foreground" />}>
          <p className="text-sm leading-relaxed text-muted-foreground">{candidate.final_notes}</p>
        </Section>
      )}

      {p && (
        <Section title="Profile">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <Fact label="Experience" value={`${p.total_years_experience} yrs`} />
            <Fact label="Location" value={p.location || "Not stated"} />
            {p.education?.[0] && (
              <Fact
                label="Education"
                value={`${p.education[0].degree}${p.education[0].field_of_study ? `, ${p.education[0].field_of_study}` : ""}`}
                wide
              />
            )}
            {p.work_experience?.[0] && (
              <Fact label="Latest role" value={`${p.work_experience[0].position} at ${p.work_experience[0].company}`} wide />
            )}
          </dl>
          {p.skills?.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {p.skills.slice(0, 18).map((s) => (
                <li key={s}><Badge variant="neutral">{s}</Badge></li>
              ))}
            </ul>
          )}
        </Section>
      )}

      <Section title="Contact">
        <div className="space-y-2">
          <ContactRow icon={<Mail className="h-4 w-4" />} value={candidate.email}
            href={candidate.email ? `mailto:${candidate.email}` : undefined} onCopy={() => copy(candidate.email, "Email")} />
          <ContactRow icon={<Phone className="h-4 w-4" />} value={candidate.phone}
            href={candidate.phone ? `tel:${candidate.phone}` : undefined} onCopy={() => copy(candidate.phone, "Phone")} />
        </div>
      </Section>
    </div>
  );
}

const BAR: Record<string, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-muted-foreground",
};

function Scorecard({ rows }: { rows: CriterionResult[] }) {
  if (!rows.length) return <Empty />;
  return (
    <ul className="space-y-4">
      {rows.map((r) => (
        <li key={r.criterion} className="rounded-2xl border border-border p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold leading-snug text-foreground">{r.criterion}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {r.kind === "must" ? "Must-have" : "Nice-to-have"} · weight {r.weight}
              </p>
            </div>
            <span className="shrink-0 text-lg font-bold tabular-nums text-foreground">
              {r.score}<span className="text-sm font-medium text-muted-foreground">/10</span>
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className={cn("h-full rounded-full", BAR[scoreTone(r.score)])} style={{ width: `${Math.max(3, r.score * 10)}%` }} />
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{r.reasoning}</p>
          {r.evidence.length > 0 ? (
            <ul className="mt-2.5 space-y-1.5">
              {r.evidence.map((q, i) => (
                <li key={i} className="flex gap-2 rounded-xl bg-primary/5 px-3 py-2 text-sm text-foreground">
                  <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                  <span>{q}</span>
                  <ShieldCheck className="ml-auto mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-label="Quote verified in the CV" />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-xs italic text-muted-foreground">No supporting quote in the CV.</p>
          )}
        </li>
      ))}
    </ul>
  );
}

function Verification({ candidate }: { candidate: Partial<Candidate> }) {
  const v = candidate.verification;
  const first = v?.first_pass;
  if (!first) return <Empty />;
  const passed = first.verdict === "pass";
  return (
    <div className="space-y-6">
      <div className={cn("flex items-start gap-3 rounded-2xl border p-4",
        passed ? "border-success/25 bg-success/5" : "border-warning/30 bg-warning/5")}>
        {passed ? <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden />
          : <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />}
        <div>
          <p className="font-semibold text-foreground">
            {passed ? "Passed verification first time" : `Sent back to the Scorer ${v.revisions} time${v.revisions === 1 ? "" : "s"}`}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            The Verifier agent searched the CV for every quote the Scorer used, then audited each claim and score.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Metric label="Quotes found" value={`${first.quotes_found}/${first.quotes_checked}`} />
        <Metric label="Claims flagged" value={first.unsupported_claims.length} />
        <Metric label="Scores flagged" value={first.wrong_scores.length} />
      </div>

      <Problems pass={first} />

      {v.revisions > 0 && v.final && (
        <Section title="After revision" icon={<RotateCcw className="h-4 w-4 text-primary" />}>
          <p className="text-sm text-muted-foreground">
            The re-check found {v.final.quotes_found}/{v.final.quotes_checked} quotes in the CV, verdict{" "}
            <span className="font-semibold text-foreground">{v.final.verdict}</span>. Claims that stayed unsupported
            were removed and scores without a verified quote were capped at 3.
          </p>
        </Section>
      )}

      {candidate.blind_mode && (
        <Section title="Blind mode" icon={<EyeOff className="h-4 w-4 text-muted-foreground" />}>
          <p className="text-sm text-muted-foreground">
            Scored without identity details. Removed before scoring:{" "}
            {candidate.redactions?.length ? candidate.redactions.join(", ") : "nothing needed removing"}.
          </p>
        </Section>
      )}
    </div>
  );
}

function Problems({ pass }: { pass: VerificationPass }) {
  const items = [
    ...pass.missing_quotes.map((m) => ({ k: "Quote not in CV", t: `“${m.quote}”`, d: m.criterion })),
    ...pass.unsupported_claims.map((c) => ({ k: "Unsupported claim", t: c.claim, d: c.issue })),
    ...pass.wrong_scores.map((w) => ({ k: "Score corrected", t: `${w.criterion}: ${w.given_score} → about ${w.suggested_score}`, d: w.issue })),
  ];
  if (!items.length) return null;
  return (
    <Section title="What the Verifier caught" icon={<ShieldAlert className="h-4 w-4 text-warning" />}>
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="rounded-xl border border-border px-3 py-2.5 text-sm">
            <span className="text-xs font-semibold uppercase tracking-wide text-warning">{it.k}</span>
            <p className="mt-0.5 text-foreground">{it.t}</p>
            <p className="mt-0.5 text-muted-foreground">{it.d}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Interview({ candidate }: { candidate: Partial<Candidate> }) {
  const qs = candidate.interview_questions ?? [];
  if (!qs.length) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
        <MessagesSquare className="h-6 w-6 text-muted-foreground" aria-hidden />
        <p className="text-sm text-muted-foreground">
          Interview questions are written for the top 3 candidates scoring 5.0 or more.
        </p>
      </div>
    );
  }
  return (
    <ol className="space-y-3">
      {qs.map((q, i) => (
        <li key={i} className="rounded-2xl border border-border p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Q{i + 1} · {q.targets}
          </p>
          <p className="mt-1.5 text-sm font-medium leading-relaxed text-foreground">{q.question}</p>
          <p className="mt-2 flex gap-2 text-sm text-muted-foreground">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
            {q.good_answer}
          </p>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ bits */

function Section({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {icon}
        {title}
      </h3>
      {children}
    </div>
  );
}

function Fact({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : undefined}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium text-foreground">{value}</dd>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface-muted/60 px-3 py-3 text-center">
      <p className="text-xl font-bold tabular-nums text-foreground">{value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function ContactRow({ icon, value, href, onCopy }: {
  icon: React.ReactNode; value: string | undefined; href?: string; onCopy: () => void;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(id);
  }, [copied]);

  if (!value) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-border bg-surface-muted px-3.5 py-2.5 text-sm text-muted-foreground">
        <span>{icon}</span>
        Not provided
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm">
      <span className="text-primary">{icon}</span>
      {href ? (
        <a href={href} className="min-w-0 flex-1 truncate text-foreground hover:text-primary">{value}</a>
      ) : (
        <span className="min-w-0 flex-1 truncate text-foreground">{value}</span>
      )}
      <button
        onClick={() => { onCopy(); setCopied(true); }}
        className="grid h-8 w-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label={copied ? "Copied" : "Copy"}
      >
        {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

function Empty() {
  return <p className="text-sm text-muted-foreground">Not available for this candidate.</p>;
}
