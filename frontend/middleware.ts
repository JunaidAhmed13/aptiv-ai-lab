import { NextResponse } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Protect the dashboard and the backend proxy. Everything else (landing, auth) is public.
const isProtectedRoute = createRouteMatcher(["/dashboard(.*)", "/api/aptiv(.*)"]);
const isAuthPage = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)"]);

// LOCAL TESTING ONLY: AUTH_DISABLED=true opens the dashboard without sign-in
// and sends the sign-in / sign-up pages straight to it. Never set it on a deployed site.
const authDisabled = process.env.AUTH_DISABLED === "true";

export default clerkMiddleware(async (auth, req) => {
  if (authDisabled) {
    if (isAuthPage(req)) return NextResponse.redirect(new URL("/dashboard", req.url));
    return;
  }
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpg|jpeg|gif|png|svg|ico|webp|woff2?|ttf|map)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
