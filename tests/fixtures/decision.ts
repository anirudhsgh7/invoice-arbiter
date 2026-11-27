import { seedRuns } from "../../scripts/lib/seed-data";
import { decideInvoice } from "../../lib/decision/decision";
import { findDuplicate } from "../../lib/decision/duplicate";
import type {
  DecisionResult,
  DuplicateCheck,
  PreviousRun,
} from "../../lib/decision/types";
import { matchInvoice } from "../../lib/matching/match";
import type { MatchingResult } from "../../lib/matching/types";
import type { ValidationResult } from "../../lib/validation/types";
import type { SampleId } from "../../lib/samples";
import { validateExtraction } from "../../lib/validation/validate";
import { buildValidationInput } from "./extraction";
import { buildMatchingDataset } from "./matching";

export const TODAY = "2026-11-27";

export function buildPreviousRuns(): PreviousRun[] {
  return seedRuns
    .map((run) => ({
      id: `run-${run.key}`,
      status: "completed" as const,
      vendorId: `vendor-${run.vendorKey}`,
      normalizedInvoiceNumber: run.normalizedInvoiceNumber,
      fileHash: `hash-${run.key}`,
      decision: run.decision,
      duplicateOfRunId: run.duplicateOfKey
        ? `run-${run.duplicateOfKey}`
        : null,
      invoiceNumber: run.invoiceNumber,
      fileName: `${run.key}.pdf`,
      createdAt: run.createdAt,
    }))
    .sort(
      (left, right) =>
        left.createdAt.localeCompare(right.createdAt) ||
        left.id.localeCompare(right.id),
    );
}

export type DecisionSample = {
  validation: ValidationResult;
  matching: MatchingResult;
  duplicate: DuplicateCheck;
  decision: DecisionResult;
  previousRuns: PreviousRun[];
};

export function decideSample(
  id: SampleId,
  options: {
    fileHash?: string;
    previousRuns?: PreviousRun[];
  } = {},
): DecisionSample {
  const validation = validateExtraction(buildValidationInput(id), {
    today: TODAY,
  });
  const matching = matchInvoice({
    validation,
    dataset: buildMatchingDataset(),
  });
  const previousRuns = options.previousRuns ?? buildPreviousRuns();
  const duplicate = findDuplicate(
    {
      fileHash: options.fileHash ?? `sample-${id}`,
      vendorId: matching.vendor.vendorId,
      normalizedInvoiceNumber:
        validation.normalized.normalizedInvoiceNumber,
      today: TODAY,
    },
    previousRuns,
  );
  const decision = decideInvoice({ validation, matching, duplicate });

  return {
    validation,
    matching,
    duplicate,
    decision,
    previousRuns,
  };
}

export function decideFrom(
  validation: ValidationResult,
  matching: MatchingResult,
  duplicate: DuplicateCheck,
): DecisionResult {
  return decideInvoice({ validation, matching, duplicate });
}
