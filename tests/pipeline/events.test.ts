import { describe, expect, it } from "vitest";

import {
  RUN_EVENT_MESSAGE_MAX,
  RUN_EVENT_VERSION,
  EventPersistenceError,
  RunEventSequence,
  createRunEvent,
  logDraft,
  resultDraft,
  runCreatedDraft,
  serializeRunEvent,
  stageCompletedDraft,
  stageFailedDraft,
  stageStartedDraft,
  toJsonData,
  toRunEventRow,
} from "../../lib/pipeline/events";

describe("run event contract", () => {
  it("starts at sequence one and stops after the terminal event", () => {
    const sequence = new RunEventSequence();

    expect(sequence.nextSeq).toBe(1);
    expect(sequence.reserve(1)).toEqual([1]);
    sequence.commit(1);
    expect(sequence.nextSeq).toBe(2);
    expect(sequence.reserve(2)).toEqual([2, 3]);
    sequence.commit(2);
    expect(sequence.nextSeq).toBe(4);

    sequence.markTerminal();

    expect(() => sequence.reserve(1)).toThrow();
    expect(() => sequence.commit(1)).toThrow();
    expect(sequence.isTerminal).toBe(true);
  });

  it("builds a versioned run_created envelope", () => {
    const event = createRunEvent(
      "run-1",
      1,
      runCreatedDraft({
        source: "sample",
        fileName: "sample.pdf",
        runStatus: "processing",
      }),
    );

    expect(event.version).toBe(RUN_EVENT_VERSION);
    expect(event.runId).toBe("run-1");
    expect(event.seq).toBe(1);
    expect(event.type).toBe("run_created");
    expect(event.stage).toBeNull();
    expect(event.level).toBe("info");
    expect(event.durationMs).toBeNull();
    expect(event.data?.runStatus).toBe("processing");
  });

  it("sets stage event levels and durations", () => {
    const started = createRunEvent(
      "run-1",
      2,
      stageStartedDraft("read", "Started reading"),
    );
    const completed = createRunEvent(
      "run-1",
      3,
      stageCompletedDraft("read", "Read complete", 12.4, {
        method: "text",
      }),
    );
    const failed = createRunEvent(
      "run-1",
      4,
      stageFailedDraft("extract", "Extraction failed", 30000, {
        code: "EXTRACTION_TIMEOUT",
      }),
    );

    expect(started.level).toBe("info");
    expect(started.durationMs).toBeNull();
    expect(completed.level).toBe("success");
    expect(completed.durationMs).toBe(12);
    expect(failed.level).toBe("error");
    expect(failed.durationMs).toBe(30000);
  });

  it("supports warning logs and result levels", () => {
    const log = createRunEvent(
      "run-1",
      5,
      logDraft("extract", "Retrying", null, "warning"),
    );
    const result = createRunEvent(
      "run-1",
      6,
      resultDraft("warning", "Decision: needs review", {
        decision: "needs_review",
        confidence: 0,
      }),
    );

    expect(log.level).toBe("warning");
    expect(result.level).toBe("warning");
    expect(result.type).toBe("result");
    expect(result.stage).toBeNull();
  });

  it("serializes exactly one newline-delimited JSON object", () => {
    const event = createRunEvent(
      "run-1",
      1,
      stageCompletedDraft("read", "Read complete", 5),
    );
    const serialized = serializeRunEvent(event);

    expect(serialized.endsWith("\n")).toBe(true);
    expect(serialized.trim().split("\n")).toHaveLength(1);
    expect(JSON.parse(serialized)).toMatchObject({
      version: 1,
      runId: "run-1",
      seq: 1,
      type: "stage_completed",
    });
  });

  it("truncates messages and drops undefined data", () => {
    const event = createRunEvent(
      "run-1",
      1,
      stageStartedDraft("read", "x".repeat(400), {
        keep: "yes",
        drop: undefined,
      }),
    );

    expect(event.message).toHaveLength(RUN_EVENT_MESSAGE_MAX);
    expect(event.data).toEqual({ keep: "yes" });
  });

  it("normalizes data to JSON and maps a persistence row", () => {
    const data = toJsonData({
      nested: { value: 1 },
      list: [1, 2, 3],
      omitted: undefined,
    });
    const event = createRunEvent(
      "run-1",
      7,
      stageCompletedDraft("validate", "Validation complete", 2, data ?? {}),
    );
    const row = toRunEventRow(event);

    expect(data).toEqual({ nested: { value: 1 }, list: [1, 2, 3] });
    expect(row.runId).toBe("run-1");
    expect(row.seq).toBe(7);
    expect(row.type).toBe("stage_completed");
    expect(row.dataJson).toEqual(data);
    expect(row.createdAt).toBeInstanceOf(Date);
    expect(row.createdAt.toISOString()).toBe(event.at);
  });

  it("marks audit failures with a stable error name", () => {
    const error = new EventPersistenceError("audit unavailable");

    expect(error.name).toBe("EventPersistenceError");
    expect(error.message).toBe("audit unavailable");
  });
});
