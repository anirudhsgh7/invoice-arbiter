import { describe, expect, it } from "vitest";

import { MAX_PDF_BYTES } from "../../lib/pipeline/limits";
import {
  PipelineError,
} from "../../lib/pipeline/errors";
import { intakeFromFormData } from "../../lib/pipeline/intake";

const PDF_HEADER = new Uint8Array([
  0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a,
]);

function file(
  bytes = PDF_HEADER,
  name = "invoice.pdf",
  type = "application/pdf",
): File {
  return new File([bytes], name, { type });
}

function formWithFile(fileValue: File): FormData {
  const form = new FormData();
  form.append("file", fileValue, fileValue.name);
  return form;
}

function expectPipelineError(
  action: () => Promise<unknown>,
  code: string,
): Promise<void> {
  return action().then(
    () => {
      throw new Error(`Expected ${code}, but the action succeeded.`);
    },
    (error: unknown) => {
      expect(error).toBeInstanceOf(PipelineError);
      expect((error as PipelineError).code).toBe(code);
    },
  );
}

describe("pipeline intake", () => {
  it("accepts a valid file", async () => {
    const result = await intakeFromFormData(
      formWithFile(file()),
    );

    expect(result.source).toBe("upload");
    expect(result.fileName).toBe("invoice.pdf");
    expect(result.mimeType).toBe("application/pdf");
    expect(result.sizeBytes).toBe(PDF_HEADER.byteLength);
    expect(result.sha256).toHaveLength(64);
    expect(result.sampleId).toBeNull();
  });

  it("accepts a valid sample", async () => {
    const form = new FormData();
    form.set("sampleId", "happy");

    const result = await intakeFromFormData(form);

    expect(result.source).toBe("sample");
    expect(result.sampleId).toBe("happy");
    expect(result.fileName).toBe("01-northwind-clean.pdf");
    expect(result.sizeBytes).toBeGreaterThan(0);
  });

  it("rejects an empty file", async () => {
    await expectPipelineError(
      () =>
        intakeFromFormData(
          formWithFile(file(new Uint8Array(0))),
        ),
      "FILE_EMPTY",
    );
  });

  it("rejects an oversized file", async () => {
    const bytes = new Uint8Array(MAX_PDF_BYTES + 1);
    bytes.set(PDF_HEADER);

    await expectPipelineError(
      () =>
        intakeFromFormData(
          formWithFile(file(bytes, "large.pdf")),
        ),
      "FILE_TOO_LARGE",
    );
  });

  it("rejects a non-PDF MIME type", async () => {
    await expectPipelineError(
      () =>
        intakeFromFormData(
          formWithFile(file(PDF_HEADER, "invoice.pdf", "text/plain")),
        ),
      "INVALID_FILE_TYPE",
    );
  });

  it("rejects non-PDF bytes with a PDF file name", async () => {
    await expectPipelineError(
      () =>
        intakeFromFormData(
          formWithFile(
            file(
              new TextEncoder().encode("not a pdf"),
              "invoice.pdf",
            ),
          ),
        ),
      "INVALID_FILE_TYPE",
    );
  });

  it("rejects both a file and a sample", async () => {
    const form = formWithFile(file());
    form.set("sampleId", "happy");

    await expectPipelineError(
      () => intakeFromFormData(form),
      "INVALID_REQUEST",
    );
  });

  it("rejects multiple files", async () => {
    const form = new FormData();
    form.append("file", file(), "one.pdf");
    form.append("file", file(), "two.pdf");

    await expectPipelineError(
      () => intakeFromFormData(form),
      "INVALID_REQUEST",
    );
  });

  it("rejects a missing file/sample", async () => {
    await expectPipelineError(
      () => intakeFromFormData(new FormData()),
      "INVALID_REQUEST",
    );
  });

  it("rejects an unknown sample", async () => {
    const form = new FormData();
    form.set("sampleId", "not-a-sample");

    await expectPipelineError(
      () => intakeFromFormData(form),
      "SAMPLE_NOT_FOUND",
    );
  });

  it("sanitizes path-like file names", async () => {
    const result = await intakeFromFormData(
      formWithFile(file(PDF_HEADER, "../../invoice.pdf")),
    );

    expect(result.fileName).toBe("invoice.pdf");
  });
});
