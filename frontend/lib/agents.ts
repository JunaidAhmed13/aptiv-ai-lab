import {
  FileSearch,
  ScanText,
  EyeOff,
  Scale,
  ShieldCheck,
  MessagesSquare,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export interface AgentMeta {
  name: string; // must match the backend trace "agent" field
  short: string;
  role: string;
  icon: LucideIcon;
  tone: string; // monochrome chip classes (active state applies AI gradient at render time)
  isAgent: boolean; // true = LLM agent, false = deterministic tool / system
}

const NEUTRAL_CHIP = "bg-surface-muted text-foreground-secondary border border-border";

export const AGENTS: AgentMeta[] = [
  {
    name: "JD Analyst",
    short: "JD Analyst",
    role: "Turns the job description into a weighted rubric of must-haves and nice-to-haves.",
    icon: FileSearch,
    tone: NEUTRAL_CHIP,
    isAgent: true,
  },
  {
    name: "CV Parser",
    short: "CV Parser",
    role: "Extracts a structured profile from each CV: jobs, education, skills, years.",
    icon: ScanText,
    tone: NEUTRAL_CHIP,
    isAgent: true,
  },
  {
    name: "Blind mode",
    short: "Blind mode",
    role: "Removes name, contact details, gender words and personal fields before scoring.",
    icon: EyeOff,
    tone: NEUTRAL_CHIP,
    isAgent: false,
  },
  {
    name: "Scorer",
    short: "Scorer",
    role: "Scores every rubric criterion 0-10, backing each score with exact quotes from the CV.",
    icon: Scale,
    tone: NEUTRAL_CHIP,
    isAgent: true,
  },
  {
    name: "Verifier",
    short: "Verifier",
    role: "Checks every quote against the CV with a search tool, audits claims and scores, and sends bad evaluations back to the Scorer.",
    icon: ShieldCheck,
    tone: NEUTRAL_CHIP,
    isAgent: true,
  },
  {
    name: "Interviewer",
    short: "Interviewer",
    role: "Writes tailored interview questions for the shortlist, aimed at each candidate's gaps.",
    icon: MessagesSquare,
    tone: NEUTRAL_CHIP,
    isAgent: true,
  },
];

export const PIPELINE_META: AgentMeta = {
  name: "Pipeline",
  short: "Pipeline",
  role: "Orchestration",
  icon: Workflow,
  tone: NEUTRAL_CHIP,
  isAgent: false,
};

export function agentMeta(name: string): AgentMeta {
  return AGENTS.find((a) => a.name === name) ?? { ...PIPELINE_META, name, short: name };
}
