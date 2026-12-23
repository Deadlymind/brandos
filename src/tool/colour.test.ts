import { test, expect } from "vitest";
import { contrast, palette } from "./colour";
test("transparent colours are ignored, sparse marks get supporting shades", () => {
  const p = palette(new Uint8ClampedArray([0, 0, 255, 255, 255, 0, 0, 0]));
  expect(p[0]).toBe("#0000ff");
  expect(p).toHaveLength(5);
  expect(new Set(p).size).toBe(5);
});
test("foreground switches with luminance", () => {
  expect(contrast("#ffffff")).toBe("#000000");
  expect(contrast("#000000")).toBe("#ffffff");
});
