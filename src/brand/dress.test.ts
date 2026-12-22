import { expect, test } from "vitest";
import { ratio } from "./colour";
import { dress, dressPages, paper, wearScript } from "./dress";
import { first, palettes, starters } from "./model";

const every = [...palettes.map(([main]) => main), ...starters, "#ffffff", "#000000", "#ffff00", "#808080"];

test("whatever colour the visitor takes, the site stays readable", () => {
  for (const main of every) {
    const look = dress({ ...first, colours: [main, ...first.colours.slice(1)] });
    expect(look["--brand"]).toBe(main);
    expect(ratio(look["--on-brand"], main)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(look["--brand-text-light"], paper.light)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(look["--brand-text-dark"], paper.dark)).toBeGreaterThanOrEqual(4.5);
    // Edges of buttons and lines need 3:1.
    expect(ratio(look["--brand-edge-light"], paper.light)).toBeGreaterThanOrEqual(3);
    expect(ratio(look["--brand-edge-dark"], paper.dark)).toBeGreaterThanOrEqual(3);
  }
});

test("small text on the white pages of the guide keeps a contrast of 7:1", () => {
  for (const colours of palettes) {
    const look = dressPages({ ...first, colours });
    expect(ratio(look["--ink-on-white"], "#ffffff")).toBeGreaterThanOrEqual(7);
    colours.forEach((colour, at) => {
      expect(ratio(look[`--o${at}`], colour)).toBeGreaterThanOrEqual(4.5);
    });
  }
});

test("the script in the head puts on what was stored, and shrugs at anything else", () => {
  const run = (stored: string | null) => {
    const worn: Record<string, string> = {};
    const page = { documentElement: { style: { setProperty: (name: string, value: string) => Object.assign(worn, { [name]: value }) }, setAttribute: (name: string) => Object.assign(worn, { [name]: "set" }) } };
    new Function("localStorage", "document", wearScript)({ getItem: () => stored }, page);
    return worn;
  };
  expect(run(JSON.stringify({ "--brand": "#0b57d0" }))).toEqual({ "--brand": "#0b57d0", "data-restoring": "set" });
  expect(run(null)).toEqual({});
  expect(run("{broken")).toEqual({});
});
