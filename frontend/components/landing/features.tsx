"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  EyeOff,
  MessagesSquare,
  Quote,
  ShieldCheck,
  Target,
} from "lucide-react";

const CAPABILITIES = [
  {
    icon: Target,
    title: "Editable JD rubric",
    body: "JD Analyst generates 4 to 7 weighted must-have and nice-to-have criteria. Edit weights and requirements before a single CV is scored.",
  },
  {
    icon: Quote,
    title: "Verbatim quote evidence",
    body: "Every criterion score must reference exact text from the CV. Any score above 3 without a verified quote drops to 3 in code.",
  },
  {
    icon: ShieldCheck,
    title: "Verifier re-score loop",
    body: "A separate Verifier checks quotes with fuzzy matching and audits claims. Flagged evaluations return to Scorer for one revision pass.",
  },
  {
    icon: Activity,
    title: "Live SSE trace",
    body: "Watch each agent execute over Server-Sent Events. Candidates join the ranked shortlist the moment their verification finishes.",
  },
  {
    icon: EyeOff,
    title: "Blind mode PII redaction",
    body: "Names, emails, phone numbers, URLs, personal lines, and gendered pronouns are stripped before scoring. PDFs stay in memory only.",
  },
  {
    icon: MessagesSquare,
    title: "Interview questions and CSV export",
    body: "The top three candidates scoring 5.0 or higher receive five gap-focused questions, and the full shortlist exports cleanly to CSV.",
  },
];

export function Features() {
  const reduce = useReducedMotion();

  return (
    <section id="features" className="border-t border-border py-20 sm:py-24">
      <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
        <div className="max-w-3xl">
          <h2 className="font-sans text-display-md font-medium tracking-[-0.025em] text-foreground">
            Built for evidence, not keyword matching.
          </h2>
          <p className="mt-3 text-[15px] leading-[1.55] text-foreground-secondary">
            Every rule that decides a rank runs in deterministic code you can
            inspect, paired with a private local model.
          </p>
        </div>

        <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((item, i) => (
            <motion.div
              key={item.title}
              initial={reduce ? false : { opacity: 0.99, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{
                delay: (i % 3) * 0.04,
                duration: 0.24,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="bg-surface p-6 transition-colors duration-150 hover:bg-surface-muted/50"
            >
              <item.icon
                className="h-4 w-4 text-foreground-secondary"
                strokeWidth={1.5}
                aria-hidden
              />
              <h3 className="mt-4 text-[15px] font-medium tracking-[-0.01em] text-foreground">
                {item.title}
              </h3>
              <p className="mt-2 text-[13px] leading-[1.55] text-foreground-secondary">
                {item.body}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
