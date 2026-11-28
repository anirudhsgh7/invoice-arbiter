import { MATCHING_OPTIONS, VENDOR_CANDIDATE_LIMIT } from "./defaults";
import { normalizeVendorName } from "../validation/normalize";
import { roundScore, textSimilarity } from "./similarity";
import type {
  MatchingOptions,
  MatchingVendor,
  VendorCandidate,
  VendorMatch,
} from "./types";

function scoreVendor(
  input: string,
  vendor: MatchingVendor,
): VendorCandidate | null {
  const normalizedName = normalizeVendorName(vendor.name) ??
    normalizeVendorName(vendor.normalizedName);

  if (normalizedName === null) {
    return null;
  }

  const aliases = Array.from(
    new Set(
      vendor.aliases
        .map((alias) => normalizeVendorName(alias))
        .filter((alias): alias is string => alias !== null),
    ),
  );

  if (input === normalizedName) {
    return {
      vendorId: vendor.id,
      name: vendor.name,
      normalizedName,
      status: vendor.status,
      score: 1,
      method: "exact_name",
    };
  }

  if (aliases.includes(input)) {
    return {
      vendorId: vendor.id,
      name: vendor.name,
      normalizedName,
      status: vendor.status,
      score: 1,
      method: "exact_alias",
    };
  }

  const score = Math.max(
    textSimilarity(input, normalizedName),
    ...aliases.map((alias) => textSimilarity(input, alias)),
  );

  if (score <= 0) {
    return null;
  }

  return {
    vendorId: vendor.id,
    name: vendor.name,
    normalizedName,
    status: vendor.status,
    score: roundScore(score),
    method: "fuzzy",
  };
}

export function matchVendor(
  normalizedVendorName: string | null,
  vendors: MatchingVendor[],
  options: MatchingOptions = MATCHING_OPTIONS,
): VendorMatch {
  if (normalizedVendorName === null || normalizedVendorName.length === 0) {
    return {
      matched: false,
      ambiguous: false,
      vendorId: null,
      name: null,
      normalizedName: null,
      status: null,
      score: 0,
      method: "none",
      candidates: [],
    };
  }

  const candidates = vendors
    .map((vendor) => scoreVendor(normalizedVendorName, vendor))
    .filter((vendor): vendor is VendorCandidate => vendor !== null)
    .sort(
      (left, right) =>
        right.score - left.score || left.name.localeCompare(right.name),
    )
    .slice(0, VENDOR_CANDIDATE_LIMIT);

  const top = candidates[0];
  const runnerUp = candidates[1];
  const margin = top ? top.score - (runnerUp?.score ?? 0) : 0;

  if (top && top.score >= options.vendorMatchMinScore) {
    if (margin < options.vendorAmbiguityMargin) {
      return {
        matched: false,
        ambiguous: true,
        vendorId: null,
        name: null,
        normalizedName: null,
        status: null,
        score: top.score,
        method: top.method,
        candidates,
      };
    }

    return {
      matched: true,
      ambiguous: false,
      vendorId: top.vendorId,
      name: top.name,
      normalizedName: top.normalizedName,
      status: top.status,
      score: top.score,
      method: top.method,
      candidates,
    };
  }

  return {
    matched: false,
    ambiguous: false,
    vendorId: null,
    name: null,
    normalizedName: null,
    status: null,
    score: top?.score ?? 0,
    method: top?.method ?? "none",
    candidates,
  };
}
