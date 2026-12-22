/**
 * A message written for the person at the screen. Errors of the browser, of a
 * font or of a picture decoder may hold file names or raw input, so only these
 * texts are ever shown.
 */
export class ToolError extends Error {}

export const describe = (error: unknown, fallback = "Unable to open this file."): string => (error instanceof ToolError ? error.message : fallback);
