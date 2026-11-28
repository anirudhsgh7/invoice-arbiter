import { describe, expect, it } from "vitest";

import {
  createRunEvent,
  serializeRunEvent,
  stageStartedDraft,
  type RunEventEnvelope,
} from "../../lib/pipeline/events";
import {
  RunStreamError,
  parseHttpError,
  parseResultData,
  parseRunEventEnvelope,
  readRunStream,
} from "../../lib/run/stream";
import {
  RUN_ID,
  errorEvent,
  makeResultData,
  resultEvent,
  runCreatedEvent,
  stageStartedEvent,
} from "../fixtures/run";

function responseFromChunks(chunks: Uint8Array[]): Response {
  return new Response(
    new ReadableStream({
      start(controller) {
        for (const chunk of chunks) {
          controller.enqueue(chunk);
        }
        controller.close();
      },
    }),
    {
      headers: { "content-type": "application/x-ndjson" },
    },
  );
}

function responseFromText(text: string): Response {
  return responseFromChunks([new TextEncoder().encode(text)]);
}

async function collect(
  response: Response,
): Promise<RunEventEnvelope[]> {
  const events: RunEventEnvelope[] = [];

  await readRunStream(response, {
    onEvent: (event) => events.push(event),
  });

  return events;
}

describe("run event envelope", () => {
  it("accepts a valid envelope", () => {
    const event = runCreatedEvent();

    expect(parseRunEventEnvelope(event)).toEqual(event);
  });

  it("rejects an unsupported version", () => {
    expect(() =>
      parseRunEventEnvelope({ ...runCreatedEvent(), version: 2 }),
    ).toThrow(RunStreamError);
  });

  it("rejects unknown types, stages, and levels", () => {
    const event = runCreatedEvent();

    expect(() =>
      parseRunEventEnvelope({ ...event, type: "unknown" }),
    ).toThrow(RunStreamError);
    expect(() =>
      parseRunEventEnvelope({
        ...stageStartedEvent("read", 2),
        stage: "unknown",
      }),
    ).toThrow(RunStreamError);
    expect(() =>
      parseRunEventEnvelope({ ...event, level: "verbose" }),
    ).toThrow(RunStreamError);
  });

  it("rejects a stage event without a stage", () => {
    expect(() =>
      parseRunEventEnvelope({
        ...stageStartedEvent("read", 2),
        stage: null,
      }),
    ).toThrow(RunStreamError);
  });

  it("rejects completed stages without a duration", () => {
    const event = createRunEvent(
      RUN_ID,
      2,
      stageStartedDraft("read", "Started reading"),
    );

    expect(() =>
      parseRunEventEnvelope({
        ...event,
        type: "stage_completed",
        durationMs: null,
      }),
    ).toThrow(RunStreamError);
  });

  it("rejects result and error events with a stage", () => {
    expect(() =>
      parseRunEventEnvelope({
        ...resultEvent(2),
        stage: "record",
      }),
    ).toThrow(RunStreamError);
    expect(() =>
      parseRunEventEnvelope({
        ...errorEvent(2),
        stage: "record",
      }),
    ).toThrow(RunStreamError);
  });

  it("rejects missing terminal data and invalid timestamps", () => {
    expect(() =>
      parseRunEventEnvelope({ ...resultEvent(2), data: null }),
    ).toThrow(RunStreamError);
    expect(() =>
      parseRunEventEnvelope({ ...runCreatedEvent(), at: "not-a-date" }),
    ).toThrow(RunStreamError);
  });
});

describe("NDJSON stream decoder", () => {
  it("reads multiple lines from one chunk", async () => {
    const text =
      serializeRunEvent(runCreatedEvent(1)) +
      serializeRunEvent(stageStartedEvent("read", 2)) +
      serializeRunEvent(resultEvent(3));
    const events = await collect(responseFromText(text));

    expect(events.map((event) => event.seq)).toEqual([1, 2, 3]);
    expect(events.at(-1)?.type).toBe("result");
  });

  it("joins a line split across chunks", async () => {
    const text =
      serializeRunEvent(runCreatedEvent(1)) +
      serializeRunEvent(resultEvent(2));
    const bytes = new TextEncoder().encode(text);
    const cut = Math.floor(bytes.length / 2);
    const events = await collect(
      responseFromChunks([bytes.slice(0, cut), bytes.slice(cut)]),
    );

    expect(events).toHaveLength(2);
  });

  it("decodes a multibyte character split across chunks", async () => {
    const multibyte = createRunEvent(
      RUN_ID,
      2,
      stageStartedDraft("read", "café"),
    );
    const text =
      serializeRunEvent(runCreatedEvent(1)) +
      serializeRunEvent(multibyte) +
      serializeRunEvent(resultEvent(3));
    const bytes = new TextEncoder().encode(text);
    const cut = text.indexOf("é") + 1;
    const events = await collect(
      responseFromChunks([bytes.slice(0, cut), bytes.slice(cut)]),
    );

    expect(events[1]?.message).toBe("café");
  });

  it("ignores CRLF and blank lines", async () => {
    const text =
      serializeRunEvent(runCreatedEvent(1)).replace(/\n/g, "\r\n") +
      "\r\n" +
      serializeRunEvent(resultEvent(2)).replace(/\n/g, "\r\n");
    const events = await collect(responseFromText(text));

    expect(events).toHaveLength(2);
  });

  it("stops after the terminal event", async () => {
    const text =
      serializeRunEvent(runCreatedEvent(1)) +
      serializeRunEvent(resultEvent(2)) +
      serializeRunEvent(errorEvent(3));
    const events = await collect(responseFromText(text));

    expect(events.map((event) => event.type)).toEqual([
      "run_created",
      "result",
    ]);
  });

  it("rejects malformed JSON", async () => {
    await expect(
      collect(responseFromText("{not-json}\n")),
    ).rejects.toMatchObject({ code: "INVALID_JSON" });
  });

  it("rejects a stream that does not start with run_created", async () => {
    await expect(
      collect(
        responseFromText(
          serializeRunEvent(stageStartedEvent("read", 1)),
        ),
      ),
    ).rejects.toMatchObject({ code: "RUN_NOT_CREATED" });
  });

  it("rejects an out-of-order sequence", async () => {
    await expect(
      collect(
        responseFromText(
          serializeRunEvent(runCreatedEvent(1)) +
            serializeRunEvent(stageStartedEvent("read", 3)),
        ),
      ),
    ).rejects.toMatchObject({ code: "OUT_OF_ORDER" });
  });

  it("rejects a changed run identity", async () => {
    const other = createRunEvent(
      "other-run",
      2,
      stageStartedDraft("read", "Started reading"),
    );

    await expect(
      collect(
        responseFromText(
          serializeRunEvent(runCreatedEvent(1)) +
            serializeRunEvent(other),
        ),
      ),
    ).rejects.toMatchObject({ code: "RUN_ID_MISMATCH" });
  });

  it("rejects an incomplete stream", async () => {
    await expect(
      collect(responseFromText(serializeRunEvent(runCreatedEvent(1)))),
    ).rejects.toMatchObject({ code: "STREAM_INCOMPLETE" });
  });

  it("rejects an oversized line", async () => {
    await expect(
      collect(responseFromText(`${"x".repeat(262_145)}\n`)),
    ).rejects.toMatchObject({ code: "LINE_TOO_LARGE" });
  });
});

describe("HTTP and result errors", () => {
  it("parses the structured API error", async () => {
    const response = new Response(
      JSON.stringify({
        error: {
          code: "SAMPLE_NOT_FOUND",
          message: "The requested sample does not exist.",
          retryable: false,
          runId: null,
        },
      }),
      { status: 400 },
    );

    await expect(parseHttpError(response)).resolves.toEqual({
      code: "SAMPLE_NOT_FOUND",
      message: "The requested sample does not exist.",
      retryable: false,
      runId: null,
      terminal: false,
    });
  });

  it("falls back for a non-JSON HTTP error", async () => {
    const response = new Response("bad gateway", {
      status: 502,
      statusText: "Bad Gateway",
    });

    await expect(parseHttpError(response)).resolves.toEqual({
      code: "HTTP_502",
      message: "Bad Gateway",
      retryable: true,
      runId: null,
      terminal: false,
    });
  });

  it("validates result data", () => {
    expect(parseResultData(makeResultData())).toEqual(makeResultData());

    const base = makeResultData();
    const withEvidence = {
      ...base,
      reasons: [
        {
          ...base.reasons[0]!,
          evidence: "EXTRACTION_TIMEOUT",
        },
      ],
    };
    expect(parseResultData(withEvidence).reasons[0]?.evidence).toBe(
      "EXTRACTION_TIMEOUT",
    );

    const malformedEvidence = {
      ...base,
      reasons: [
        {
          ...base.reasons[0]!,
          evidence: 42,
        },
      ],
    };
    expect(
      parseResultData(malformedEvidence).reasons[0],
    ).not.toHaveProperty("evidence");

    expect(() =>
      parseResultData({ ...makeResultData(), decision: "maybe" }),
    ).toThrow(RunStreamError);
    expect(() =>
      parseResultData({ ...makeResultData(), confidence: 2 }),
    ).toThrow(RunStreamError);
  });
});
