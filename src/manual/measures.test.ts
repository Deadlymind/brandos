import { expect, test } from "vitest";
import { ratio } from "@/brand/colour";
import { palettes, spaces } from "@/brand/model";
import { bestPairs, clearSpace, cutOff, drowning, foreign, millimetre, onScreen, pairsOf, readableRatio, sizeSteps } from "./measures";

test("the drawing of the clear space always fits on its page", () => {
  for (const shape of [0.3, 1, 1.4, 4, 12]) {
    for (const space of [spaces.least, 0.25, 0.5, spaces.most]) {
      const { width, height, gap } = clearSpace(shape, space);
      expect(gap).toBeCloseTo(height * space, 6);
      expect(width / height).toBeCloseTo(shape, 6);
      expect(Math.max(width, height) + 2 * gap).toBeLessThanOrEqual(470.001);
    }
  }
});

test("the row of sizes is as wide as the page at most and ends with the smallest", () => {
  for (const shape of [0.3, 1, 4, 12]) {
    for (const smallest of [4, 8, 20, 40]) {
      const steps = sizeSteps(shape, smallest * millimetre);
      expect(steps.at(-1)).toBe(1);
      expect(steps).toEqual([...steps].sort((a, b) => b - a));
    }
  }
  expect(sizeSteps(1.2, 8 * millimetre)).toHaveLength(3);
  expect(sizeSteps(12, 20 * millimetre)).toEqual([1]);
});

test("millimetres and pixels", () => {
  expect(onScreen(25.4)).toBe(96);
  expect(onScreen(8)).toBe(30);
});

test("every colour meets every other one once in each direction", () => {
  const { all, rows, count, text } = pairsOf(palettes[0]);
  expect(all).toHaveLength(7);
  expect(count).toBe(42);
  expect(rows.every((row, at) => row[at] === null)).toBe(true);
  expect(text).toBe(rows.flat().filter((pair) => pair && pair.ratio >= 4.5).length);
  // A palette with white in it does not list white twice.
  expect(pairsOf(["#ffffff", "#141414"]).all).toEqual(["#ffffff", "#141414", "#000000"]);
});

test("a ratio is rounded down, so that nothing passes by rounding", () => {
  expect(readableRatio(4.499)).toBe("4.49");
  expect(readableRatio(4.5)).toBe("4.50");
  expect(readableRatio(21)).toBe("21.00");
  // Known pairs, as other tools show them: #767676 on white passes with 4.54, #777777 fails with 4.47.
  expect([ratio("#767676", "#ffffff"), ratio("#777777", "#ffffff"), ratio("#000000", "#ffffff")].map(readableRatio)).toEqual(["4.54", "4.47", "21.00"]);
});

test("a mark that is cut off shows most of itself, and is clearly cut, whatever its shape", () => {
  for (const shape of [0.12, 0.3, 0.69, 0.7, 1, 1.49, 1.51, 3, 8, 24]) {
    const { left, top, width, height } = cutOff(shape);
    expect(width / height).toBeCloseTo(shape, 6);
    // The cell reaches from -30 to 270 and from the upper edge down to the rule.
    const seen = (from: number, size: number, low: number, high: number) => Math.max(0, Math.min(high, from + size) - Math.max(low, from)) / size;
    const part = seen(left, width, -30, 270) * seen(top, height, -20, 190);
    expect(part).toBeGreaterThan(0.45);
    expect(part).toBeLessThan(0.85);
  }
});

test("the recommended pairs can be read and begin with the main colour", () => {
  for (const colours of palettes) {
    const pairs = bestPairs(colours);
    expect(pairs.length).toBeGreaterThan(0);
    expect(new Set(pairs.map((pair) => pair.ground)).size).toBe(pairs.length);
    for (const pair of pairs) expect(pair.ratio).toBeGreaterThanOrEqual(4.5);
  }
  expect(bestPairs(["#d8101f", "#febcce", "#f3efee", "#1e1312", "#68878b"])[0].ground).toBe("#d8101f");
});

test("the wrong examples are wrong, but can still be seen", () => {
  for (const [main] of palettes) {
    const lost = ratio(drowning(main), main);
    expect(lost).toBeGreaterThan(1.1);
    expect(lost).toBeLessThan(2.2);
    expect(foreign(main)).not.toBe(main);
  }
});
