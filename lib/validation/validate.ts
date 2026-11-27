import {
  checkLineArithmetic,
  checkSubtotalArithmetic,
  checkTotalArithmetic,
  DEFAULT_ARITHMETIC_TOLERANCE_CENTS,
} from "./arithmetic";
import { CHECK_LABELS, ISSUE_DEFINITIONS } from "./codes";
import {
  checkDateSanity,
  currentUtcDate,
  normalizeDate,
} from "./dates";
import {
  compactReference,
  formatQuantityMilli,
  normalizeCurrencyCode,
  normalizeInvoiceNumber,
  normalizePoNumber,
  normalizeVendorName,
  parseQuantityToMilli,
  trimOrNull,
} from "./normalize";
import type {
  NormalizedInvoice,
  NormalizedLineItem,
  ValidationCheck,
  ValidationCheckCode,
  ValidationInput,
  ValidationIssue,
  ValidationIssueCode,
  ValidationOptions,
  ValidationResult,
  ValidationStatus,
} from "./types";

const CRITICAL_EVIDENCE_FIELDS = 4;
const QUALITY_SIGNALS = 7;

function clampConfidence(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(1, Math.max(0, Math.round(value * 1000) / 1000));
}

function addCheck(
  checks: ValidationCheck[],
  code: ValidationCheckCode,
  status: ValidationStatus,
  message: string,
  options: {
    evidence?: string;
    details?: Record<string, string | number | boolean | null>;
  } = {},
): void {
  checks.push({
    code,
    label: CHECK_LABELS[code],
    status,
    message,
    ...(options.evidence ? { evidence: options.evidence } : {}),
    ...(options.details ? { details: options.details } : {}),
  });
}

function addIssue(
  issues: ValidationIssue[],
  code: ValidationIssueCode,
  options: {
    message?: string;
    checkCode?: ValidationCheckCode;
    evidence?: string;
  } = {},
): void {
  const definition = ISSUE_DEFINITIONS[code];

  issues.push({
    code,
    severity: definition.severity,
    decision: definition.decision,
    checkCode: options.checkCode ?? definition.checkCode,
    message: options.message ?? definition.message,
    ...(options.evidence ? { evidence: options.evidence } : {}),
  });
}

function rawOrParsed(
  rawValue: string | null,
  parsedValue: string | null,
): string | null {
  return trimOrNull(rawValue) ?? parsedValue;
}

function normalizeLineItems(input: ValidationInput): NormalizedLineItem[] {
  return input.extraction.lineItems.map((line, index) => {
    const rawLine = input.raw.lineItems[index];
    const quantity =
      trimOrNull(rawLine?.quantity ?? null) ?? trimOrNull(line.quantity);
    const quantityMilli = parseQuantityToMilli(quantity);

    return {
      description: line.description.trim().slice(0, 300),
      quantity: formatQuantityMilli(quantityMilli) ?? quantity,
      quantityMilli,
      unitPriceCents: line.unitPriceCents,
      amountCents: line.amountCents,
      confidence: clampConfidence(line.confidence),
      evidence:
        line.evidence.trim().slice(0, 500) ||
        rawLine?.evidence.trim().slice(0, 500) ||
        "",
    };
  });
}

function createNormalizedInvoice(
  input: ValidationInput,
): NormalizedInvoice {
  const raw = input.raw;
  const extraction = input.extraction;
  const vendorName =
    trimOrNull(raw.vendorName.value) ?? trimOrNull(extraction.vendorName);
  const invoiceNumber =
    trimOrNull(raw.invoiceNumber.value) ??
    trimOrNull(extraction.invoiceNumber);
  const poNumber =
    trimOrNull(raw.poNumber.value) ?? trimOrNull(extraction.poNumber);
  const rawCurrency =
    trimOrNull(raw.currency.value) ?? trimOrNull(extraction.currency);
  const invoiceDate = normalizeDate(
    rawOrParsed(raw.invoiceDate.value, extraction.invoiceDate),
  );
  const dueDate = normalizeDate(
    rawOrParsed(raw.dueDate.value, extraction.dueDate),
  );
  const taxMode =
    raw.taxMode.value ?? extraction.taxMode ?? "unknown";
  const lineItems = normalizeLineItems(input);
  const taxCents =
    extraction.taxCents ??
    (taxMode === "included" || taxMode === "exempt" ? 0 : null);

  return {
    documentType: raw.documentType.value ?? extraction.documentType ?? "other",
    vendorName,
    normalizedVendorName: normalizeVendorName(vendorName),
    invoiceNumber,
    normalizedInvoiceNumber: normalizeInvoiceNumber(invoiceNumber),
    compactInvoiceNumber: compactReference(invoiceNumber),
    invoiceDate: invoiceDate.value,
    dueDate: dueDate.value,
    poNumber,
    normalizedPoNumber: normalizePoNumber(poNumber),
    compactPoNumber: compactReference(poNumber),
    currency: normalizeCurrencyCode(rawCurrency),
    taxMode,
    lineItems,
    subtotalCents: extraction.subtotalCents,
    taxCents,
    shippingCents: extraction.shippingCents ?? 0,
    totalCents: extraction.totalCents,
  };
}

function computeQuality(
  input: ValidationInput,
  normalized: NormalizedInvoice,
): {
  coverage: number;
  confidenceScore: number;
  evidenceCoverage: number;
  extractionQuality: number;
} {
  const raw = input.raw;
  const lineConfidence =
    normalized.lineItems.length > 0
      ? normalized.lineItems.reduce(
          (total, line) => total + line.confidence,
          0,
        ) / normalized.lineItems.length
      : 0;

  const signals = [
    {
      present: normalized.normalizedVendorName !== null,
      confidence: clampConfidence(raw.vendorName.confidence),
    },
    {
      present: normalized.normalizedInvoiceNumber !== null,
      confidence: clampConfidence(raw.invoiceNumber.confidence),
    },
    {
      present: normalized.invoiceDate !== null,
      confidence: clampConfidence(raw.invoiceDate.confidence),
    },
    {
      present: normalized.totalCents !== null,
      confidence: clampConfidence(raw.total.confidence),
    },
    {
      present: normalized.currency !== null,
      confidence: clampConfidence(raw.currency.confidence),
    },
    {
      present: normalized.lineItems.length > 0,
      confidence: lineConfidence,
    },
    {
      present: normalized.subtotalCents !== null,
      confidence: clampConfidence(raw.subtotal.confidence),
    },
  ];

  const presentSignals = signals.filter((signal) => signal.present);
  const coverage = presentSignals.length / QUALITY_SIGNALS;
  const confidenceScore =
    presentSignals.length > 0
      ? presentSignals.reduce(
          (total, signal) => total + signal.confidence,
          0,
        ) / presentSignals.length
      : 0;

  const criticalFields = [
    raw.vendorName,
    raw.invoiceNumber,
    raw.invoiceDate,
    raw.total,
  ];
  const criticalEvidence = criticalFields.filter(
    (field) =>
      field.value !== null &&
      field.value.trim().length > 0 &&
      field.evidence.trim().length > 0,
  ).length;
  const evidenceCoverage = criticalEvidence / CRITICAL_EVIDENCE_FIELDS;

  const extractionQuality =
    0.5 * coverage + 0.3 * confidenceScore + 0.2 * evidenceCoverage;

  return {
    coverage: Math.round(coverage * 1000) / 1000,
    confidenceScore: Math.round(confidenceScore * 1000) / 1000,
    evidenceCoverage: Math.round(evidenceCoverage * 1000) / 1000,
    extractionQuality: Math.round(extractionQuality * 1000) / 1000,
  };
}

export function validateExtraction(
  input: ValidationInput,
  options: ValidationOptions = {},
): ValidationResult {
  const normalized = createNormalizedInvoice(input);
  const checks: ValidationCheck[] = [];
  const issues: ValidationIssue[] = [];
  const tolerance =
    options.arithmeticToleranceCents ??
    DEFAULT_ARITHMETIC_TOLERANCE_CENTS;

  // Document type
  if (normalized.documentType === "invoice") {
    addCheck(
      checks,
      "document_type",
      "pass",
      "The document is an invoice.",
    );
  } else {
    addCheck(
      checks,
      "document_type",
      "fail",
      "The document type is not invoice.",
      { evidence: input.raw.documentType.evidence },
    );
    addIssue(issues, "DOCUMENT_NOT_INVOICE", {
      evidence: input.raw.documentType.evidence,
    });
  }

  // Vendor
  if (normalized.normalizedVendorName !== null) {
    addCheck(checks, "vendor_present", "pass", "Vendor name extracted.");
  } else {
    addCheck(
      checks,
      "vendor_present",
      "fail",
      "Vendor name is missing.",
      { evidence: input.raw.vendorName.evidence },
    );
    addIssue(issues, "VENDOR_UNKNOWN", {
      evidence: input.raw.vendorName.evidence,
    });
  }

  // Invoice number
  if (normalized.normalizedInvoiceNumber !== null) {
    addCheck(
      checks,
      "invoice_number_present",
      "pass",
      "Invoice number extracted.",
    );
  } else {
    addCheck(
      checks,
      "invoice_number_present",
      "fail",
      "Invoice number is missing.",
      { evidence: input.raw.invoiceNumber.evidence },
    );
    addIssue(issues, "MISSING_INVOICE_NUMBER", {
      evidence: input.raw.invoiceNumber.evidence,
    });
  }

  // Invoice date
  const invoiceDateRaw = rawOrParsed(
    input.raw.invoiceDate.value,
    input.extraction.invoiceDate,
  );
  const dateResult = normalizeDate(invoiceDateRaw);

  if (normalized.invoiceDate !== null) {
    addCheck(checks, "invoice_date", "pass", "Invoice date parsed.");
  } else {
    addCheck(
      checks,
      "invoice_date",
      "fail",
      dateResult.issue ?? "Invoice date is missing.",
      { evidence: input.raw.invoiceDate.evidence },
    );
    addIssue(issues, "MISSING_INVOICE_DATE", {
      message: dateResult.issue
        ? `Invoice date could not be parsed: ${dateResult.issue}`
        : undefined,
      evidence: input.raw.invoiceDate.evidence,
    });
  }

  // Due date
  const dueDateRaw = rawOrParsed(
    input.raw.dueDate.value,
    input.extraction.dueDate,
  );
  const dueDateResult = normalizeDate(dueDateRaw);

  if (dueDateRaw === null) {
    addCheck(checks, "due_date", "skipped", "No due date provided.");
  } else if (normalized.dueDate === null) {
    addCheck(
      checks,
      "due_date",
      "warning",
      dueDateResult.issue ?? "Due date could not be parsed.",
      { evidence: input.raw.dueDate.evidence },
    );
    addIssue(issues, "INVALID_DUE_DATE", {
      message: dueDateResult.issue
        ? `Due date could not be parsed: ${dueDateResult.issue}`
        : undefined,
      evidence: input.raw.dueDate.evidence,
    });
  } else {
    addCheck(checks, "due_date", "pass", "Due date parsed.");
  }

  // Total presence
  if (normalized.totalCents === null) {
    addCheck(
      checks,
      "total_present",
      "fail",
      "Invoice total is missing.",
      { evidence: input.raw.total.evidence },
    );
    addIssue(issues, "MISSING_TOTAL", {
      evidence: input.raw.total.evidence,
    });
  } else if (normalized.totalCents <= 0) {
    addCheck(
      checks,
      "total_present",
      "fail",
      "Invoice total must be greater than zero.",
      { evidence: input.raw.total.evidence },
    );
    addIssue(issues, "INVALID_TOTAL", {
      evidence: input.raw.total.evidence,
    });
  } else {
    addCheck(checks, "total_present", "pass", "Invoice total extracted.");
  }

  // Currency
  const rawCurrency = rawOrParsed(
    input.raw.currency.value,
    input.extraction.currency,
  );

  if (normalized.currency !== null) {
    addCheck(checks, "currency", "pass", "Currency is valid.");
  } else if (rawCurrency !== null) {
    addCheck(
      checks,
      "currency",
      "warning",
      "Currency is not a three-letter code.",
      { evidence: input.raw.currency.evidence },
    );
    addIssue(issues, "INVALID_CURRENCY", {
      evidence: input.raw.currency.evidence,
    });
  } else {
    addCheck(
      checks,
      "currency",
      "warning",
      "Currency is missing.",
      { evidence: input.raw.currency.evidence },
    );
    addIssue(issues, "MISSING_CURRENCY", {
      evidence: input.raw.currency.evidence,
    });
  }

  // Line items
  if (normalized.lineItems.length > 0) {
    addCheck(checks, "line_items", "pass", "Line items extracted.");
  } else {
    addCheck(
      checks,
      "line_items",
      "warning",
      "No line items were extracted.",
    );
    addIssue(issues, "LINE_ITEMS_MISSING");
  }

  // Line arithmetic
  const lineChecks = checkLineArithmetic(normalized.lineItems, tolerance);
  const lineFailures = lineChecks.filter((check) => check.status === "fail");
  const invalidQuantities = lineChecks.filter(
    (check) => check.reason === "invalid_quantity",
  );
  const unverifiedLines = lineChecks.filter(
    (check) =>
      check.status === "skipped" && check.reason !== "invalid_quantity",
  );
  const missingAmountLines = lineChecks.filter(
    (check) => check.reason === "missing_amount",
  );

  for (const failure of lineFailures) {
    const line = normalized.lineItems[failure.index];
    addIssue(issues, "ARITHMETIC_MISMATCH", {
      checkCode: "line_arithmetic",
      message: `Line ${failure.index + 1} amount differs from quantity × unit price by ${failure.differenceCents ?? 0} cents.`,
      evidence: line?.evidence,
    });
  }

  for (const invalid of invalidQuantities) {
    const line = normalized.lineItems[invalid.index];
    addIssue(issues, "LINE_QUANTITY_INVALID", {
      checkCode: "line_arithmetic",
      message: `Line ${invalid.index + 1} quantity is zero, negative, or unreadable.`,
      evidence: line?.evidence,
    });
  }

  for (const unverified of unverifiedLines) {
    const line = normalized.lineItems[unverified.index];
    addIssue(issues, "ARITHMETIC_UNVERIFIED", {
      checkCode: "line_arithmetic",
      message: `Line ${unverified.index + 1} arithmetic could not be verified.`,
      evidence: line?.evidence,
    });
  }

  if (lineFailures.length > 0) {
    addCheck(
      checks,
      "line_arithmetic",
      "fail",
      `${lineFailures.length} line item(s) do not reconcile.`,
      {
        details: {
          failed: lineFailures.length,
          checked: lineChecks.length,
        },
      },
    );
  } else if (invalidQuantities.length > 0 || unverifiedLines.length > 0) {
    addCheck(
      checks,
      "line_arithmetic",
      "warning",
      "Some line arithmetic could not be verified.",
      {
        details: {
          invalidQuantity: invalidQuantities.length,
          unverified: unverifiedLines.length,
          missingAmount: missingAmountLines.length,
        },
      },
    );
  } else if (lineChecks.length === 0) {
    addCheck(
      checks,
      "line_arithmetic",
      "skipped",
      "No line items to check.",
    );
  } else {
    addCheck(checks, "line_arithmetic", "pass", "Line arithmetic reconciles.");
  }

  // Subtotal arithmetic
  const subtotalCheck = checkSubtotalArithmetic(
    normalized.subtotalCents,
    normalized.lineItems,
    tolerance,
  );

  let normalizedSubtotal = normalized.subtotalCents;

  if (subtotalCheck.derivedSubtotalCents !== null) {
    normalizedSubtotal = subtotalCheck.derivedSubtotalCents;
    addCheck(
      checks,
      "subtotal_arithmetic",
      "pass",
      "Subtotal derived from line items.",
      {
        details: {
          derived: true,
          subtotalCents: subtotalCheck.derivedSubtotalCents,
        },
      },
    );
  } else if (subtotalCheck.status === "pass") {
    addCheck(
      checks,
      "subtotal_arithmetic",
      "pass",
      "Subtotal reconciles with line items.",
      {
        details: {
          differenceCents: subtotalCheck.differenceCents ?? 0,
        },
      },
    );
  } else if (subtotalCheck.status === "fail") {
    addCheck(
      checks,
      "subtotal_arithmetic",
      "fail",
      "Subtotal does not reconcile with line items.",
      {
        details: {
          differenceCents: subtotalCheck.differenceCents ?? 0,
        },
      },
    );
    addIssue(issues, "ARITHMETIC_MISMATCH", {
      checkCode: "subtotal_arithmetic",
      message: `Subtotal differs from line items by ${subtotalCheck.differenceCents ?? 0} cents.`,
      evidence: input.raw.subtotal.evidence,
    });
  } else {
    addCheck(
      checks,
      "subtotal_arithmetic",
      "skipped",
      "Subtotal arithmetic could not be verified.",
      {
        details: {
          missingLineAmounts: subtotalCheck.missingLineAmounts,
        },
      },
    );
    addIssue(issues, "ARITHMETIC_UNVERIFIED", {
      checkCode: "subtotal_arithmetic",
      message: "Subtotal arithmetic could not be verified.",
      evidence: input.raw.subtotal.evidence,
    });
  }

  normalized.subtotalCents = normalizedSubtotal;

  // Tax mode
  if (normalized.taxMode === "unknown") {
    addCheck(
      checks,
      "tax_mode",
      "warning",
      "Tax treatment could not be determined.",
    );
    addIssue(issues, "TAX_MODE_UNKNOWN");
  } else if (normalized.taxMode === "exempt" && (normalized.taxCents ?? 0) > 0) {
    addCheck(
      checks,
      "tax_mode",
      "warning",
      "Exempt invoice has a nonzero tax amount.",
      {
        details: {
          taxCents: normalized.taxCents ?? 0,
        },
      },
    );
    addIssue(issues, "TAX_MODE_MISMATCH", {
      evidence: input.raw.tax.evidence,
    });
  } else {
    addCheck(checks, "tax_mode", "pass", "Tax mode is consistent.");
  }

  // Total arithmetic
  const totalCheck = checkTotalArithmetic({
    subtotalCents: normalizedSubtotal,
    taxCents: normalized.taxCents,
    shippingCents: normalized.shippingCents,
    totalCents: normalized.totalCents,
    taxMode: normalized.taxMode,
    toleranceCents: tolerance,
  });

  if (totalCheck.status === "pass") {
    addCheck(
      checks,
      "total_arithmetic",
      "pass",
      "Invoice total reconciles.",
      {
        details: {
          differenceCents: totalCheck.differenceCents ?? 0,
        },
      },
    );
  } else if (totalCheck.status === "fail") {
    addCheck(
      checks,
      "total_arithmetic",
      "fail",
      "Invoice total does not reconcile.",
      {
        details: {
          differenceCents: totalCheck.differenceCents ?? 0,
        },
      },
    );
    addIssue(issues, "ARITHMETIC_MISMATCH", {
      checkCode: "total_arithmetic",
      message: `Invoice total differs from its components by ${totalCheck.differenceCents ?? 0} cents.`,
      evidence: input.raw.total.evidence,
    });
  } else if (totalCheck.reason === "missing_total") {
    addCheck(
      checks,
      "total_arithmetic",
      "skipped",
      "Total arithmetic skipped because the total is missing.",
    );
  } else {
    addCheck(
      checks,
      "total_arithmetic",
      "skipped",
      "Total arithmetic could not be verified.",
    );
    addIssue(issues, "ARITHMETIC_UNVERIFIED", {
      checkCode: "total_arithmetic",
      message: "Invoice total arithmetic could not be verified.",
      evidence: input.raw.total.evidence,
    });
  }

  // Date sanity
  const sanity = checkDateSanity(
    normalized.invoiceDate,
    normalized.dueDate,
    options,
  );

  if (normalized.invoiceDate === null) {
    addCheck(
      checks,
      "date_sanity",
      "skipped",
      "Date sanity skipped because the invoice date is missing.",
    );
  } else {
    const dateIssues: string[] = [];

    if (sanity.future) {
      dateIssues.push("invoice date is in the future");
      addIssue(issues, "INVOICE_DATE_IN_FUTURE", {
        evidence: normalized.invoiceDate,
      });
    }

    if (sanity.stale) {
      dateIssues.push("invoice date is more than 365 days old");
      addIssue(issues, "INVOICE_DATE_STALE", {
        evidence: normalized.invoiceDate,
      });
    }

    if (sanity.dueBeforeInvoice) {
      dateIssues.push("due date is before the invoice date");
      addIssue(issues, "DUE_DATE_BEFORE_INVOICE_DATE", {
        evidence: normalized.dueDate ?? undefined,
      });
    }

    if (sanity.dueTooFar) {
      dateIssues.push("due date is more than 365 days after the invoice date");
      addIssue(issues, "DUE_DATE_TOO_FAR", {
        evidence: normalized.dueDate ?? undefined,
      });
    }

    addCheck(
      checks,
      "date_sanity",
      dateIssues.length > 0 ? "warning" : "pass",
      dateIssues.length > 0
        ? `Date sanity warning: ${dateIssues.join("; ")}.`
        : "Invoice and due dates are sane.",
      {
        details: {
          invoiceDate: normalized.invoiceDate,
          dueDate: normalized.dueDate,
          today: sanity.today,
        },
      },
    );
  }

  const scores = computeQuality(input, normalized);

  addCheck(
    checks,
    "extraction_quality",
    "pass",
    `Extraction quality is ${scores.extractionQuality.toFixed(3)}.`,
    {
      details: {
        coverage: scores.coverage,
        confidenceScore: scores.confidenceScore,
        evidenceCoverage: scores.evidenceCoverage,
      },
    },
  );

  addCheck(
    checks,
    "coverage",
    "pass",
    `Field coverage is ${scores.coverage.toFixed(3)}.`,
    {
      details: {
        presentSignals: Math.round(scores.coverage * QUALITY_SIGNALS),
        totalSignals: QUALITY_SIGNALS,
      },
    },
  );

  const summary = {
    passed: checks.filter((check) => check.status === "pass").length,
    warnings: checks.filter((check) => check.status === "warning").length,
    errors: checks.filter((check) => check.status === "fail").length,
    skipped: checks.filter((check) => check.status === "skipped").length,
  };

  return {
    version: 1,
    normalized: {
      ...normalized,
      subtotalCents: normalizedSubtotal,
    },
    checks,
    issues,
    coverage: scores.coverage,
    confidenceScore: scores.confidenceScore,
    evidenceCoverage: scores.evidenceCoverage,
    extractionQuality: scores.extractionQuality,
    reviewRequired: issues.some(
      (issue) => issue.decision === "review" || issue.decision === "reject",
    ),
    rejectRecommended: issues.some(
      (issue) => issue.decision === "reject",
    ),
    summary,
    options: {
      arithmeticToleranceCents: tolerance,
      maxInvoiceAgeDays: options.maxInvoiceAgeDays ?? 365,
      maxDueDateDays: options.maxDueDateDays ?? 365,
      allowFutureDays: options.allowFutureDays ?? 1,
      evaluatedOn: options.today ?? currentUtcDate(),
    },
  };
}
