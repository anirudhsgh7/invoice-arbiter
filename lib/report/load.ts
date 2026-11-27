import "server-only";

import { cache } from "react";

import { buildRunReport } from "./build";
import { loadRunReportSource } from "./repository";
import type { RunReport } from "./types";

export const getRunReport = cache(
  async (id: string): Promise<RunReport | null> => {
    const source = await loadRunReportSource(id);

    return source ? buildRunReport(source) : null;
  },
);

export const getRunAuditReport = cache(
  async (id: string): Promise<RunReport | null> => {
    const source = await loadRunReportSource(id, {
      includeRawText: true,
    });

    return source ? buildRunReport(source) : null;
  },
);
