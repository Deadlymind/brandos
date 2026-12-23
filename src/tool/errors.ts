// Only messages authored by the tool are translation keys. Browser, font
// decoder and PDF library exceptions can contain filenames or raw input.
export class ToolError extends Error {}

export function describe(error: unknown, fallback = "Unable to open this file.") {
  return error instanceof ToolError ? error.message : fallback;
}
