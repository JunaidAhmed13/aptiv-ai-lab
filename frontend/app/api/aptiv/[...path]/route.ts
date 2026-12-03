import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

/**
 * Server-side proxy to the Aptiv Python backend.
 *
 * The browser only ever talks to /api/aptiv/*. This route:
 *  1. requires a Clerk session (middleware also protects it),
 *  2. only forwards an allow-list of backend paths and methods,
 *  3. adds the shared secret (X-API-Key) and the signed-in user's id
 *     (X-User-Id) on the server. Neither value can be set by the browser,
 *  4. streams the response back (needed for the live SSE progress feed).
 *
 * BACKEND_URL and BACKEND_API_KEY are server-only env vars (no NEXT_PUBLIC_).
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const ROUTES: { method: string; pattern: RegExp }[] = [
  { method: "GET", pattern: /^health$/ },
  { method: "POST", pattern: /^rubric$/ },
  { method: "GET", pattern: /^jobs$/ },
  { method: "POST", pattern: /^jobs$/ },
  { method: "GET", pattern: new RegExp(`^jobs/${UUID}$`) },
  { method: "DELETE", pattern: new RegExp(`^jobs/${UUID}$`) },
  { method: "GET", pattern: new RegExp(`^jobs/${UUID}/events$`) },
  { method: "POST", pattern: new RegExp(`^jobs/${UUID}/cancel$`) },
];

/**
 * Where the backend lives. Locally: BACKEND_URL. When deployed: the laptop's current
 * tunnel URL, which the backend publishes to Supabase (table runtime_config) on start.
 * Cached for 20 s so the lookup costs nothing on most requests.
 */
let cachedUrl: { value: string; at: number } | null = null;
async function backendUrl(): Promise<string | null> {
  if (process.env.BACKEND_URL) return process.env.BACKEND_URL;
  if (cachedUrl && Date.now() - cachedUrl.at < 20_000) return cachedUrl.value;
  const sb = process.env.SUPABASE_URL;
  const anon = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!sb || !anon) return null;
  try {
    const res = await fetch(`${sb}/rest/v1/runtime_config?key=eq.backend_url&select=value`, {
      headers: { apikey: anon },
      cache: "no-store",
    });
    const rows = (await res.json()) as { value: string }[];
    if (!res.ok || !rows[0]?.value) return cachedUrl?.value ?? null;
    cachedUrl = { value: rows[0].value, at: Date.now() };
    return cachedUrl.value;
  } catch (err) {
    console.error("[api/aptiv] could not read backend URL from Supabase:", err);
    return cachedUrl?.value ?? null;
  }
}

async function proxy(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  // AUTH_DISABLED=true (local testing only) runs everything as one demo user.
  const authDisabled = process.env.AUTH_DISABLED === "true";
  const { userId: clerkUserId } = await auth();
  const userId = clerkUserId ?? (authDisabled ? "local-demo-user" : null);
  if (!userId) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const { path } = await ctx.params;
  const target = path.join("/");
  if (!ROUTES.some((r) => r.method === req.method && r.pattern.test(target))) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const base = await backendUrl();
  const key = process.env.BACKEND_API_KEY;
  if (!base || !key) {
    console.error("[api/aptiv] No backend URL (BACKEND_URL or Supabase runtime_config) or BACKEND_API_KEY.");
    return NextResponse.json(
      { error: "The screening engine is not configured." },
      { status: 500 }
    );
  }

  const headers = new Headers({ "X-API-Key": key, "X-User-Id": userId });
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  const lastEventId = req.headers.get("last-event-id");
  if (lastEventId) headers.set("Last-Event-ID", lastEventId);

  const url = `${base.replace(/\/$/, "")}/${target}${req.nextUrl.search}`;
  const hasBody = req.method === "POST";

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: req.method,
      headers,
      body: hasBody ? await req.arrayBuffer() : undefined,
      signal: req.signal, // client disconnect closes the upstream SSE stream too
      cache: "no-store",
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return new Response(null, { status: 499 });
    }
    console.error("[api/aptiv] backend unreachable:", err);
    return NextResponse.json(
      {
        error:
          "The Aptiv AI engine is offline. Start the backend (backend\\start.ps1) and try again.",
      },
      { status: 503 }
    );
  }

  const out = new Headers();
  const upstreamType = upstream.headers.get("content-type");
  if (upstreamType) out.set("Content-Type", upstreamType);
  if (upstreamType?.includes("text/event-stream")) {
    out.set("Cache-Control", "no-cache, no-transform");
    out.set("X-Accel-Buffering", "no");
    out.set("Connection", "keep-alive");
  }
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

export { proxy as GET, proxy as POST, proxy as DELETE };
