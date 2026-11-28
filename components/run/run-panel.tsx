"use client";

import type { RefObject } from "react";
import { LoaderCircle } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { DecisionCard } from "./decision-card";
import { ErrorPanel } from "./error-panel";
import { EventLog } from "./event-log";
import { RunStepper } from "./run-stepper";
import {
  decisionLabel,
  decisionTone,
} from "@/lib/run/format";
import type { RunViewState } from "@/lib/run/types";

type RunPanelProps = {
  state: RunViewState;
  sourceLabel: string | null;
  decisionHeadingRef: RefObject<HTMLHeadingElement | null>;
  errorHeadingRef: RefObject<HTMLHeadingElement | null>;
  onRetry: () => void;
  onReset: () => void;
};

export function RunPanel({
  state,
  sourceLabel,
  decisionHeadingRef,
  errorHeadingRef,
  onRetry,
  onReset,
}: RunPanelProps) {
  const tone = state.decision
    ? decisionTone(state.decision.decision)
    : null;
  const badgeVariant =
    state.phase === "error"
      ? "rejected"
      : state.phase === "complete" && tone
        ? tone
        : state.phase === "submitting" || state.phase === "running"
          ? "info"
          : "neutral";
  const phaseLabel =
    state.phase === "complete" && state.decision
      ? decisionLabel(state.decision.decision)
      : state.phase === "submitting"
        ? "Connecting"
        : state.phase === "running"
          ? "Running"
          : state.phase === "error"
            ? "Error"
            : "Ready";

  return (
    <section
      aria-labelledby="live-run-heading"
      aria-busy={
        state.phase === "submitting" || state.phase === "running"
      }
      className="overflow-hidden rounded-[10px] border border-border bg-card shadow-card"
    >
      <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h2
            id="live-run-heading"
            className="text-h2 font-semibold text-foreground"
          >
            Live run
          </h2>
          <p className="truncate text-small text-muted-foreground">
            {sourceLabel ?? "Choose an invoice to start"}
          </p>
          {state.runId ? (
            <p
              className="break-all font-mono text-micro text-muted-foreground"
              title={state.runId}
            >
              Run {state.runId}
            </p>
          ) : null}
        </div>
        <StatusBadge
          variant={badgeVariant}
          className="self-start"
        >
          {phaseLabel}
        </StatusBadge>
      </div>

      <p className="sr-only" aria-live="polite">
        {state.announcement}
      </p>

      <div className="space-y-5 p-5">
        {state.phase === "submitting" ? (
          <div className="flex items-center gap-2 rounded-lg border border-info-border bg-info-bg px-3 py-2 text-small text-info">
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            Connecting to the pipeline…
          </div>
        ) : null}

        {state.decision ? (
          <DecisionCard
            decision={state.decision}
            runId={state.runId}
            sourceLabel={sourceLabel}
            headingRef={decisionHeadingRef}
            onRetry={onRetry}
            onReset={onReset}
          />
        ) : null}

        {state.error ? (
          <ErrorPanel
            error={state.error}
            runId={state.runId}
            headingRef={errorHeadingRef}
            onRetry={onRetry}
            onReset={onReset}
          />
        ) : null}

        {state.phase === "idle" ? (
          <p className="rounded-lg border border-border bg-muted/20 px-3 py-2 text-small text-muted-foreground">
            One request runs the real pipeline. Choose a prepared sample or
            upload a PDF to begin.
          </p>
        ) : null}

        <RunStepper
          key={state.runId ?? "idle"}
          stages={state.stages}
        />

        <EventLog
          key={`events-${state.runId ?? "idle"}`}
          events={state.events}
        />
      </div>
    </section>
  );
}
