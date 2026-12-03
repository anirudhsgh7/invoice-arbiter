import { describe, expect, it } from "vitest";

import { findDuplicate } from "../../lib/decision/duplicate";
import type { PreviousRun } from "../../lib/decision/types";
import {
  buildPreviousRuns,
  decideSample,
  TODAY,
} from "../fixtures/decision";

function duplicateFor(options: {
  fileHash?: string;
  vendorId?: string | null;
  normalizedInvoiceNumber?: string | null;
  previousRuns?: ReturnType<typeof buildPreviousRuns>;
  excludeRunId?: string | null;
  duplicateWindowDays?: number;
}) {
  return findDuplicate(
    {
      fileHash: options.fileHash ?? "sample-hash",
      vendorId: options.vendorId ?? null,
      normalizedInvoiceNumber:
        options.normalizedInvoiceNumber ?? null,
      today: TODAY,
      excludeRunId: options.excludeRunId ?? null,
    },
    options.previousRuns ?? buildPreviousRuns(),
    options.duplicateWindowDays,
  );
}

describe("duplicate detection", () => {
  it("detects a duplicate file hash", () => {
    const result = decideSample("happy", {
      fileHash: "hash-brightline-original",
    });

    expect(result.decision.status).toBe("rejected");
    expect(result.decision.reasons.map((reason) => reason.code)).toContain(
      "DUPLICATE_FILE",
    );
    expect(result.decision.duplicate.type).toBe("file_hash");
    expect(result.decision.duplicate.originalRunId).toBe(
      "run-brightline-original",
    );
  });

  it("detects a duplicate vendor and invoice number", () => {
    const result = decideSample("duplicate");

    expect(result.decision.status).toBe("rejected");
    expect(result.decision.reasons.map((reason) => reason.code)).toContain(
      "DUPLICATE_INVOICE_NUMBER",
    );
    expect(result.decision.duplicate.type).toBe("invoice_number");
    expect(result.decision.duplicate.originalRunId).toBe(
      "run-brightline-original",
    );
  });

  it("prefers a file-hash match when both duplicate keys match", () => {
    const result = decideSample("duplicate", {
      fileHash: "hash-brightline-original",
    });

    expect(result.decision.duplicate.type).toBe("file_hash");
    expect(result.decision.reasons.map((reason) => reason.code)).toContain(
      "DUPLICATE_FILE",
    );
  });

  it("resolves a prior rejected duplicate to its original", () => {
    const result = duplicateFor({
      vendorId: "vendor-sahyadri",
      normalizedInvoiceNumber: "sc-7710",
    });

    expect(result.found).toBe(true);
    expect(result.originalRunId).toBe("run-summit-original");
  });

  it("resolves a file-hash match through a duplicate parent", () => {
    const result = duplicateFor({
      fileHash: "hash-summit-duplicate",
    });

    expect(result.found).toBe(true);
    expect(result.originalRunId).toBe("run-summit-original");
  });

  it("keeps the 365-day window inclusive", () => {
    const within = buildPreviousRuns();
    const original = within.find(
      (run) => run.id === "run-brightline-original",
    );
    expect(original).toBeDefined();
    if (original) original.createdAt = "2025-11-27T00:00:00.000Z";

    expect(
      duplicateFor({
        vendorId: "vendor-brightline",
        normalizedInvoiceNumber: "bl-8841",
        previousRuns: within,
      }).found,
    ).toBe(true);

    const outside = buildPreviousRuns();
    const older = outside.find(
      (run) => run.id === "run-brightline-original",
    );
    expect(older).toBeDefined();
    if (older) older.createdAt = "2025-11-26T00:00:00.000Z";

    expect(
      duplicateFor({
        vendorId: "vendor-brightline",
        normalizedInvoiceNumber: "bl-8841",
        previousRuns: outside,
      }).found,
    ).toBe(false);

    expect(
      duplicateFor({
        vendorId: "vendor-brightline",
        normalizedInvoiceNumber: "bl-8841",
        previousRuns: within,
        duplicateWindowDays: 364,
      }).found,
    ).toBe(false);
  });

  it("does not flag a clean invoice", () => {
    expect(decideSample("happy").decision.duplicate.found).toBe(false);
  });

  it("does not match the run being processed", () => {
    const current: PreviousRun = {
      id: "run-current",
      status: "completed",
      vendorId: null,
      normalizedInvoiceNumber: null,
      fileHash: "same-hash",
      decision: null,
      duplicateOfRunId: null,
      invoiceNumber: null,
      fileName: "current.pdf",
      createdAt: "2026-11-27T10:00:00.000Z",
    };

    expect(
      duplicateFor({
        fileHash: "same-hash",
        previousRuns: [current],
        excludeRunId: "run-current",
      }).found,
    ).toBe(false);

    expect(
      duplicateFor({
        fileHash: "same-hash",
        previousRuns: [current],
      }).found,
    ).toBe(true);
  });

  it("ignores processing and failed previous runs", () => {
    const processing: PreviousRun = {
      id: "run-processing",
      status: "processing",
      vendorId: null,
      normalizedInvoiceNumber: null,
      fileHash: "same-hash",
      decision: null,
      duplicateOfRunId: null,
      invoiceNumber: null,
      fileName: "processing.pdf",
      createdAt: "2026-11-27T10:00:00.000Z",
    };
    const failed: PreviousRun = {
      ...processing,
      id: "run-failed",
      status: "failed",
      fileName: "failed.pdf",
    };

    expect(
      duplicateFor({
        fileHash: "same-hash",
        previousRuns: [processing, failed],
      }).found,
    ).toBe(false);
  });
});
