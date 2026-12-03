import { describe, expect, it } from "vitest";

import {
  inputFromRaw,
  rawFromSample,
} from "../fixtures/extraction";
import {
  buildMatchingDataset,
  cloneDataset,
} from "../fixtures/matching";
import { matchInvoice } from "../../lib/matching/match";
import { matchVendor } from "../../lib/matching/vendors";
import { validateExtraction } from "../../lib/validation/validate";

const TODAY = "2026-11-27";

function matchForVendor(vendorName: string) {
  const raw = rawFromSample("happy");
  raw.vendorName.value = vendorName;
  const validation = validateExtraction(inputFromRaw(raw), {
    today: TODAY,
  });

  return matchInvoice({
    validation,
    dataset: buildMatchingDataset(),
  });
}

describe("vendor matching", () => {
  it("matches an exact normalized vendor name", () => {
    const result = matchVendor(
      "sundara industrial supplies",
      buildMatchingDataset().vendors,
    );

    expect(result.matched).toBe(true);
    expect(result.vendorId).toBe("vendor-sundara");
    expect(result.status).toBe("approved");
    expect(result.score).toBe(1);
    expect(result.method).toBe("exact_name");
  });

  it("matches an exact alias", () => {
    const result = matchVendor(
      "sundara",
      buildMatchingDataset().vendors,
    );

    expect(result.matched).toBe(true);
    expect(result.vendorId).toBe("vendor-sundara");
    expect(result.score).toBe(1);
    expect(result.method).toBe("exact_alias");
  });

  it("matches a fuzzy typo above the threshold", () => {
    const result = matchVendor(
      "sundara industrial suplies",
      buildMatchingDataset().vendors,
    );

    expect(result.matched).toBe(true);
    expect(result.vendorId).toBe("vendor-sundara");
    expect(result.method).toBe("fuzzy");
    expect(result.score).toBeGreaterThanOrEqual(0.82);
  });

  it("returns unknown for an unrelated vendor", () => {
    const result = matchVendor(
      "unknown vendor",
      buildMatchingDataset().vendors,
    );

    expect(result.matched).toBe(false);
    expect(result.vendorId).toBeNull();
    expect(result.ambiguous).toBe(false);
  });

  it("treats a missing vendor as unknown", () => {
    const result = matchVendor(null, buildMatchingDataset().vendors);

    expect(result.matched).toBe(false);
    expect(result.method).toBe("none");
    expect(result.candidates).toEqual([]);
  });

  it("flags a pending vendor", () => {
    expect(
      matchForVendor("Verdant Packaging").issues.map(
        (issue) => issue.code,
      ),
    ).toContain("VENDOR_PENDING");
  });

  it("flags and rejects a blocked vendor", () => {
    const result = matchForVendor("Apex Global Traders");

    expect(result.issues.map((issue) => issue.code)).toContain(
      "VENDOR_BLOCKED",
    );
    expect(result.rejectRecommended).toBe(true);
  });

  it("flags an unknown vendor", () => {
    const result = matchForVendor("Unknown Vendor");

    expect(result.issues.map((issue) => issue.code)).toContain(
      "VENDOR_UNKNOWN",
    );
    expect(result.vendor.vendorId).toBeNull();
  });

  it("refuses a near-tied vendor match", () => {
    const dataset = cloneDataset(buildMatchingDataset());
    const base = {
      normalizedName: "acme supply",
      aliases: ["Acme"],
      status: "approved" as const,
    };

    dataset.vendors.push(
      {
        ...base,
        id: "vendor-acme-a",
        name: "Acme Supply A",
      },
      {
        ...base,
        id: "vendor-acme-b",
        name: "Acme Supply B",
      },
    );

    const result = matchVendor("acme", dataset.vendors);

    expect(result.matched).toBe(false);
    expect(result.ambiguous).toBe(true);
    expect(result.vendorId).toBeNull();
    expect(result.candidates.length).toBeGreaterThanOrEqual(2);
  });
});
