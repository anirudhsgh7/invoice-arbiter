"use client";

import { useRef, useState } from "react";
import { FileText, FileUp } from "lucide-react";

import { formatFileSize } from "@/lib/run/format";
import { cn } from "@/lib/utils";

type UploadDropzoneProps = {
  disabled: boolean;
  error: string | null;
  selectedFile: File | null;
  onFiles: (files: File[]) => void;
};

export function UploadDropzone({
  disabled,
  error,
  selectedFile,
  onFiles,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragDepth, setDragDepth] = useState(0);
  const dragging = dragDepth > 0;

  function openPicker() {
    if (disabled) {
      return;
    }

    inputRef.current?.click();
  }

  function handleFiles(files: File[]) {
    if (disabled || files.length === 0) {
      return;
    }

    onFiles(files);
  }

  return (
    <div className="space-y-2">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Upload invoice PDF"
        aria-disabled={disabled}
        aria-describedby={error ? "upload-error" : undefined}
        onClick={openPicker}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openPicker();
          }
        }}
        onDragEnter={(event) => {
          event.preventDefault();

          if (!disabled) {
            setDragDepth((depth) => depth + 1);
          }
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragDepth((depth) => Math.max(0, depth - 1));
        }}
        onDragOver={(event) => {
          event.preventDefault();

          if (event.dataTransfer) {
            event.dataTransfer.dropEffect = "copy";
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragDepth(0);

          if (!disabled) {
            handleFiles(Array.from(event.dataTransfer.files));
          }
        }}
        className={cn(
          "flex min-h-[176px] flex-col items-center justify-center gap-3 rounded-[10px] border border-dashed border-border-strong bg-muted/30 px-5 py-8 text-center transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40",
          dragging && "border-primary bg-accent",
          error && "border-rejected-border",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        {selectedFile ? (
          <>
            <span className="flex size-11 items-center justify-center rounded-full bg-card text-primary shadow-card">
              <FileText className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-1">
              <p className="max-w-full truncate text-body-medium font-medium text-foreground">
                {selectedFile.name}
              </p>
              <p className="text-micro text-muted-foreground">
                {formatFileSize(selectedFile.size)} · PDF
              </p>
            </div>
          </>
        ) : (
          <>
            <span className="flex size-11 items-center justify-center rounded-full bg-card text-primary shadow-card">
              <FileUp className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <p className="text-body-medium font-medium text-foreground">
                Drop a PDF here or browse
              </p>
              <p className="text-micro text-muted-foreground">
                PDF only · up to 4 MB
              </p>
            </div>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          disabled={disabled}
          tabIndex={-1}
          className="hidden"
          suppressHydrationWarning
          onChange={(event) => {
            handleFiles(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
      </div>

      {error ? (
        <p
          id="upload-error"
          role="alert"
          className="text-small text-rejected"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
