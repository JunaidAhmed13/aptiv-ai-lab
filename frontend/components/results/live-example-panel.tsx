"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, CheckCircle2, EyeOff, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/**
 * Sample candidate data for the interactive landing-page preview.
 * All names, quotes, scores, and contact details are fictional.
 * Weighted scores match the deterministic rubric math:
 * weights [5, 4, 3, 2] (total 14), must-have < 4 caps overall at 5.9,
 * and criterion score > 3 without a verified quote drops to 3.
 */
export type SampleCriterion = {
  name: string;
  tier: "Must" | "Nice";
  weight: number;
  score: number;
  quote: string | null;
  verified: boolean;
  note?: string;
};

export type SampleCandidate = {
  id: string;
  rank: number;
  name: string;
  role: string;
  score: number;
  rawScore: number;
  cappedReason?: string;
  statusLabel: string;
  revisions: number;
  quotesMatched: number;
  quotesTotal: number;
  summary: string;
  verifierNote: string;
  criteria: SampleCriterion[];
  questions: string[];
};

export const SAMPLE_ROLE = "Senior Backend Engineer";
export const SAMPLE_TOTAL_WEIGHT = 14;

export const SAMPLE_CANDIDATES: SampleCandidate[] = [
  {
    id: "hira-qureshi",
    rank: 1,
    name: "Hira Qureshi",
    role: SAMPLE_ROLE,
    score: 9.2,
    rawScore: 9.2,
    statusLabel: "Verified",
    revisions: 0,
    quotesMatched: 4,
    quotesTotal: 4,
    summary:
      "Consistent backend ownership across Go and Python services with clear PostgreSQL schema and event-queue evidence.",
    verifierNote:
      "All 4 quotes matched the redacted CV text above the 90% threshold. No unsupported claims flagged.",
    criteria: [
      {
        name: "Python & Go services",
        tier: "Must",
        weight: 5,
        score: 9,
        quote: "Built and maintained payment APIs in Go and Python serving 12k requests/sec across three regions.",
        verified: true,
      },
      {
        name: "PostgreSQL & data modeling",
        tier: "Must",
        weight: 4,
        score: 9,
        quote: "Led PostgreSQL partitioning migration that reduced p95 ledger write latency from 180 ms to 42 ms.",
        verified: true,
      },
      {
        name: "Distributed queues & APIs",
        tier: "Nice",
        weight: 3,
        score: 10,
        quote: "Designed idempotent Kafka consumer workers handling dead-letter retries with zero duplicate charges.",
        verified: true,
      },
      {
        name: "Production ownership",
        tier: "Nice",
        weight: 2,
        score: 9,
        quote: "Chaired weekly incident reviews, wrote runbooks, and mentored four engineers through on-call rotation.",
        verified: true,
      },
    ],
    questions: [
      "Walk through how you handled partial failures during the ledger partitioning rollout.",
      "How did you guarantee idempotency across Kafka consumer restarts?",
      "What changed in your team's incident reviews after you took over facilitation?",
    ],
  },
  {
    id: "daniyal-shah",
    rank: 2,
    name: "Daniyal Shah",
    role: SAMPLE_ROLE,
    score: 8.4,
    rawScore: 8.4,
    statusLabel: "Revised · 1 pass",
    revisions: 1,
    quotesMatched: 4,
    quotesTotal: 4,
    summary:
      "Strong core service and database track record. Initial evaluation was revised once after the Verifier flagged an overstated queue claim.",
    verifierNote:
      "Revision 1 applied: Verifier found no mention of multi-region Kafka federation in the CV; Scorer adjusted Distributed queues from 9 to 8 and cited verified RabbitMQ evidence.",
    criteria: [
      {
        name: "Python & Go services",
        tier: "Must",
        weight: 5,
        score: 9,
        quote: "Architected FastAPI and Go billing microservices processing 2.4M invoices per month.",
        verified: true,
      },
      {
        name: "PostgreSQL & data modeling",
        tier: "Must",
        weight: 4,
        score: 8,
        quote: "Owned relational schema design, indexing audits, and Alembic migrations on PostgreSQL 15.",
        verified: true,
      },
      {
        name: "Distributed queues & APIs",
        tier: "Nice",
        weight: 3,
        score: 8,
        quote: "Replaced nightly cron batches with RabbitMQ workers and webhook retries.",
        verified: true,
        note: "Adjusted 9 -> 8 on revision pass.",
      },
      {
        name: "Production ownership",
        tier: "Nice",
        weight: 2,
        score: 8,
        quote: "Maintained SLO alerts and cut average API rollback time from 25 minutes to under 6.",
        verified: true,
      },
    ],
    questions: [
      "How did you structure retry backoff and poison-message handling on RabbitMQ?",
      "Which PostgreSQL indexing audit yielded the largest drop in CPU load?",
      "Describe a billing outage where your rollback path prevented customer impact.",
    ],
  },
  {
    id: "mariam-tariq",
    rank: 3,
    name: "Mariam Tariq",
    role: SAMPLE_ROLE,
    score: 6.8,
    rawScore: 6.8,
    statusLabel: "Verified",
    revisions: 0,
    quotesMatched: 4,
    quotesTotal: 4,
    summary:
      "Solid backend fundamentals in Python and SQL. Lighter evidence on high-throughput async queues and on-call leadership.",
    verifierNote:
      "All 4 quotes matched the redacted CV text. Score diffs between Scorer and Verifier stayed within threshold.",
    criteria: [
      {
        name: "Python & Go services",
        tier: "Must",
        weight: 5,
        score: 7,
        quote: "Developed internal REST endpoints in Django and FastAPI for logistics tracking.",
        verified: true,
      },
      {
        name: "PostgreSQL & data modeling",
        tier: "Must",
        weight: 4,
        score: 7,
        quote: "Wrote complex SQL reporting views and normalized shipment tables in PostgreSQL.",
        verified: true,
      },
      {
        name: "Distributed queues & APIs",
        tier: "Nice",
        weight: 3,
        score: 6,
        quote: "Integrated Celery background tasks for PDF label generation and email dispatch.",
        verified: true,
      },
      {
        name: "Production ownership",
        tier: "Nice",
        weight: 2,
        score: 7,
        quote: "Added structured logging and Sentry alerts for the shipment service.",
        verified: true,
      },
    ],
    questions: [
      "Have you operated Celery queues under spike load, and how do you monitor backlog?",
      "Which trade-offs would you revisit in your shipment schema if traffic grew 10x?",
      "Tell me about a production bug caught by your Sentry alerts before users reported it.",
    ],
  },
  {
    id: "usman-javed",
    rank: 4,
    name: "Usman Javed",
    role: SAMPLE_ROLE,
    score: 5.9,
    rawScore: 6.0,
    cappedReason: "Must-have criterion below 4",
    statusLabel: "Must-have cap",
    revisions: 0,
    quotesMatched: 3,
    quotesTotal: 4,
    summary:
      "Strong Python API delivery, but no verifiable quote supported PostgreSQL experience. Deterministic rules lowered that criterion to 3 and capped overall fit at 5.9.",
    verifierNote:
      "Evidence gate triggered on PostgreSQL & data modeling: quoted claim could not be matched in the CV, lowering the score to 3. Weighted average 6.0 capped at 5.9.",
    criteria: [
      {
        name: "Python & Go services",
        tier: "Must",
        weight: 5,
        score: 8,
        quote: "Delivered Flask and FastAPI customer portal backends serving 40k monthly active users.",
        verified: true,
      },
      {
        name: "PostgreSQL & data modeling",
        tier: "Must",
        weight: 4,
        score: 3,
        quote: null,
        verified: false,
        note: "Evidence gate: no verified quote, lowered to 3.",
      },
      {
        name: "Distributed queues & APIs",
        tier: "Nice",
        weight: 3,
        score: 6,
        quote: "Built Redis-backed rate limiting and webhook forwarding endpoints.",
        verified: true,
      },
      {
        name: "Production ownership",
        tier: "Nice",
        weight: 2,
        score: 7,
        quote: "Automated Docker CI pipelines and staging smoke checks in GitHub Actions.",
        verified: true,
      },
    ],
    questions: [],
  },
];

type PanelTab = "scorecard" | "verification" | "interview";

const TABS: { id: PanelTab; label: string }[] = [
  { id: "scorecard", label: "Scorecard" },
  { id: "verification", label: "Verification" },
  { id: "interview", label: "Interview" },
];

function PreviewScoreRing({ score }: { score: number }) {
  const highFit = score >= 8;
  const r = 18;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - Math.max(0, Math.min(10, score)) / 10);
  const gradId = `preview-score-grad-${Math.round(score * 10)}`;

  return (
    <div
      className={cn(
        "relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-surface",
        highFit && "ai-score-glow"
      )}
      aria-label={`Overall score ${score.toFixed(1)} out of 10`}
    >
      <svg
        width="48"
        height="48"
        viewBox="0 0 48 48"
        className="-rotate-90"
        aria-hidden
      >
        {highFit && (
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgb(var(--ai-from))" />
              <stop offset="100%" stopColor="rgb(var(--ai-to))" />
            </linearGradient>
          </defs>
        )}
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke="rgb(var(--border-rgb) / 0.14)"
          strokeWidth="2.5"
        />
        <circle
          cx="24"
          cy="24"
          r={r}
          fill="none"
          stroke={highFit ? `url(#${gradId})` : "rgb(var(--foreground) / 0.7)"}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute font-mono text-[13px] font-medium tabular-nums text-foreground">
        {score.toFixed(1)}
      </span>
    </div>
  );
}

export function LiveExamplePanel({
  candidate,
}: {
  candidate?: SampleCandidate;
}) {
  const active = candidate ?? SAMPLE_CANDIDATES[0];
  const [tab, setTab] = useState<PanelTab>("scorecard");
  const tabRefs = useRef<Partial<Record<PanelTab, HTMLButtonElement | null>>>({});
  const reduce = useReducedMotion();

  const onTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = TABS.findIndex((t) => t.id === tab);
    let nextIdx = idx;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % TABS.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = TABS.length - 1;
    else return;
    e.preventDefault();
    const next = TABS[nextIdx].id;
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  const weightedTerms = active.criteria
    .map((c) => `${c.score}x${c.weight}`)
    .join(" + ");

  return (
    <div className="flex h-full flex-col bg-surface">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <PreviewScoreRing score={active.score} />
          <div className="min-w-0">
            <h3 className="truncate text-base font-medium tracking-[-0.015em] text-foreground">
              {active.name}
            </h3>
            <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
              {active.role}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {active.cappedReason ? (
            <Badge variant="warning">Must-have cap</Badge>
          ) : active.revisions > 0 ? (
            <Badge variant="neutral">
              <RotateCcw className="h-3 w-3" strokeWidth={1.5} aria-hidden />
              Revised 1x
            </Badge>
          ) : (
            <Badge variant="success">
              <CheckCircle2 className="h-3 w-3" strokeWidth={1.5} aria-hidden />
              Verified
            </Badge>
          )}
          <Badge variant="neutral">
            <EyeOff className="h-3 w-3" strokeWidth={1.5} aria-hidden />
            Blind-scored
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Candidate scorecard views"
        onKeyDown={onTabKeyDown}
        className="flex items-center gap-4 border-b border-border px-5"
      >
        {TABS.map((t) => {
          const isSelected = tab === t.id;
          return (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[t.id] = el;
              }}
              type="button"
              id={`example-tab-${t.id}`}
              role="tab"
              aria-selected={isSelected}
              aria-controls={`example-panel-${t.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setTab(t.id)}
              className={cn(
                "relative pb-2.5 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30",
                isSelected
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
              {isSelected && (
                <motion.span
                  layoutId="landing-example-tab-indicator"
                  transition={{ duration: reduce ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-x-0 bottom-0 h-[1.5px] bg-foreground"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div
        id={`example-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`example-tab-${tab}`}
        className="flex-1 p-5"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${active.id}-${tab}`}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: reduce ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
          >
            {tab === "scorecard" && (
              <div className="space-y-4">
                <p className="text-[13px] leading-[1.5] text-foreground-secondary">
                  {active.summary}
                </p>

                <div className="divide-y divide-border rounded-xl border border-border">
                  {active.criteria.map((c) => {
                    const highCriterion = c.score >= 8;
                    return (
                      <div key={c.name} className="p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-[13px] font-medium text-foreground">
                              {c.name}
                            </span>
                            <Badge variant="neutral">{c.tier}</Badge>
                            <span className="font-mono text-xs tabular-nums text-muted-foreground">
                              w{c.weight}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <div className="hidden h-1 w-16 overflow-hidden rounded-full bg-surface-elevated sm:block">
                              <div
                                className={cn(
                                  "h-full origin-left rounded-full",
                                  highCriterion
                                    ? "ai-bar-gradient"
                                    : "bg-foreground/65"
                                )}
                                style={{
                                  transform: `scaleX(${Math.max(0, Math.min(1, c.score / 10))})`,
                                }}
                              />
                            </div>
                            <span className="w-10 text-right font-mono text-xs font-medium tabular-nums text-foreground">
                              {c.score}/10
                            </span>
                          </div>
                        </div>

                        {c.quote ? (
                          <blockquote className="mt-2 flex items-start gap-2 border-l border-border-strong pl-3 text-[13px] leading-[1.45] text-foreground-secondary">
                            <span className="flex-1">&ldquo;{c.quote}&rdquo;</span>
                            <CheckCircle2
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
                              strokeWidth={1.5}
                              aria-label="Quote verified"
                            />
                          </blockquote>
                        ) : (
                          <div className="mt-2 flex items-start gap-2 border-l border-warning/40 pl-3 text-[13px] leading-[1.45] text-warning">
                            <AlertCircle
                              className="mt-0.5 h-3.5 w-3.5 shrink-0"
                              strokeWidth={1.5}
                              aria-hidden
                            />
                            <span>
                              {c.note ?? "No verified quote found in CV."}
                            </span>
                          </div>
                        )}

                        {c.quote && c.note && (
                          <p className="mt-1.5 pl-3 font-mono text-xs text-muted-foreground">
                            {c.note}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab === "verification" && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border border-border bg-surface-muted/40 p-3">
                    <p className="text-xs text-muted-foreground">Quotes matched</p>
                    <p className="mt-1 font-mono text-sm font-medium tabular-nums text-foreground">
                      {active.quotesMatched}/{active.quotesTotal}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-muted/40 p-3">
                    <p className="text-xs text-muted-foreground">Revise passes</p>
                    <p className="mt-1 font-mono text-sm font-medium tabular-nums text-foreground">
                      {active.revisions} / 1 max
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-muted/40 p-3">
                    <p className="text-xs text-muted-foreground">Final score</p>
                    <p className="mt-1 font-mono text-sm font-medium tabular-nums text-foreground">
                      {active.score.toFixed(1)} / 10
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Verifier audit log
                  </p>
                  <p className="mt-1.5 text-[13px] leading-[1.55] text-foreground-secondary">
                    {active.verifierNote}
                  </p>
                </div>

                <div className="rounded-xl border border-border p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Deterministic score calculation
                  </p>
                  <p className="mt-1.5 font-mono text-xs tabular-nums text-foreground">
                    ({weightedTerms}) / {SAMPLE_TOTAL_WEIGHT} ={" "}
                    {active.rawScore.toFixed(1)}
                    {active.cappedReason
                      ? ` -> capped at ${active.score.toFixed(1)} (${active.cappedReason})`
                      : ""}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Name, email, phone, URLs, personal lines, and gendered
                    pronouns were redacted before Scorer and Verifier saw this CV.
                  </p>
                </div>
              </div>
            )}

            {tab === "interview" && (
              <div className="space-y-3">
                {active.questions.length > 0 ? (
                  <>
                    <p className="text-[13px] text-foreground-secondary">
                      Sample gap-focused prompts generated for top shortlisted
                      candidates (full runs generate 5 questions per shortlisted
                      candidate).
                    </p>
                    <ol className="divide-y divide-border rounded-xl border border-border">
                      {active.questions.map((q, idx) => (
                        <li
                          key={q}
                          className="flex items-start gap-3 p-3.5 text-[13px] leading-[1.5] text-foreground"
                        >
                          <span className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground">
                            0{idx + 1}
                          </span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ol>
                  </>
                ) : (
                  <div className="rounded-xl border border-border bg-surface-muted/40 p-4">
                    <p className="text-[13px] font-medium text-foreground">
                      Not generated for rank #{active.rank}
                    </p>
                    <p className="mt-1.5 text-[13px] leading-[1.5] text-foreground-secondary">
                      Aptiv runs the Interviewer agent for the top 3 candidates
                      scoring 5.0 or higher. Because this candidate ranked #
                      {active.rank} under the must-have cap, no interview set was
                      generated.
                    </p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
