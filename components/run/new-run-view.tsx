"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FileUp } from "lucide-react";

import { RunPanel } from "./run-panel";
import { SampleInbox } from "./sample-inbox";
import { UploadDropzone } from "./upload-dropzone";
import {
  applyRunEvent,
  createInitialRunState,
} from "@/lib/run/state";
import {
  RunStreamError,
  parseHttpError,
  readRunStream,
} from "@/lib/run/stream";
import type {
  RunClientError,
  RunSubmission,
  RunViewState,
  SampleInboxItem,
} from "@/lib/run/types";
import {
  validatePdfFile,
  validatePdfSignature,
} from "@/lib/run/upload";

type NewRunViewProps = {
  samples: SampleInboxItem[];
};

const REQUEST_TIMEOUT_MS = 130_000;

export function NewRunView({ samples }: NewRunViewProps) {
  const [state, setState] = useState<RunViewState>(createInitialRunState);
  const stateRef = useRef<RunViewState>(state);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(
    null,
  );
  const [sourceLabel, setSourceLabel] = useState<string | null>(null);

  const busyRef = useRef(false);
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const timedOutRef = useRef(false);
  const lastSubmissionRef = useRef<RunSubmission | null>(null);
  const sourceHeadingRef = useRef<HTMLHeadingElement>(null);
  const livePanelRef = useRef<HTMLDivElement>(null);
  const decisionHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorHeadingRef = useRef<HTMLHeadingElement>(null);

  const commitState = useCallback((next: RunViewState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const isBusy =
    state.phase === "submitting" || state.phase === "running";

  useEffect(() => {
    if (state.phase === "complete") {
      decisionHeadingRef.current?.focus();
    } else if (state.phase === "error") {
      errorHeadingRef.current?.focus();
    }
  }, [state.phase]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();

      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  function scrollToLivePanel() {
    if (
      typeof window === "undefined" ||
      !window.matchMedia("(max-width: 1023px)").matches
    ) {
      return;
    }

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    livePanelRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  async function startRun(submission: RunSubmission) {
    if (busyRef.current) {
      return;
    }

    busyRef.current = true;
    requestIdRef.current += 1;
    const requestId = requestIdRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    timedOutRef.current = false;
    lastSubmissionRef.current = submission;
    setUploadError(null);
    setSourceLabel(submission.label);

    if (submission.kind === "file") {
      setSelectedFile(submission.file);
      setSelectedSampleId(null);
    } else {
      setSelectedFile(null);
      setSelectedSampleId(submission.sampleId);
    }

    const initial = createInitialRunState();
    initial.phase = "submitting";
    initial.announcement = "Connecting to the pipeline.";
    commitState(initial);
    scrollToLivePanel();

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = window.setTimeout(() => {
      if (requestId === requestIdRef.current) {
        timedOutRef.current = true;
        controller.abort();
      }
    }, REQUEST_TIMEOUT_MS);

    try {
      const formData = new FormData();

      if (submission.kind === "sample") {
        formData.append("sampleId", submission.sampleId);
      } else {
        formData.append("file", submission.file, submission.file.name);
      }

      const response = await fetch("/api/runs", {
        method: "POST",
        body: formData,
        headers: { Accept: "application/x-ndjson" },
        signal: controller.signal,
      });

      if (requestId !== requestIdRef.current) {
        return;
      }

      if (!response.ok) {
        const error = await parseHttpError(response);

        if (requestId !== requestIdRef.current) {
          return;
        }

        commitState({
          ...stateRef.current,
          phase: "error",
          error,
          announcement: `Run failed: ${error.code}.`,
        });
        return;
      }

      const contentType = (
        response.headers.get("content-type") ?? ""
      ).toLowerCase();

      if (!contentType.startsWith("application/x-ndjson")) {
        throw new RunStreamError(
          "INVALID_CONTENT_TYPE",
          "The server returned an unexpected response.",
        );
      }

      const expectedRunId =
        response.headers.get("x-run-id")?.trim() || null;
      commitState({
        ...stateRef.current,
        phase: "running",
        runId: expectedRunId,
        announcement: "Run accepted.",
      });

      await readRunStream(response, {
        expectedRunId,
        signal: controller.signal,
        onEvent: (event) => {
          if (requestId !== requestIdRef.current) {
            return;
          }

          try {
            commitState(applyRunEvent(stateRef.current, event));
          } catch (error) {
            const streamError =
              error instanceof RunStreamError
                ? error
                : new RunStreamError(
                    "STREAM_PROTOCOL_ERROR",
                    "The stream contained an invalid event.",
                  );
            const clientError: RunClientError = {
              code: streamError.code,
              message: streamError.message,
              retryable: true,
              runId: stateRef.current.runId,
              terminal: false,
            };

            commitState({
              ...stateRef.current,
              phase: "error",
              error: clientError,
              announcement: `Run failed: ${clientError.code}.`,
            });
            controller.abort();
            throw streamError;
          }
        },
      });
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      if (stateRef.current.phase === "error") {
        return;
      }

      if (error instanceof DOMException && error.name === "AbortError") {
        if (!timedOutRef.current) {
          return;
        }

        const clientError: RunClientError = {
          code: "STREAM_TIMEOUT",
          message: "The run took too long and was disconnected.",
          retryable: true,
          runId: stateRef.current.runId,
          terminal: false,
        };

        commitState({
          ...stateRef.current,
          phase: "error",
          error: clientError,
          announcement: `Run failed: ${clientError.code}.`,
        });
        return;
      }

      if (error instanceof RunStreamError) {
        const clientError: RunClientError = {
          code: error.code,
          message: error.message,
          retryable: true,
          runId: stateRef.current.runId,
          terminal: false,
        };

        commitState({
          ...stateRef.current,
          phase: "error",
          error: clientError,
          announcement: `Run failed: ${clientError.code}.`,
        });
        return;
      }

      const clientError: RunClientError = {
        code: "NETWORK_ERROR",
        message:
          "The pipeline could not be reached. Check the server and try again.",
        retryable: true,
        runId: stateRef.current.runId,
        terminal: false,
      };

      commitState({
        ...stateRef.current,
        phase: "error",
        error: clientError,
        announcement: `Run failed: ${clientError.code}.`,
      });
    } finally {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }

      if (requestId === requestIdRef.current) {
        busyRef.current = false;
        abortRef.current = null;
      }
    }
  }

  async function handleFiles(files: File[]) {
    if (busyRef.current) {
      return;
    }

    if (files.length !== 1) {
      setUploadError("Choose one PDF at a time.");
      return;
    }

    const file = files[0];

    if (!file) {
      return;
    }

    const validation = validatePdfFile(file);

    if (!validation.ok) {
      setUploadError(validation.message);
      return;
    }

    const signature = await validatePdfSignature(file);

    if (!signature.ok) {
      setUploadError(signature.message);
      return;
    }

    if (busyRef.current) {
      return;
    }

    setUploadError(null);
    void startRun({
      kind: "file",
      file,
      label: file.name,
    });
  }

  function handleSample(sample: SampleInboxItem) {
    if (busyRef.current) {
      return;
    }

    setUploadError(null);
    void startRun({
      kind: "sample",
      sampleId: sample.id,
      label: sample.title,
    });
  }

  function retry() {
    const submission = lastSubmissionRef.current;

    if (submission) {
      void startRun(submission);
    }
  }

  function reset() {
    requestIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    busyRef.current = false;
    timedOutRef.current = false;
    lastSubmissionRef.current = null;
    setUploadError(null);
    setSelectedFile(null);
    setSelectedSampleId(null);
    setSourceLabel(null);
    commitState(createInitialRunState());
    sourceHeadingRef.current?.focus();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
      <div className="min-w-0 space-y-4">
        <section
          aria-labelledby="upload-heading"
          className="rounded-[10px] border border-border bg-card p-5 shadow-card"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <h2
                id="upload-heading"
                ref={sourceHeadingRef}
                tabIndex={-1}
                className="text-h3 font-semibold text-foreground outline-none"
              >
                Upload an invoice
              </h2>
              <p className="text-small text-muted-foreground">
                Drop a real vendor PDF, or choose a prepared sample below.
              </p>
            </div>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <FileUp className="size-4" aria-hidden="true" />
            </span>
          </div>

          <UploadDropzone
            disabled={isBusy}
            error={uploadError}
            selectedFile={selectedFile}
            onFiles={handleFiles}
          />
        </section>

        <SampleInbox
          samples={samples}
          disabled={isBusy}
          selectedSampleId={selectedSampleId}
          onSelect={handleSample}
        />
      </div>

      <div ref={livePanelRef} className="min-w-0">
        <RunPanel
          state={state}
          sourceLabel={sourceLabel}
          decisionHeadingRef={decisionHeadingRef}
          errorHeadingRef={errorHeadingRef}
          onRetry={retry}
          onReset={reset}
        />
      </div>
    </div>
  );
}
