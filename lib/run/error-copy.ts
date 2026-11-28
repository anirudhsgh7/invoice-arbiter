export type RunErrorCopy = {
  title: string;
  guidance: string;
  nextAction: string;
  retryable: boolean;
  retryLabel: string;
};

type ErrorFallback = {
  message: string;
  retryable: boolean;
};

const GENERIC_NEXT_ACTION =
  "Retry the run or review the processing error.";

function copy(
  title: string,
  guidance: string,
  nextAction: string,
  retryable: boolean,
): RunErrorCopy {
  return {
    title,
    guidance,
    nextAction,
    retryable,
    retryLabel: "Try again",
  };
}

export function describeRunError(
  code: string | null,
  fallback: ErrorFallback,
): RunErrorCopy {
  switch (code) {
    case "EXTRACTION_TIMEOUT":
      return copy(
        "Extraction timed out",
        "The model did not respond in time. Try again; if it repeats, use a smaller or clearer PDF.",
        "Wait a moment, then run the invoice again.",
        true,
      );
    case "EXTRACTION_RATE_LIMITED":
      return copy(
        "Extraction is temporarily rate limited",
        "Wait a moment, then run the invoice again. No payment action was taken.",
        "Wait a moment, then run the invoice again.",
        true,
      );
    case "EXTRACTION_PROVIDER_ERROR":
      return copy(
        "Extraction provider unavailable",
        "The provider returned an error. Try again shortly. No payment action was taken.",
        "Try the invoice again shortly.",
        fallback.retryable,
      );
    case "EXTRACTION_SCHEMA_ERROR":
      return copy(
        "Extraction response was not usable",
        "The model response did not match the invoice schema. Try again.",
        "Try the invoice again.",
        true,
      );
    case "EXTRACTION_AUTH_ERROR":
    case "MISSING_API_KEY":
      return copy(
        "Extraction is not configured",
        "Check the Gemini API configuration before retrying.",
        "Check the extraction provider configuration before retrying.",
        false,
      );
    case "EXTRACTION_EMPTY":
      return copy(
        "No invoice data was extracted",
        "Use a clearer invoice PDF or a supported invoice source.",
        "Try a clearer invoice PDF.",
        false,
      );
    case "EXTRACTION_CONTENT_FILTERED":
      return copy(
        "Document content was blocked",
        "The provider blocked this document. Use a different document.",
        "Use a different document.",
        false,
      );
    case "PDF_PARSE_ERROR":
      return copy(
        "This PDF cannot be processed",
        "Use a valid, unprotected PDF. The invoice was not approved.",
        "Choose a valid, unprotected single-invoice PDF.",
        false,
      );
    case "PDF_NO_CONTENT":
      return copy(
        "This PDF has no readable content",
        "Use a PDF with visible text or a clear scan.",
        "Choose a PDF with visible content.",
        false,
      );
    case "PDF_TOO_MANY_PAGES":
      return copy(
        "This PDF is too long",
        "Use a single invoice of 10 pages or fewer.",
        "Choose a single invoice of 10 pages or fewer.",
        false,
      );
    case "FILE_EMPTY":
    case "FILE_TOO_LARGE":
    case "INVALID_FILE_TYPE":
      return copy(
        "This file cannot be uploaded",
        "Choose a PDF up to 4 MB.",
        "Choose a PDF up to 4 MB.",
        false,
      );
    case "NETWORK_ERROR":
    case "STREAM_TIMEOUT":
    case "EMPTY_STREAM":
    case "INVALID_JSON":
    case "INVALID_EVENT":
    case "INVALID_RESULT":
    case "INVALID_CONTENT_TYPE":
    case "LINE_TOO_LARGE":
    case "STREAM_PROTOCOL_ERROR":
      return copy(
        "Connection interrupted",
        "The run could not be completed over the network. Retry the run; no decision is assumed.",
        "Retry the run when the connection is available.",
        true,
      );
    case "DATABASE_ERROR":
      return copy(
        "The run could not be saved",
        "Retry when the database is available.",
        "Retry when the database is available.",
        false,
      );
    case "RULES_UNAVAILABLE":
      return copy(
        "Rules are unavailable",
        "Contact an administrator to restore the active rules.",
        "Contact an administrator to restore the active rules.",
        false,
      );
    default:
      return {
        title: "Run interrupted",
        guidance:
          fallback.retryable
            ? "Use the message above and try again."
            : "Use the message above, then start over.",
        nextAction: GENERIC_NEXT_ACTION,
        retryable: fallback.retryable,
        retryLabel: "Try again",
      };
  }
}
