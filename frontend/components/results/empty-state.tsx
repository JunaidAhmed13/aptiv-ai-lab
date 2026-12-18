"use client";

import Link from "next/link";
import { FilePlus2, Inbox, SearchX } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

/** No candidates returned at all (empty screening result). */
export function NoCandidates() {
  return (
    <Card className="flex flex-col items-center justify-center rounded-xl px-6 py-16 text-center">
      <div className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-surface-muted">
        <Inbox className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} aria-hidden />
      </div>
      <h3 className="mt-4 text-[15px] font-medium text-foreground">
        No candidates returned
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-foreground-secondary">
        The screening finished without candidate evaluations. Confirm the CV PDFs
        contain selectable text, then run the screening again.
      </p>
      <Link href="/dashboard/new" className="mt-6">
        <Button size="md">
          <FilePlus2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          New screening
        </Button>
      </Link>
    </Card>
  );
}

/** Candidates exist but the active filters hide them all. */
export function NoMatches({ onReset }: { onReset: () => void }) {
  return (
    <Card className="flex flex-col items-center justify-center rounded-xl px-6 py-14 text-center">
      <div className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-surface-muted">
        <SearchX className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} aria-hidden />
      </div>
      <h3 className="mt-4 text-[15px] font-medium text-foreground">
        No candidates match
      </h3>
      <p className="mt-1.5 max-w-sm text-sm text-foreground-secondary">
        Clear your search query or turn off the qualified filter to view all results.
      </p>
      <Button variant="outline" size="sm" className="mt-5" onClick={onReset}>
        Clear filters
      </Button>
    </Card>
  );
}
