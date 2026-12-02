"use client";

import { useId } from "react";
import { ChevronDown, LoaderCircle, Search } from "lucide-react";

import { Input } from "@/components/ui/input";

type ProcurementFiltersProps = {
  query: string;
  status: string;
  statusOptions: ReadonlyArray<{ value: string; label: string }>;
  isPending: boolean;
  resultCount: number;
  totalCount: number;
  entityLabel: string;
  searchPlaceholder: string;
  onQueryChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onClear: () => void;
};

export function ProcurementFilters({
  query,
  status,
  statusOptions,
  isPending,
  resultCount,
  totalCount,
  entityLabel,
  searchPlaceholder,
  onQueryChange,
  onStatusChange,
  onClear,
}: ProcurementFiltersProps) {
  const searchId = useId();
  const statusId = useId();
  const active = query.trim().length > 0 || status !== "all";

  return (
    <form
      role="search"
      aria-label={`Filter ${entityLabel}`}
      onSubmit={(event) => {
        event.preventDefault();
      }}
      className="flex flex-col gap-2 pb-4 sm:flex-row sm:items-center"
    >
      <div className="relative min-w-0 flex-1">
        <label htmlFor={searchId} className="sr-only">
          Search {entityLabel}
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          id={searchId}
          type="search"
          value={query}
          maxLength={100}
          placeholder={searchPlaceholder}
          onChange={(event) => {
            onQueryChange(event.currentTarget.value);
          }}
          className="h-9 rounded-md bg-card pr-3 pl-9 text-small focus-visible:ring-2"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <label htmlFor={statusId} className="sr-only">
            Filter {entityLabel} by status
          </label>
          <select
            id={statusId}
            value={status}
            onChange={(event) => {
              onStatusChange(event.currentTarget.value);
            }}
            className="h-9 appearance-none rounded-md border border-border bg-card pr-9 pl-2.5 text-small text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            {statusOptions.map((option) => (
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
            Updating {entityLabel}…
          </span>
        ) : active ? (
          <>
            <span
              role="status"
              className="text-micro text-muted-foreground tabular-nums"
            >
              {resultCount} of {totalCount} {entityLabel}
            </span>
            <button
              type="button"
              onClick={onClear}
              className="text-small font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
            >
              Clear
            </button>
          </>
        ) : null}
      </div>
    </form>
  );
}
