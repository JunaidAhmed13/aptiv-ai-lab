"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  X,
  Check,
  Mail,
  Phone,
  Briefcase,
  StickyNote,
  Copy,
  ShieldCheck,
  ShieldAlert,
  RotateCcw,
  EyeOff,
  MessagesSquare,
  Lightbulb,
} from "lucide-react";
import type { Candidate, CriterionResult, VerificationPass } from "@/lib/types";
import { QUALIFIED_THRESHOLD } from "@/lib/types";
import { normalizeScore, isQualified, splitPhrases } from "@/lib/score";
import { ScoreRing } from "./score-badge";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

type Tab = "overview" | "scorecard" | "verification" | "interview";

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Slide-over detail drawer for a single candidate. */
export function CandidateDetail({
  candidate,
  onClose,
}: {
  candidate: Partial<Candidate> | null;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const reduced = useReducedMotion();
  const [tab, setTab] = useState<Tab>("overview");
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({
    overview: null,
    scorecard: null,
    verification: null,
    interview: null,
  });
  const open = candidate !== null;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const panelRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const candidateKey = candidate?.source_file ?? candidate?.full_name ?? candidate?.email ?? "";

  useEffect(() => {
    if (!open) return;
    setTab("overview");
  }, [open, candidateKey]);

  useEffect(() => {
    if (!open) return;
    lastFocusedRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusId = window.requestAnimationFrame(() => closeBtnRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const items = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(focusId);
      window.removeEventListener("keydown", onKey);
      lastFocusedRef.current?.focus?.();
    };
  }, [open]);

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
      toast({
        title: "Couldn't copy",
        description: "Your browser blocked clipboard access.",
        variant: "error",
      });
    }
  };

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "scorecard", label: "Scorecard", count: candidate?.criteria?.length },
    { id: "verification", label: "Verification" },
    { id: "interview", label: "Interview", count: candidate?.interview_questions?.length || undefined },
  ];

  const onTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const order = tabs.map((t) => t.id);
    const idx = order.indexOf(tab);
    let nextIdx = idx;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % order.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + order.length) % order.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = order.length - 1;
    else return;

    e.preventDefault();
    const nextTab = order[nextIdx];
    setTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  return (
    <AnimatePresence>
      {open && candidate && (
        <motion.div
          key="candidate-drawer-backdrop"
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.2, ease: EASE_OUT }}
          onClick={onClose}
          aria-hidden
        />
      )}
      {open && candidate && (
        <motion.aside
          ref={panelRef}
          key="candidate-drawer-panel"
          className="fixed inset-y-0 right-0 top-0 z-50 flex h-dvh w-full max-w-[560px] flex-col border-l border-border bg-surface shadow-drawer dark:shadow-none"
          initial={reduced ? { x: 0, opacity: 0 } : { x: "100%" }}
          animate={{ x: 0, opacity: 1 }}
          exit={reduced ? { x: 0, opacity: 0 } : { x: "100%" }}
          transition={{ duration: reduced ? 0 : 0.24, ease: EASE_OUT }}
          role="dialog"
          aria-modal="true"
          aria-label={`Candidate detail: ${name}`}
        >
            {/* Header */}
            <div className="border-b border-border px-6 pt-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-4">
                  <ScoreRing score={candidate.overall_fit_score} size={56} />
                  <div className="min-w-0 pt-0.5">
                    <h2 className="truncate text-lg font-medium tracking-[-0.015em] text-foreground">
                      {name}
                    </h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      <span className="truncate">
                        {candidate.profile?.headline || candidate.position || "Position not specified"}
                      </span>
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {score === null ? (
                        <Badge variant="neutral">No score</Badge>
                      ) : qualified ? (
                        <Badge variant="success">Qualified</Badge>
                      ) : (
                        <Badge variant="neutral">Below threshold</Badge>
                      )}
                      {candidate.recommendation && (
                        <Badge variant="neutral">{candidate.recommendation}</Badge>
                      )}
                      {candidate.must_have_cap_applied && (
                        <Badge variant="danger">Missing a must-have</Badge>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={onClose}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/20"
                  aria-label="Close detail"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>

              <div
                className="-mb-px mt-5 flex gap-1 overflow-x-auto no-scrollbar"
                role="tablist"
                aria-label="Candidate sections"
                onKeyDown={onTabKeyDown}
              >
                {tabs.map((t) => {
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      ref={(el) => {
                        tabRefs.current[t.id] = el;
                      }}
                      type="button"
                      id={`candidate-tab-${t.id}`}
                      role="tab"
                      aria-selected={active}
                      aria-controls={`candidate-panel-${t.id}`}
                      tabIndex={active ? 0 : -1}
                      onClick={() => setTab(t.id)}
                      className={cn(
                        "relative flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-2.5 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground/20 sm:px-3 sm:text-sm",
                        active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span>{t.label}</span>
                      {t.count ? (
                        <span className="hidden rounded-md bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] tabular-nums leading-none text-muted-foreground sm:inline-flex">
                          {t.count}
                        </span>
                      ) : null}
                      {active && (
                        <motion.span
                          key="tab-underline"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          className="absolute inset-x-0 bottom-0 h-[2px] origin-center bg-foreground"
                          transition={{ duration: reduced ? 0 : 0.18, ease: EASE_OUT }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Body */}
            <div
              id={`candidate-panel-${tab}`}
              role="tabpanel"
              aria-labelledby={`candidate-tab-${tab}`}
              className="flex-1 overflow-y-auto p-6"
            >
              {tab === "overview" && <Overview candidate={candidate} copy={copy} />}
              {tab === "scorecard" && <Scorecard rows={candidate.criteria ?? []} />}
              {tab === "verification" && <Verification candidate={candidate} />}
              {tab === "interview" && <Interview candidate={candidate} />}
            </div>
        </motion.aside>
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
      <Section title="Strengths">
        {strengths.length ? (
          <ul className="space-y-2">
            {strengths.map((s, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-success" aria-hidden />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty />
        )}
      </Section>

      <Section title="Concerns and gaps">
        {concerns.length ? (
          <ul className="space-y-2">
            {concerns.map((c, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground-secondary"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-warning" aria-hidden />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty />
        )}
      </Section>

      {candidate.final_notes && (
        <Section title="Final notes" icon={<StickyNote className="h-3.5 w-3.5" aria-hidden />}>
          <p className="text-sm leading-relaxed text-foreground-secondary">{candidate.final_notes}</p>
        </Section>
      )}

      {p && (
        <Section title="Profile">
          <dl className="grid grid-cols-2 gap-4 rounded-xl border border-border bg-surface-muted/40 p-4 text-sm">
            <Fact label="Experience" value={`${p.total_years_experience} yrs`} mono />
            <Fact label="Location" value={p.location || "Not stated"} />
            {p.education?.[0] && (
              <Fact
                label="Education"
                value={`${p.education[0].degree}${p.education[0].field_of_study ? `, ${p.education[0].field_of_study}` : ""}`}
                wide
              />
            )}
            {p.work_experience?.[0] && (
              <Fact
                label="Latest role"
                value={`${p.work_experience[0].position} at ${p.work_experience[0].company}`}
                wide
              />
            )}
          </dl>
          {p.skills?.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {p.skills.slice(0, 18).map((s) => (
                <li
                  key={s}
                  className="rounded-md border border-border bg-surface-muted px-2 py-0.5 text-xs text-foreground-secondary"
                >
                  {s}
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      <Section title="Contact">
        <div className="space-y-2">
          <ContactRow
            icon={<Mail className="h-4 w-4" aria-hidden />}
            value={candidate.email}
            href={candidate.email ? `mailto:${candidate.email}` : undefined}
            onCopy={() => copy(candidate.email, "Email")}
          />
          <ContactRow
            icon={<Phone className="h-4 w-4" aria-hidden />}
            value={candidate.phone}
            href={candidate.phone ? `tel:${candidate.phone}` : undefined}
            onCopy={() => copy(candidate.phone, "Phone")}
          />
        </div>
      </Section>
    </div>
  );
}

function Scorecard({ rows }: { rows: CriterionResult[] }) {
  if (!rows.length) return <Empty />;
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const highFit = r.score >= QUALIFIED_THRESHOLD;
        const scale = Math.max(0.03, Math.min(1, r.score / 10));
        return (
          <li key={r.criterion} className="rounded-xl border border-border bg-surface-muted/30 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium leading-snug text-foreground">{r.criterion}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {r.kind === "must" ? "Must-have" : "Nice-to-have"}
                  <span className="mx-1.5 text-border-strong">·</span>
                  <span className="font-mono tabular-nums">weight {r.weight}</span>
                </p>
              </div>
              <span className="shrink-0 font-mono text-base font-medium tabular-nums text-foreground">
                {r.score}
                <span className="text-xs font-normal text-muted-foreground">/10</span>
              </span>
            </div>

            <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-surface-elevated">
              <div
                className={cn(
                  "h-full w-full origin-left rounded-full",
                  highFit ? "ai-bar-gradient" : "bg-foreground/40"
                )}
                style={{ transform: `scaleX(${scale})` }}
              />
            </div>

            <p className="mt-3 text-sm leading-relaxed text-foreground-secondary">{r.reasoning}</p>

            {r.evidence.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {r.evidence.map((q, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 rounded-r-md border-l-2 border-border-strong bg-surface-muted/50 px-3 py-2 text-sm leading-relaxed text-foreground"
                  >
                    <span className="min-w-0 flex-1">&ldquo;{q}&rdquo;</span>
                    <ShieldCheck
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
                      aria-label="Quote verified in the CV"
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2.5 text-xs text-muted-foreground">No supporting quote in the CV.</p>
            )}
          </li>
        );
      })}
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
      <div
        className={cn(
          "flex items-start gap-3 rounded-xl border bg-surface-muted/40 p-4",
          passed ? "border-success/25" : "border-warning/30"
        )}
      >
        {passed ? (
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
        ) : (
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
        )}
        <div>
          <p className="text-sm font-medium text-foreground">
            {passed
              ? "Passed verification first time"
              : `Sent back to the Scorer ${v.revisions} time${v.revisions === 1 ? "" : "s"}`}
          </p>
          <p className="mt-0.5 text-sm text-foreground-secondary">
            The Verifier searched the CV for every quote the Scorer used, then audited each claim
            and score.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <Metric label="Quotes found" value={`${first.quotes_found}/${first.quotes_checked}`} />
        <Metric label="Claims flagged" value={first.unsupported_claims.length} />
        <Metric label="Scores flagged" value={first.wrong_scores.length} />
      </div>

      <Problems pass={first} />

      {v.revisions > 0 && v.final && (
        <Section title="After revision" icon={<RotateCcw className="h-3.5 w-3.5" aria-hidden />}>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            The re-check found{" "}
            <span className="font-mono tabular-nums text-foreground">
              {v.final.quotes_found}/{v.final.quotes_checked}
            </span>{" "}
            quotes in the CV (verdict{" "}
            <span className="font-medium text-foreground">{v.final.verdict}</span>). Claims that
            stayed unsupported were removed and scores without a verified quote were capped at{" "}
            <span className="font-mono tabular-nums text-foreground">3</span>.
          </p>
        </Section>
      )}

      {candidate.blind_mode && (
        <Section title="Blind mode" icon={<EyeOff className="h-3.5 w-3.5" aria-hidden />}>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            Scored without identity details. Removed before scoring:{" "}
            {candidate.redactions?.length
              ? candidate.redactions.join(", ")
              : "nothing needed removing"}
            .
          </p>
        </Section>
      )}
    </div>
  );
}

function Problems({ pass }: { pass: VerificationPass }) {
  const items = [
    ...pass.missing_quotes.map((m) => ({
      label: "Quote not in CV",
      title: `“${m.quote}”`,
      detail: m.criterion,
      mono: false,
    })),
    ...pass.unsupported_claims.map((c) => ({
      label: "Unsupported claim",
      title: c.claim,
      detail: c.issue,
      mono: false,
    })),
    ...pass.wrong_scores.map((w) => ({
      label: "Score corrected",
      title: `${w.criterion}: ${w.given_score} → ${w.suggested_score}`,
      detail: w.issue,
      mono: true,
    })),
  ];

  if (!items.length) return null;

  return (
    <Section title="Flagged issues" icon={<ShieldAlert className="h-3.5 w-3.5 text-warning" aria-hidden />}>
      <ul className="space-y-2">
        {items.map((it, i) => (
          <li key={i} className="rounded-lg border border-border bg-surface-muted/30 px-3.5 py-3 text-sm">
            <span className="text-xs font-medium text-warning">{it.label}</span>
            <p className={cn("mt-1 text-foreground", it.mono && "font-mono text-[13px] tabular-nums")}>
              {it.title}
            </p>
            <p className="mt-0.5 text-foreground-secondary">{it.detail}</p>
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
      <div className="flex flex-col items-center gap-2.5 rounded-xl border border-dashed border-border px-6 py-12 text-center">
        <MessagesSquare className="h-5 w-5 text-muted-foreground" aria-hidden />
        <p className="max-w-xs text-sm text-muted-foreground">
          Interview questions are generated for the top{" "}
          <span className="font-mono tabular-nums text-foreground-secondary">3</span> candidates
          scoring{" "}
          <span className="font-mono tabular-nums text-foreground-secondary">5.0</span> or higher.
        </p>
      </div>
    );
  }

  return (
    <ol className="space-y-3">
      {qs.map((q, i) => (
        <li key={i} className="rounded-xl border border-border bg-surface-muted/30 p-4">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono font-medium tabular-nums text-foreground">Q{i + 1}</span>
            <span className="text-border-strong">·</span>
            <span className="text-muted-foreground">{q.targets}</span>
          </div>
          <p className="mt-2 text-sm font-medium leading-relaxed text-foreground">{q.question}</p>
          <p className="mt-3 flex items-start gap-2 border-t border-border pt-2.5 text-sm leading-relaxed text-foreground-secondary">
            <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
            <span>
              <span className="font-medium text-foreground-secondary">Good answer: </span>
              {q.good_answer}
            </span>
          </p>
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------ bits */

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {icon}
        {title}
      </h3>
      {children}
    </div>
  );
}

function Fact({
  label,
  value,
  wide,
  mono,
}: {
  label: string;
  value: string;
  wide?: boolean;
  mono?: boolean;
}) {
  return (
    <div className={wide ? "col-span-2" : undefined}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "mt-0.5 font-medium text-foreground",
          mono && "font-mono tabular-nums"
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-border bg-surface-muted/40 px-3 py-3 text-center">
      <p className="font-mono text-xl font-medium tabular-nums text-foreground">{value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function ContactRow({
  icon,
  value,
  href,
  onCopy,
}: {
  icon: React.ReactNode;
  value: string | undefined;
  href?: string;
  onCopy: () => void;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(id);
  }, [copied]);

  if (!value) {
    return (
      <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface-muted/40 px-3.5 py-2.5 text-sm text-muted-foreground">
        <span>{icon}</span>
        <span>Not provided</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm">
      <span className="text-muted-foreground">{icon}</span>
      {href ? (
        <a
          href={href}
          className="min-w-0 flex-1 truncate rounded-sm text-foreground transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
        >
          {value}
        </a>
      ) : (
        <span className="min-w-0 flex-1 truncate text-foreground">{value}</span>
      )}
      <button
        type="button"
        onClick={() => {
          onCopy();
          setCopied(true);
        }}
        className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/20"
        aria-label={copied ? "Copied" : "Copy"}
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-success" aria-hidden />
        ) : (
          <Copy className="h-3.5 w-3.5" aria-hidden />
        )}
      </button>
    </div>
  );
}

function Empty() {
  return <p className="text-sm text-muted-foreground">Not available for this candidate.</p>;
}
