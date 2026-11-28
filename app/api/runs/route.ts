import { assertApiKeyConfigured } from "@/lib/ai/gemini";
import { MAX_MULTIPART_BYTES } from "@/lib/pipeline/limits";
import {
  PipelineError,
  errorResponse,
  rulesUnavailableError,
} from "@/lib/pipeline/errors";
import { intakeFromFormData } from "@/lib/pipeline/intake";
import { runPipeline } from "@/lib/pipeline/orchestrator";
import { createRun } from "@/lib/pipeline/run-store";
import { loadActiveRules } from "@/lib/rules/repository";
import type { RuleSnapshot } from "@/lib/rules/types";

export const maxDuration = 120;

export async function POST(request: Request): Promise<Response> {
  const startedAt = Date.now();

  try {
    assertApiKeyConfigured();

    const contentLength = request.headers.get("content-length");

    if (contentLength !== null && Number(contentLength) > MAX_MULTIPART_BYTES) {
      throw new PipelineError(
        "FILE_TOO_LARGE",
        413,
        false,
        "PDF must be 4 MB or smaller.",
      );
    }

    let formData: FormData;

    try {
      formData = await request.formData();
    } catch (error) {
      throw new PipelineError(
        "INVALID_REQUEST",
        400,
        false,
        "The request could not be read as multipart form data.",
        { cause: error },
      );
    }

    const intake = await intakeFromFormData(formData);
    let rules: RuleSnapshot;

    try {
      rules = await loadActiveRules();
    } catch (error) {
      throw rulesUnavailableError(error);
    }

    const runId = await createRun(intake, startedAt, rules);

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        void runPipeline({
          controller,
          runId,
          intake,
          rules,
          startedAt,
        }).catch(() => {
          try {
            controller.close();
          } catch {
            // The stream may already be closed or disconnected.
          }
        });
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store, no-transform",
        "X-Accel-Buffering": "no",
        "X-Run-Id": runId,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return errorResponse(PipelineError.from(error), null);
  }
}
