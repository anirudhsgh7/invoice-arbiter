import {
  seedPurchaseOrders,
  seedRuns,
  seedVendors,
} from "../../scripts/lib/seed-data";
import type {
  ReportDuplicateOriginalSource,
  ReportEventSource,
  ReportPoLine,
  ReportPurchaseOrderSource,
  ReportRunSource,
  ReportSource,
  ReportVendor,
} from "../../lib/report/types";

const SAMPLE_HASH = "a".repeat(64);

const HAPPY_EXTRACTION = {
  version: 1,
  promptVersion: "extract-v2",
  model: "gemini-3.5-flash-lite",
  inputMode: "text",
  classification: {
    pageCount: 1,
    visibleTextLength: 842,
    imageCoverage: 0,
    method: "text",
  },
  config: {
    temperature: 0,
    maxOutputTokens: 8192,
    thinkingLevel: "low",
    structuredOutputs: true,
  },
  fields: {
    documentType: {
      value: "invoice",
      confidence: 0.99,
      evidence: "Invoice",
    },
    vendorName: {
      value: "Sundara Industrial Supplies Pvt. Ltd.",
      confidence: 0.99,
      evidence: "Sundara Industrial Supplies Pvt. Ltd.",
    },
    invoiceNumber: {
      value: "SIS-2026-0417",
      confidence: 0.99,
      evidence: "Invoice SIS-2026-0417",
    },
    invoiceDate: {
      value: "2026-11-18",
      confidence: 0.98,
      evidence: "Date 2026-11-18",
    },
    dueDate: {
      value: "2026-12-18",
      confidence: 0.98,
      evidence: "Due 2026-12-18",
    },
    poNumber: {
      value: "PO-1042",
      confidence: 0.98,
      evidence: "PO 1042",
    },
    currency: {
      value: "INR",
      confidence: 0.99,
      evidence: "INR",
    },
    taxMode: {
      value: "separated",
      confidence: 0.95,
      evidence: "CGST 9% + SGST 9%",
    },
    subtotal: {
      value: "400000.00",
      confidence: 0.99,
      evidence: "Subtotal 400000.00",
    },
    tax: {
      value: "72000.00",
      confidence: 0.99,
      evidence: "CGST 9% + SGST 9% 72000.00",
    },
    shipping: {
      value: "0.00",
      confidence: 0.99,
      evidence: "Shipping 0.00",
    },
    total: {
      value: "472000.00",
      confidence: 0.99,
      evidence: "Total 472000.00",
    },
  },
  lineItems: [
    {
      description: "Industrial Shelving Unit",
      quantity: "40",
      unitPrice: "6000.00",
      amount: "240000.00",
      confidence: 0.98,
      evidence: "40 Industrial Shelving Unit",
    },
    {
      description: "Heavy-Duty Storage Bin",
      quantity: "20",
      unitPrice: "8000.00",
      amount: "160000.00",
      confidence: 0.98,
      evidence: "20 Heavy-Duty Storage Bin",
    },
  ],
  totals: {
    subtotalCents: 40_000_000,
    taxCents: 7_200_000,
    shippingCents: 0,
    totalCents: 47_200_000,
  },
  overallConfidence: 0.98,
  notes: ["Payment terms: Net 30."],
  usage: {
    inputTokens: 1500,
    outputTokens: 259,
    totalTokens: 1759,
  },
  attempts: [
    {
      attempt: 1,
      durationMs: 1800,
      outcome: "success",
    },
  ],
  warnings: [],
};

const HAPPY_VALIDATION = {
  version: 1,
  normalized: {
    documentType: "invoice",
    vendorName: "Sundara Industrial Supplies Pvt. Ltd.",
    normalizedVendorName: "sundara industrial supplies",
    invoiceNumber: "SIS-2026-0417",
    normalizedInvoiceNumber: "sis-2026-0417",
    compactInvoiceNumber: "sis20260417",
    invoiceDate: "2026-11-18",
    dueDate: "2026-12-18",
    poNumber: "PO-1042",
    normalizedPoNumber: "po-1042",
    compactPoNumber: "po1042",
    currency: "INR",
    taxMode: "separated",
    lineItems: [],
    subtotalCents: 40_000_000,
    taxCents: 7_200_000,
    shippingCents: 0,
    totalCents: 47_200_000,
  },
  checks: [
    {
      code: "document_type",
      label: "Document type",
      status: "pass",
      message: "The document is an invoice.",
    },
    {
      code: "invoice_number_present",
      label: "Invoice number",
      status: "pass",
      message: "Invoice number extracted.",
    },
    {
      code: "total_arithmetic",
      label: "Total arithmetic",
      status: "pass",
      message: "Invoice total reconciles.",
      details: {
        differenceCents: 0,
      },
    },
    {
      code: "extraction_quality",
      label: "Extraction quality",
      status: "pass",
      message: "Extraction quality is 1.000.",
      details: {
        coverage: 1,
        confidenceScore: 0.99,
        evidenceCoverage: 1,
      },
    },
  ],
  issues: [],
  coverage: 1,
  confidenceScore: 0.99,
  evidenceCoverage: 1,
  extractionQuality: 1,
  reviewRequired: false,
  rejectRecommended: false,
  summary: {
    passed: 4,
    warnings: 0,
    errors: 0,
    skipped: 0,
  },
  options: {
    arithmeticToleranceCents: 5,
    maxInvoiceAgeDays: 365,
    maxDueDateDays: 365,
    allowFutureDays: 1,
    evaluatedOn: "2026-11-28",
  },
};

const HAPPY_MATCH = {
  version: 1,
  vendor: {
    matched: true,
    ambiguous: false,
    vendorId: "vendor-sundara",
    name: "Sundara Industrial Supplies Pvt. Ltd.",
    normalizedName: "sundara industrial supplies",
    status: "approved",
    score: 1,
    method: "exact_name",
    candidates: [
      {
        vendorId: "vendor-sundara",
        name: "Sundara Industrial Supplies Pvt. Ltd.",
        normalizedName: "sundara industrial supplies",
        status: "approved",
        score: 1,
        method: "exact_name",
      },
    ],
  },
  purchaseOrder: {
    matched: true,
    ambiguous: false,
    poId: "po-1042",
    poNumber: "PO-1042",
    method: "explicit",
    score: 1,
    vendorConsistent: true,
    status: "open",
    currency: "INR",
    billedCents: 0,
    remainingCents: 50_000_000,
    toleranceCents: 1_000_000,
    overRemainingCents: 0,
    overToleranceCents: 0,
    withinTolerance: true,
    candidates: [
      {
        poId: "po-1042",
        poNumber: "PO-1042",
        vendorId: "vendor-sundara",
        vendorName: "Sundara Industrial Supplies Pvt. Ltd.",
        status: "open",
        currency: "INR",
        score: 1,
        amountScore: 1,
        dateScore: 1,
        lineScore: 1,
        billedCents: 0,
        remainingCents: 50_000_000,
        toleranceCents: 1_000_000,
        overRemainingCents: 0,
        overToleranceCents: 0,
        withinTolerance: true,
        lineMatches: [],
      },
    ],
    lineMatches: [
      {
        invoiceLineIndex: 0,
        poLineIds: ["line-po-1042-1"],
        poLineNumbers: [1],
        score: 1,
        method: "single",
        descriptionScore: 1,
        quantityScore: 1,
        priceScore: 1,
        amountScore: 1,
        quantityDeltaMilli: 0,
        priceVariancePct: 0,
        amountDeltaCents: 0,
      },
      {
        invoiceLineIndex: 1,
        poLineIds: ["line-po-1042-2"],
        poLineNumbers: [2],
        score: 1,
        method: "single",
        descriptionScore: 1,
        quantityScore: 1,
        priceScore: 1,
        amountScore: 1,
        quantityDeltaMilli: 0,
        priceVariancePct: 0,
        amountDeltaCents: 0,
      },
    ],
  },
  issues: [],
  reviewRequired: false,
  rejectRecommended: false,
  summary: {
    vendorCandidates: 1,
    poCandidates: 1,
    matchedLines: 2,
    unmatchedLines: 0,
  },
  options: {
    vendorMatchMinScore: 0.82,
    vendorAmbiguityMargin: 0.08,
    poInferenceMinScore: 0.88,
    poInferenceMinMargin: 0.08,
    poAmountTolerancePct: 0.02,
    poAmountToleranceMinCents: 1_000_000,
    lineMatchMinScore: 0.65,
    linePriceTolerancePct: 0.05,
  },
};

const HAPPY_REASONS = [
  {
    code: "ALL_CHECKS_PASSED",
    severity: "info",
    impact: "none",
    message:
      "All validation, vendor, PO, and arithmetic checks passed.",
    source: "decision",
  },
];

const HAPPY_EVENTS: ReportEventSource[] = [
  {
    seq: 1,
    type: "run_created",
    stage: null,
    level: "info",
    message: "Run created",
    durationMs: null,
    at: "2026-11-28T09:14:00.000Z",
    dataJson: {
      source: "sample",
      fileName: "01-sundara-clean.pdf",
    },
  },
  {
    seq: 2,
    type: "stage_completed",
    stage: "intake",
    level: "success",
    message: "Intake complete",
    durationMs: 12,
    at: "2026-11-28T09:14:00.012Z",
    dataJson: null,
  },
  {
    seq: 3,
    type: "stage_completed",
    stage: "read",
    level: "success",
    message: "Read complete",
    durationMs: 8,
    at: "2026-11-28T09:14:00.020Z",
    dataJson: null,
  },
  {
    seq: 4,
    type: "stage_completed",
    stage: "extract",
    level: "success",
    message: "Extraction complete",
    durationMs: 1800,
    at: "2026-11-28T09:14:01.820Z",
    dataJson: null,
  },
  {
    seq: 5,
    type: "stage_completed",
    stage: "validate",
    level: "success",
    message: "Validation complete",
    durationMs: 2,
    at: "2026-11-28T09:14:01.822Z",
    dataJson: null,
  },
  {
    seq: 6,
    type: "stage_completed",
    stage: "match",
    level: "success",
    message: "Matching complete",
    durationMs: 30,
    at: "2026-11-28T09:14:01.852Z",
    dataJson: null,
  },
  {
    seq: 7,
    type: "stage_completed",
    stage: "decide",
    level: "success",
    message: "Decision complete",
    durationMs: 1,
    at: "2026-11-28T09:14:01.853Z",
    dataJson: null,
  },
  {
    seq: 8,
    type: "stage_completed",
    stage: "record",
    level: "success",
    message: "Run recorded",
    durationMs: 4,
    at: "2026-11-28T09:14:01.857Z",
    dataJson: null,
  },
  {
    seq: 9,
    type: "result",
    stage: null,
    level: "success",
    message: "Decision: auto approved",
    durationMs: null,
    at: "2026-11-28T09:14:01.857Z",
    dataJson: {
      rationale:
        "All checks passed. The invoice matches an approved vendor and an open PO within the remaining balance and tolerance.",
      nextAction: "Queued for payment.",
    },
  },
];

const HAPPY_RUN: ReportRunSource = {
  id: "11111111-1111-4111-8111-111111111111",
  status: "completed",
  source: "sample",
  decision: "auto_approved",
  confidence: "1.000",
  duplicateOfRunId: null,
  vendorId: "vendor-sundara",
  poId: "po-1042",
  fileName: "01-sundara-clean.pdf",
  fileMimeType: "application/pdf",
  fileSizeBytes: 2455,
  fileHash: SAMPLE_HASH,
  extractionMethod: "text",
  documentType: "invoice",
  invoiceNumber: "SIS-2026-0417",
  normalizedInvoiceNumber: "sis-2026-0417",
  invoiceDate: "2026-11-18",
  dueDate: "2026-12-18",
  vendorNameRaw: "Sundara Industrial Supplies Pvt. Ltd.",
  poNumberRaw: "PO-1042",
  currency: "INR",
  subtotalCents: 40_000_000,
  taxCents: 7_200_000,
  shippingCents: 0,
  totalCents: 47_200_000,
  extractionJson: HAPPY_EXTRACTION,
  validationJson: HAPPY_VALIDATION,
  matchJson: HAPPY_MATCH,
  reasonsJson: HAPPY_REASONS,
  nextAction: "Queued for payment.",
  model: "gemini-3.5-flash-lite",
  promptVersion: "extract-v2",
  rulesVersion: 1,
  rulesJson: null,
  durationMs: 4200,
  failureReason: null,
  createdAt: "2026-11-28T09:14:00.000Z",
  completedAt: "2026-11-28T09:14:04.200Z",
};

const SUNDARA_VENDOR: ReportVendor = {
  id: "vendor-sundara",
  name: "Sundara Industrial Supplies Pvt. Ltd.",
  normalizedName: "sundara industrial supplies",
  aliases: ["Sundara Industrial", "Sundara"],
  status: "approved",
  taxId: "29AAACS1234A1Z5",
  country: "IN",
};

const PO_1042: ReportPurchaseOrderSource = {
  id: "po-1042",
  poNumber: "PO-1042",
  vendorId: "vendor-sundara",
  description: "Shelving and storage replenishment",
  totalCents: 50_000_000,
  currency: "INR",
  issuedAt: "2026-11-05",
  status: "open",
};

const PO_1042_LINES: ReportPoLine[] = [
  {
    id: "line-po-1042-1",
    lineNumber: 1,
    description: "Industrial Shelving Unit",
    quantity: "40.000",
    unitPriceCents: 600_000,
    amountCents: 24_000_000,
  },
  {
    id: "line-po-1042-2",
    lineNumber: 2,
    description: "Heavy-Duty Storage Bin",
    quantity: "20.000",
    unitPriceCents: 800_000,
    amountCents: 16_000_000,
  },
];

export function makeHappyReportSource(): ReportSource {
  return {
    run: HAPPY_RUN,
    events: HAPPY_EVENTS,
    vendor: SUNDARA_VENDOR,
    purchaseOrder: PO_1042,
    poLines: PO_1042_LINES,
    duplicateOriginal: null,
    currentBilledCents: 0,
    rawText:
      "Vendor: Sundara Industrial Supplies Pvt. Ltd.\nInvoice: SIS-2026-0417\nPO: PO-1042\nTotal: 472000.00",
  };
}

export function makeLiveReportSource(overrides: {
  run?: Partial<ReportRunSource>;
  events?: ReportEventSource[];
  vendor?: ReportVendor | null;
  purchaseOrder?: ReportPurchaseOrderSource | null;
  poLines?: ReportPoLine[];
  duplicateOriginal?: ReportDuplicateOriginalSource | null;
  currentBilledCents?: number | null;
  rawText?: string | null;
}): ReportSource {
  const base = makeHappyReportSource();

  return {
    ...base,
    ...overrides,
    run: {
      ...base.run,
      ...overrides.run,
    },
  };
}

const SEED_REASON_MESSAGES: Record<string, string> = {
  ALL_CHECKS_PASSED:
    "All checks passed; invoice is within PO tolerance.",
  VENDOR_PENDING: "Vendor is still pending onboarding.",
  VENDOR_BLOCKED: "Vendor is blocked in the approved vendor list.",
  PO_NOT_FOUND: "No purchase order reference was found.",
  DUPLICATE_INVOICE_NUMBER:
    "Vendor and invoice number match an earlier run.",
  MISSING_INVOICE_DATE: "Invoice date is missing.",
  ARITHMETIC_MISMATCH:
    "Invoice total does not reconcile with its lines.",
};

const SEED_REASON_SEVERITIES: Record<
  string,
  "info" | "warning" | "error"
> = {
  ALL_CHECKS_PASSED: "info",
  VENDOR_PENDING: "warning",
  VENDOR_BLOCKED: "error",
  PO_NOT_FOUND: "warning",
  DUPLICATE_INVOICE_NUMBER: "error",
  MISSING_INVOICE_DATE: "warning",
  ARITHMETIC_MISMATCH: "warning",
};

function seedEventLevel(
  decision: string,
): "info" | "success" | "warning" | "error" {
  return decision === "auto_approved"
    ? "success"
    : decision === "needs_review"
      ? "warning"
      : "error";
}

function makeSeedEvents(
  key: string,
  nextAction: string,
  createdAt: string,
  decision: string,
): ReportEventSource[] {
  const level = seedEventLevel(decision);
  const rows = [
    ["run_created", null, "info", "Run created", null],
    ["stage_started", "intake", "info", "Started intake", null],
    ["stage_completed", "intake", "success", "Intake complete", 120],
    [
      "stage_started",
      "extract",
      "info",
      "Started extraction",
      null,
    ],
    [
      "stage_completed",
      "extract",
      "success",
      "Extraction complete",
      1800,
    ],
    ["stage_started", "match", "info", "Started matching", null],
    ["stage_completed", "match", "success", "Matching complete", 700],
    ["stage_completed", "decide", level, "Decision recorded", 180],
    [
      "result",
      null,
      level,
      `Decision: ${decision.replaceAll("_", " ")}`,
      null,
    ],
  ] as const;

  return rows.map((row, index) => ({
    seq: index + 1,
    type: row[0],
    stage: row[1],
    level: row[2],
    message: row[3],
    durationMs: row[4],
    at: new Date(
      Date.parse(createdAt) + index * 250,
    ).toISOString(),
    dataJson:
      row[0] === "result" ? { nextAction } : { seedKey: key },
  }));
}

export function makeSeededReportSource(
  key = "brightline-original",
): ReportSource {
  const run = seedRuns.find((item) => item.key === key);

  if (!run) {
    throw new Error(`Unknown seed run: ${key}`);
  }

  const vendor = seedVendors.find(
    (item) => item.key === run.vendorKey,
  );

  if (!vendor) {
    throw new Error(`Unknown seed vendor: ${run.vendorKey}`);
  }

  const po = run.poKey
    ? seedPurchaseOrders.find((item) => item.key === run.poKey)
    : undefined;
  const poNumber = po?.poNumber ?? null;
  const currentBilledCents = run.poKey
    ? seedRuns
        .filter(
          (item) =>
            item.decision === "auto_approved" &&
            item.poKey === run.poKey,
        )
        .reduce((total, item) => total + item.totalCents, 0)
    : null;
  const original = run.duplicateOfKey
    ? seedRuns.find((item) => item.key === run.duplicateOfKey)
    : undefined;

  const reasonsJson = run.reasonCodes.map((code) => ({
    code,
    severity: SEED_REASON_SEVERITIES[code] ?? "warning",
    message: SEED_REASON_MESSAGES[code] ?? code,
    evidence: run.description,
  }));

  const extractionJson = {
    version: 1,
    fields: {
      vendorName: {
        value: vendor.name,
        confidence: 0.99,
        evidence: "Vendor header",
      },
      invoiceNumber: {
        value: run.invoiceNumber,
        confidence: 0.98,
        evidence: "Invoice number field",
      },
      invoiceDate: {
        value: run.invoiceDate,
        confidence: run.invoiceDate ? 0.97 : 0.2,
        evidence: run.invoiceDate
          ? "Invoice date field"
          : "Field absent",
      },
      poNumber: {
        value: poNumber,
        confidence: poNumber ? 0.96 : 0.3,
        evidence: poNumber
          ? "PO reference field"
          : "No PO reference found",
      },
      currency: {
        value: "INR",
        confidence: 0.99,
        evidence: "Currency field",
      },
    },
    lineItems: [
      {
        description: run.lineItem.description,
        quantity: run.lineItem.quantity,
        unitPriceCents: run.lineItem.unitPriceCents,
        amountCents: run.lineItem.amountCents,
      },
    ],
    totals: {
      subtotalCents: run.subtotalCents,
      taxCents: run.taxCents,
      shippingCents: run.shippingCents,
      totalCents: run.totalCents,
    },
  };

  const arithmeticPass =
    run.subtotalCents + run.taxCents === run.totalCents;
  const validationJson = {
    checks: [
      {
        code: "required_fields",
        status: run.invoiceDate ? "pass" : "fail",
        message: run.invoiceDate
          ? "All required invoice fields were extracted."
          : "Invoice date is missing.",
      },
      {
        code: "arithmetic",
        status: arithmeticPass ? "pass" : "fail",
        message: arithmeticPass
          ? "Line totals reconcile with the invoice total."
          : "Subtotal and total do not reconcile.",
      },
      {
        code: "vendor_status",
        status: vendor.status === "approved" ? "pass" : "fail",
        message:
          vendor.status === "approved"
            ? "Vendor is approved."
            : `Vendor is ${vendor.status}.`,
      },
      {
        code: "duplicate",
        status: run.reasonCodes.includes(
          "DUPLICATE_INVOICE_NUMBER",
        )
          ? "fail"
          : "pass",
        message: run.reasonCodes.includes(
          "DUPLICATE_INVOICE_NUMBER",
        )
          ? "Invoice number matches an earlier run."
          : "No duplicate invoice number found.",
      },
      {
        code: "po_reference",
        status: poNumber ? "pass" : "warning",
        message: poNumber
          ? `PO reference ${poNumber} found.`
          : "No PO reference found.",
      },
    ],
  };

  const matchJson = {
    vendor: {
      name: vendor.name,
      status: vendor.status,
      matched: true,
      score: 0.99,
      method: "normalized_name",
    },
    po: poNumber
      ? {
          poNumber,
          matched: true,
          score: 0.96,
          method: "explicit",
        }
      : {
          matched: false,
          candidates: [],
        },
  };

  const runSource: ReportRunSource = {
    id: `run-${run.key}`,
    status: "completed",
    source: "upload",
    decision: run.decision,
    confidence: run.confidence,
    duplicateOfRunId: run.duplicateOfKey
      ? `run-${run.duplicateOfKey}`
      : null,
    vendorId: `vendor-${vendor.key}`,
    poId: po ? `po-${po.key}` : null,
    fileName: `${run.key}.pdf`,
    fileMimeType: "application/pdf",
    fileSizeBytes: 2455,
    fileHash: `hash-${run.key}`.padEnd(64, "a"),
    extractionMethod: "text",
    documentType: "invoice",
    invoiceNumber: run.invoiceNumber,
    normalizedInvoiceNumber: run.normalizedInvoiceNumber,
    invoiceDate: run.invoiceDate,
    dueDate: run.dueDate,
    vendorNameRaw: vendor.name,
    poNumberRaw: poNumber,
    currency: "INR",
    subtotalCents: run.subtotalCents,
    taxCents: run.taxCents,
    shippingCents: run.shippingCents,
    totalCents: run.totalCents,
    extractionJson,
    validationJson,
    matchJson,
    reasonsJson,
    nextAction: run.nextAction,
    model: "seed-fixture",
    promptVersion: "seed-v1",
    rulesVersion: 1,
    rulesJson: null,
    durationMs: run.durationMs,
    failureReason: null,
    createdAt: run.createdAt,
    completedAt: run.completedAt,
  };

  return {
    run: runSource,
    events: makeSeedEvents(
      run.key,
      run.nextAction,
      run.createdAt,
      run.decision,
    ),
    vendor: {
      id: `vendor-${vendor.key}`,
      name: vendor.name,
      normalizedName: vendor.normalizedName,
      aliases: vendor.aliases,
      status: vendor.status,
      taxId: vendor.taxId,
      country: vendor.country,
    },
    purchaseOrder: po
      ? {
          id: `po-${po.key}`,
          poNumber: po.poNumber,
          vendorId: `vendor-${po.vendorKey}`,
          description: po.description,
          totalCents: po.totalCents,
          currency: "INR",
          issuedAt: po.issuedAt,
          status: po.status,
        }
      : null,
    poLines: po
      ? po.lines.map((line) => ({
          id: `line-${po.key}-${line.lineNumber}`,
          lineNumber: line.lineNumber,
          description: line.description,
          quantity: line.quantity,
          unitPriceCents: line.unitPriceCents,
          amountCents: line.amountCents,
        }))
      : [],
    duplicateOriginal: original
      ? {
          id: `run-${original.key}`,
          invoiceNumber: original.invoiceNumber,
          fileName: `${original.key}.pdf`,
          decision: original.decision,
          createdAt: original.createdAt,
        }
      : null,
    currentBilledCents,
    rawText: null,
  };
}
