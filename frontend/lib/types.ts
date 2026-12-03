/** Types shared with the Aptiv Python backend (see backend/README.md, "API"). */

export interface CriterionResult {
  criterion: string;
  kind: "must" | "nice";
  weight: number;
  score: number;
  evidence: string[];
  reasoning: string;
}

export interface VerificationPass {
  quotes_checked: number;
  quotes_found: number;
  missing_quotes: { criterion: string; quote: string; similarity: number }[];
  unsupported_claims: { claim: string; issue: string }[];
  wrong_scores: { criterion: string; given_score: number; suggested_score: number; issue: string }[];
  verdict: "pass" | "revise";
  model_checked: boolean;
}

export interface InterviewQuestion {
  question: string;
  targets: string;
  good_answer: string;
}

export interface CandidateProfile {
  headline: string;
  location: string;
  total_years_experience: number;
  skills: string[];
  certifications: string[];
  languages: string[];
  education: { degree: string; field_of_study: string; institution: string; end_year: string }[];
  work_experience: {
    company: string;
    position: string;
    start_date: string;
    end_date: string;
    highlights: string[];
  }[];
}

/** One candidate evaluation. The first block is the original contract. */
export interface Candidate {
  full_name: string;
  email: string;
  phone: string;
  position: string;
  overall_fit_score: number;
  recommendation: string;
  /** Comma-separated phrases. */
  strengths: string;
  /** Comma-separated phrases. */
  concerns_or_gaps: string;
  final_notes: string;
  /** yyyyMMdd-HHmmss */
  submitted_date: string;

  rank?: number;
  source_file?: string;
  semantic_match?: number | null;
  must_have_cap_applied?: boolean;
  criteria?: CriterionResult[];
  verification?: {
    first_pass: VerificationPass | null;
    final: VerificationPass | null;
    revisions: number;
  };
  blind_mode?: boolean;
  redactions?: string[];
  interview_questions?: InterviewQuestion[];
  profile?: CandidateProfile;
}

export interface RubricCriterion {
  name: string;
  description: string;
  kind: "must" | "nice";
  weight: number;
}

export interface Rubric {
  role_title: string;
  seniority: "intern" | "junior" | "mid" | "senior" | "lead" | "unspecified";
  min_years_experience: number;
  criteria: RubricCriterion[];
}

export type JobStatus = "queued" | "running" | "done" | "failed" | "cancelled";

export interface JobSummary {
  id: string;
  label: string;
  jd_file_name: string | null;
  cv_count: number;
  status: JobStatus;
  blind_mode: boolean;
  model: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
  duration_s: number | null;
  error: string | null;
  summary: { ranked: number; failed: number; qualified: number; top_score: number | null } | null;
}

export interface TraceEvent {
  seq?: number;
  t: number;
  agent: string;
  event: string;
  message: string;
  data?: Record<string, unknown>;
}

export interface Job extends JobSummary {
  rubric: Rubric | null;
  candidates: Partial<Candidate>[];
  events: TraceEvent[];
  errors: { file: string; error: string }[];
}

export interface Health {
  ollama: string;
  chat_model: string;
  chat_model_ready: boolean;
  embed_model: string;
  embed_model_ready: boolean;
  storage: string;
  queue_length: number | null;
}

export const QUALIFIED_THRESHOLD = 8;
