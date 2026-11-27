const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_FILE_NAME_LENGTH = 200;
const FALLBACK_FILE_NAME = "invoice.pdf";

export function isRunId(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function shortRunId(value: string): string {
  return value.length <= 8 ? value : value.slice(0, 8);
}

export function sanitizeFileName(
  value: string,
  fallback = FALLBACK_FILE_NAME,
): string {
  const baseName = value.split(/[\\/]/).pop() ?? "";
  const cleaned = baseName
    .replace(/[\u0000-\u001f\u007f"\\]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_FILE_NAME_LENGTH);

  return cleaned.length > 0 ? cleaned : fallback;
}

function encodeRfc5987(value: string): string {
  return encodeURIComponent(value).replace(
    /['()*]/g,
    (character) =>
      `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

export function buildContentDisposition(
  fileName: string,
  disposition: "inline" | "attachment",
): string {
  const cleaned = sanitizeFileName(fileName);
  const ascii =
    cleaned.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "") ||
    FALLBACK_FILE_NAME;

  return `${disposition}; filename="${ascii}"; filename*=UTF-8''${encodeRfc5987(cleaned)}`;
}
