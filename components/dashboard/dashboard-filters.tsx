"use client";

import { useId } from "react";
import { ChevronDown, LoaderCircle, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
  DASHBOARD_STATUS_OPTIONS,
  isDashboardStatusFilter,
  isFilterActive,
} from "@/lib/dashboard/filters";
import type { DashboardStatusFilter } from "@/lib/dashboard/types";

type DashboardFiltersProps = {
  status: DashboardStatusFilter;
  query: string;
  isPending: boolean;
  onStatusChange: (status: DashboardStatusFilter) => void;
  onQueryChange: (query: string) => void;
  onClear: () => void;
};

export function DashboardFilters({
  status,
  query,
  isPending,
  onStatusChange,
  onQueryChange,
  onClear,
}: DashboardFiltersProps) {
  const searchId = useId();
  const statusId = useId();
  const active = isFilterActive({ status, query });

  return (
    <form
      role="search"
      aria-label="Filter runs"
      onSubmit={(event) => {
        event.preventDefault();
      }}
      className="flex flex-col gap-2 pb-3 sm:flex-row sm:items-center"
    >
      <div className="relative min-w-0 flex-1">
        <label htmlFor={searchId} className="sr-only">
          Search runs
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          id={searchId}
          name="q"
          type="search"
          value={query}
          maxLength={100}
          placeholder="Search invoice, vendor, PO, or file"
          onChange={(event) => {
            onQueryChange(event.currentTarget.value);
          }}
          className="h-9 rounded-md bg-card pr-3 pl-9 text-small focus-visible:ring-2"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={statusId} className="sr-only">
          Filter by status
        </label>
        <div className="relative">
          <select
            id={statusId}
            name="status"
            value={status}
            onChange={(event) => {
              const nextStatus = isDashboardStatusFilter(
                event.currentTarget.value,
              )
                ? event.currentTarget.value
                : "all";

              onStatusChange(nextStatus);
            }}
            className="h-9 appearance-none rounded-md border border-border bg-card pr-9 pl-2.5 text-small text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            {DASHBOARD_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        </div>

        {isPending ? (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 text-small text-muted-foreground"
          >
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
            Updating runs…
          </span>
        ) : active ? (
          <button
            type="button"
            onClick={onClear}
            className="text-small font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            Clear
          </button>
        ) : null}
      </div>
    </form>
  );
}
