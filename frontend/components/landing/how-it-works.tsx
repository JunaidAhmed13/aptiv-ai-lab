"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  EyeOff,
  FileSearch,
  MessagesSquare,
  RotateCcw,
  ScanText,
  Scale,
  ShieldCheck,
} from "lucide-react";

const PIPELINE = [
  {
    step: "01",
    name: "JD Analyst",
    icon: FileSearch,
    body: "Validates the job description and builds 4 to 7 weighted must-have and nice-to-have criteria.",
    meta: "DocCheck guard",
  },
  {
    step: "02",
    name: "CV Parser",
    icon: ScanText,
    body: "Extracts roles, education, skills, and dates in memory. Non-CV PDFs are skipped cleanly.",
    meta: "In-memory PDF",
  },
  {
    step: "03",
    name: "Scorer",
    icon: Scale,
    body: "Scores each rubric criterion 0 to 10 with verbatim quotes after blind mode strips PII.",
    meta: "Blind redaction",
  },
  {
    step: "04",
    name: "Verifier",
    icon: ShieldCheck,
    body: "Runs fuzzy quote checks and audits claims. Unverified scores loop back once to Scorer.",
    meta: "Quote match >= 90%",
  },
  {
    step: "05",
    name: "Interviewer",
    icon: MessagesSquare,
    body: "Writes five tailored, gap-focused questions for the top three candidates scoring 5.0 or higher.",
    meta: "Top 3 · score >= 5.0",
  },
];

export function HowItWorks() {
  const reduce = useReducedMotion();

  return (
    <section id="how-it-works" className="border-t border-border py-20 sm:py-24">
      <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
        <div className="max-w-3xl">
          <h2 className="font-sans text-display-md font-medium tracking-[-0.025em] text-foreground">
            Five verifying agents, one deterministic pipeline.
          </h2>
          <p className="mt-3 text-[15px] leading-[1.55] text-foreground-secondary">
            Every CV moves through the same sequence on a local model. Blind
            mode redacts personal details before scoring, and the Verifier sends
            unsupported claims back for one revision.
          </p>
        </div>

        {/* Connected horizontal pipeline rail (desktop) */}
        <div className="relative mt-12">
          <div
            aria-hidden
            className="relative mb-4 hidden items-center lg:grid lg:grid-cols-5 lg:gap-4"
          >
            {/* Full-width neutral hairline rail between center of first and last node */}
            <div className="pointer-events-none absolute inset-x-[10%] top-1/2 h-px -translate-y-1/2 bg-border-strong/60" />

            {PIPELINE.map((agent) => (
              <div key={agent.step} className="relative flex justify-center">
                <span className="grid h-6 w-6 place-items-center rounded-full border border-border-strong bg-surface font-mono text-[10px] tabular-nums text-muted-foreground">
                  {agent.step}
                </span>
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {PIPELINE.map((agent, i) => (
              <motion.div
                key={agent.name}
                initial={reduce ? false : { opacity: 0.99, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{
                  delay: i * 0.04,
                  duration: 0.28,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex flex-col rounded-xl border border-border bg-surface p-5 transition-colors duration-150 hover:border-border-strong"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs tabular-nums text-muted-foreground lg:hidden">
                    {agent.step}
                  </span>
                  <agent.icon
                    className="h-4 w-4 text-foreground-secondary"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                </div>
                <h3 className="mt-4 text-[15px] font-medium tracking-[-0.01em] text-foreground">
                  {agent.name}
                </h3>
                <p className="mt-2 text-[13px] leading-[1.5] text-foreground-secondary">
                  {agent.body}
                </p>
                <p className="mt-auto pt-4">
                  <span className="block border-t border-border pt-3 font-mono text-xs tabular-nums text-muted-foreground">
                    {agent.meta}
                  </span>
                </p>
              </motion.div>
            ))}
          </div>

          {/* Revise loop + Blind mode + deterministic rules strip */}
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-border bg-surface-muted/40 px-4 py-3 text-[13px] text-foreground-secondary lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="inline-flex items-center gap-2 text-foreground">
                <RotateCcw
                  className="h-3.5 w-3.5 text-foreground-secondary"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <span>Verifier to Scorer revise loop (max 1 pass)</span>
              </span>
              <span className="hidden text-muted-foreground sm:inline" aria-hidden>
                ·
              </span>
              <span className="inline-flex items-center gap-2">
                <EyeOff
                  className="h-3.5 w-3.5 text-foreground-secondary"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <span>Blind mode runs deterministically before scoring</span>
              </span>
            </div>
            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              Must &lt; 4 caps at 5.9 · No quote &gt; 3 lowers to 3
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
