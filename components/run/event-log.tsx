"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  STAGE_LABELS,
  formatEventTime,
} from "@/lib/run/format";
import type { RunEventEnvelope } from "@/lib/pipeline/events";
import type { RunPhase } from "@/lib/run/types";
import { cn } from "@/lib/utils";

type EventLogProps = {
  events: RunEventEnvelope[];
  phase: RunPhase;
};

const LEVEL_STYLES = {
  info: {
    label: "Info",
    dotClassName: "bg-info-dot",
  },
  success: {
    label: "Success",
    dotClassName: "bg-approved-dot",
  },
  warning: {
    label: "Warning",
    dotClassName: "bg-review-dot",
  },
  error: {
    label: "Error",
    dotClassName: "bg-rejected-dot",
  },
} as const;

type EmptyState = {
  meta: string;
  copy: string;
};

function emptyStateFor(phase: RunPhase): EmptyState {
  switch (phase) {
    case "submitting":
    case "running":
      return {
        meta: "Waiting for events",
        copy: "The pipeline is starting. Events will appear here as stages execute.",
      };
    case "complete":
      return {
        meta: "No events recorded",
        copy: "This run completed without recorded events.",
      };
    case "error":
      return {
        meta: "No events recorded",
        copy: "This run stopped before any events were recorded.",
      };
    default:
      return {
        meta: "Waiting for a run",
        copy: "No events yet. The pipeline writes one timestamped line as each step runs.",
      };
  }
}

function eventLabel(event: RunEventEnvelope): string {
  if (event.stage) {
    return STAGE_LABELS[event.stage];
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

export function EventLog({ events, phase }: EventLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const hasEvents = events.length > 0;
  const emptyState = emptyStateFor(phase);
  const meta = hasEvents
    ? `${events.length} event${events.length === 1 ? "" : "s"} · UTC`
    : emptyState.meta;

  useEffect(() => {
    const element = scrollRef.current;

    if (!element || !autoScroll) {
      return;
    }

    element.scrollTop = element.scrollHeight;
  }, [events.length, autoScroll]);

  function jumpToLatest() {
    setAutoScroll(true);
    const element = scrollRef.current;

    if (element) {
      element.scrollTop = element.scrollHeight;
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-body-medium font-medium text-foreground">
          Event log
        </h3>
        <span className="text-micro text-muted-foreground">
          {meta}
        </span>
      </div>

      {hasEvents ? (
        <div
          ref={scrollRef}
          role="log"
          aria-label="Pipeline event log"
          aria-live="off"
          tabIndex={0}
          onScroll={(event) => {
            const element = event.currentTarget;
            const distance =
              element.scrollHeight -
              element.scrollTop -
              element.clientHeight;

            setAutoScroll(distance < 48);
          }}
          className="max-h-[220px] overflow-y-auto overscroll-contain rounded-lg bg-surface-inset p-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/40 [scrollbar-gutter:stable] sm:max-h-[260px]"
        >
          <ul className="space-y-0.5">
            {events.map((event) => {
              const level = LEVEL_STYLES[event.level];

              return (
                <li
                  key={event.seq}
                  className="flex items-start gap-2 px-2 py-1.5 font-mono text-mono"
                >
                  <span className="w-[72px] shrink-0 tabular-nums whitespace-nowrap text-muted-foreground sm:w-[86px]">
                    {formatEventTime(event.at)}
                  </span>
                  <span
                    className={cn(
                      "mt-[5px] size-1.5 shrink-0 rounded-full",
                      level.dotClassName,
                    )}
                    aria-hidden="true"
                    title={level.label}
                  />
                  <span className="sr-only">{level.label}</span>
                  <span className="hidden w-[78px] shrink-0 text-micro leading-4 text-muted-foreground sm:inline-block">
                    {eventLabel(event)}
                  </span>
                  <span className="min-w-0 break-words text-foreground">
                    {event.message}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="border-t border-border/60 pt-3 text-small text-muted-foreground">
          {emptyState.copy}
        </p>
      )}

      {hasEvents && !autoScroll ? (
        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={jumpToLatest}
          >
            <ArrowDown className="size-3.5" aria-hidden="true" />
            Jump to latest
          </Button>
        </div>
      ) : null}
    </div>
  );
}
