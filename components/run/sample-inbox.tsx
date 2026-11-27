"use client";

import { Play, ScanLine } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
    <Card className="gap-3 rounded-[10px] border border-border bg-card shadow-card ring-0">
      <CardHeader>
        <CardTitle className="text-h3">Simulated AP inbox</CardTitle>
        <CardDescription>
          Prepared vendor emails. Running a sample executes the same real
          pipeline as an upload.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {samples.map((sample) => {
          const selected = selectedSampleId === sample.id;

          return (
            <button
              key={sample.id}
              type="button"
              disabled={disabled}
              aria-label={`Run ${sample.scenario}: ${sample.title}`}
              onClick={() => onSelect(sample)}
              className={cn(
                "group w-full rounded-[10px] border border-border bg-card p-3.5 text-left transition-all outline-none hover:border-border-strong hover:bg-muted/30 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60",
                selected && "border-primary bg-accent/40",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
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
                  <p className="text-body-medium font-medium text-foreground">
                    {sample.title}
                  </p>
                  <p className="line-clamp-2 text-small text-muted-foreground">
                    {sample.description}
                  </p>
                </div>
                <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Play className="size-3.5" aria-hidden="true" />
                </span>
              </div>

              <div className="mt-3 space-y-1 border-t border-border pt-3">
                <p
                  className="truncate text-small text-foreground"
                  title={sample.sourceEmail.from}
                >
                  {sample.sourceEmail.from}
                </p>
                <p
                  className="truncate text-small text-muted-foreground"
                  title={sample.sourceEmail.subject}
                >
                  {sample.sourceEmail.subject}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-micro text-muted-foreground">
                  <span>{formatInboxTime(sample.sourceEmail.receivedAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{sample.fileName}</span>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-end text-micro font-medium text-primary">
                Run sample
              </div>
            </button>
          );
        })}
      </CardContent>
    </Card>
  );
}
