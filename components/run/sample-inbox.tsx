"use client";

import { ScanLine } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { formatInboxTime } from "@/lib/run/format";
import type { SampleInboxItem } from "@/lib/run/types";
import { cn } from "@/lib/utils";

type SampleInboxProps = {
  samples: SampleInboxItem[];
  disabled: boolean;
  selectedSampleId: string | null;
  onSelect: (sample: SampleInboxItem) => void;
};

export function SampleInbox({
  samples,
  disabled,
  selectedSampleId,
  onSelect,
}: SampleInboxProps) {
  return (
    <div className="border-t border-border/80">
      <div className="flex items-baseline justify-between gap-3 px-5 pt-4">
        <h3 className="text-[13px] font-semibold text-foreground">
          Simulated AP inbox
        </h3>
        <span className="text-micro text-muted-foreground">
          {samples.length} messages
        </span>
      </div>
      <p className="px-5 pt-1 text-micro text-muted-foreground">
        Prepared vendor emails. Every sample runs the real pipeline.
      </p>

      <ul className="mt-2 divide-y divide-border/80">
        {samples.map((sample) => {
          const selected = selectedSampleId === sample.id;

          return (
            <li key={sample.id}>
              <button
                type="button"
                disabled={disabled}
                aria-label={`Run ${sample.scenario}: ${sample.title}`}
                onClick={() => onSelect(sample)}
                className={cn(
                  "group flex w-full flex-col gap-1.5 px-5 py-3 text-left transition-colors outline-none hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-inset disabled:cursor-not-allowed disabled:opacity-60",
                  selected && "bg-accent/50",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <StatusBadge
                      variant={sample.renderMode === "scan" ? "info" : "neutral"}
                    >
                      {sample.scenario}
                    </StatusBadge>
                    {sample.renderMode === "scan" ? (
                      <span className="inline-flex items-center gap-1 text-micro text-muted-foreground">
                        <ScanLine className="size-3" aria-hidden="true" />
                        Scan
                      </span>
                    ) : null}
                  </div>
                  <time className="shrink-0 text-micro text-muted-foreground">
                    {formatInboxTime(sample.sourceEmail.receivedAt)}
                  </time>
                </div>

                <p className="truncate text-body-medium font-medium text-foreground">
                  {sample.title}
                </p>
                <p
                  className="truncate text-micro text-muted-foreground"
                  title={sample.sourceEmail.from}
                >
                  {sample.sourceEmail.from}
                </p>
                <p
                  className="truncate text-micro text-muted-foreground"
                  title={sample.sourceEmail.subject}
                >
                  {sample.sourceEmail.subject}
                </p>
                <p className="truncate font-mono text-micro text-muted-foreground">
                  {sample.fileName}
                </p>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
