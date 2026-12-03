import { describe, expect, it } from "vitest";

import {
  buildDashboardHref,
  DASHBOARD_STATUS_OPTIONS,
  isDashboardStatusFilter,
  isFilterActive,
  normalizeDashboardQuery,
  parseDashboardFilters,
  statusFilterLabel,
} from "../../lib/dashboard/filters";

describe("dashboard filters", () => {
  it("parses the default filters", () => {
    expect(parseDashboardFilters({})).toEqual({
      status: "all",
      query: "",
    });
  });

  it("accepts every status filter", () => {
    for (const option of DASHBOARD_STATUS_OPTIONS) {
      expect(
        parseDashboardFilters({ status: option.value }),
      ).toEqual({
        status: option.value,
        query: "",
      });
      expect(isDashboardStatusFilter(option.value)).toBe(true);
    }
  });

  it("falls back to all for an invalid status", () => {
    expect(
      parseDashboardFilters({ status: "something-else" }),
    ).toEqual({ status: "all", query: "" });
    expect(isDashboardStatusFilter("something-else")).toBe(false);
  });

  it("trims and caps the query", () => {
    expect(
      parseDashboardFilters({ q: "  Sundara  " }),
    ).toEqual({ status: "all", query: "Sundara" });
    expect(
      parseDashboardFilters({ q: "x".repeat(150) }).query,
    ).toHaveLength(100);
    expect(normalizeDashboardQuery("  a  ")).toBe("a");
  });

  it("uses the first string from an array value", () => {
    expect(
      parseDashboardFilters({
        status: ["approved", "rejected"],
        q: ["sahyadri", "brightline"],
      }),
    ).toEqual({ status: "approved", query: "sahyadri" });
  });

  it("ignores unknown parameters", () => {
    expect(
      parseDashboardFilters({ page: "2", status: "review" }),
    ).toEqual({ status: "review", query: "" });
  });

  it("builds shareable URLs and hashes", () => {
    expect(
      buildDashboardHref({ status: "all", query: "" }),
    ).toBe("/dashboard#runs");
    expect(
      buildDashboardHref({ status: "approved", query: "" }),
    ).toBe("/dashboard?status=approved#runs");
    expect(
      buildDashboardHref({ status: "all", query: "north wind" }),
    ).toBe("/dashboard?q=north+wind#runs");
    expect(
      buildDashboardHref(
        { status: "exceptions", query: "sahyadri" },
        null,
      ),
    ).toBe("/dashboard?status=exceptions&q=sahyadri");
  });

  it("labels statuses and detects active filters", () => {
    expect(statusFilterLabel("all")).toBe("All runs");
    expect(statusFilterLabel("exceptions")).toBe("Exceptions");
    expect(statusFilterLabel("approved")).toBe("Auto-approved");
    expect(statusFilterLabel("review")).toBe("Needs review");
    expect(statusFilterLabel("rejected")).toBe("Rejected");
    expect(statusFilterLabel("processing")).toBe("In progress");
    expect(statusFilterLabel("failed")).toBe("Failed");
    expect(isFilterActive({ status: "all", query: "" })).toBe(false);
    expect(isFilterActive({ status: "all", query: "x" })).toBe(
      true,
    );
    expect(isFilterActive({ status: "failed", query: "" })).toBe(
      true,
    );
  });
});
