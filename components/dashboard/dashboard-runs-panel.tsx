"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";

import { DashboardFilters } from "./dashboard-filters";
import {
  buildDashboardHref,
  normalizeDashboardQuery,
} from "@/lib/dashboard/filters";
import type { DashboardStatusFilter } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";

const SEARCH_DEBOUNCE_MS = 250;

type DashboardRunsPanelProps = {
  initialStatus: DashboardStatusFilter;
  initialQuery: string;
  children: ReactNode;
};

export function DashboardRunsPanel({
  initialStatus,
  initialQuery,
  children,
}: DashboardRunsPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState(initialStatus);
  const [synced, setSynced] = useState({
    status: initialStatus,
    query: initialQuery,
  });
  const lastRequestedQuery = useRef(initialQuery);

  if (
    initialStatus !== synced.status ||
    initialQuery !== synced.query
  ) {
    setSynced({ status: initialStatus, query: initialQuery });
    setStatus(initialStatus);
    setQuery(initialQuery);
  }

  useEffect(() => {
    lastRequestedQuery.current = initialQuery;
  }, [initialQuery]);

  const navigate = useCallback(
    (nextStatus: DashboardStatusFilter, nextQuery: string) => {
      lastRequestedQuery.current = nextQuery;

      startTransition(() => {
        router.replace(
          buildDashboardHref(
            { status: nextStatus, query: nextQuery },
            "runs",
          ),
        );
      });
    },
    [router, startTransition],
  );

  useEffect(() => {
    if (query === lastRequestedQuery.current) {
      return;
    }

    const timer = window.setTimeout(() => {
      navigate(status, query);
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [query, status, navigate]);

  return (
    <div>
      <DashboardFilters
        status={status}
        query={query}
        isPending={isPending}
        onStatusChange={(nextStatus) => {
          setStatus(nextStatus);
          navigate(nextStatus, query);
        }}
        onQueryChange={(nextQuery) =>
          setQuery(normalizeDashboardQuery(nextQuery))
        }
        onClear={() => {
          setStatus("all");
          setQuery("");
          navigate("all", "");
        }}
      />

      <div
        aria-busy={isPending}
        className={cn(
          "transition-opacity",
          isPending && "pointer-events-none opacity-60",
        )}
      >
        {children}
      </div>
    </div>
  );
}
