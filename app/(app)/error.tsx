"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { CircleAlert, RotateCcw } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";

export default function WorkspaceError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workspace"
        description="The workspace could not be loaded."
      />

      <section
        role="alert"
        aria-labelledby="workspace-error-heading"
        className="rounded-[10px] border border-rejected-border bg-rejected-bg px-5 py-5"
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-card text-rejected">
            <CircleAlert className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <p className="font-mono text-micro text-rejected">
              WORKSPACE_UNAVAILABLE
            </p>
            <h2
              id="workspace-error-heading"
              ref={headingRef}
              tabIndex={-1}
              className="text-h3 font-semibold text-foreground outline-none"
            >
              Workspace unavailable
            </h2>
            <p className="text-small text-foreground">
              The dashboard could not be loaded. Try again.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button asChild variant="outline">
            <Link href="/">Back to dashboard</Link>
          </Button>
          <Button type="button" onClick={reset} className="gap-2">
            <RotateCcw className="size-4" aria-hidden="true" />
            Try again
          </Button>
        </div>
      </section>
    </div>
  );
}
