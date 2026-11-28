"use client";

import type { RefObject } from "react";
import Link from "next/link";
import { ArrowUpRight, CircleX, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { describeRunError } from "@/lib/run/error-copy";
import type { RunClientError } from "@/lib/run/types";

type ErrorPanelProps = {
  error: RunClientError;
  runId: string | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onRetry: () => void;
  onReset: () => void;
};

export function ErrorPanel({
  error,
  runId,
  headingRef,
  onRetry,
  onReset,
}: ErrorPanelProps) {
  const knownRunId = error.runId ?? runId;
  const copy = describeRunError(error.code, {
    message: error.message,
    retryable: error.retryable,
  });

  return (
    <section
      role="alert"
      aria-labelledby="run-error-heading"
      className="rounded-[10px] border border-rejected-border bg-rejected-bg px-5 py-5"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-card text-rejected">
          <CircleX className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 space-y-1">
          <p className="font-mono text-micro text-rejected">
            {error.code}
          </p>
          <h2
            id="run-error-heading"
            ref={headingRef}
            tabIndex={-1}
            className="text-h3 font-semibold text-foreground outline-none"
          >
            {copy.title}
          </h2>
          <p className="text-small text-foreground">
            {error.message}
          </p>
          <p className="text-micro text-muted-foreground">
            {copy.guidance}
          </p>
        </div>
      </div>

      {knownRunId ? (
        <div className="mt-3 ml-12">
          <Button asChild size="sm" variant="outline">
            <Link href={`/runs/${knownRunId}`}>
              View run record
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      ) : null}

      {copy.retryable ? (
        <p className="mt-3 ml-12 text-micro text-muted-foreground">
          A retry creates a new run. Duplicate checks still apply.
        </p>
      ) : null}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onReset}>
          Start over
        </Button>
        {copy.retryable ? (
          <Button type="button" onClick={onRetry} className="gap-2">
            <RotateCcw className="size-4" aria-hidden="true" />
            {copy.retryLabel}
          </Button>
        ) : null}
      </div>
    </section>
  );
}
