"use client";

import { useEffect, useRef, useState } from "react";
import {
  CircleCheck,
  CircleX,
  Info,
  TriangleAlert,
  ArrowDown,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  STAGE_LABELS,
  formatEventTime,
} from "@/lib/run/format";
import type { RunEventEnvelope } from "@/lib/pipeline/events";
import { cn } from "@/lib/utils";

type EventLogProps = {
  events: RunEventEnvelope[];
};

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

export function EventLog({ events }: EventLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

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
          {events.length} event{events.length === 1 ? "" : "s"} · UTC
        </span>
      </div>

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
        className="max-h-[320px] min-h-[220px] overflow-y-auto rounded-lg border border-border/80 bg-surface-inset p-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        {events.length === 0 ? (
          <p className="px-2 py-8 text-center text-small text-muted-foreground">
            Events will stream here when a run starts.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {events.map((event) => {
              const level = LEVEL_STYLES[event.level];
              const Icon = level.icon;

              return (
                <li
                  key={event.seq}
                  className="flex items-start gap-2 rounded-md px-2 py-1.5 font-mono text-mono hover:bg-card/70"
                >
                  <span className="w-[72px] shrink-0 tabular-nums whitespace-nowrap text-muted-foreground sm:w-[86px]">
                    {formatEventTime(event.at)}
                  </span>
                  <span
                    className={cn("mt-0.5 shrink-0", level.className)}
                    title={level.label}
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                    <span className="sr-only">{level.label}</span>
                  </span>
                  <span className="hidden shrink-0 rounded bg-card px-1.5 py-0.5 text-micro leading-4 text-muted-foreground sm:inline">
                    {eventLabel(event)}
                  </span>
                  <span className="min-w-0 break-words text-foreground">
                    {event.message}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {!autoScroll ? (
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
