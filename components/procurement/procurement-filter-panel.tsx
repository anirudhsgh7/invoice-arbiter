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

import { ProcurementFilters } from "./procurement-filters";
import {
  buildProcurementListHref,
} from "@/lib/procurement/filters";
import { normalizeProcurementQuery } from "@/lib/procurement/search";
import { cn } from "@/lib/utils";

const SEARCH_DEBOUNCE_MS = 250;

type ProcurementFilterPanelProps = {
  initialQuery: string;
  initialStatus: string;
  statusOptions: ReadonlyArray<{ value: string; label: string }>;
  entityLabel: string;
  searchPlaceholder: string;
  basePath: string;
  resultCount: number;
  totalCount: number;
  children: ReactNode;
};

export function ProcurementFilterPanel({
  initialQuery,
  initialStatus,
  statusOptions,
  entityLabel,
  searchPlaceholder,
  basePath,
  resultCount,
  totalCount,
  children,
}: ProcurementFilterPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState(initialStatus);
  const [synced, setSynced] = useState({
    query: initialQuery,
    status: initialStatus,
  });
  const lastRequestedQuery = useRef(initialQuery);

  if (
    initialQuery !== synced.query ||
    initialStatus !== synced.status
  ) {
    setSynced({ query: initialQuery, status: initialStatus });
    setQuery(initialQuery);
    setStatus(initialStatus);
  }

  useEffect(() => {
    lastRequestedQuery.current = initialQuery;
  }, [initialQuery]);

  const navigate = useCallback(
    (nextQuery: string, nextStatus: string) => {
      lastRequestedQuery.current = nextQuery;

      startTransition(() => {
        router.replace(
          buildProcurementListHref(basePath, {
            query: nextQuery,
            status: nextStatus,
          }),
          { scroll: false },
        );
      });
    },
    [basePath, router, startTransition],
  );

  useEffect(() => {
    if (query === lastRequestedQuery.current) {
      return;
    }

    const timer = window.setTimeout(() => {
      navigate(query, status);
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [query, status, navigate]);

  return (
    <div>
      <ProcurementFilters
        query={query}
        status={status}
        statusOptions={statusOptions}
        isPending={isPending}
        resultCount={resultCount}
        totalCount={totalCount}
        entityLabel={entityLabel}
        searchPlaceholder={searchPlaceholder}
        onQueryChange={(nextQuery) =>
          setQuery(normalizeProcurementQuery(nextQuery))
        }
        onStatusChange={(nextStatus) => {
          setStatus(nextStatus);
          navigate(query, nextStatus);
        }}
        onClear={() => {
          setQuery("");
          setStatus("all");
          navigate("", "all");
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
