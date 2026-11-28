import type { JsonObject } from "../db/json";
import type {
  PipelineStage,
  RunEventEnvelope,
} from "../pipeline/events";
import type { SampleId } from "../samples/types";

export const PIPELINE_STAGES = [
  "intake",
  "read",
  "extract",
  "validate",
  "match",
  "decide",
  "record",
] as const satisfies readonly PipelineStage[];

export type SampleInboxItem = {
  id: SampleId;
  title: string;
  scenario: string;
  description: string;
  fileName: string;
  renderMode: "digital" | "scan";
  sourceEmail: {
    from: string;
    subject: string;
    receivedAt: string;
  };
};

export type RunSubmission =
  | {
      kind: "sample";
      sampleId: SampleId;
      label: string;
    }
  | {
      kind: "file";
      file: File;
      label: string;
    };

export type RunPhase =
  | "idle"
  | "submitting"
  | "running"
  | "complete"
  | "error";

export type StageStatus =
  | "pending"
  | "active"
  | "complete"
  | "failed"
  | "skipped";

export type StageState = {
  status: StageStatus;
  durationMs: number | null;
  data: JsonObject | null;
  startedAt: string | null;
};

export type RunClientError = {
  code: string;
  message: string;
  retryable: boolean;
  runId: string | null;
  terminal: boolean;
};

export type RunResultData = {
  runStatus: "completed";
  decision: "auto_approved" | "needs_review" | "rejected";
  confidence: number;
  reasons: Array<{
    code: string;
    severity: "info" | "warning" | "error";
    impact: "none" | "review" | "reject";
    message: string;
    evidence?: string;
  }>;
  nextAction: string;
  rationale: string;
  duplicate: {
    found: true;
    type: "file_hash" | "invoice_number";
    originalRunId: string | null;
    originalInvoiceNumber: string | null;
    originalFileName: string | null;
  } | null;
  invoice: {
    number: string | null;
    totalCents: number | null;
    currency: string | null;
  } | null;
  vendor: {
    id: string;
    name: string | null;
    status: string | null;
  } | null;
  purchaseOrder: {
    id: string;
    poNumber: string | null;
    remainingCents: number | null;
    overRemainingCents: number | null;
  } | null;
  model: string | null;
  promptVersion: string | null;
  rulesVersion: number;
  durationMs: number;
};

export type RunViewState = {
  phase: RunPhase;
  runId: string | null;
  stages: Record<PipelineStage, StageState>;
  events: RunEventEnvelope[];
  decision: RunResultData | null;
  error: RunClientError | null;
  lastSeq: number;
  announcement: string;
};
