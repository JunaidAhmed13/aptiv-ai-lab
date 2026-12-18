# DESIGN.md — Aptiv Frontend Design System

Single source of truth for the Aptiv frontend (`frontend/`). Every page and component builds strictly from these tokens and rules. No ad-hoc colors, radii, or spacing.

---

## 1. Research: 10 Patterns Borrowed from Premium AI Products

1. **Pure monochrome canvas + single AI signal (Gemini)** — Quiet black/white/grey chrome keeps focus on candidate evidence; the restrained blue-to-violet gradient appears *only* where AI is actively working, scoring, or invoked.
2. **1px hairline borders over heavy shadows (Linear)** — Dark-mode depth comes from tonal steps (`#0A0A0A` → `#111111` → `#171717`) and `white/8%` hairlines, avoiding blurry card shadows.
3. **Geist + Geist Mono data discipline (Vercel)** — Tight, neutral grotesk headings paired with `tabular-nums` monospace for scores, weights, timestamps, and counts so columns scan instantly.
4. **Live inline activity trace (Perplexity)** — Stream real step-by-step agent events (`JD Analyst → CV Parser → Blind mode → Scorer ⇄ Verifier → Interviewer`) with an animated active indicator and compact log lines.
5. **High-density, scannable table rows (Attio)** — Flat single-axis hairlines, rank numeral, name/role, slim score bar, right-aligned mono score, and subtle chevron instead of stacked puffy cards.
6. **Command-grade keyboard & focus affordances (Raycast)** — Crisp `focus-visible` rings, Escape-to-close drawers, predictable tab order, and zero-jank 150–200ms hover transitions.
7. **Calm, factual editorial tone (Notion AI)** — Short sentence-case headings, no exclamation marks, no hype words, and clear next-step guidance inside every empty/error state.
8. **Product-as-hero preview (Linear / Vercel)** — Show a realistic interactive preview of the actual ranked results UI and candidate scorecard right on the landing page, not decorative 3D blobs.
9. **Progressive disclosure drawer (Attio / Linear)** — Keep the ranked table calm; open deep evidence (Overview, Scorecard, Verification, Interview) in a crisp slide-over drawer.
10. **Strict motion restraint (Emil Kowalski / Linear)** — One easing curve (`cubic-bezier(0.22, 1, 0.36, 1)`), 150–300ms interactions, transform/opacity only, shimmer strictly for live AI work, full `prefers-reduced-motion` support.

---

## 2. Generic AI-Template Smells Audited & Fixed

| # | Smell Found (Before) | Fix |
|---|---|---|
| 1 | WebGL purple fluid blob + cursor glow + film noise behind hero (`liquid-blob.tsx`, `cursor-glow.tsx`) | Remove WebGL blob/noise completely; clean `#0A0A0A` / `#FAFAFA` surface with faint hairline dot grid (`opacity-[0.04]`) |
| 2 | Pill badge with `Sparkles` icon above centered hero + rotating gradient headline that wrapped awkwardly & stuck invisible at `opacity: 0` | Static, confident single-sentence headline with tight tracking and immediate render; remove sparkle pill & rotating text |
| 3 | Below-the-fold sections stuck invisible during screenshots/fast scroll (`whileInView` initial `opacity: 0`) | Keep content visible or animate softly with `viewport={{ once: true, amount: "some" }}` and safe initial readability |
| 4 | Glossy violet tile logo with 3D spring hover & purple drop shadow (`logo.tsx`, `icon.tsx`) | Flat monochrome geometric "A" mark (`#FAFAFA` on `#0A0A0A` / inverted) with crisp wordmark, no glow/tilt |
| 5 | Fake testimonial quote on auth page ("Rana Hassan, Northbridge, Birmingham") | Remove fake testimonial; replace with calm monochrome product workflow summary (5 agents, local execution, blind mode) |
| 6 | Rainbow/violet bento feature cards, icon box hover-scale, and `Pricing` fake tiers with "Most popular" gradient pill | Clean 12-column hairline grid sections; replace hype bento with crisp capability rows and replace fake 3-tier pricing visual slop with a quiet, honest CTA footer while preserving `#pricing` anchor if linked (actually keep a clean single-card open/local overview or minimal clean tier strip? Better: minimal monochrome honest access/CTA band — no fake prices/testimonials — or remove fake "$20/mo" claims per hard rule "Do not invent features, fake metrics, testimonials or logos") |
| 7 | `HowItWorks` shows generic 3 steps with giant ghosted numerals (`1, 2, 3`) | Show all **5 AI agents as a connected pipeline** (`JD Analyst → CV Parser → Scorer ⇄ Verifier → Interviewer`) with subtle beam + Blind mode tool step |
| 8 | Puffy `rounded-3xl` / `rounded-4xl` cards with colored shadows everywhere + `uppercase tracking-wide` labels | Disciplined radii (`6px` tags, `8px` controls, `12px` cards, `16px` panels/drawers), sentence-case labels, 1px hairline borders |
| 9 | Blind mode switch knob overflows right edge of track (`05_new_screening.png`) | Fix switch geometry: `h-5 w-9`, knob `h-4 w-4`, `translate-x-0.5` / `translate-x-[18px]` |
| 10 | Live `AgentPipeline` wraps `Interviewer` onto an orphan second row (`07_live_run.png`) | Responsive grid/flex row (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-6`) with crisp connectors and no orphan wrap on desktop |
| 11 | Score bars and `Must` pills use heavy purple/green/red fills across every row (`08_results_top.png`, `11_candidate_scorecard.png`) | Monochrome bars + hairline badges; subtle Gemini blue-to-violet gradient glow reserved ONLY for active AI running state, high-fit score glow (`>= 8.0`), and primary CTA hover |
| 12 | Default theme follows OS instead of dark default; Clerk `<Show>` hides CTA flash during load; `hook.cache` & literal indigo/violet classes in `globals.css` | Default theme = `dark`; crisp accessible CTA fallback; delete literal indigo/violet CSS hacks and legacy `coral` palette |

*(Note: To keep root MD count minimal, `frontend/app/layout.tsx` also drops the fake-testimonial auth layout. The `/sign-in` and `/sign-up` routes, `/dashboard`, `/dashboard/new`, `/dashboard/results/[id]`, and `/api/aptiv/[...path]` contracts are 100% preserved.)*

---

## 3. Color Tokens (Strict Monochrome + One AI Accent)

### Neutral Grey Scale (50–950)
| Token | Hex | RGB |
|---|---|---|
| `neutral-50` | `#FAFAFA` | `250 250 250` |
| `neutral-100` | `#F4F4F5` | `244 244 245` |
| `neutral-200` | `#E4E4E7` | `228 228 231` |
| `neutral-300` | `#D4D4D8` | `212 212 216` |
| `neutral-400` | `#A1A1AA` | `161 161 170` |
| `neutral-500` | `#85858E` | `133 133 142` |
| `neutral-600` | `#52525B` | `82 82 91` |
| `neutral-700` | `#3F3F46` | `63 63 70` |
| `neutral-800` | `#262626` | `38 38 38` |
| `neutral-900` | `#171717` | `23 23 23` |
| `neutral-925` | `#111111` | `17 17 17` |
| `neutral-950` | `#0A0A0A` | `10 10 10` |

### Semantic Surfaces & Text (Dark DEFAULT / Light)
| Variable | Dark Mode (Default) | Light Mode | Contrast Notes |
|---|---|---|---|
| `--background` | `#0A0A0A` (`10 10 10`) | `#FAFAFA` (`250 250 250`) | Page canvas |
| `--surface` | `#111111` (`17 17 17`) | `#FFFFFF` (`255 255 255`) | Cards, sidebar, drawer |
| `--surface-muted` | `#171717` (`23 23 23`) | `#F2F2F3` (`242 242 243`) | Hover, inputs, subtle bands |
| `--surface-elevated` | `#1F1F1F` (`31 31 31`) | `#E8E8EA` (`232 232 234`) | Active pills, tracks, pressed |
| `--foreground` | `#FAFAFA` (`250 250 250`) | `#0A0A0A` (`10 10 10`) | ~19:1 |
| `--foreground-secondary` | `#A3A3A3` (`163 163 163`) | `#525252` (`82 82 82`) | ~7.2:1 / ~7.5:1 |
| `--muted-foreground` | `#8C8C93` (`140 140 147`) | `#63636B` (`99 99 107`) | >= 5.0:1 (WCAG AA on surface & bg) |
| `--border` | `rgba(255,255,255,0.08)` | `rgba(10,10,10,0.08)` | Primary 1px hairline |
| `--border-strong` | `rgba(255,255,255,0.16)` | `rgba(10,10,10,0.16)` | Hover/focused hairline |
| `--primary` (UI button) | `#FAFAFA` (`250 250 250`) | `#0A0A0A` (`10 10 10`) | High-contrast monochrome fill |
| `--primary-foreground` | `#0A0A0A` (`10 10 10`) | `#FAFAFA` (`250 250 250`) | ~19:1 |

### Single Restrained AI Accent (Gemini Blue-to-Violet)
- Dark: `--ai-from: 78 130 238` (`#4E82EE`) → `--ai-to: 155 114 207` (`#9B72CF`)
- Light: `--ai-from: 59 111 216` (`#3B6FD8`) → `--ai-to: 117 82 196` (`#7552C4`)
- Gradient helper: `.ai-gradient` (`linear-gradient(120deg, rgb(var(--ai-from)), rgb(var(--ai-to)))`)
- **Strict usage allow-list**:
  1. Active AI agent running state (border beam / ring / live dot / active progress bar)
  2. AI score glow (subtle outer glow or arc gradient on top fit scores `>= 8.0` and score ring)
  3. Primary CTA hover (subtle gradient ring/bloom behind the monochrome button on hover)
  4. AI-processing shimmer (rubric generation, live screening skeleton)
- **Forbidden**: colored backgrounds on static sections, colored icons in static chrome, rainbow badges, gradient text on static headings/logo, glowing boxes on idle cards.

### Minimal Semantic Status (Restrained)
Keep semantic indicators quiet (dot + border tint or muted text, AA compliant):
- `--success`: Dark `#86D6AC` / Light `#166534` (verified quote check, online dot, complete state)
- `--warning`: Dark `#E2C275` / Light `#92400E` (verifier revision, warning notice)
- `--danger`: Dark `#F08A86` / Light `#B91C1C` (failed screening, error message, destructive hover)

---

## 4. Typography

- **UI Sans**: `Geist` (`--font-geist`, primary sans & display) with `Inter` fallback.
- **Mono**: `Geist_Mono` (`--font-geist-mono`) for scores, weights, ranks, elapsed times, trace timestamps, counts, and job IDs. Always `tabular-nums`.
- **Scale** (sentence case everywhere; NO uppercase tracked labels; NO weights > 600):
  - Display Hero: `clamp(2.5rem, 5.2vw, 4.25rem)`, line-height `1.05`, tracking `-0.035em`, weight `500`
  - Page Title / H1: `1.75rem–2rem` (`28–32px`), line-height `1.15`, tracking `-0.025em`, weight `500`
  - Section H2: `clamp(1.5rem, 2.8vw, 2.25rem)`, line-height `1.15`, tracking `-0.025em`, weight `500`
  - Card Title / H3: `0.9375rem–1rem` (`15–16px`), line-height `1.35`, weight `500`
  - Body: `0.875rem–0.9375rem` (`14–15px`), line-height `1.55`, weight `400`
  - Secondary / Caption: `0.8125rem` (`13px`), line-height `1.45`, weight `400`
  - Meta / Mono label: `0.75rem` (`12px`), line-height `1.35`, weight `400–500`, tracking `0`

---

## 5. Spacing, Grid, Radii, Elevation

- **Grid**: 4px base / 8px rhythm. All padding, margins, and gaps come from `4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128`.
- **Layout**: Landing sections in 12-column grid (`max-w-[1200px]`, `px-4 sm:px-6 lg:px-8`). Dashboard sidebar `240px` fixed on `lg+`, fluid main capped at `max-w-[1280px]`, `px-4 sm:px-6 lg:px-8 py-8`.
- **Radii** (nested rule: `inner = outer - padding`, min `4px`):
  - Tags / keycaps / small chips: `6px` (`rounded-md`)
  - Buttons / inputs / nav rows / file rows: `8px` (`rounded-lg`)
  - Cards / panels / dropzones: `12px` (`rounded-xl`)
  - Drawer / modals / showcase frame: `16px` (`rounded-2xl`)
  - Switches / dots / avatars: `9999px` (`rounded-full`)
- **Borders**: `1px solid var(--border)` everywhere. Active/hover moves to `--border-strong`.
- **Elevation**:
  - Dark mode: surface step + `1px` hairline (`shadow-none`).
  - Light mode: `0 1px 2px rgba(0,0,0,0.04)` subtle card lift, `0 16px 40px rgba(0,0,0,0.08)` floating drawer.
  - AI glow (only on active AI / CTA hover / top score `>= 8.0`): `0 0 24px -6px rgb(var(--ai-from) / 0.35), 0 0 32px -10px rgb(var(--ai-to) / 0.28)`.

---

## 6. Motion

- **Curve**: Single ease-out `[0.22, 1, 0.36, 1]` (`--ease-out`).
- **Durations**:
  - Hover / focus / toggle: `150ms`
  - Menus / popovers / tab indicator / drawer slide: `220ms–260ms`
  - Entrances / score bar fill / count-up: `280ms–600ms` (list stagger `40ms`, capped at `240ms`)
- **Rules**: Animate `transform`, `opacity`, `border-color`, `background-color`, `box-shadow` only. Never animate layout width/height (use `scaleX` for progress bars!). Respect `prefers-reduced-motion` globally in CSS and via `useReducedMotion()` in Framer Motion. Never leave content stuck at `opacity: 0` if `whileInView` hasn't fired — use `initial={{ opacity: 0, y: 12 }}` only for subtle hero mount or `viewport={{ once: true, amount: "some" }}`.

---

## 7. Component Rules

- **Buttons (`Button`)**: Primary = solid monochrome (`#FAFAFA` dark / `#0A0A0A` light) with subtle `.btn-ai-hover` Gemini gradient aura only on hover. Outline = transparent/surface + `1px` hairline. Ghost = transparent, subtle hover fill. Sizes: `sm` (`h-8`), `md` (`h-9`), `lg` (`h-11`).
- **Cards (`Card`)**: `rounded-xl border border-border bg-surface`. Zero heavy drop shadows in dark mode.
- **Badges (`Badge`)**: `rounded-md` (not oversized pills for data tags!), `12px` text, `font-medium`, hairline border. Quiet monochrome by default.
- **Scores (`ScoreRing` / `ScoreBadge`)**: Compact circular SVG progress ring (for drawer header / detail) and crisp mono chip (for rows), `tabular-nums`, with subtle AI gradient stroke/glow ONLY for `>= 8.0`.
- **Upload Dropzone (`UploadZone`)**: Clear focal centerpiece on `/dashboard/new`, `1px` dashed hairline, crisp icon, single-line drag cue, AI border-shimmer only while dragging or reading rubric.
- **Agent Pipeline (`AgentPipeline`)**: 6-step horizontal flow (`JD Analyst → CV Parser → Blind mode → Scorer → Verifier → Interviewer`) with animated AI beam connecting active steps, single-row layout on desktop (`lg:grid-cols-6`), responsive 2–3 cols on mobile/tablet.
- **Candidate Drawer (`CandidateDetail`)**: Slide-over right sheet (`max-w-[560px]`), `1px` left hairline, solid `--surface`, animated underline tabs (`Overview`, `Scorecard`, `Verification`, `Interview`), Esc to close, keyboard accessible.

---

## 8. Do / Don't

- **Do**: Keep 95% of every screen pure `#0A0A0A` / `#FAFAFA` / neutral greys.
- **Do**: Use `font-mono tabular-nums` for every number, score, weight, rank, and timestamp.
- **Do**: Make every empty and error state state the cause and the exact next action.
- **Do**: Test both dark (default) and light modes across 375, 768, 1280, and 1920 px.
- **Don't**: Add emojis, `Sparkles` pill badges, fake testimonials, fake metrics, or hype copy.
- **Don't**: Use the blue-to-violet gradient for static headings, logos, nav links, or random card tints.
- **Don't**: Touch anything in `backend/` or alter API contracts (`frontend/lib/types.ts`, `/api/aptiv/[...path]/route.ts`).
