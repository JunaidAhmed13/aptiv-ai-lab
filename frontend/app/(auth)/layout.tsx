import Link from "next/link";
import { Logo } from "@/components/logo";

const PIPELINE = [
  {
    step: "01",
    name: "JD Analyst",
    summary: "Builds a weighted rubric of must-have and nice-to-have criteria.",
  },
  {
    step: "02",
    name: "CV Parser",
    summary: "Extracts structured roles, education, skills, and experience.",
  },
  {
    step: "03",
    name: "Scorer",
    summary: "Scores every criterion 0-10 using verbatim CV quotes.",
  },
  {
    step: "04",
    name: "Verifier",
    summary: "Checks quotes against source text and audits high or low scores.",
  },
  {
    step: "05",
    name: "Interviewer",
    summary: "Drafts five tailored questions for top-scoring candidates.",
  },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-2">
      <div className="hidden flex-col justify-between border-r border-border bg-surface p-10 lg:flex">
        <Link
          href="/"
          aria-label="Aptiv home"
          className="w-fit rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <Logo size="md" />
        </Link>

        <div className="max-w-md">
          <h1 className="text-[24px] font-medium leading-[1.2] tracking-[-0.025em] text-foreground">
            Evidence-based CV screening on local hardware
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-foreground-secondary">
            Five sequential agents evaluate each candidate against your rubric,
            strip personal identifiers before scoring, and verify every quote.
          </p>

          <ol className="mt-8 divide-y divide-border border-y border-border">
            {PIPELINE.map((item) => (
              <li key={item.step} className="flex items-baseline gap-4 py-3">
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {item.step}
                </span>
                <span className="w-24 shrink-0 text-[13px] font-medium text-foreground">
                  {item.name}
                </span>
                <span className="text-[13px] leading-[1.45] text-foreground-secondary">
                  {item.summary}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <p className="text-xs text-muted-foreground">
          CV PDFs are read in memory and never stored.
        </p>
      </div>

      <div className="flex flex-col items-center justify-center bg-background px-4 py-12 sm:px-8">
        <div className="mb-8 lg:hidden">
          <Link
            href="/"
            aria-label="Aptiv home"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30"
          >
            <Logo size="md" />
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}
