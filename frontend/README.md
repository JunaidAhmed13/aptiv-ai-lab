# Aptiv frontend

Next.js 15 website for Aptiv: landing page, dashboard, upload with rubric editor, live agent view, and results.
It talks to the Python agent backend in `../backend` through one secure server route.

## Stack
Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS (light + neutral dark mode), Framer Motion,
Clerk (sign-in), TanStack Query, lucide-react. WebGL fluid hero (`components/liquid-blob.tsx`) and cursor glow
(`components/effects/cursor-glow.tsx`).

## How it connects
- The browser only calls `/api/aptiv/*` (`app/api/aptiv/[...path]/route.ts`).
- That route checks the Clerk session, allows only known backend paths, and adds `X-API-Key` and `X-User-Id`
  on the server before forwarding to `BACKEND_URL`. The browser never sees the key.
- Live progress uses Server-Sent Events from `/api/aptiv/jobs/{id}/events` (`lib/use-job-stream.ts`).

## Pages
| Route | What |
|---|---|
| `/` | Landing page |
| `/dashboard` | Screening history (from Supabase via the backend), stats, AI engine status |
| `/dashboard/new` | Upload JD + CVs, optional rubric preview/edit, blind mode switch |
| `/dashboard/results/[id]` | Live agent run while working, then ranked results, rubric, candidate tabs (Overview, Scorecard, Verification, Interview), CSV export, agent trace |

## Environment (`.env.local`, see `.env.example`)
| Variable | Meaning |
|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk sign-in |
| `BACKEND_URL` | Python backend, e.g. `http://127.0.0.1:8000` (server-only) |
| `BACKEND_API_KEY` | Must equal `BACKEND_API_KEY` in `backend/.env` (server-only) |
| `AUTH_DISABLED` | `true` = local testing without sign-in. **Never set on a deployed site.** |

## Run
```powershell
npm install
npm run dev      # http://localhost:3000 (backend and Ollama must be running, see ../start-all.ps1)
npm run build    # production build check
```
