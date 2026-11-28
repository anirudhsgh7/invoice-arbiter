import { ListChecks } from "lucide-react";

import type { PurchaseOrderLine } from "@/lib/procurement/types";
import { formatCents } from "@/lib/run/format";
import {
  formatQuantityMilli,
  parseQuantityToMilli,
} from "@/lib/validation/normalize";

import { ProcurementEmpty } from "./procurement-empty";
import { ProcurementSection } from "./procurement-section";

function formatQuantity(value: string): string {
  const milli = parseQuantityToMilli(value);

  return milli !== null ? (formatQuantityMilli(milli) ?? value) : value;
}

export function PoLineItems({
  lineItems,
  totalCents,
  currency,
}: {
  lineItems: PurchaseOrderLine[];
  totalCents: number;
  currency: string;
}) {
  return (
    <ProcurementSection
      id="po-line-items"
      title="Line items"
      description="Purchase order quantities, prices, and amounts."
      icon={ListChecks}
    >
      {lineItems.length === 0 ? (
        <ProcurementEmpty
          icon={ListChecks}
          title="No line items recorded"
          description="This purchase order has no stored line items."
        />
      ) : (
        <>
          <div
            className="hidden overflow-x-auto rounded-lg border border-border focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none md:block"
            role="region"
            aria-label="Purchase order line items table"
            tabIndex={0}
          >
            <table className="w-full min-w-[640px] border-collapse text-left text-small">
              <caption className="sr-only">
                Purchase order line items with quantity, unit price,
                and amount
              </caption>
              <thead className="bg-muted/30 text-micro text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">
                    #
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Description
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2 text-right font-medium"
                  >
                    Qty
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2 text-right font-medium"
                  >
                    Unit price
                  </th>
                  <th
                    scope="col"
                    className="px-3 py-2 text-right font-medium"
                  >
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {lineItems.map((line) => (
                  <tr
                    key={line.id}
                    className="border-t border-border align-top"
                  >
                    <td className="px-3 py-3 font-mono text-muted-foreground">
                      {line.lineNumber}
                    </td>
                    <td className="px-3 py-3 text-foreground">
                      {line.description}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-foreground">
                      {formatQuantity(line.quantity)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-foreground">
                      {formatCents(
                        line.unitPriceCents,
                        currency,
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-foreground">
                      {formatCents(line.amountCents, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2 md:hidden">
            {lineItems.map((line) => (
              <div
                key={line.id}
                className="rounded-lg border border-border px-3 py-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-body-medium font-medium text-foreground">
                    {line.description}
                  </p>
                  <span className="font-mono text-micro text-muted-foreground">
                    #{line.lineNumber}
                  </span>
                </div>
                <dl className="mt-2 grid grid-cols-3 gap-x-3 gap-y-1 text-small">
                  <div>
                    <dt className="text-muted-foreground">Qty</dt>
                    <dd className="font-mono text-foreground">
                      {formatQuantity(line.quantity)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">
                      Unit price
                    </dt>
                    <dd className="font-mono text-foreground">
                      {formatCents(
                        line.unitPriceCents,
                        currency,
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Amount</dt>
                    <dd className="font-mono text-foreground">
                      {formatCents(line.amountCents, currency)}
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between rounded-lg border border-border bg-muted/20 px-4 py-3 text-small">
            <span className="text-muted-foreground">
              PO total
            </span>
            <span className="font-mono text-body-medium font-semibold tabular-nums text-foreground">
              {formatCents(totalCents, currency)}
            </span>
          </div>
        </>
      )}
    </ProcurementSection>
  );
}
