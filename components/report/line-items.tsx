import { ListTree, Receipt } from "lucide-react";

import { formatCents, formatConfidence } from "@/lib/run/format";
import {
  formatPercent,
  formatScore,
  formatSignedCents,
  formatSignedQuantityMilli,
} from "@/lib/report/format";
import type {
  ReportExtraction,
  ReportLineItem,
  ReportLineMatch,
  ReportPurchaseOrder,
  ReportRun,
} from "@/lib/report/types";
import {
  formatQuantityMilli,
  parseQuantityToMilli,
} from "@/lib/validation/normalize";

import { ReportEmpty, ReportSection } from "./report-section";

function formatQuantity(value: string | null): string {
  if (value === null) {
    return "—";
  }

  const milli = parseQuantityToMilli(value);

  return milli !== null ? (formatQuantityMilli(milli) ?? value) : value;
}

function linePrice(
  line: ReportLineItem,
  currency: string | null,
): string {
  return line.unitPriceCents !== null
    ? formatCents(line.unitPriceCents, currency)
    : (line.unitPriceRaw ?? "—");
}

function lineAmount(
  line: ReportLineItem,
  currency: string | null,
): string {
  return line.amountCents !== null
    ? formatCents(line.amountCents, currency)
    : (line.amountRaw ?? "—");
}

function LineConfidence({ line }: { line: ReportLineItem }) {
  if (line.confidence === null) {
    return <span className="text-muted-foreground">—</span>;
  }

  const confidence = formatConfidence(line.confidence);

  return (
    <span className="whitespace-nowrap">
      {confidence.percent}{" "}
      <span className="text-muted-foreground">
        ({confidence.exact})
      </span>
    </span>
  );
}

function InvoiceTotals({
  run,
  taxMode,
}: {
  run: ReportRun;
  taxMode: string | null;
}) {
  const currency = run.currency;

  return (
    <dl className="mt-4 grid gap-3 rounded-lg border border-border bg-muted/20 p-4 text-small sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd className="mt-0.5 font-mono text-foreground">
          {formatCents(run.subtotalCents, currency)}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">
          Tax{taxMode ? ` · ${taxMode}` : ""}
        </dt>
        <dd className="mt-0.5 font-mono text-foreground">
          {formatCents(run.taxCents, currency)}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Shipping</dt>
        <dd className="mt-0.5 font-mono text-foreground">
          {formatCents(run.shippingCents, currency)}
        </dd>
      </div>
      <div>
        <dt className="text-muted-foreground">Total</dt>
        <dd className="mt-0.5 font-mono text-body-medium font-semibold text-foreground">
          {formatCents(run.totalCents, currency)}
        </dd>
      </div>
    </dl>
  );
}

function InvoiceLineTable({
  lineItems,
  currency,
}: {
  lineItems: ReportLineItem[];
  currency: string | null;
}) {
  if (lineItems.length === 0) {
    return (
      <ReportEmpty>
        No line items were extracted for this invoice.
      </ReportEmpty>
    );
  }

  return (
    <>
      <div
        className="hidden overflow-x-auto rounded-lg border border-border focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none md:block"
        role="region"
        aria-label="Invoice line items table"
        tabIndex={0}
      >
        <table className="w-full min-w-[720px] border-collapse text-left text-small">
          <caption className="sr-only">
            Invoice line items with quantity, price, amount, and confidence
          </caption>
          <thead className="bg-muted/30 text-micro text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">
                #
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Description
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Qty
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Unit price
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Amount
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Confidence
              </th>
            </tr>
          </thead>
          <tbody>
            {lineItems.map((line) => (
              <tr
                key={line.index}
                className="border-t border-border align-top"
              >
                <td className="px-3 py-3 font-mono text-muted-foreground">
                  {line.index + 1}
                </td>
                <td className="px-3 py-3 text-foreground">
                  {line.description}
                </td>
                <td className="px-3 py-3 font-mono text-foreground">
                  {formatQuantity(line.quantity)}
                </td>
                <td className="px-3 py-3 font-mono text-foreground">
                  {linePrice(line, currency)}
                </td>
                <td className="px-3 py-3 font-mono text-foreground">
                  {lineAmount(line, currency)}
                </td>
                <td className="px-3 py-3 font-mono text-foreground">
                  <LineConfidence line={line} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-2 md:hidden">
        {lineItems.map((line) => (
          <div
            key={line.index}
            className="rounded-lg border border-border px-3 py-3"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-body-medium font-medium text-foreground">
                {line.description}
              </p>
              <span className="font-mono text-micro text-muted-foreground">
                #{line.index + 1}
              </span>
            </div>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-small">
              <div>
                <dt className="text-muted-foreground">Qty</dt>
                <dd className="font-mono text-foreground">
                  {formatQuantity(line.quantity)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Unit price</dt>
                <dd className="font-mono text-foreground">
                  {linePrice(line, currency)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Amount</dt>
                <dd className="font-mono text-foreground">
                  {lineAmount(line, currency)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Confidence</dt>
                <dd className="font-mono text-foreground">
                  <LineConfidence line={line} />
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}

function matchLabel(match: ReportLineMatch): string {
  if (match.method === "none") {
    return "Unmatched";
  }

  const numbers = match.poLineNumbers.join(", ");
  const suffix = match.method === "bundled" ? " (bundled)" : "";

  return `${match.method === "bundled" ? "PO lines" : "PO line"} ${numbers}${suffix}`;
}

function varianceStatus(match: ReportLineMatch): string | null {
  if (
    match.priceVariancePct === null ||
    match.tolerancePct === null
  ) {
    return null;
  }

  if (match.priceVariancePct > match.tolerancePct + 1e-9) {
    return "Above tolerance";
  }

  if (
    Math.abs(match.priceVariancePct - match.tolerancePct) <= 1e-9
  ) {
    return "At boundary";
  }

  return null;
}

function matchNotes(match: ReportLineMatch): string[] {
  const notes: string[] = [];

  if (match.method === "none") {
    notes.push("No PO line matched this invoice line.");
  }

  if (match.method === "bundled") {
    notes.push(
      "The invoice prints this as one line; the engine matched the combined PO lines.",
    );
  }

  if (match.priceVariancePct !== null && match.tolerancePct !== null) {
    if (match.priceVariancePct > match.tolerancePct + 1e-9) {
      notes.push("Above the recorded price tolerance.");
    } else if (
      Math.abs(match.priceVariancePct - match.tolerancePct) <= 1e-9
    ) {
      notes.push("At the recorded price tolerance boundary.");
    }
  }

  if (
    match.quantityDeltaMilli !== null &&
    match.quantityDeltaMilli > 0
  ) {
    notes.push("Invoice quantity exceeds the PO line quantity.");
  }

  return notes;
}

function BundledDetail({
  match,
  currency,
}: {
  match: ReportLineMatch;
  currency: string;
}) {
  if (match.method !== "bundled" || match.poLines.length === 0) {
    return null;
  }

  return (
    <details className="mt-1">
      <summary className="cursor-pointer rounded-sm text-micro text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none">
        Bundled from {match.poLines.length} PO lines
      </summary>
      <ul className="mt-1 space-y-1 text-micro text-muted-foreground">
        {match.poLines.map((line) => (
          <li key={line.id} className="break-words">
            PO line {line.lineNumber}: {line.description} ·{" "}
            {formatQuantity(line.quantity)} ×{" "}
            {formatCents(line.unitPriceCents, currency)} ={" "}
            {formatCents(line.amountCents, currency)}
          </li>
        ))}
      </ul>
    </details>
  );
}

function LineMatchTable({
  lineItems,
  lineMatches,
  purchaseOrder,
}: {
  lineItems: ReportLineItem[];
  lineMatches: ReportLineMatch[];
  purchaseOrder: ReportPurchaseOrder | null;
}) {
  if (lineItems.length === 0) {
    return (
      <ReportEmpty>
        No invoice lines were available to match.
      </ReportEmpty>
    );
  }

  if (purchaseOrder === null) {
    return (
      <ReportEmpty>
        No purchase order was selected, so line matching did not run.
      </ReportEmpty>
    );
  }

  if (lineMatches.length === 0) {
    return (
      <ReportEmpty>
        Line-level matching was not recorded for this run.
      </ReportEmpty>
    );
  }

  const currency = purchaseOrder.currency;

  return (
    <>
      <div
        className="hidden overflow-x-auto rounded-lg border border-border focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none md:block"
        role="region"
        aria-label="Invoice to purchase order line match table"
        tabIndex={0}
      >
        <table className="w-full min-w-[900px] border-collapse text-left text-small">
          <caption className="sr-only">
            Invoice lines matched to purchase order lines with score and
            variance
          </caption>
          <thead className="bg-muted/30 text-micro text-muted-foreground">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">
                #
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Invoice line
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                PO match
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Score
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Price variance
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Qty delta
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Amount delta
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Notes
              </th>
            </tr>
          </thead>
          <tbody>
            {lineItems.map((line) => {
              const match = lineMatches.find(
                (item) => item.invoiceLineIndex === line.index,
              );

              return (
                <tr
                  key={line.index}
                  className="border-t border-border align-top"
                >
                  <td className="px-3 py-3 font-mono text-muted-foreground">
                    {line.index + 1}
                  </td>
                  <td className="px-3 py-3 text-foreground">
                    {line.description}
                  </td>
                  <td className="px-3 py-3 text-foreground">
                    {match ? (
                      <>
                        {matchLabel(match)}
                        <BundledDetail
                          match={match}
                          currency={currency}
                        />
                      </>
                    ) : (
                      <span className="text-muted-foreground">
                        Not recorded
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3 font-mono text-foreground">
                    {match ? formatScore(match.score) : "—"}
                  </td>
                  <td className="px-3 py-3 font-mono text-foreground">
                    {match && match.priceVariancePct !== null ? (
                      <span>
                        {formatPercent(match.priceVariancePct)}
                        {varianceStatus(match) ? (
                          <span className="block text-micro text-muted-foreground">
                            {varianceStatus(match)}
                          </span>
                        ) : null}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-3 py-3 font-mono text-foreground">
                    {match?.quantityDeltaMilli !== null &&
                    match?.quantityDeltaMilli !== undefined
                      ? formatSignedQuantityMilli(
                          match.quantityDeltaMilli,
                        )
                      : "—"}
                  </td>
                  <td className="px-3 py-3 font-mono text-foreground">
                    {match?.amountDeltaCents !== null &&
                    match?.amountDeltaCents !== undefined
                      ? formatSignedCents(
                          match.amountDeltaCents,
                          currency,
                        )
                      : "—"}
                  </td>
                  <td className="px-3 py-3 text-micro text-muted-foreground">
                    {match && matchNotes(match).length > 0
                      ? matchNotes(match).join(" ")
                      : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="space-y-2 md:hidden">
        {lineItems.map((line) => {
          const match = lineMatches.find(
            (item) => item.invoiceLineIndex === line.index,
          );

          return (
            <div
              key={line.index}
              className="rounded-lg border border-border px-3 py-3"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-body-medium font-medium text-foreground">
                  {line.description}
                </p>
                <span className="font-mono text-micro text-muted-foreground">
                  #{line.index + 1}
                </span>
              </div>
              {match ? (
                <>
                  <p className="mt-1 text-small text-foreground">
                    {matchLabel(match)}
                  </p>
                  <BundledDetail
                    match={match}
                    currency={currency}
                  />
                  <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-small">
                    <div>
                      <dt className="text-muted-foreground">Score</dt>
                      <dd className="font-mono text-foreground">
                        {formatScore(match.score)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Price variance
                      </dt>
                      <dd className="font-mono text-foreground">
                        {match.priceVariancePct !== null
                          ? formatPercent(match.priceVariancePct)
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Qty delta
                      </dt>
                      <dd className="font-mono text-foreground">
                        {match.quantityDeltaMilli !== null
                          ? formatSignedQuantityMilli(
                              match.quantityDeltaMilli,
                            )
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">
                        Amount delta
                      </dt>
                      <dd className="font-mono text-foreground">
                        {match.amountDeltaCents !== null
                          ? formatSignedCents(
                              match.amountDeltaCents,
                              currency,
                            )
                          : "—"}
                      </dd>
                    </div>
                  </dl>
                  {matchNotes(match).length > 0 ? (
                    <p className="mt-2 text-micro text-muted-foreground">
                      {matchNotes(match).join(" ")}
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="mt-1 text-small text-muted-foreground">
                  Match detail was not recorded for this line.
                </p>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function ExtractionNotes({
  extraction,
}: {
  extraction: ReportExtraction | null;
}) {
  if (extraction === null) {
    return null;
  }

  const items = [
    ...extraction.warnings.map((warning) => ({
      key: `warning-${warning}`,
      label: "Warning",
      value: warning,
    })),
    ...extraction.notes.map((note) => ({
      key: `note-${note}`,
      label: "Note",
      value: note,
    })),
  ];

  if (items.length === 0) {
    return null;
  }

  return (
    <details className="mt-4 rounded-lg border border-border px-4 py-3">
      <summary className="cursor-pointer rounded-sm text-body-medium font-medium text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none">
        Extraction notes ({items.length})
      </summary>
      <ul className="mt-2 space-y-2 text-small text-muted-foreground">
        {items.map((item) => (
          <li key={item.key} className="break-words">
            <span className="font-medium text-foreground">
              {item.label}:
            </span>{" "}
            {item.value}
          </li>
        ))}
      </ul>
    </details>
  );
}

export function LineItems({
  lineItems,
  lineMatches,
  purchaseOrder,
  run,
  extraction,
  taxMode,
}: {
  lineItems: ReportLineItem[];
  lineMatches: ReportLineMatch[];
  purchaseOrder: ReportPurchaseOrder | null;
  run: ReportRun;
  extraction: ReportExtraction | null;
  taxMode: string | null;
}) {
  return (
    <ReportSection
      id="line-items"
      title="Invoice line items"
      description="The invoice lines exactly as extracted, followed by the deterministic invoice-to-PO line comparison."
      icon={Receipt}
    >
      <InvoiceLineTable
        lineItems={lineItems}
        currency={run.currency}
      />
      <InvoiceTotals run={run} taxMode={taxMode} />
      <ExtractionNotes extraction={extraction} />

      <div className="mt-6 border-t border-border pt-5">
        <div className="flex items-start gap-2">
          <ListTree
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <div className="min-w-0 space-y-1">
            <h3
              id="line-match-heading"
              className="text-body-medium font-semibold text-foreground"
            >
              Line matching
            </h3>
            <p className="text-small text-muted-foreground">
              Scores combine description similarity, amount, quantity, and
              price. Bundled matches are shown with the PO lines they
              combine.
            </p>
          </div>
        </div>
        <div className="mt-3">
          <LineMatchTable
            lineItems={lineItems}
            lineMatches={lineMatches}
            purchaseOrder={purchaseOrder}
          />
        </div>
      </div>
    </ReportSection>
  );
}
