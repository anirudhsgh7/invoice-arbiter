import { describe, expect, it } from "vitest";

import { isUuid } from "../../lib/ids";
import {
  formatUtilization,
  purchaseOrderHref,
  purchaseOrderStatusBadge,
  runHref,
  vendorHref,
  vendorMetadataLine,
  vendorStatusBadge,
  vendorStatusPolicy,
} from "../../lib/procurement/format";
import { isRunId } from "../../lib/report/http";
import {
  TEST_PO_ID,
  TEST_RUN_ID,
  TEST_VENDOR_ID,
  buildSeedVendorFixtures,
} from "../fixtures/procurement";

describe("procurement status formatting", () => {
  it("maps purchase order statuses to labels and variants", () => {
    expect(purchaseOrderStatusBadge("open")).toEqual({
      label: "Open",
      variant: "neutral",
    });
    expect(purchaseOrderStatusBadge("closed")).toEqual({
      label: "Closed",
      variant: "review",
    });
    expect(purchaseOrderStatusBadge("canceled")).toEqual({
      label: "Canceled",
      variant: "rejected",
    });
  });

  it("maps vendor statuses to labels and variants", () => {
    expect(vendorStatusBadge("approved")).toEqual({
      label: "Approved",
      variant: "approved",
    });
    expect(vendorStatusBadge("pending")).toEqual({
      label: "Pending",
      variant: "review",
    });
    expect(vendorStatusBadge("blocked")).toEqual({
      label: "Blocked",
      variant: "rejected",
    });
  });

  it("explains the policy for every vendor status", () => {
    expect(vendorStatusPolicy("approved")).toContain(
      "Approved vendor",
    );
    expect(vendorStatusPolicy("pending")).toContain(
      "Pending onboarding",
    );
    expect(vendorStatusPolicy("blocked")).toContain(
      "Blocked vendor",
    );
  });

  it("matches the seeded vendor statuses", () => {
    const vendors = buildSeedVendorFixtures();

    expect(vendors).toHaveLength(10);
    expect(
      vendors.find((vendor) => vendor.key === "apex")?.status,
    ).toBe("blocked");
    expect(
      vendors.find((vendor) => vendor.key === "verdant")?.status,
    ).toBe("pending");
  });
});

describe("procurement formatting helpers", () => {
  it("builds one vendor metadata line", () => {
    expect(
      vendorMetadataLine({
        country: "IN",
        taxId: "36AAACB1234H1Z9",
        aliases: ["Bluepeak"],
      }),
    ).toBe("IN · 36AAACB1234H1Z9 · aka Bluepeak");
    expect(
      vendorMetadataLine({
        country: "IN",
        taxId: "36AAACB1234H1Z9",
        aliases: [],
      }),
    ).toBe("IN · 36AAACB1234H1Z9");
    expect(
      vendorMetadataLine({
        country: "IN",
        taxId: null,
        aliases: ["A", "B"],
      }),
    ).toBe("IN · aka A, B");
    expect(
      vendorMetadataLine({
        country: null,
        taxId: "29AAACS1234A1Z5",
        aliases: ["  "],
      }),
    ).toBe("29AAACS1234A1Z5");
    expect(
      vendorMetadataLine({
        country: null,
        taxId: null,
        aliases: [],
      }),
    ).toBe("—");
  });

  it("formats utilization to one decimal and handles null", () => {
    expect(formatUtilization(50)).toBe("50.0%");
    expect(formatUtilization(92.9)).toBe("92.9%");
    expect(formatUtilization(102.5)).toBe("102.5%");
    expect(formatUtilization(0)).toBe("0.0%");
    expect(formatUtilization(null)).toBe("—");
  });

  it("builds detail links", () => {
    expect(purchaseOrderHref(TEST_PO_ID)).toBe(
      `/purchase-orders/${TEST_PO_ID}`,
    );
    expect(vendorHref(TEST_VENDOR_ID)).toBe(
      `/vendors/${TEST_VENDOR_ID}`,
    );
    expect(runHref(TEST_RUN_ID)).toBe(`/runs/${TEST_RUN_ID}`);
  });

  it("accepts canonical UUIDs only", () => {
    expect(isUuid(TEST_PO_ID)).toBe(true);
    expect(isUuid(TEST_PO_ID.toUpperCase())).toBe(true);
    expect(isUuid("not-a-uuid")).toBe(false);
    expect(
      isUuid("11111111-1111-4111-8111-11111111111"),
    ).toBe(false);
    expect(
      isUuid("11111111-1111-4111-8111-1111111111111"),
    ).toBe(false);
    expect(
      isUuid("g1111111-1111-4111-8111-111111111111"),
    ).toBe(false);
  });

  it("keeps isRunId delegating to the UUID check", () => {
    expect(isRunId(TEST_RUN_ID)).toBe(true);
    expect(isRunId("run-1234")).toBe(false);
  });
});
