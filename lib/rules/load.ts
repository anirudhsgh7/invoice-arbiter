import "server-only";

import { cache } from "react";

import { loadActiveRules } from "./repository";
import type { RuleSnapshot } from "./types";

export const getActiveRules = cache(
  async (): Promise<RuleSnapshot> => loadActiveRules(),
);
