"use client";

import { motion } from "framer-motion";
import {
  Target,
  ListChecks,
  ShieldCheck,
  Workflow,
  EyeOff,
  MessagesSquare,
} from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { cn } from "@/lib/utils";

// Bento rhythm: spans sum to 3 per row on lg (2+1 / 1+2 / 2+1), so the grid
// never leaves an empty cell. Wide cells get a soft brand tint for variation.
const FEATURES = [
  {
    icon: Target,
    title: "A rubric built from your JD",
    body: "The JD Analyst agent turns your job description into weighted must-haves and nice-to-haves. Review and edit it before a single CV is scored.",
    span: "lg:col-span-2",
    tinted: true,
  },
  {
    icon: ListChecks,
    title: "Every score shows its proof",
    body: "Each criterion is scored 0 to 10 with exact quotes from the CV. No quote, no high score.",
    span: "",
    tinted: false,
  },
  {
    icon: ShieldCheck,
    title: "A second agent checks the first",
    body: "The Verifier searches the CV for every quote and audits every claim. Anything made up goes back to be re-scored.",
    span: "",
    tinted: false,
  },
  {
    icon: Workflow,
    title: "Watch the agents work",
    body: "A live trace shows each agent's steps as they happen, and candidates join the ranking the moment they are done.",
    span: "lg:col-span-2",
    tinted: true,
  },
  {
    icon: EyeOff,
    title: "Blind mode against bias",
    body: "Names, contact details and gender words are removed before scoring, so candidates are judged on their work. Everything runs on a private local model.",
    span: "lg:col-span-2",
    tinted: false,
  },
  {
    icon: MessagesSquare,
    title: "Interview questions included",
    body: "Your shortlist arrives with questions aimed at each candidate's gaps, plus a CSV export.",
    span: "",
    tinted: false,
  },
];

export function Features() {
  return (
    <section id="features" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-display-md font-bold text-foreground">
            Spend your time on the right candidates.
          </h2>
          <p className="mt-4 max-w-xl text-lg text-muted-foreground">
            High-volume hiring needs more than keyword filters. Aptiv is a panel of AI
            agents that reads like a recruiter, checks its own work and shows its evidence.
          </p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ delay: (i % 3) * 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className={cn("h-full", f.span)}
            >
              <SpotlightCard
                className={cn(
                  "h-full p-6",
                  f.tinted &&
                    "bg-gradient-to-br from-primary/[0.045] via-surface to-accent/[0.045] dark:from-surface dark:via-surface dark:to-surface"
                )}
              >
                <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-105">
                  <f.icon className="h-5 w-5" aria-hidden />
                </div>
                <h3 className="text-lg font-semibold text-foreground">{f.title}</h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                  {f.body}
                </p>
              </SpotlightCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
