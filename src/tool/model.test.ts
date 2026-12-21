import { expect, test } from "vitest";
import { hex, palette, ratio, contrast } from "./colour";
import {
  starter,
  swapPrimary,
  projectText,
  parseProject,
  paletteExport,
} from "./model";
test("monochrome logos get four distinct supporting shades", () => {
  for (let i = 0; i < 256; i++) {
    const colors = palette(new Uint8ClampedArray([i, i, i, 255]));
    expect(new Set(colors).size).toBe(5);
    expect(ratio(colors[0], contrast(colors[0])) >= 4.5).toBe(true);
  }
});
test("contrast extrema and transparent artwork", () => {
  expect(ratio("#ffffff", "#000000")).toBe(21);
  expect(ratio("#ff8855", "#ff8855")).toBe(1);
  expect(() => palette(new Uint8ClampedArray([255, 255, 255, 0]))).toThrow();
});
test("normalizes hex shorthand and rejects partial or unsafe values", () => {
  expect(hex("#aBc")).toBe("#aabbcc");
  expect(hex("01234F")).toBe("#01234f");
  expect(hex("#fffx")).toBe(null);
  expect(hex("#111;")).toBe(null);
});
test("swapping roles updates both export formats without mutating source", () => {
  const colors = swapPrimary(starter.colors, 1);
  expect(colors[1]).toBe(starter.colors[0]);
  const s = { ...starter, colors };
  expect(paletteExport(s, true)).toContain(
    "--brand-primary: " + starter.colors[1] + ";",
  );
  expect(JSON.parse(paletteExport(s, false)).colors[0].rgb).toEqual([
    244, 154, 101,
  ]);
});
test("project round trip preserves multilingual copy and line breaks", () => {
  const s = {
    ...starter,
    brand: "彩り",
    notes: "A\nB",
    font: "Custom",
    face: { name: "Test.ttf", data: "AA==" },
  };
  expect(parseProject(projectText(s))).toEqual(s);
});
test("rejects invalid, incomplete and external project resources", () => {
  for (const patch of [
    { brand: 1 },
    { colors: ["#123456"] },
    { logo: "https://invalid.test" },
    { face: { name: "New", data: "data:image/svg+xml,..." } },
    { font: "Custom" },
    { body: "bad" },
    { weight: 10000 },
    { version: 8 },
    { notes: "x".repeat(201) },
  ]) {
    expect(() =>
      parseProject(
        JSON.stringify({ ...JSON.parse(projectText(starter)), ...patch }),
      ),
    ).toThrow();
  }
  expect(() => parseProject("[]")).toThrow();
  expect(() => parseProject("invalid")).toThrow();
});
