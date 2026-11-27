import type {
  PipelineStage,
  RunEventEnvelope,
} from "../pipeline/events";
import {
  decisionLabel,
  stageLabel,
} from "./format";
import {
  RunStreamError,
  errorFromEvent,
  parseResultData,
} from "./stream";
import {
  PIPELINE_STAGES,
  type RunViewState,
  type StageState,
} from "./types";

const MAX_EVENTS = 200;

export function createInitialStages(): Record<
  PipelineStage,
  StageState
> {
  const stages = {} as Record<PipelineStage, StageState>;

  for (const stage of PIPELINE_STAGES) {
    stages[stage] = {
      status: "pending",
      durationMs: null,
      data: null,
      startedAt: null,
    };
  }

  return stages;
}

export function createInitialRunState(): RunViewState {
  return {
    phase: "idle",
    runId: null,
    stages: createInitialStages(),
    events: [],
    decision: null,
    error: null,
    lastSeq: 0,
    announcement: "",
  };
}

function isTerminal(state: RunViewState): boolean {
  return state.phase === "complete" || state.phase === "error";
}

function markSkipped(
  stages: Record<PipelineStage, StageState>,
): Record<PipelineStage, StageState> {
  const next = { ...stages };

  for (const stage of PIPELINE_STAGES) {
    const current = next[stage];

    if (
      current.status === "pending" ||
      current.status === "active"
    ) {
      next[stage] = {
        ...current,
        status: "skipped",
      };
    }
  }

  return next;
}

function appendEvent(
  events: RunEventEnvelope[],
  event: RunEventEnvelope,
): RunEventEnvelope[] {
  return [...events, event].slice(-MAX_EVENTS);
}

function stageForEvent(
  event: RunEventEnvelope,
): PipelineStage {
  if (event.stage === null) {
    throw new RunStreamError(
      "INVALID_EVENT",
      "A stage event had no stage.",
    );
  }

  return event.stage;
}

export function applyRunEvent(
  state: RunViewState,
  event: RunEventEnvelope,
): RunViewState {
  if (isTerminal(state)) {
    return state;
  }

  if (
    state.lastSeq === 0 &&
    event.type !== "run_created"
  ) {
    throw new RunStreamError(
      "RUN_NOT_CREATED",
      "The run event arrived before the run was created.",
    );
  }

  if (state.runId !== null && state.runId !== event.runId) {
    throw new RunStreamError(
      "RUN_ID_MISMATCH",
      "The run changed identity mid-stream.",
    );
  }

  if (event.seq !== state.lastSeq + 1) {
    throw new RunStreamError(
      "OUT_OF_ORDER",
      "The run events arrived out of order.",
    );
  }

  const base: RunViewState = {
    ...state,
    runId: event.runId,
    lastSeq: event.seq,
    events: appendEvent(state.events, event),
  };

  switch (event.type) {
    case "run_created":
      return {
        ...base,
        phase: "running",
        announcement: "Run started.",
      };

    case "stage_started": {
      const stage = stageForEvent(event);
      const current = state.stages[stage];
      const stages =
        current.status === "complete" ||
        current.status === "failed" ||
        current.status === "skipped"
          ? state.stages
          : {
              ...state.stages,
              [stage]: {
                ...current,
                status: "active" as const,
                durationMs: null,
                data: event.data,
                startedAt: event.at,
              },
            };

      return {
        ...base,
        phase: "running",
        stages,
        announcement: `${stageLabel(stage)} started.`,
      };
    }

    case "stage_completed": {
      const stage = stageForEvent(event);
      const current = state.stages[stage];

      return {
        ...base,
        phase: "running",
        stages: {
          ...state.stages,
          [stage]: {
            ...current,
            status: "complete",
            durationMs: event.durationMs,
            data: event.data,
          },
        },
        announcement: `${stageLabel(stage)} complete.`,
      };
    }

    case "stage_failed": {
      const stage = stageForEvent(event);
      const current = state.stages[stage];

      return {
        ...base,
        phase: "running",
        stages: {
          ...state.stages,
          [stage]: {
            ...current,
            status: "failed",
            durationMs: event.durationMs,
            data: event.data,
          },
        },
        announcement: `${stageLabel(stage)} failed.`,
      };
    }

    case "log":
      return base;

    case "result": {
      const decision = parseResultData(event.data);

      return {
        ...base,
        phase: "complete",
        stages: markSkipped(state.stages),
        decision,
        error: null,
        announcement: `Run complete: ${decisionLabel(decision.decision)}.`,
      };
    }

    case "error": {
      const error = errorFromEvent(event);

      return {
        ...base,
        phase: "error",
        stages: markSkipped(state.stages),
        decision: null,
        error,
        announcement: `Run failed: ${error.code}.`,
      };
    }
  }
}
