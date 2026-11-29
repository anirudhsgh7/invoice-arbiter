"use client";

import {
  useCallback,
  useEffect,
  useId,
  useState,
  useTransition,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, Search } from "lucide-react";

import { Input } from "@/components/ui/input";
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

const SEARCH_DEBOUNCE_MS = 250;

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
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState(initialStatus);
  const [synced, setSynced] = useState({
    status: initialStatus,
    query: initialQuery,
  });

  if (
    initialStatus !== synced.status ||
    initialQuery !== synced.query
  ) {
    setSynced({ status: initialStatus, query: initialQuery });
    setStatus(initialStatus);
    setQuery(initialQuery);
  }

  const active = isFilterActive({ status, query });

  const navigate = useCallback(
    (nextStatus: DashboardStatusFilter, nextQuery: string) => {
      const filters: DashboardFilterState = {
        status: nextStatus,
        query: nextQuery,
      };

      startTransition(() => {
        router.replace(buildDashboardHref(filters, "runs"));
      });
    },
    [router, startTransition],
  );

  useEffect(() => {
    if (query === initialQuery) {
      return;
    }

    const timer = window.setTimeout(() => {
      navigate(status, query);
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [query, initialQuery, status, navigate]);

  return (
    <form
      role="search"
      aria-label="Filter runs"
      aria-busy={isPending}
      onSubmit={(event) => {
        event.preventDefault();
      }}
      className="flex flex-col gap-2.5 rounded-xl border border-border bg-muted/20 p-3 sm:flex-row sm:items-center"
    >
      <div className="relative min-w-0 flex-1">
        <label htmlFor={searchId} className="sr-only">
          Search runs
        </label>
        {isPending ? (
          <LoaderCircle
            className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 animate-spin text-muted-foreground motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : (
          <Search
            className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
        )}
        <Input
          id={searchId}
          name="q"
          type="search"
          value={query}
          maxLength={100}
          placeholder="Search invoice, vendor, PO, or file"
          onChange={(event) => {
            setQuery(normalizeDashboardQuery(event.currentTarget.value));
          }}
          className="h-9 rounded-lg bg-card pr-3 pl-9 text-small focus-visible:ring-2"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={statusId} className="sr-only">
          Filter by status
        </label>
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

            setStatus(nextStatus);
            navigate(nextStatus, query);
          }}
          className="h-9 rounded-lg border border-border bg-card px-2.5 text-small text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          {DASHBOARD_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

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
