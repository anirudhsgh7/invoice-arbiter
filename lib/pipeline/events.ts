import type { JsonObject } from "../db/json";

export const RUN_EVENT_VERSION = 1;
export const RUN_EVENT_MESSAGE_MAX = 300;
export const RUN_EVENT_DATA_MAX_BYTES = 16_384;
export const RUN_EVENT_RESULT_MAX_BYTES = 32_768;

export type RunEventType =
  | "run_created"
  | "stage_started"
  | "stage_completed"
  | "stage_failed"
  | "log"
  | "result"
  | "error";

export type PipelineStage =
  | "intake"
  | "read"
  | "extract"
  | "validate"
  | "match"
  | "decide"
  | "record";

export type RunEventLevel = "info" | "success" | "warning" | "error";

export type RunEventEnvelope = {
  version: typeof RUN_EVENT_VERSION;
  runId: string;
  seq: number;
  type: RunEventType;
  stage: PipelineStage | null;
  level: RunEventLevel;
  message: string;
  durationMs: number | null;
  at: string;
  data: JsonObject | null;
};

export type RunEventDraft = {
  type: RunEventType;
  stage: PipelineStage | null;
  level?: RunEventLevel;
  message: string;
  durationMs?: number | null;
  data?: Record<string, unknown> | null;
  at?: string;
};

export class EventPersistenceError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "EventPersistenceError";
  }
}

function truncate(value: string, maxLength: number): string {
  const characters = Array.from(value);

  return characters.length <= maxLength
    ? value
    : characters.slice(0, maxLength).join("");
}

function defaultLevel(type: RunEventType): RunEventLevel {
  switch (type) {
    case "stage_completed":
    case "result":
      return "success";
    case "stage_failed":
    case "error":
      return "error";
    default:
      return "info";
  }
}

export function toJsonData(
  value: Record<string, unknown> | null | undefined,
): JsonObject | null {
  if (!value) {
    return null;
  }

  const serialized = JSON.stringify(value);

  if (serialized === undefined) {
    return null;
  }

  return JSON.parse(serialized) as JsonObject;
}

export function createRunEvent(
  runId: string,
  seq: number,
  draft: RunEventDraft,
): RunEventEnvelope {
  const message = draft.message.trim();

  return {
    version: RUN_EVENT_VERSION,
    runId,
    seq,
    type: draft.type,
    stage: draft.stage,
    level: draft.level ?? defaultLevel(draft.type),
    message: truncate(message.length > 0 ? message : draft.type, RUN_EVENT_MESSAGE_MAX),
    durationMs:
      draft.durationMs === undefined || draft.durationMs === null
        ? null
        : Math.max(0, Math.round(draft.durationMs)),
    at: draft.at ?? new Date().toISOString(),
    data: toJsonData(draft.data),
  };
}

export function serializeRunEvent(event: RunEventEnvelope): string {
  return `${JSON.stringify(event)}\n`;
}

export function encodeRunEvent(event: RunEventEnvelope): Uint8Array {
  return new TextEncoder().encode(serializeRunEvent(event));
}

export function toRunEventRow(event: RunEventEnvelope) {
  return {
    runId: event.runId,
    seq: event.seq,
    type: event.type,
    stage: event.stage,
    level: event.level,
    message: event.message,
    durationMs: event.durationMs,
    dataJson: event.data,
    createdAt: new Date(event.at),
  };
}

export function runCreatedDraft(
  data: Record<string, unknown>,
): RunEventDraft {
  return {
    type: "run_created",
    stage: null,
    level: "info",
    message: "Run created",
    data,
  };
}

export function stageStartedDraft(
  stage: PipelineStage,
  message: string,
  data?: Record<string, unknown> | null,
): RunEventDraft {
  return {
    type: "stage_started",
    stage,
    level: "info",
    message,
    data: data ?? null,
  };
}

export function stageCompletedDraft(
  stage: PipelineStage,
  message: string,
  durationMs: number,
  data?: Record<string, unknown> | null,
): RunEventDraft {
  return {
    type: "stage_completed",
    stage,
    level: "success",
    message,
    durationMs,
    data: data ?? null,
  };
}

export function stageFailedDraft(
  stage: PipelineStage,
  message: string,
  durationMs: number,
  data?: Record<string, unknown> | null,
): RunEventDraft {
  return {
    type: "stage_failed",
    stage,
    level: "error",
    message,
    durationMs,
    data: data ?? null,
  };
}

export function logDraft(
  stage: PipelineStage | null,
  message: string,
  data?: Record<string, unknown> | null,
  level: RunEventLevel = "info",
): RunEventDraft {
  return {
    type: "log",
    stage,
    level,
    message,
    data: data ?? null,
  };
}

export function resultDraft(
  level: RunEventLevel,
  message: string,
  data: Record<string, unknown>,
): RunEventDraft {
  return {
    type: "result",
    stage: null,
    level,
    message,
    data,
  };
}

export function errorDraft(
  message: string,
  data: Record<string, unknown>,
): RunEventDraft {
  return {
    type: "error",
    stage: null,
    level: "error",
    message,
    data,
  };
}

export class RunEventSequence {
  private committed = 0;
  private terminal = false;

  get nextSeq(): number {
    return this.committed + 1;
  }

  get isTerminal(): boolean {
    return this.terminal;
  }

  reserve(count: number): number[] {
    if (this.terminal) {
      throw new Error("Cannot emit an event after the terminal event.");
    }

    if (!Number.isInteger(count) || count < 1) {
      throw new Error("Event reserve count must be a positive integer.");
    }

    return Array.from(
      { length: count },
      (_, index) => this.committed + index + 1,
    );
  }

  commit(count: number): void {
    if (this.terminal) {
      throw new Error("Cannot commit events after the terminal event.");
    }

    if (!Number.isInteger(count) || count < 1) {
      throw new Error("Event commit count must be a positive integer.");
    }

    this.committed += count;
  }

  markTerminal(): void {
    this.terminal = true;
  }
}
