import {
  CircleCheck,
  CircleX,
  Info,
  ListTree,
  TriangleAlert,
} from "lucide-react";

import {
  STAGE_LABELS,
  formatDuration,
  formatEventTime,
} from "@/lib/run/format";
import { formatUtcDate } from "@/lib/report/format";
import type { ReportEvent, ReportRun } from "@/lib/report/types";
import { cn } from "@/lib/utils";

import { ReportEmpty, ReportSection } from "./report-section";

const LEVEL_STYLES = {
  info: {
    label: "Info",
    icon: Info,
    className: "text-info",
  },
  success: {
    label: "Success",
    icon: CircleCheck,
    className: "text-approved",
  },
  warning: {
    label: "Warning",
    icon: TriangleAlert,
    className: "text-review",
  },
  error: {
    label: "Error",
    icon: CircleX,
    className: "text-rejected",
  },
} as const;

function eventLabel(event: ReportEvent): string {
  if (event.stage !== null) {
    const stage = event.stage as keyof typeof STAGE_LABELS;

    if (stage in STAGE_LABELS) {
      return STAGE_LABELS[stage];
    }
  }

  switch (event.type) {
    case "run_created":
      return "Run";
    case "result":
      return "Result";
    case "error":
      return "Error";
    default:
      return "Log";
  }
}

export function PipelineTimeline({
  run,
  events,
  defaultOpen,
}: {
  run: ReportRun;
  events: ReportEvent[];
  defaultOpen: boolean;
}) {
  return (
    <ReportSection
      id="timeline"
      title="Pipeline timeline"
      description={`${formatUtcDate(run.createdAt)} · ${events.length} events · UTC`}
      icon={ListTree}
    >
      {events.length === 0 ? (
        <ReportEmpty>
          No events were recorded for this run.
        </ReportEmpty>
      ) : (
        <details
          open={defaultOpen}
          className="rounded-lg border border-border"
        >
          <summary className="cursor-pointer rounded-sm px-4 py-3 text-body-medium font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none">
            Show pipeline events ({events.length})
          </summary>
          <ol className="divide-y divide-border border-t border-border">
            {events.map((event) => {
              const level = LEVEL_STYLES[event.level];
              const Icon = level.icon;

              return (
                <li
                  key={event.seq}
                  className="flex items-start gap-2.5 px-4 py-2.5"
                >
                  <span className="w-[86px] shrink-0 font-mono text-micro tabular-nums whitespace-nowrap text-muted-foreground">
                    {formatEventTime(event.at)}
                  </span>
                  <span
                    className={cn("mt-0.5 shrink-0", level.className)}
                    title={level.label}
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                    <span className="sr-only">{level.label}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-micro font-medium text-foreground">
                        {eventLabel(event)}
                      </span>
                      <span className="text-micro text-muted-foreground">
                        {level.label}
                      </span>
                      {event.durationMs !== null ? (
                        <span className="font-mono text-micro text-muted-foreground">
                          {formatDuration(event.durationMs)}
                        </span>
                      ) : null}
                    </div>
                    <p className="break-words text-small text-foreground">
                      {event.message}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </details>
      )}
    </ReportSection>
  );
}
