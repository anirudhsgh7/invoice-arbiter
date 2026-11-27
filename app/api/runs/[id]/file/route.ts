import { eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { runs } from "@/lib/db/schema";

import {
  buildContentDisposition,
  isRunId,
} from "@/lib/report/http";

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
  request: Request,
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
    const [row] = await getDb()
      .select({
        fileData: runs.fileData,
        fileName: runs.fileName,
      })
      .from(runs)
      .where(eq(runs.id, id))
      .limit(1);

    if (!row) {
      return errorResponse(
        404,
        "RUN_NOT_FOUND",
        "The run does not exist.",
      );
    }

    const bytes = new Uint8Array(
      Buffer.from(row.fileData, "base64"),
    );

    if (bytes.byteLength === 0) {
      return errorResponse(
        500,
        "FILE_UNAVAILABLE",
        "The stored PDF could not be read.",
      );
    }

    const download =
      new URL(request.url).searchParams.get("download") === "1";

    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(bytes.byteLength),
        "Content-Disposition": buildContentDisposition(
          row.fileName,
          download ? "attachment" : "inline",
        ),
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return errorResponse(
      500,
      "FILE_UNAVAILABLE",
      "The stored PDF could not be loaded.",
    );
  }
}
