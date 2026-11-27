import { describe, expect, it } from "vitest";

import {
  createRunEvent,
  stageStartedDraft,
} from "../../lib/pipeline/events";
import {
  applyRunEvent,
  createInitialRunState,
} from "../../lib/run/state";
import { RunStreamError } from "../../lib/run/stream";
import type { RunViewState } from "../../lib/run/types";
import {
  RUN_ID,
  errorEvent,
  logEvent,
  makeResultData,
  resultEvent,
  runCreatedEvent,
  stageCompletedEvent,
  stageFailedEvent,
  stageStartedEvent,
} from "../fixtures/run";

function applyAll(
  events: ReturnType<typeof runCreatedEvent>[],
): RunViewState {
  return events.reduce(applyRunEvent, createInitialRunState());
}

describe("run view state", () => {
  it("starts idle with seven pending stages", () => {
    const state = createInitialRunState();

    expect(state.phase).toBe("idle");
    expect(state.events).toEqual([]);
    expect(Object.values(state.stages)).toHaveLength(7);
    expect(
      Object.values(state.stages).every(
        (stage) => stage.status === "pending",
      ),
    ).toBe(true);
  });

  it("advances from run_created through completed stages", () => {
    const state = applyAll([
      runCreatedEvent(1),
      stageStartedEvent("intake", 2),
      stageCompletedEvent("intake", 3, 12, {
        fileName: "01-northwind-clean.pdf",
      }),
      stageStartedEvent("read", 4),
      stageCompletedEvent("read", 5, 8, {
        method: "text",
        pageCount: 1,
      }),
      resultEvent(6),
    ]);

    expect(state.phase).toBe("complete");
    expect(state.runId).toBe(RUN_ID);
    expect(state.stages.intake.status).toBe("complete");
    expect(state.stages.intake.durationMs).toBe(12);
    expect(state.stages.read.status).toBe("complete");
    expect(state.stages.read.durationMs).toBe(8);
    expect(state.stages.extract.status).toBe("skipped");
    expect(state.stages.record.status).toBe("skipped");
    expect(state.decision?.decision).toBe("auto_approved");
    expect(state.error).toBeNull();
    expect(state.events).toHaveLength(6);
    expect(state.announcement).toContain("Run complete");
  });

  it("keeps a failed stage and skips later unreached stages", () => {
    const needsReview = makeResultData({
      decision: "needs_review",
      confidence: 0,
      reasons: [
        {
          code: "PROCESSING_ERROR",
          severity: "warning",
          impact: "review",
          message: "Processing failed during extraction.",
        },
      ],
      nextAction: "Retry the run or review the processing error.",
      rationale: "The invoice could not be processed.",
    });
    const state = applyAll([
      runCreatedEvent(1),
      stageStartedEvent("read", 2),
      stageCompletedEvent("read", 3, 8),
      stageStartedEvent("extract", 4),
      stageFailedEvent("extract", 5),
      stageStartedEvent("decide", 6),
      stageCompletedEvent("decide", 7, 0, {
        decision: "needs_review",
        confidence: 0,
      }),
      stageStartedEvent("record", 8),
      stageCompletedEvent("record", 9, 0, {
        decision: "needs_review",
        completedAt: "2026-11-28T12:00:00.000Z",
      }),
      resultEvent(10, needsReview),
    ]);

    expect(state.phase).toBe("complete");
    expect(state.stages.read.status).toBe("complete");
    expect(state.stages.extract.status).toBe("failed");
    expect(state.stages.extract.durationMs).toBe(30_000);
    expect(state.stages.validate.status).toBe("skipped");
    expect(state.stages.match.status).toBe("skipped");
    expect(state.stages.decide.status).toBe("complete");
    expect(state.stages.record.status).toBe("complete");
    expect(state.decision?.decision).toBe("needs_review");
    expect(state.decision?.confidence).toBe(0);
  });

  it("turns an error event into an error state and skips active stages", () => {
    const state = applyAll([
      runCreatedEvent(1),
      stageStartedEvent("read", 2),
      errorEvent(3),
    ]);

    expect(state.phase).toBe("error");
    expect(state.error?.code).toBe("DATABASE_ERROR");
    expect(state.stages.read.status).toBe("skipped");
    expect(state.decision).toBeNull();
    expect(state.announcement).toContain("Run failed");
  });

  it("ignores events after a terminal event", () => {
    const complete = applyAll([
      runCreatedEvent(1),
      resultEvent(2),
    ]);
    const next = applyRunEvent(complete, logEvent(3));

    expect(next).toEqual(complete);
  });

  it("leaves state unchanged when a result is malformed", () => {
    const before = applyAll([runCreatedEvent(1)]);
    const invalid = resultEvent(2, {
      ...makeResultData(),
      decision: "maybe" as never,
    });

    expect(() => applyRunEvent(before, invalid)).toThrow(
      RunStreamError,
    );
    expect(before.events).toHaveLength(1);
    expect(before.phase).toBe("running");
  });

  it("caps the event log and keeps the terminal event", () => {
    let state = applyAll([runCreatedEvent(1)]);

    for (let seq = 2; seq <= 206; seq += 1) {
      state = applyRunEvent(state, logEvent(seq));
    }

    expect(state.events).toHaveLength(200);
    expect(state.events.at(-1)?.seq).toBe(206);

    state = applyRunEvent(state, resultEvent(207));

    expect(state.events).toHaveLength(200);
    expect(state.events.at(-1)?.type).toBe("result");
    expect(state.events.at(-1)?.seq).toBe(207);
  });

  it("rejects out-of-order events", () => {
    const state = applyAll([runCreatedEvent(1)]);

    expect(() =>
      applyRunEvent(state, stageStartedEvent("read", 3)),
    ).toThrow(RunStreamError);
  });

  it("rejects a changed run identity", () => {
    const state = applyAll([runCreatedEvent(1)]);
    const other = createRunEvent(
      "other-run",
      2,
      stageStartedDraft("read", "Started reading"),
    );

    expect(() => applyRunEvent(state, other)).toThrow(
      RunStreamError,
    );
  });
});
