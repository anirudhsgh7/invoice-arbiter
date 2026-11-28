import { DUPLICATE_WINDOW_DAYS } from "./codes";
import type {
  DuplicateCheck,
  DuplicateCheckInput,
  PreviousRun,
} from "./types";

const MS_PER_DAY = 86_400_000;

function sortRuns(runs: PreviousRun[]): PreviousRun[] {
  return [...runs].sort(
    (left, right) =>
      left.createdAt.localeCompare(right.createdAt) ||
      left.id.localeCompare(right.id),
  );
}

function isWithinWindow(
  run: PreviousRun,
  todayMs: number,
  windowDays: number,
): boolean {
  const createdMs = Date.parse(run.createdAt);

  return (
    Number.isFinite(createdMs) &&
    createdMs >= todayMs - windowDays * MS_PER_DAY
  );
}

function resolveOriginal(
  run: PreviousRun,
  allRuns: PreviousRun[],
): PreviousRun {
  let current = run;
  const seen = new Set<string>();

  while (current.duplicateOfRunId !== null && !seen.has(current.id)) {
    seen.add(current.id);
    const parent = allRuns.find(
      (candidate) => candidate.id === current.duplicateOfRunId,
    );

    if (!parent) {
      break;
    }

    current = parent;
  }

  return current;
}

function emptyDuplicate(): DuplicateCheck {
  return {
    found: false,
    type: null,
    originalRunId: null,
    originalInvoiceNumber: null,
    originalFileName: null,
    evidence: null,
  };
}

function duplicateFromRun(
  type: "file_hash" | "invoice_number",
  run: PreviousRun,
): DuplicateCheck {
  return {
    found: true,
    type,
    originalRunId: run.id,
    originalInvoiceNumber: run.invoiceNumber,
    originalFileName: run.fileName,
    evidence:
      type === "file_hash"
        ? `File hash matched run ${run.id} (${run.fileName}).`
        : `Invoice ${run.invoiceNumber ?? run.normalizedInvoiceNumber} matched run ${run.id} (${run.fileName}).`,
  };
}

export function findDuplicate(
  input: DuplicateCheckInput,
  previousRuns: PreviousRun[],
  duplicateWindowDays = DUPLICATE_WINDOW_DAYS,
): DuplicateCheck {
  const todayMs = Date.parse(`${input.today}T00:00:00.000Z`);
  const referenceMs = Number.isFinite(todayMs) ? todayMs : Date.now();
  const eligible = previousRuns.filter(
    (run) =>
      run.status === "completed" &&
      run.id !== (input.excludeRunId ?? null),
  );
  const candidates = sortRuns(
    eligible.filter((run) =>
      isWithinWindow(run, referenceMs, duplicateWindowDays),
    ),
  );

  const fileHashMatch = candidates.find(
    (run) => run.fileHash === input.fileHash,
  );

  if (fileHashMatch) {
    return duplicateFromRun(
      "file_hash",
      resolveOriginal(fileHashMatch, eligible),
    );
  }

  if (
    input.vendorId !== null &&
    input.normalizedInvoiceNumber !== null
  ) {
    const invoiceMatch = candidates.find(
      (run) =>
        run.vendorId === input.vendorId &&
        run.normalizedInvoiceNumber === input.normalizedInvoiceNumber &&
        run.decision !== "rejected" &&
        run.duplicateOfRunId === null,
    );

    if (invoiceMatch) {
      return duplicateFromRun("invoice_number", invoiceMatch);
    }
  }

  return emptyDuplicate();
}
