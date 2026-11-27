export function clamp01(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.min(1, Math.max(0, value));
}

export function roundScore(value: number): number {
  return Math.round(clamp01(value) * 1000) / 1000;
}

export function normalizeText(value: string | null): string {
  if (value === null) {
    return "";
  }

  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(value: string | null): string[] {
  const normalized = normalizeText(value);
  return normalized.length > 0 ? normalized.split(" ") : [];
}

function bigramCounts(value: string): Map<string, number> {
  const normalized = value.replace(/\s+/g, " ");
  const counts = new Map<string, number>();

  if (normalized.length <= 1) {
    if (normalized.length === 1) {
      counts.set(normalized, 1);
    }

    return counts;
  }

  for (let index = 0; index < normalized.length - 1; index += 1) {
    const bigram = normalized.slice(index, index + 2);
    counts.set(bigram, (counts.get(bigram) ?? 0) + 1);
  }

  return counts;
}

export function bigramDice(a: string | null, b: string | null): number {
  const left = bigramCounts(normalizeText(a));
  const right = bigramCounts(normalizeText(b));

  if (left.size === 0 && right.size === 0) {
    return 1;
  }

  if (left.size === 0 || right.size === 0) {
    return 0;
  }

  let intersection = 0;

  for (const [bigram, count] of left) {
    intersection += Math.min(count, right.get(bigram) ?? 0);
  }

  const leftTotal = [...left.values()].reduce((sum, count) => sum + count, 0);
  const rightTotal = [...right.values()].reduce(
    (sum, count) => sum + count,
    0,
  );

  return clamp01((2 * intersection) / (leftTotal + rightTotal));
}

export function tokenOverlap(a: string | null, b: string | null): number {
  const left = new Set(tokenize(a));
  const right = new Set(tokenize(b));

  if (left.size === 0 || right.size === 0) {
    return 0;
  }

  let common = 0;

  for (const token of left) {
    if (right.has(token)) {
      common += 1;
    }
  }

  return clamp01(common / Math.min(left.size, right.size));
}

export function tokenJaccard(a: string | null, b: string | null): number {
  const left = new Set(tokenize(a));
  const right = new Set(tokenize(b));

  if (left.size === 0 && right.size === 0) {
    return 1;
  }

  if (left.size === 0 || right.size === 0) {
    return 0;
  }

  let common = 0;

  for (const token of left) {
    if (right.has(token)) {
      common += 1;
    }
  }

  const union = left.size + right.size - common;
  return union === 0 ? 1 : clamp01(common / union);
}

export function textSimilarity(a: string | null, b: string | null): number {
  const normalizedA = normalizeText(a);
  const normalizedB = normalizeText(b);

  if (normalizedA.length === 0 || normalizedB.length === 0) {
    return 0;
  }

  if (normalizedA === normalizedB) {
    return 1;
  }

  return roundScore(
    Math.max(bigramDice(normalizedA, normalizedB), 0.95 * tokenOverlap(normalizedA, normalizedB)),
  );
}

export function descriptionSimilarity(
  a: string | null,
  b: string | null,
): number {
  const normalizedA = normalizeText(a);
  const normalizedB = normalizeText(b);

  if (normalizedA.length === 0 || normalizedB.length === 0) {
    return 0;
  }

  if (normalizedA === normalizedB) {
    return 1;
  }

  return roundScore(
    0.6 * tokenOverlap(normalizedA, normalizedB) +
      0.4 * bigramDice(normalizedA, normalizedB),
  );
}

export function ratioScore(a: number, b: number): number {
  if (a === 0 && b === 0) {
    return 1;
  }

  const denominator = Math.max(Math.abs(a), Math.abs(b), 1);
  return roundScore(1 - Math.abs(a - b) / denominator);
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = Date.parse(`${fromIso}T00:00:00.000Z`);
  const to = Date.parse(`${toIso}T00:00:00.000Z`);

  if (!Number.isFinite(from) || !Number.isFinite(to)) {
    return 0;
  }

  return Math.round((to - from) / 86_400_000);
}
