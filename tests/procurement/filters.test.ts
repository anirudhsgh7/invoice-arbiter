import { describe, expect, it } from "vitest";

import {
  PURCHASE_ORDER_STATUS_OPTIONS,
  VENDOR_STATUS_OPTIONS,
  buildProcurementListHref,
  buildPurchaseOrderListHref,
  buildVendorListHref,
  hasPurchaseOrderFilters,
  hasVendorFilters,
  parsePurchaseOrderFilters,
  parseVendorFilters,
} from "../../lib/procurement/filters";

describe("procurement filter parsing", () => {
  it("defaults to an empty query and all statuses", () => {
    expect(parsePurchaseOrderFilters({})).toEqual({
      query: "",
      status: "all",
    });
    expect(parseVendorFilters({})).toEqual({
      query: "",
      status: "all",
    });
  });

  it("parses valid statuses and ignores invalid ones", () => {
    expect(
      parsePurchaseOrderFilters({ status: "closed" }),
    ).toMatchObject({ status: "closed" });
    expect(
      parsePurchaseOrderFilters({ status: "canceled" }),
    ).toMatchObject({ status: "canceled" });
    expect(
      parseVendorFilters({ status: "blocked" }),
    ).toMatchObject({ status: "blocked" });
    expect(
      parsePurchaseOrderFilters({ status: "nonsense" }),
    ).toMatchObject({ status: "all" });
    expect(
      parseVendorFilters({ status: "nonsense" }),
    ).toMatchObject({ status: "all" });
  });

  it("uses the first string from array values", () => {
    expect(
      parsePurchaseOrderFilters({
        q: ["cascade", "summit"],
        status: ["open", "closed"],
      }),
    ).toMatchObject({ query: "cascade", status: "open" });
    expect(
      parseVendorFilters({
        status: ["pending", "blocked"],
      }),
    ).toMatchObject({ status: "pending" });
  });

  it("caps the query and preserves trailing typing whitespace", () => {
    expect(
      parsePurchaseOrderFilters({
        q: "  " + "a".repeat(120),
      }).query,
    ).toBe("a".repeat(100));
    expect(
      parsePurchaseOrderFilters({ q: "cascade  " }).query,
    ).toBe("cascade  ");
  });

  it("reports whether filters are active", () => {
    expect(
      hasPurchaseOrderFilters({ query: "", status: "all" }),
    ).toBe(false);
    expect(
      hasPurchaseOrderFilters({ query: "", status: "open" }),
    ).toBe(true);
    expect(
      hasVendorFilters({ query: "blue", status: "all" }),
    ).toBe(true);
    expect(
      hasVendorFilters({ query: "", status: "all" }),
    ).toBe(false);
  });
});

describe("procurement hrefs", () => {
  it("returns the base path when no filters are active", () => {
    expect(buildProcurementListHref("/purchase-orders", {
      query: "",
      status: "all",
    })).toBe("/purchase-orders");
    expect(buildVendorListHref({
      query: "",
      status: "all",
    })).toBe("/vendors");
  });

  it("serializes query and status in a stable order", () => {
    expect(buildPurchaseOrderListHref({
      query: "cascade",
      status: "open",
    })).toBe("/purchase-orders?q=cascade&status=open");
    expect(buildProcurementListHref("/vendors", {
      query: "blue peak",
      status: "approved",
    })).toBe("/vendors?q=blue+peak&status=approved");
  });

  it("omits default values", () => {
    expect(buildPurchaseOrderListHref({
      query: "cascade",
      status: "all",
    })).toBe("/purchase-orders?q=cascade");
    expect(buildVendorListHref({
      query: "",
      status: "blocked",
    })).toBe("/vendors?status=blocked");
  });
});

describe("procurement status options", () => {
  it("exposes the PO status options", () => {
    expect(
      PURCHASE_ORDER_STATUS_OPTIONS.map((option) => option.value),
    ).toEqual(["all", "open", "closed", "canceled"]);
  });

  it("exposes the vendor status options", () => {
    expect(
      VENDOR_STATUS_OPTIONS.map((option) => option.value),
    ).toEqual(["all", "approved", "pending", "blocked"]);
  });
});
