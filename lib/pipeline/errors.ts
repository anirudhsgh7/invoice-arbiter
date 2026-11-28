export type PipelineErrorCode =
  | "INVALID_REQUEST"
  | "SAMPLE_NOT_FOUND"
  | "SAMPLE_FILE_MISSING"
  | "FILE_EMPTY"
  | "INVALID_FILE_TYPE"
  | "FILE_TOO_LARGE"
  | "PDF_PARSE_ERROR"
  | "PDF_TOO_MANY_PAGES"
  | "PDF_NO_CONTENT"
  | "MISSING_API_KEY"
  | "EXTRACTION_TIMEOUT"
  | "EXTRACTION_RATE_LIMITED"
  | "EXTRACTION_AUTH_ERROR"
  | "EXTRACTION_PROVIDER_ERROR"
  | "EXTRACTION_SCHEMA_ERROR"
  | "EXTRACTION_CONTENT_FILTERED"
  | "EXTRACTION_EMPTY"
  | "DATABASE_ERROR"
  | "RULES_UNAVAILABLE"
  | "INTERNAL_ERROR";

type PipelineErrorOptions = {
  cause?: unknown;
};

export class PipelineError extends Error {
  readonly code: PipelineErrorCode;
  readonly httpStatus: number;
  readonly retryable: boolean;

  constructor(
    code: PipelineErrorCode,
    httpStatus: number,
    retryable: boolean,
    message: string,
    options?: PipelineErrorOptions,
  ) {
    super(message, options);
    this.name = "PipelineError";
    this.code = code;
    this.httpStatus = httpStatus;
    this.retryable = retryable;
  }

  static from(error: unknown): PipelineError {
    if (error instanceof PipelineError) {
      return error;
    }

    return new PipelineError(
      "INTERNAL_ERROR",
      500,
      false,
      "An unexpected error occurred while processing the invoice.",
      { cause: error },
    );
  }
}

export function toFailureReason(error: PipelineError): string {
  return `${error.code}: ${error.message}`.slice(0, 1000);
}

export function errorResponse(
  error: PipelineError,
  runId: string | null,
): Response {
  return Response.json(
    {
      error: {
        code: error.code,
        message: error.message,
        retryable: error.retryable,
        runId,
      },
    },
    {
      status: error.httpStatus,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

export function databaseError(error: unknown): PipelineError {
  return new PipelineError(
    "DATABASE_ERROR",
    500,
    false,
    "The run could not be saved.",
    { cause: error },
  );
}

export function rulesUnavailableError(error: unknown): PipelineError {
  return new PipelineError(
    "RULES_UNAVAILABLE",
    500,
    false,
    "The active rules are unavailable. Contact an administrator.",
    { cause: error },
  );
}
