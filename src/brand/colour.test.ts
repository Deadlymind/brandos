import { expect, test } from "vitest";
import { cmyk, derive, fromLch, hex, hsl, inkOn, palette, ratio, readable, rgb, toLch } from "./colour";

const steps = ["00", "33", "66", "99", "cc", "ff"];
/** 216 colours from all over the cube, and every grey. */
const many = [...steps.flatMap((r) => steps.flatMap((g) => steps.map((b) => `#${r}${g}${b}`))), ...Array.from({ length: 256 }, (_, grey) => `#${grey.toString(16).padStart(2, "0").repeat(3)}`)];
/** Pixels of these colours, each as often as it says. */
const pixels = (...parts: [colour: string, count: number][]) => new Uint8ClampedArray(parts.flatMap(([colour, count]) => Array.from({ length: count }, () => [...rgb(colour), 255]).flat()));

test("contrast is counted as in WCAG 2", () => {
  expect(ratio("#ffffff", "#000000")).toBe(21);
  expect(ratio("#ff8855", "#ff8855")).toBe(1);
  expect(ratio("#767676", "#ffffff")).toBeCloseTo(4.54);
  expect(ratio("#d8101f", "#ffffff")).toBe(ratio("#ffffff", "#d8101f"));
});

test("the ink on any colour can be read", () => {
  for (const ground of many) expect(ratio(ground, inkOn(ground))).toBeGreaterThanOrEqual(4.5);
});

test("short, bare and shouted notations of a colour are understood, others are not", () => {
  expect(hex("#aBc")).toBe("#aabbcc");
  expect(hex(" 01234F ")).toBe("#01234f");
  for (const wrong of ["", "#", "#12", "#12345", "#fffx", "#111;", "red", "#1234567"]) expect(hex(wrong)).toBeNull();
});

test("the contrast guard leaves good colours alone and mends the others", () => {
  expect(readable("#d8101f", "#ffffff")).toBe("#d8101f");
  for (const ground of ["#ffffff", "#161616"]) {
    for (const colour of many) {
      const safe = readable(colour, ground);
      expect(ratio(safe, ground)).toBeGreaterThanOrEqual(4.5);
      if (ratio(colour, ground) >= 4.5) expect(safe).toBe(colour);
    }
  }
  // Yellow becomes a dark yellow and not a brown, green or grey.
  const { h, c } = toLch(readable("#ffc800", "#ffffff"));
  expect(Math.abs(h - toLch("#ffc800").h)).toBeLessThan(3);
  expect(c).toBeGreaterThan(0.08);
});

test("OKLCH there and back gives the same colour", () => {
  for (const colour of many) {
    const back = rgb(fromLch(toLch(colour)));
    rgb(colour).forEach((value, at) => {
      expect(Math.abs(value - back[at])).toBeLessThanOrEqual(1);
    });
  }
});

test("other notations", () => {
  expect(hsl("#ff0000")).toEqual([0, 100, 50]);
  expect(hsl("#808080")).toEqual([0, 0, 50]);
  expect(hsl("#183f38")).toEqual([169, 45, 17]);
  expect(cmyk("#ff0000")).toEqual([0, 100, 100, 0]);
  expect(cmyk("#000000")).toEqual([0, 0, 0, 100]);
  expect(cmyk("#ffffff")).toEqual([0, 0, 0, 0]);
});

test("exact halves are rounded up, as on paper", () => {
  // #052e50: 1 - 46 / 80 is 42.5 percent. A computer that adds up fractions gets a little less and shows 42.
  expect(cmyk("#052e50")).toEqual([94, 43, 0, 69]);
  expect(cmyk("#ae7cf0")).toEqual([28, 48, 0, 6]);
  // #faf1b4: 70 / 80 is 87.5 percent.
  expect(hsl("#faf1b4")).toEqual([52, 88, 84]);
  // Compared with fractions of whole numbers for every fifth step of all three channels.
  for (let r = 0; r < 256; r += 51) {
    for (let g = 0; g < 256; g += 51) {
      for (let b = 0; b < 256; b += 51) {
        const colour = `#${[r, g, b].map((one) => one.toString(16).padStart(2, "0")).join("")}`;
        const [h, s, l] = hsl(colour);
        const top = Math.max(r, g, b);
        const low = Math.min(r, g, b);
        expect(Math.abs(l - ((top + low) * 100) / 510)).toBeLessThanOrEqual(0.5);
        if (top !== low) expect(Math.abs(s - ((top - low) * 100) / (255 - Math.abs(top + low - 255)))).toBeLessThanOrEqual(0.5);
        expect(h).toBeGreaterThanOrEqual(0);
        expect(h).toBeLessThan(360);
      }
    }
  }
});

test("one colour gets four companions that differ and do their job", () => {
  for (const main of many) {
    const colours = derive(main);
    expect(colours[0]).toBe(main);
    expect(new Set(colours).size).toBe(5);
    expect(toLch(colours[2]).l).toBeGreaterThan(toLch(colours[3]).l + 0.4);
    // Text in the brand's ink on the brand's paper tone.
    expect(ratio(colours[2], colours[3])).toBeGreaterThan(7);
  }
});

test("a small coloured sign beside a long black name is the main colour", () => {
  const colours = palette(pixels(["#141414", 800], ["#d8101f", 120], ["#ffffff", 200]));
  expect(colours[0]).toBe("#d8101f");
  expect(colours[2]).toBe("#ffffff");
  expect(colours[3]).toBe("#141414");
});

test("logos in one shade still give five colours", () => {
  for (let grey = 0; grey < 256; grey += 1) {
    const colours = palette(new Uint8ClampedArray([grey, grey, grey, 255]));
    expect(new Set(colours).size).toBe(5);
  }
});

test("transparent pixels are no colours", () => {
  expect(palette(new Uint8ClampedArray([0, 0, 255, 255, 255, 0, 0, 0]))[0]).toBe("#0000ff");
  expect(() => palette(new Uint8ClampedArray([255, 255, 255, 0]))).toThrow("No visible colours");
});
