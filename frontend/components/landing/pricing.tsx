"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

export function Pricing() {
  const { isSignedIn } = useAuth();

  return (
    <section id="pricing" className="border-t border-border py-20 sm:py-24">
      <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16">
        <div className="edge-hairline flex flex-col items-start justify-between gap-8 rounded-2xl border border-border bg-surface px-6 py-12 sm:px-12 sm:py-16 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <h2 className="font-sans text-display-md font-medium tracking-[-0.025em] text-foreground">
              Ready to screen a batch?
            </h2>
            <p className="mt-3 text-[15px] leading-[1.55] text-foreground-secondary">
              Aptiv runs privately on your local Ollama model with no per-CV API
              fees. Uploaded PDFs are parsed in memory and never stored.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link href={isSignedIn ? "/dashboard/new" : "/sign-up"}>
              <Button size="lg" className="group">
                {isSignedIn ? "New screening" : "Start screening"}
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Button>
            </Link>
            <Link href={isSignedIn ? "/dashboard" : "/sign-in"}>
              <Button size="lg" variant="ghost">
                {isSignedIn ? "Open dashboard" : "Sign in"}
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
