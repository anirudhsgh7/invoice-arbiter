"use client";

import { useId, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  buildDashboardHref,
  DASHBOARD_STATUS_OPTIONS,
  isDashboardStatusFilter,
  isFilterActive,
  normalizeDashboardQuery,
} from "@/lib/dashboard/filters";
import type {
  DashboardFilterState,
  DashboardStatusFilter,
} from "@/lib/dashboard/types";

export function DashboardFilters({
  initialStatus,
  initialQuery,
}: {
  initialStatus: DashboardStatusFilter;
  initialQuery: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const searchId = useId();
  const statusId = useId();
  const active = isFilterActive({
    status: initialStatus,
    query: initialQuery,
  });

  function submit(form: HTMLFormElement) {
    const formData = new FormData(form);
    const rawStatus = String(formData.get("status") ?? "all");
    const status: DashboardStatusFilter =
      isDashboardStatusFilter(rawStatus) ? rawStatus : "all";
    const query = normalizeDashboardQuery(
      String(formData.get("q") ?? ""),
    );
    const filters: DashboardFilterState = { status, query };

    startTransition(() => {
      router.push(buildDashboardHref(filters, "runs"));
    });
  }

  return (
    <form
      role="search"
      aria-label="Filter runs"
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
      className="flex flex-col gap-2 border-b border-border pb-4 sm:flex-row sm:items-center"
    >
      <div className="relative min-w-0 flex-1">
        <label htmlFor={searchId} className="sr-only">
          Search runs
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          id={searchId}
          name="q"
          type="search"
          defaultValue={initialQuery}
          maxLength={100}
          placeholder="Search invoice, vendor, PO, or file"
          className="h-9 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-small text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={statusId} className="sr-only">
          Filter by status
        </label>
        <select
          id={statusId}
          name="status"
          defaultValue={initialStatus}
          onChange={(event) => {
            event.currentTarget.form?.requestSubmit();
          }}
          className="h-9 rounded-lg border border-border bg-background px-2 text-small text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          {DASHBOARD_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <Button
          type="submit"
          disabled={isPending}
          className="gap-1.5"
        >
          {isPending ? (
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          ) : null}
          {isPending ? "Updating…" : "Apply"}
        </Button>

        {active ? (
          <Link
            href="/#runs"
            className="text-small font-medium text-primary hover:underline"
          >
            Clear
          </Link>
        ) : null}
      </div>
    </form>
  );
}
