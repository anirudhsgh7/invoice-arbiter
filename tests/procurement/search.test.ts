import { describe, expect, it } from "vitest";

import {
  filterPurchaseOrderRows,
  filterVendorRows,
  normalizeProcurementQuery,
  type PurchaseOrderSearchRow,
  type VendorSearchRow,
} from "../../lib/procurement/search";

const purchaseOrders: PurchaseOrderSearchRow[] = [
  {
    poNumber: "PO-3011",
    vendorName: "Cascade Facility Services Pvt. Ltd.",
    description: "Mumbai facilities services — Q4",
    issuedAt: "2026-10-28",
    status: "open",
  },
  {
    poNumber: "PO-6004",
    vendorName: "Sahyadri Components Pvt. Ltd.",
    description: "Pune components order — October",
    issuedAt: "2026-10-25",
    status: "closed",
  },
  {
    poNumber: "PO-4108",
    vendorName: "Brightline Office Solutions Pvt. Ltd.",
    description: "Gurugram task chair refresh",
    issuedAt: "2026-11-01",
    status: "open",
  },
];

const vendors: VendorSearchRow[] = [
  {
    name: "Bluepeak IT Services",
    normalizedName: "bluepeak it services",
    aliases: ["Bluepeak"],
    country: "IN",
    taxId: "36AAACB1234H1Z9",
    status: "approved",
  },
  {
    name: "Verdant Packaging",
    normalizedName: "verdant packaging",
    aliases: ["Verdant"],
    country: "IN",
    taxId: "29AAACV5678J1Z6",
    status: "pending",
  },
  {
    name: "Apex Global Traders",
    normalizedName: "apex global traders",
    aliases: ["Apex Global"],
    country: "IN",
    taxId: "07AAACA9012K1Z2",
    status: "blocked",
  },
];

function poNumbers(rows: PurchaseOrderSearchRow[]): string[] {
  return rows.map((row) => row.poNumber);
}

function vendorNames(rows: VendorSearchRow[]): string[] {
  return rows.map((row) => row.name);
}

describe("normalizeProcurementQuery", () => {
  it("trims leading whitespace and preserves trailing whitespace for typing", () => {
    expect(normalizeProcurementQuery("  blue  ")).toBe("blue  ");
    expect(normalizeProcurementQuery("blue peak")).toBe("blue peak");
  });

  it("treats all-whitespace as empty", () => {
    expect(normalizeProcurementQuery("   ")).toBe("");
  });

  it("caps the query at 100 characters", () => {
    expect(normalizeProcurementQuery("a".repeat(120))).toHaveLength(100);
  });
});

describe("filterPurchaseOrderRows", () => {
  it("returns every row for an empty query and all statuses", () => {
    expect(
      poNumbers(
        filterPurchaseOrderRows(purchaseOrders, {
          query: "",
          status: "all",
        }),
      ),
    ).toEqual(["PO-3011", "PO-6004", "PO-4108"]);
  });

  it("matches PO number, vendor, description, and issue date", () => {
    expect(
      poNumbers(
        filterPurchaseOrderRows(purchaseOrders, {
          query: "po-4108",
          status: "all",
        }),
      ),
    ).toEqual(["PO-4108"]);
    expect(
      poNumbers(
        filterPurchaseOrderRows(purchaseOrders, {
          query: "cascade",
          status: "all",
        }),
      ),
    ).toEqual(["PO-3011"]);
    expect(
      poNumbers(
        filterPurchaseOrderRows(purchaseOrders, {
          query: "task chair",
          status: "all",
        }),
      ),
    ).toEqual(["PO-4108"]);
    expect(
      poNumbers(
        filterPurchaseOrderRows(purchaseOrders, {
          query: "mumbai",
          status: "all",
        }),
      ),
    ).toEqual(["PO-3011"]);
    expect(
      poNumbers(
        filterPurchaseOrderRows(purchaseOrders, {
          query: "pune",
          status: "all",
        }),
      ),
    ).toEqual(["PO-6004"]);
    expect(
      poNumbers(
        filterPurchaseOrderRows(purchaseOrders, {
          query: "2026-10",
          status: "all",
        }),
      ),
    ).toEqual(["PO-3011", "PO-6004"]);
  });

  it("applies the status filter and combines it with search", () => {
    expect(
      poNumbers(
        filterPurchaseOrderRows(purchaseOrders, {
          query: "",
          status: "open",
        }),
      ),
    ).toEqual(["PO-3011", "PO-4108"]);
    expect(
      poNumbers(
        filterPurchaseOrderRows(purchaseOrders, {
          query: "sahyadri",
          status: "closed",
        }),
      ),
    ).toEqual(["PO-6004"]);
    expect(
      filterPurchaseOrderRows(purchaseOrders, {
        query: "sahyadri",
        status: "open",
      }),
    ).toEqual([]);
  });

  it("does not search the status field", () => {
    expect(
      filterPurchaseOrderRows(purchaseOrders, {
        query: "open",
        status: "all",
      }),
    ).toEqual([]);
  });

  it("returns no rows when nothing matches", () => {
    expect(
      filterPurchaseOrderRows(purchaseOrders, {
        query: "no-such-po",
        status: "all",
      }),
    ).toEqual([]);
  });
});

describe("filterVendorRows", () => {
  it("matches name, alias, country, and tax ID", () => {
    expect(
      vendorNames(
        filterVendorRows(vendors, {
          query: "apex global",
          status: "all",
        }),
      ),
    ).toEqual(["Apex Global Traders"]);
    expect(
      vendorNames(
        filterVendorRows(vendors, {
          query: "36AAACB1234H1Z9",
          status: "all",
        }),
      ),
    ).toEqual(["Bluepeak IT Services"]);
    expect(
      vendorNames(
        filterVendorRows(vendors, {
          query: "in",
          status: "all",
        }),
      ),
    ).toEqual([
      "Bluepeak IT Services",
      "Verdant Packaging",
      "Apex Global Traders",
    ]);
  });

  it("applies the status filter and combines it with search", () => {
    expect(
      vendorNames(
        filterVendorRows(vendors, {
          query: "",
          status: "pending",
        }),
      ),
    ).toEqual(["Verdant Packaging"]);
    expect(
      vendorNames(
        filterVendorRows(vendors, {
          query: "apex",
          status: "blocked",
        }),
      ),
    ).toEqual(["Apex Global Traders"]);
    expect(
      filterVendorRows(vendors, {
        query: "bluepeak",
        status: "pending",
      }),
    ).toEqual([]);
  });

  it("does not search the status field", () => {
    expect(
      filterVendorRows(vendors, {
        query: "pending",
        status: "all",
      }),
    ).toEqual([]);
  });

  it("matches normalized names and multi-token queries", () => {
    expect(
      vendorNames(
        filterVendorRows(vendors, {
          query: "bluepeak it",
          status: "all",
        }),
      ),
    ).toEqual(["Bluepeak IT Services"]);
  });
});
