import { computeDecisionConfidence, isLowConfidence } from "./confidence";
import {
  AUTO_APPROVE_MIN_CONFIDENCE,
  DUPLICATE_WINDOW_DAYS,
  IMPACT_RANK,
  MULTI_INSTANCE_REASON_CODES,
  REASON_DEFINITIONS,
  REJECT_PRIORITY,
  SEVERITY_RANK,
} from "./codes";
import { buildNextAction, buildRationale } from "./rationale";
import type {
  DecisionInput,
  DecisionReason,
  DecisionResult,
  DecisionStatus,
} from "./types";
import type { MatchingIssue } from "../matching/types";
import type { ValidationIssue } from "../validation/types";

function reasonFromValidation(issue: ValidationIssue): DecisionReason {
  const definition = REASON_DEFINITIONS[issue.code];

  return {
    code: issue.code,
    severity: definition.severity,
    impact: definition.impact,
    message: issue.message,
    ...(issue.evidence ? { evidence: issue.evidence } : {}),
    source: "validation",
  };
}

function reasonFromMatching(issue: MatchingIssue): DecisionReason {
  const definition = REASON_DEFINITIONS[issue.code];

  return {
    code: issue.code,
    severity: definition.severity,
    impact: definition.impact,
    message: issue.message,
    ...(issue.evidence ? { evidence: issue.evidence } : {}),
    source: "matching",
  };
}

function duplicateReasons(input: DecisionInput): DecisionReason[] {
  const duplicate = input.duplicate;

  if (!duplicate.found || duplicate.type === null) {
    return [];
  }

  const code =
    duplicate.type === "file_hash"
      ? "DUPLICATE_FILE"
      : "DUPLICATE_INVOICE_NUMBER";
  const definition = REASON_DEFINITIONS[code];
  const message =
    duplicate.type === "file_hash"
      ? `This file was already submitted as run ${duplicate.originalRunId ?? "an earlier run"}.`
      : `Invoice ${duplicate.originalInvoiceNumber ?? "this invoice"} was already submitted for this vendor as run ${duplicate.originalRunId ?? "an earlier run"}.`;

  return [
    {
      code,
      severity: definition.severity,
      impact: definition.impact,
      message,
      ...(duplicate.evidence ? { evidence: duplicate.evidence } : {}),
      source: "duplicate",
    },
  ];
}

function mergeReasons(reasons: DecisionReason[]): DecisionReason[] {
  const merged = new Map<string, DecisionReason>();

  for (const reason of reasons) {
    const key = MULTI_INSTANCE_REASON_CODES.has(reason.code)
      ? `${reason.code}|${reason.evidence ?? reason.message}`
      : reason.code;
    const existing = merged.get(key);

    if (!existing) {
      merged.set(key, reason);
      continue;
    }

    const strongerImpact =
      IMPACT_RANK[reason.impact] < IMPACT_RANK[existing.impact];
    const strongerSeverity =
      IMPACT_RANK[reason.impact] === IMPACT_RANK[existing.impact] &&
      SEVERITY_RANK[reason.severity] <
        SEVERITY_RANK[existing.severity];

    if (strongerImpact || strongerSeverity) {
      merged.set(key, reason);
    }
  }

  return [...merged.values()];
}

function compareReasons(left: DecisionReason, right: DecisionReason): number {
  const impact = IMPACT_RANK[left.impact] - IMPACT_RANK[right.impact];

  if (impact !== 0) {
    return impact;
  }

  if (left.impact === "reject") {
    const leftPriority = REJECT_PRIORITY[left.code] ?? 99;
    const rightPriority = REJECT_PRIORITY[right.code] ?? 99;

    if (leftPriority !== rightPriority) {
      return leftPriority - rightPriority;
    }
  }

  return (
    SEVERITY_RANK[left.severity] - SEVERITY_RANK[right.severity]
  );
}

function sortReasons(reasons: DecisionReason[]): DecisionReason[] {
  return [...reasons].sort(compareReasons);
}

function hasImpact(
  reasons: DecisionReason[],
  impact: "reject" | "review",
): boolean {
  return reasons.some((reason) => reason.impact === impact);
}

function processingErrorReason(message?: string): DecisionReason {
  const definition = REASON_DEFINITIONS.PROCESSING_ERROR;

  return {
    code: "PROCESSING_ERROR",
    severity: definition.severity,
    impact: definition.impact,
    message: message ?? definition.message,
    source: "decision",
  };
}

function processingErrorDecision(input: DecisionInput): DecisionResult {
  const reason = processingErrorReason();
  const reasons = [reason];

  return {
    version: 1,
    status: "needs_review",
    confidence: 0,
    reasons,
    duplicate: input.duplicate,
    nextAction: buildNextAction("needs_review", reasons),
    rationale: buildRationale("needs_review", reasons),
    scores: {
      extractionQuality: 0,
      vendorScore: 0,
      poScore: 0,
      arithmeticScore: 0,
    },
    options: {
      autoApproveMinConfidence: AUTO_APPROVE_MIN_CONFIDENCE,
      duplicateWindowDays: DUPLICATE_WINDOW_DAYS,
    },
  };
}

function decide(input: DecisionInput): DecisionResult {
  const reasons = mergeReasons([
    ...duplicateReasons(input),
    ...input.validation.issues.map(reasonFromValidation),
    ...input.matching.issues.map(reasonFromMatching),
  ]);

  if (
    input.validation.reviewRequired &&
    !reasons.some(
      (reason) =>
        reason.source === "validation" && reason.impact === "review",
    )
  ) {
    reasons.push(
      processingErrorReason(
        "Validation reported a review state without a matching reason.",
      ),
    );
  }

  if (
    input.validation.rejectRecommended &&
    !reasons.some(
      (reason) =>
        reason.source === "validation" && reason.impact === "reject",
    )
  ) {
    reasons.push(
      processingErrorReason(
        "Validation reported a reject state without a matching reason.",
      ),
    );
  }

  if (
    input.matching.reviewRequired &&
    !reasons.some(
      (reason) =>
        reason.source === "matching" && reason.impact === "review",
    )
  ) {
    reasons.push(
      processingErrorReason(
        "Matching reported a review state without a matching reason.",
      ),
    );
  }

  if (
    input.matching.rejectRecommended &&
    !reasons.some(
      (reason) =>
        reason.source === "matching" && reason.impact === "reject",
    )
  ) {
    reasons.push(
      processingErrorReason(
        "Matching reported a reject state without a matching reason.",
      ),
    );
  }

  const explanation = computeDecisionConfidence(input);
  let status: DecisionStatus;

  if (hasImpact(reasons, "reject")) {
    status = "rejected";
  } else if (hasImpact(reasons, "review")) {
    status = "needs_review";
  } else if (isLowConfidence(explanation.rawConfidence)) {
    const definition = REASON_DEFINITIONS.LOW_EXTRACTION_CONFIDENCE;

    reasons.push({
      code: "LOW_EXTRACTION_CONFIDENCE",
      severity: definition.severity,
      impact: definition.impact,
      message: `Decision confidence ${explanation.roundedConfidence.toFixed(3)} is below the auto-approval threshold ${AUTO_APPROVE_MIN_CONFIDENCE.toFixed(2)}.`,
      source: "decision",
    });
    status = "needs_review";
  } else {
    const definition = REASON_DEFINITIONS.ALL_CHECKS_PASSED;

    reasons.push({
      code: "ALL_CHECKS_PASSED",
      severity: definition.severity,
      impact: definition.impact,
      message: definition.message,
      source: "decision",
    });
    status = "auto_approved";
  }

  if (
    status === "needs_review" &&
    !hasImpact(reasons, "review") &&
    !hasImpact(reasons, "reject")
  ) {
    reasons.push(processingErrorReason());
  }

  const sortedReasons = sortReasons(reasons);

  return {
    version: 1,
    status,
    confidence: explanation.roundedConfidence,
    reasons: sortedReasons,
    duplicate: input.duplicate,
    nextAction: buildNextAction(status, sortedReasons),
    rationale: buildRationale(status, sortedReasons),
    scores: explanation.scores,
    options: {
      autoApproveMinConfidence: AUTO_APPROVE_MIN_CONFIDENCE,
      duplicateWindowDays: DUPLICATE_WINDOW_DAYS,
    },
  };
}

export function decideInvoice(input: DecisionInput): DecisionResult {
  try {
    return decide(input);
  } catch {
    return processingErrorDecision(input);
  }
}
