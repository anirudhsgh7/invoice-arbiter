import {
  BUNDLE_AMOUNT_TOLERANCE_CENTS,
  LINE_BUNDLE_MAX_LINES,
  LINE_MATCH_MIN_SCORE,
} from "./defaults";
import {
  descriptionSimilarity,
  ratioScore,
  roundScore,
} from "./similarity";
import type {
  InvoiceLineMatch,
  MatchingPoLine,
} from "./types";
import type { NormalizedLineItem } from "../validation/types";

type ScoredSingle = {
  invoiceLineIndex: number;
  poLine: MatchingPoLine;
  match: InvoiceLineMatch;
};

type ScoredBundle = {
  invoiceLineIndex: number;
  poLines: MatchingPoLine[];
  match: InvoiceLineMatch;
};

export type LineMatchingResult = {
  matches: InvoiceLineMatch[];
  lineScore: number;
  matchedCount: number;
  unmatchedCount: number;
};

function combinations<T>(items: T[], size: number): T[][] {
  if (size <= 0 || size > items.length) {
    return [];
  }

  if (size === 1) {
    return items.map((item) => [item]);
  }

  const result: T[][] = [];

  for (let index = 0; index <= items.length - size; index += 1) {
    const head = items[index];

    if (head === undefined) {
      continue;
    }

    for (const tail of combinations(items.slice(index + 1), size - 1)) {
      result.push([head, ...tail]);
    }
  }

  return result;
}

function singleLineMatch(
  invoiceLineIndex: number,
  invoiceLine: NormalizedLineItem,
  poLine: MatchingPoLine,
): InvoiceLineMatch {
  const descriptionScore = descriptionSimilarity(
    invoiceLine.description,
    poLine.description,
  );
  const amountScore =
    invoiceLine.amountCents === null
      ? 0
      : ratioScore(invoiceLine.amountCents, poLine.amountCents);
  const quantityScore =
    invoiceLine.quantityMilli === null
      ? 0
      : ratioScore(invoiceLine.quantityMilli, poLine.quantityMilli);
  const priceScore =
    invoiceLine.unitPriceCents === null
      ? 0
      : ratioScore(invoiceLine.unitPriceCents, poLine.unitPriceCents);
  const score =
    0.45 * descriptionScore +
    0.35 * amountScore +
    0.1 * quantityScore +
    0.1 * priceScore;

  const quantityDeltaMilli =
    invoiceLine.quantityMilli === null
      ? null
      : invoiceLine.quantityMilli - poLine.quantityMilli;
  const priceVariancePct =
    invoiceLine.unitPriceCents === null || poLine.unitPriceCents <= 0
      ? null
      : Math.abs(invoiceLine.unitPriceCents - poLine.unitPriceCents) /
        poLine.unitPriceCents;
  const amountDeltaCents =
    invoiceLine.amountCents === null
      ? null
      : invoiceLine.amountCents - poLine.amountCents;

  return {
    invoiceLineIndex,
    poLineIds: [poLine.id],
    poLineNumbers: [poLine.lineNumber],
    score: roundScore(score),
    method: "single",
    descriptionScore: roundScore(descriptionScore),
    quantityScore: roundScore(quantityScore),
    priceScore: roundScore(priceScore),
    amountScore: roundScore(amountScore),
    quantityDeltaMilli,
    priceVariancePct:
      priceVariancePct === null
        ? null
        : Math.round(priceVariancePct * 10_000) / 10_000,
    amountDeltaCents,
  };
}

function bundleLineMatch(
  invoiceLineIndex: number,
  invoiceLine: NormalizedLineItem,
  poLines: MatchingPoLine[],
): InvoiceLineMatch {
  const description = poLines.map((line) => line.description).join(" ");
  const descriptionScore = descriptionSimilarity(
    invoiceLine.description,
    description,
  );
  const amountCents = poLines.reduce(
    (sum, line) => sum + line.amountCents,
    0,
  );
  const quantityMilli = poLines.reduce(
    (sum, line) => sum + line.quantityMilli,
    0,
  );
  const amountScore =
    invoiceLine.amountCents === null
      ? 0
      : ratioScore(invoiceLine.amountCents, amountCents);
  const quantityScore =
    invoiceLine.quantityMilli === null
      ? 0
      : ratioScore(invoiceLine.quantityMilli, quantityMilli);
  const weightedUnitPrice =
    quantityMilli > 0 ? Math.round((amountCents * 1000) / quantityMilli) : 0;
  const priceScore =
    invoiceLine.unitPriceCents === null
      ? 0
      : ratioScore(invoiceLine.unitPriceCents, weightedUnitPrice);
  const score =
    0.5 * descriptionScore + 0.4 * amountScore + 0.1 * quantityScore;

  return {
    invoiceLineIndex,
    poLineIds: poLines.map((line) => line.id),
    poLineNumbers: poLines.map((line) => line.lineNumber),
    score: roundScore(score),
    method: "bundled",
    descriptionScore: roundScore(descriptionScore),
    quantityScore: roundScore(quantityScore),
    priceScore: roundScore(priceScore),
    amountScore: roundScore(amountScore),
    quantityDeltaMilli:
      invoiceLine.quantityMilli === null
        ? null
        : invoiceLine.quantityMilli - quantityMilli,
    priceVariancePct: null,
    amountDeltaCents:
      invoiceLine.amountCents === null
        ? null
        : invoiceLine.amountCents - amountCents,
  };
}

export function matchInvoiceLines(
  invoiceLines: NormalizedLineItem[],
  poLines: MatchingPoLine[],
): LineMatchingResult {
  const matches: InvoiceLineMatch[] = invoiceLines.map(
    (line, invoiceLineIndex) => ({
      invoiceLineIndex,
      poLineIds: [],
      poLineNumbers: [],
      score: 0,
      method: "none",
      descriptionScore: 0,
      quantityScore: 0,
      priceScore: 0,
      amountScore: 0,
      quantityDeltaMilli: null,
      priceVariancePct: null,
      amountDeltaCents: null,
    }),
  );

  const usedPoLineIds = new Set<string>();
  const singleCandidates: ScoredSingle[] = [];

  for (const [invoiceLineIndex, invoiceLine] of invoiceLines.entries()) {
    for (const poLine of poLines) {
      const match = singleLineMatch(
        invoiceLineIndex,
        invoiceLine,
        poLine,
      );

      if (match.score >= LINE_MATCH_MIN_SCORE) {
        singleCandidates.push({ invoiceLineIndex, poLine, match });
      }
    }
  }

  singleCandidates.sort(
    (left, right) =>
      right.match.score - left.match.score ||
      left.invoiceLineIndex - right.invoiceLineIndex ||
      left.poLine.lineNumber - right.poLine.lineNumber,
  );

  for (const candidate of singleCandidates) {
    const current = matches[candidate.invoiceLineIndex];

    if (
      current?.method !== "none" ||
      usedPoLineIds.has(candidate.poLine.id)
    ) {
      continue;
    }

    matches[candidate.invoiceLineIndex] = candidate.match;
    usedPoLineIds.add(candidate.poLine.id);
  }

  const unmatchedInvoiceIndexes = invoiceLines
    .map((_, index) => index)
    .filter((index) => matches[index]?.method === "none");
  const availablePoLines = poLines.filter(
    (line) => !usedPoLineIds.has(line.id),
  );
  const bundleCandidates: ScoredBundle[] = [];

  for (const invoiceLineIndex of unmatchedInvoiceIndexes) {
    const invoiceLine = invoiceLines[invoiceLineIndex];

    if (!invoiceLine) {
      continue;
    }

    for (
      let size = 2;
      size <= Math.min(LINE_BUNDLE_MAX_LINES, availablePoLines.length);
      size += 1
    ) {
      for (const bundle of combinations(availablePoLines, size)) {
        const amountCents = bundle.reduce(
          (sum, line) => sum + line.amountCents,
          0,
        );
        const invoiceAmount = invoiceLine.amountCents;

        if (
          invoiceAmount === null ||
          Math.abs(invoiceAmount - amountCents) >
            BUNDLE_AMOUNT_TOLERANCE_CENTS
        ) {
          continue;
        }

        const match = bundleLineMatch(
          invoiceLineIndex,
          invoiceLine,
          bundle,
        );

        if (match.score >= LINE_MATCH_MIN_SCORE) {
          bundleCandidates.push({
            invoiceLineIndex,
            poLines: bundle,
            match,
          });
        }
      }
    }
  }

  bundleCandidates.sort(
    (left, right) =>
      right.match.score - left.match.score ||
      left.invoiceLineIndex - right.invoiceLineIndex ||
      left.poLines[0]!.lineNumber - right.poLines[0]!.lineNumber,
  );

  for (const candidate of bundleCandidates) {
    const current = matches[candidate.invoiceLineIndex];

    if (
      current?.method !== "none" ||
      candidate.poLines.some((line) => usedPoLineIds.has(line.id))
    ) {
      continue;
    }

    matches[candidate.invoiceLineIndex] = candidate.match;

    for (const line of candidate.poLines) {
      usedPoLineIds.add(line.id);
    }
  }

  const matchedCount = matches.filter(
    (match) => match.method !== "none",
  ).length;
  const lineScore =
    invoiceLines.length === 0
      ? 0
      : roundScore(
          matches.reduce((sum, match) => sum + match.score, 0) /
            invoiceLines.length,
        );

  return {
    matches,
    lineScore,
    matchedCount,
    unmatchedCount: invoiceLines.length - matchedCount,
  };
}
