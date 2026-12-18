"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

export function Hero() {
  const reduce = useReducedMotion();
  const { isSignedIn } = useAuth();

  return (
    <section className="relative overflow-hidden pt-24 pb-8 sm:pt-28 sm:pb-12">
      <div
        aria-hidden
        className="grid-dots pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-60 [mask-image:radial-gradient(ellipse_75%_70%_at_50%_0%,#000_30%,transparent_100%)]"
      />

      <div className="relative w-full px-5 sm:px-8 lg:px-12 xl:px-16">
        <motion.div
          initial={reduce ? false : { opacity: 0.99, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-4xl"
        >
          <h1 className="font-sans text-display-xl font-medium tracking-[-0.035em] text-foreground">
            Screen CVs with five verifying agents.
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-[1.55] text-foreground-secondary sm:text-base">
            Upload a job description and a batch of PDFs. Aptiv parses, blinds,
            scores with verbatim quotes, and ranks every candidate on your own
            machine.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link href={isSignedIn ? "/dashboard/new" : "/sign-up"}>
              <Button size="lg" className="group">
                {isSignedIn ? "New screening" : "Start screening"}
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button size="lg" variant="outline">
                See the pipeline
              </Button>
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
