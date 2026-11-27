import "server-only";

import { getDb } from "@/lib/db";
import { runEvents } from "@/lib/db/schema";

import {
  EventPersistenceError,
  RunEventSequence,
  createRunEvent,
  encodeRunEvent,
  toRunEventRow,
  type RunEventDraft,
  type RunEventEnvelope,
} from "./events";

async function insertEvents(
  events: RunEventEnvelope[],
): Promise<void> {
  if (events.length === 0) {
    return;
  }

  try {
    await getDb()
      .insert(runEvents)
      .values(events.map(toRunEventRow));
  } catch (error) {
    throw new EventPersistenceError(
      "The run audit event could not be saved.",
      { cause: error },
    );
  }
}

export async function appendRunEvent(
  event: RunEventEnvelope,
): Promise<void> {
  await insertEvents([event]);
}

export class RunEventWriter {
  private readonly sequence = new RunEventSequence();
  private writable = true;

  constructor(
    private readonly runId: string,
    private readonly controller: ReadableStreamDefaultController<Uint8Array>,
  ) {}

  reserve(drafts: RunEventDraft[]): RunEventEnvelope[] {
    const sequences = this.sequence.reserve(drafts.length);

    return drafts.map((draft, index) => {
      const sequence = sequences[index];

      if (sequence === undefined) {
        throw new Error("Event reserve returned an incomplete sequence.");
      }

      return createRunEvent(this.runId, sequence, draft);
    });
  }

  async emit(draft: RunEventDraft): Promise<RunEventEnvelope> {
    const [event] = this.reserve([draft]);

    if (!event) {
      throw new Error("Event reserve returned no event.");
    }

    await appendRunEvent(event);
    this.commit([event]);

    return event;
  }

  commit(events: RunEventEnvelope[], terminal = false): void {
    this.sequence.commit(events.length);

    for (const event of events) {
      this.enqueue(event);
    }

    if (terminal) {
      this.sequence.markTerminal();
      this.close();
    }
  }

  async emitTerminalError(draft: RunEventDraft): Promise<void> {
    if (this.sequence.isTerminal) {
      this.close();
      return;
    }

    const [event] = this.reserve([draft]);

    if (!event) {
      this.close();
      return;
    }

    try {
      await appendRunEvent(event);
    } catch {
      // The event store itself is unavailable. The terminal line is still
      // best-effort emitted so a connected client does not hang.
    }

    this.sequence.commit(1);
    this.enqueue(event);
    this.sequence.markTerminal();
    this.close();
  }

  close(): void {
    if (!this.writable) {
      return;
    }

    this.writable = false;

    try {
      this.controller.close();
    } catch {
      // The client may already have disconnected.
    }
  }

  private enqueue(event: RunEventEnvelope): void {
    if (!this.writable) {
      return;
    }

    try {
      this.controller.enqueue(encodeRunEvent(event));
    } catch {
      this.writable = false;
    }
  }
}
