import { toAuditExport } from "@/lib/report/audit";
import {
  buildContentDisposition,
  isRunId,
  shortRunId,
} from "@/lib/report/http";
import { getRunAuditReport } from "@/lib/report/load";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function errorResponse(
  status: number,
  code: string,
  message: string,
): Response {
  return Response.json(
    {
      error: {
        code,
        message,
        retryable: false,
        runId: null,
      },
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export async function GET(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  const { id } = await context.params;

  if (!isRunId(id)) {
    return errorResponse(
      404,
      "RUN_NOT_FOUND",
      "The run does not exist.",
    );
  }

  try {
    const report = await getRunAuditReport(id);

    if (!report) {
      return errorResponse(
        404,
        "RUN_NOT_FOUND",
        "The run does not exist.",
      );
    }

    const payload = toAuditExport(report, new Date().toISOString());

    return new Response(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": buildContentDisposition(
          `invoice-arbiter-${shortRunId(id)}.json`,
          "attachment",
        ),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return errorResponse(
      500,
      "REPORT_UNAVAILABLE",
      "The run audit could not be loaded.",
    );
  }
}
