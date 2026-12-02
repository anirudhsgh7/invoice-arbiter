"use client";

import { useRef, useState } from "react";
import { FileText, FileUp } from "lucide-react";

import { Button } from "@/components/ui/button";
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
        onClick={openPicker}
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
          "flex min-h-[148px] flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border-strong bg-surface-subtle px-5 py-6 text-center transition-colors",
          !disabled && "cursor-pointer",
          dragging && "border-primary bg-accent",
          error && "border-rejected-border",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        {selectedFile ? (
          <>
            <FileText
              className="size-5 text-primary"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-2">
              <div className="space-y-0.5">
                <p className="max-w-full truncate text-body-medium font-medium text-foreground">
                  {selectedFile.name}
                </p>
                <p className="text-micro text-muted-foreground">
                  {formatFileSize(selectedFile.size)} · PDF
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="default"
                onClick={(event) => {
                  event.stopPropagation();
                  openPicker();
                }}
                disabled={disabled}
                aria-describedby={error ? "upload-error" : undefined}
              >
                Choose another file
              </Button>
            </div>
          </>
        ) : (
          <>
            <FileUp
              className="size-5 text-muted-foreground"
              aria-hidden="true"
            />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
                <span className="text-body-medium font-medium text-foreground">
                  Drop a PDF here or
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  onClick={(event) => {
                    event.stopPropagation();
                    openPicker();
                  }}
                  disabled={disabled}
                  aria-describedby={
                    error ? "upload-help upload-error" : "upload-help"
                  }
                >
                  Browse
                </Button>
              </div>
              <p
                id="upload-help"
                className="text-micro text-muted-foreground"
              >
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
