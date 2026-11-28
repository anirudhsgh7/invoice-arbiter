import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";

import { StatusBadge } from "@/components/common/status-badge";
import { dashboardStatus } from "@/lib/dashboard/format";
import {
  purchaseOrderHref,
  runHref,
} from "@/lib/procurement/format";
import type { PurchaseOrderRun } from "@/lib/procurement/types";
import {
  formatCents,
  formatConfidence,
  formatInboxTime,
} from "@/lib/run/format";
import { cn } from "@/lib/utils";

import { ProcurementEmpty } from "./procurement-empty";
import { ProcurementSection } from "./procurement-section";

function runLabel(run: PurchaseOrderRun): string {
  return run.invoiceNumber ?? run.fileName;
}

function ConfidenceCell({ run }: { run: PurchaseOrderRun }) {
  if (run.confidence === null) {
    return (
      <span className="font-mono text-micro text-muted-foreground">
        —
      </span>
    );
  }

  const confidence = formatConfidence(run.confidence);

  return (
    <span className="font-mono text-micro text-muted-foreground">
      {confidence.percent} · {confidence.exact}
    </span>
  );
}

function CurrencyNote({
  run,
  poCurrency,
}: {
  run: PurchaseOrderRun;
  poCurrency?: string | null;
}) {
  if (
    poCurrency === undefined ||
    poCurrency === null ||
    run.currency === null ||
    run.currency === poCurrency
  ) {
    return null;
  }

  return (
    <span className="block text-micro text-review">
      Currency mismatch
    </span>
  );
}

function RunsTable({
  runs,
  showPo,
  poCurrency,
}: {
  runs: PurchaseOrderRun[];
  showPo: boolean;
  poCurrency?: string | null;
}) {
  return (
    <div
      className="hidden overflow-x-auto rounded-lg border border-border focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none md:block"
      role="region"
      aria-label="Linked runs table"
      tabIndex={0}
    >
      <table className="w-full min-w-[780px] border-collapse text-left text-small">
        <caption className="sr-only">
          Linked invoice runs with amount, decision status, confidence,
          and completion time
        </caption>
        <thead className="bg-muted/30 text-micro text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">
              Invoice
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              {showPo ? "PO" : "Vendor"}
            </th>
            <th
              scope="col"
              className="px-3 py-2 text-right font-medium"
            >
              Amount
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Status
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Confidence
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Completed
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Open
            </th>
          </tr>
        </thead>
        <tbody>
          {runs.map((run) => {
            const status = dashboardStatus(run);

            return (
              <tr
                key={run.id}
                className="border-t border-border align-top"
              >
                <td className="px-3 py-3">
                  <Link
                    href={runHref(run.id)}
                    className="block max-w-[180px] truncate font-medium text-foreground hover:text-primary hover:underline"
                    title={runLabel(run)}
                  >
                    {runLabel(run)}
                  </Link>
                  {run.invoiceNumber === null ? (
                    <p className="text-micro text-muted-foreground">
                      No invoice number
                    </p>
                  ) : null}
                </td>
                <td className="px-3 py-3 text-small text-foreground">
                  {showPo ? (
                    run.poNumber !== null && run.poId !== null ? (
                      <Link
                        href={purchaseOrderHref(run.poId)}
                        className="font-mono text-foreground hover:text-primary hover:underline"
                      >
                        {run.poNumber}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">
                        No PO
                      </span>
                    )
                  ) : (
                    <span>{run.vendorName ?? "—"}</span>
                  )}
                </td>
                <td className="px-3 py-3 text-right">
                  <span className="font-mono tabular-nums text-foreground">
                    {formatCents(run.totalCents, run.currency)}
                  </span>
                  <CurrencyNote
                    run={run}
                    poCurrency={poCurrency}
                  />
                </td>
                <td className="px-3 py-3">
                  <StatusBadge variant={status.variant}>
                    {status.label}
                  </StatusBadge>
                </td>
                <td className="px-3 py-3">
                  <ConfidenceCell run={run} />
                </td>
                <td className="px-3 py-3 text-micro whitespace-nowrap text-muted-foreground">
                  {formatInboxTime(
                    run.completedAt ?? run.createdAt,
                  )}
                </td>
                <td className="px-3 py-3">
                  <Link
                    href={runHref(run.id)}
                    aria-label={`Open run for ${runLabel(run)}`}
                    className="inline-flex items-center gap-1 text-small font-medium text-primary hover:underline"
                  >
                    Open
                    <ArrowUpRight
                      className="size-3.5"
                      aria-hidden="true"
                    />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function RunsCards({
  runs,
  showPo,
  poCurrency,
}: {
  runs: PurchaseOrderRun[];
  showPo: boolean;
  poCurrency?: string | null;
}) {
  return (
    <div className="space-y-2 md:hidden">
      {runs.map((run) => {
        const status = dashboardStatus(run);
        const label = runLabel(run);

        return (
          <div
            key={run.id}
            className="rounded-lg border border-border px-3 py-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p
                  className="truncate text-body-medium font-medium text-foreground"
                  title={label}
                >
                  <Link
                    href={runHref(run.id)}
                    className="hover:text-primary hover:underline"
                  >
                    {label}
                  </Link>
                </p>
                {run.invoiceNumber === null ? (
                  <p className="text-micro text-muted-foreground">
                    No invoice number
                  </p>
                ) : null}
                <p className="mt-0.5 text-small text-muted-foreground">
                  {showPo ? (
                    run.poNumber !== null &&
                    run.poId !== null ? (
                      <Link
                        href={purchaseOrderHref(run.poId)}
                        className="font-mono hover:text-primary hover:underline"
                      >
                        {run.poNumber}
                      </Link>
                    ) : (
                      "No PO"
                    )
                  ) : (
                    (run.vendorName ?? "—")
                  )}
                </p>
              </div>
              <StatusBadge variant={status.variant}>
                {status.label}
              </StatusBadge>
            </div>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-small">
              <div>
                <dt className="text-muted-foreground">Amount</dt>
                <dd className="font-mono text-foreground">
                  {formatCents(run.totalCents, run.currency)}
                  <CurrencyNote
                    run={run}
                    poCurrency={poCurrency}
                  />
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">
                  Confidence
                </dt>
                <dd>
                  <ConfidenceCell run={run} />
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Completed</dt>
                <dd className="text-foreground">
                  {formatInboxTime(
                    run.completedAt ?? run.createdAt,
                  )}
                </dd>
              </div>
            </dl>
            <div className="mt-2 flex justify-end">
              <Link
                href={runHref(run.id)}
                aria-label={`Open run for ${label}`}
                className="inline-flex items-center gap-1 text-small font-medium text-primary hover:underline"
              >
                Open
                <ArrowUpRight
                  className="size-3.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function LinkedRuns({
  runs,
  showPo,
  poCurrency,
  title = "Linked runs",
  description,
  emptyTitle,
  emptyDescription,
}: {
  runs: PurchaseOrderRun[];
  showPo: boolean;
  poCurrency?: string | null;
  title?: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
}) {
  const hasNonApproved = runs.some(
    (run) => run.decision !== "auto_approved",
  );

  return (
    <ProcurementSection
      id="linked-runs"
      title={title}
      description={description}
      icon={FileText}
    >
      {runs.length === 0 ? (
        <ProcurementEmpty
          icon={FileText}
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : (
        <>
          <RunsTable
            runs={runs}
            showPo={showPo}
            poCurrency={poCurrency}
          />
          <RunsCards
            runs={runs}
            showPo={showPo}
            poCurrency={poCurrency}
          />
          {hasNonApproved ? (
            <p
              className={cn(
                "mt-3 text-micro text-muted-foreground",
              )}
            >
              Only auto-approved runs are billed. Review, rejected, and
              in-progress runs are shown for context.
            </p>
          ) : null}
        </>
      )}
    </ProcurementSection>
  );
}
