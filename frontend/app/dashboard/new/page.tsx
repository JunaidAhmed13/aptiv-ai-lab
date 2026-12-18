import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { UploadForm } from "@/components/screening/upload-form";

export default function NewScreeningPage() {
  return (
    <div className="w-full">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-md"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
        Back to dashboard
      </Link>

      <div className="mb-8 mt-4">
        <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.025em] text-foreground sm:text-3xl">
          New screening
        </h1>
        <p className="mt-1.5 text-sm text-foreground-secondary">
          Upload one job description and the CVs you want screened.
        </p>
      </div>

      <UploadForm />
    </div>
  );
}
