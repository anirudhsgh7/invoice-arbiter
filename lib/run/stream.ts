import type {
  PipelineStage,
  RunEventEnvelope,
  RunEventLevel,
  RunEventType,
} from "../pipeline/events";
import type { RunClientError, RunResultData } from "./types";

const MAX_LINE_CHARS = 262_144;

const EVENT_TYPES = new Set<RunEventType>([
  "run_created",
  "stage_started",
  "stage_completed",
  "stage_failed",
  "log",
  "result",
  "error",
]);

const PIPELINE_STAGES = new Set<PipelineStage>([
  "intake",
  "read",
  "extract",
  "validate",
  "match",
  "decide",
  "record",
]);

const EVENT_LEVELS = new Set<RunEventLevel>([
  "info",
  "success",
  "warning",
  "error",
]);

export class RunStreamError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "RunStreamError";
    this.code = code;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function invalid(message: string): never {
  throw new RunStreamError("INVALID_EVENT", message);
}

export function parseRunEventEnvelope(
  value: unknown,
): RunEventEnvelope {
  if (!isRecord(value)) {
    invalid("The stream contained a non-object event.");
  }

  if (value.version !== 1) {
    invalid("The stream used an unsupported event version.");
  }

  if (typeof value.runId !== "string" || value.runId.length === 0) {
    invalid("The stream event had no run ID.");
  }

  if (
    typeof value.seq !== "number" ||
    !Number.isInteger(value.seq) ||
    value.seq < 1
  ) {
    invalid("The stream event had an invalid sequence number.");
  }

  if (
    typeof value.type !== "string" ||
    !EVENT_TYPES.has(value.type as RunEventType)
  ) {
    invalid("The stream contained an unknown event type.");
  }

  const type = value.type as RunEventType;
  const stage = value.stage;

  if (stage !== null) {
    if (
      typeof stage !== "string" ||
      !PIPELINE_STAGES.has(stage as PipelineStage)
    ) {
      invalid("The stream contained an unknown pipeline stage.");
    }
  }

  if (
    typeof value.level !== "string" ||
    !EVENT_LEVELS.has(value.level as RunEventLevel)
  ) {
    invalid("The stream contained an unknown event level.");
  }

  if (
    typeof value.message !== "string" ||
    value.message.trim().length === 0
  ) {
    invalid("The stream event had an empty message.");
  }

  if (
    value.durationMs !== null &&
    (!isFiniteNumber(value.durationMs) || value.durationMs < 0)
  ) {
    invalid("The stream event had an invalid duration.");
  }

  if (
    typeof value.at !== "string" ||
    !Number.isFinite(Date.parse(value.at))
  ) {
    invalid("The stream event had an invalid timestamp.");
  }

  if (value.data !== null && !isRecord(value.data)) {
    invalid("The stream event data was not an object.");
  }

  const stageRequired =
    type === "stage_started" ||
    type === "stage_completed" ||
    type === "stage_failed";

  if (stageRequired && stage === null) {
    invalid("A stage event had no stage.");
  }

  if (
    (type === "run_created" || type === "result" || type === "error") &&
    stage !== null
  ) {
    invalid("A terminal event had an unexpected stage.");
  }

  const durationRequired =
    type === "stage_completed" || type === "stage_failed";

  if (durationRequired && value.durationMs === null) {
    invalid("A completed stage had no duration.");
  }

  if (!durationRequired && value.durationMs !== null) {
    invalid("A non-stage event had an unexpected duration.");
  }

  if (
    (type === "run_created" || type === "result" || type === "error") &&
    value.data === null
  ) {
    invalid("A terminal event had no data.");
  }

  return value as unknown as RunEventEnvelope;
}

function parseNullableString(
  value: unknown,
  label: string,
): string | null {
  if (!isNullableString(value)) {
    throw new RunStreamError(
      "INVALID_RESULT",
      `The decision ${label} was invalid.`,
    );
  }

  return value;
}

function parseNullableNumber(
  value: unknown,
  label: string,
): number | null {
  if (value !== null && (!isFiniteNumber(value) || value < 0)) {
    throw new RunStreamError(
      "INVALID_RESULT",
      `The decision ${label} was invalid.`,
    );
  }

  return value as number | null;
}

function parseDuplicate(
  value: unknown,
): RunResultData["duplicate"] {
  if (value === null) {
    return null;
  }

  if (!isRecord(value) || value.found !== true) {
    throw new RunStreamError(
      "INVALID_RESULT",
      "The duplicate summary was invalid.",
    );
  }

  if (
    value.type !== "file_hash" &&
    value.type !== "invoice_number"
  ) {
    throw new RunStreamError(
      "INVALID_RESULT",
      "The duplicate type was invalid.",
    );
  }

  return {
    found: true,
    type: value.type,
    originalRunId: parseNullableString(
      value.originalRunId,
      "duplicate run",
    ),
    originalInvoiceNumber: parseNullableString(
      value.originalInvoiceNumber,
      "duplicate invoice",
    ),
    originalFileName: parseNullableString(
      value.originalFileName,
      "duplicate file",
    ),
  };
}

function parseInvoice(
  value: unknown,
): RunResultData["invoice"] {
  if (value === null) {
    return null;
  }

  if (!isRecord(value)) {
    throw new RunStreamError(
      "INVALID_RESULT",
      "The invoice summary was invalid.",
    );
  }

  return {
    number: parseNullableString(value.number, "invoice number"),
    totalCents: parseNullableNumber(value.totalCents, "invoice total"),
    currency: parseNullableString(value.currency, "invoice currency"),
  };
}

function parseVendor(
  value: unknown,
): RunResultData["vendor"] {
  if (value === null) {
    return null;
  }

  if (!isRecord(value) || typeof value.id !== "string") {
    throw new RunStreamError(
      "INVALID_RESULT",
      "The vendor summary was invalid.",
    );
  }

  return {
    id: value.id,
    name: parseNullableString(value.name, "vendor name"),
    status: parseNullableString(value.status, "vendor status"),
  };
}

function parsePurchaseOrder(
  value: unknown,
): RunResultData["purchaseOrder"] {
  if (value === null) {
    return null;
  }

  if (!isRecord(value) || typeof value.id !== "string") {
    throw new RunStreamError(
      "INVALID_RESULT",
      "The purchase order summary was invalid.",
    );
  }

  return {
    id: value.id,
    poNumber: parseNullableString(value.poNumber, "PO number"),
    remainingCents: parseNullableNumber(
      value.remainingCents,
      "PO remaining balance",
    ),
    overRemainingCents: parseNullableNumber(
      value.overRemainingCents,
      "PO overage",
    ),
  };
}

export function parseResultData(value: unknown): RunResultData {
  if (!isRecord(value)) {
    throw new RunStreamError(
      "INVALID_RESULT",
      "The final decision payload was invalid.",
    );
  }

  if (value.runStatus !== "completed") {
    throw new RunStreamError(
      "INVALID_RESULT",
      "The final decision had an invalid run status.",
    );
  }

  if (
    value.decision !== "auto_approved" &&
    value.decision !== "needs_review" &&
    value.decision !== "rejected"
  ) {
    throw new RunStreamError(
      "INVALID_RESULT",
      "The final decision had an invalid status.",
    );
  }

  if (
    !isFiniteNumber(value.confidence) ||
    value.confidence < 0 ||
    value.confidence > 1
  ) {
    throw new RunStreamError(
      "INVALID_RESULT",
      "The final decision had an invalid confidence.",
    );
  }

  if (!Array.isArray(value.reasons)) {
    throw new RunStreamError(
      "INVALID_RESULT",
      "The final decision had no reason list.",
    );
  }

  const reasons = value.reasons.map((reason) => {
    if (
      !isRecord(reason) ||
      typeof reason.code !== "string" ||
      reason.code.length === 0 ||
      typeof reason.message !== "string" ||
      (reason.severity !== "info" &&
        reason.severity !== "warning" &&
        reason.severity !== "error") ||
      (reason.impact !== "none" &&
        reason.impact !== "review" &&
        reason.impact !== "reject")
    ) {
      throw new RunStreamError(
        "INVALID_RESULT",
        "A final decision reason was invalid.",
      );
    }

    const evidence =
      typeof reason.evidence === "string" &&
      reason.evidence.length > 0
        ? reason.evidence.slice(0, 200)
        : undefined;

    return {
      code: reason.code,
      severity:
        reason.severity as RunResultData["reasons"][number]["severity"],
      impact:
        reason.impact as RunResultData["reasons"][number]["impact"],
      message: reason.message,
      ...(evidence ? { evidence } : {}),
    };
  });

  if (
    typeof value.nextAction !== "string" ||
    typeof value.rationale !== "string"
  ) {
    throw new RunStreamError(
      "INVALID_RESULT",
      "The final decision text was invalid.",
    );
  }

  if (
    typeof value.rulesVersion !== "number" ||
    !Number.isInteger(value.rulesVersion) ||
    value.rulesVersion < 1
  ) {
    throw new RunStreamError(
      "INVALID_RESULT",
      "The final decision had an invalid rules version.",
    );
  }

  if (!isFiniteNumber(value.durationMs) || value.durationMs < 0) {
    throw new RunStreamError(
      "INVALID_RESULT",
      "The final decision had an invalid duration.",
    );
  }

  return {
    runStatus: "completed",
    decision: value.decision,
    confidence: value.confidence,
    reasons,
    nextAction: value.nextAction,
    rationale: value.rationale,
    duplicate: parseDuplicate(value.duplicate),
    invoice: parseInvoice(value.invoice),
    vendor: parseVendor(value.vendor),
    purchaseOrder: parsePurchaseOrder(value.purchaseOrder),
    model: parseNullableString(value.model, "model"),
    promptVersion: parseNullableString(
      value.promptVersion,
      "prompt version",
    ),
    rulesVersion: value.rulesVersion,
    durationMs: value.durationMs,
  };
}

export function errorFromEvent(
  event: RunEventEnvelope,
): RunClientError {
  const data = event.data;

  if (
    isRecord(data) &&
    typeof data.code === "string" &&
    typeof data.message === "string" &&
    typeof data.retryable === "boolean"
  ) {
    return {
      code: data.code,
      message: data.message,
      retryable: data.retryable,
      runId: event.runId,
      terminal: true,
    };
  }

  return {
    code: "STREAM_ERROR",
    message: event.message || "The run failed.",
    retryable: false,
    runId: event.runId,
    terminal: true,
  };
}

export async function parseHttpError(
  response: Response,
): Promise<RunClientError> {
  let payload: unknown = null;

  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (isRecord(payload) && isRecord(payload.error)) {
    const error = payload.error;

    if (
      typeof error.code === "string" &&
      typeof error.message === "string" &&
      typeof error.retryable === "boolean"
    ) {
      return {
        code: error.code,
        message: error.message,
        retryable: error.retryable,
        runId: isNullableString(error.runId) ? error.runId : null,
        terminal: false,
      };
    }
  }

  return {
    code: `HTTP_${response.status}`,
    message:
      response.statusText.trim() || "The request failed.",
    retryable: response.status >= 500 || response.status === 429,
    runId: null,
    terminal: false,
  };
}

export async function readRunStream(
  response: Response,
  options: {
    expectedRunId?: string | null;
    signal?: AbortSignal;
    onEvent: (event: RunEventEnvelope) => void;
  },
): Promise<void> {
  if (!response.body) {
    throw new RunStreamError(
      "EMPTY_STREAM",
      "The server returned no event stream.",
    );
  }

  if (options.signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let lastSeq = 0;
  let runId = options.expectedRunId?.trim() || null;
  let terminal = false;

  const processLine = (line: string): boolean => {
    const trimmed = line.replace(/\r$/, "").trim();

    if (trimmed.length === 0) {
      return false;
    }

    if (trimmed.length > MAX_LINE_CHARS) {
      throw new RunStreamError(
        "LINE_TOO_LARGE",
        "The stream contained an oversized event.",
      );
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new RunStreamError(
        "INVALID_JSON",
        "The stream contained an unreadable event.",
      );
    }

    const event = parseRunEventEnvelope(parsed);

    if (runId === null) {
      runId = event.runId;
    } else if (runId !== event.runId) {
      throw new RunStreamError(
        "RUN_ID_MISMATCH",
        "The stream changed run identity mid-run.",
      );
    }

    if (lastSeq === 0 && event.type !== "run_created") {
      throw new RunStreamError(
        "RUN_NOT_CREATED",
        "The stream did not start with a run-created event.",
      );
    }

    if (event.seq !== lastSeq + 1) {
      throw new RunStreamError(
        "OUT_OF_ORDER",
        "The stream was out of order.",
      );
    }

    lastSeq = event.seq;
    options.onEvent(event);

    return event.type === "result" || event.type === "error";
  };

  try {
    while (!terminal) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });

      let newline = buffer.indexOf("\n");

      while (newline >= 0) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        terminal = processLine(line);

        if (terminal) {
          break;
        }

        newline = buffer.indexOf("\n");
      }
    }

    buffer += decoder.decode();

    if (!terminal) {
      if (buffer.trim().length > 0) {
        throw new RunStreamError(
          "STREAM_INCOMPLETE",
          "The stream ended with an incomplete event.",
        );
      }

      throw new RunStreamError(
        "STREAM_INCOMPLETE",
        "The stream ended before a decision arrived.",
      );
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      // The stream may already be closed.
    }
  }
}
