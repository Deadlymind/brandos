import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { sideBySide, type SvgOptions, writeSvg } from "./drawing";
import { type Font, readFont } from "./font";
import { boundsOf, boxPath, parsePath } from "./path";
import type { Pixels, Sheet, Word } from "./sheet";

let geist: Font;
beforeAll(async () => {
  geist = (await readFont(new Uint8Array(readFileSync("node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf")), "Geist")) as Font;
});
const ink = { hex: "#141414", alpha: 1 };
const dot: Pixels = { width: 1, height: 1, data: new Uint8ClampedArray(4) };
const word = (text: string): Word => ({ kind: "text", text, x: 100, y: 200, width: 100, above: 12, below: 4, size: 50, steps: [...text].map(() => 30), family: "Geist", weight: 400, axes: "normal", tint: ink, font: (size) => `${size}px Geist` });
const options = (): SvgOptions => ({ title: 'Kite & "Co" <b>', font: () => geist, picture: () => ({ pixels: dot, matrix: [1, 0, 0, 1, 0, 0] }), address: async (_, tint) => `data:image/png;base64,${tint ? "tinted" : "plain"}` });
const sheet = (...ops: Sheet["ops"]): Sheet => ({ title: "Mark", width: 600, height: 600, ops });

test("letters become outlines at their place on the page", async () => {
  const svg = await writeSvg(sheet(word("Hi")), options());
  expect(svg).not.toContain("<text");
  expect(svg).not.toContain("font-family");
  const [, d] = svg.match(/<path d="([^"]+)" fill="#141414"\/>/) ?? [];
  const box = boundsOf(parsePath(d));
  // The feet stand on the base line, the head is as high as a capital.
  expect(box.y + box.height).toBeCloseTo(200, 1);
  expect(box.height).toBeGreaterThan(30);
  expect(box.height).toBeLessThan(42);
  expect(box.x).toBeGreaterThan(100);
  expect(box.x + box.width).toBeGreaterThan(130);
});

test("joined scripts and unknown fonts are pictures, never single letters in a row", async () => {
  expect(await writeSvg(sheet(word("مرحبا")), options())).toContain("base64,tinted");
  expect(await writeSvg(sheet(word("彩り")), options())).toContain("base64,tinted");
  expect(await writeSvg(sheet(word("Hi")), { ...options(), font: () => null })).toContain("base64,tinted");
  expect(await writeSvg(sheet(word("Hi👍🏽")), options())).toContain("base64,plain");
});

test("titles cannot break out of the file", async () => {
  const svg = await writeSvg(sheet(), options());
  expect(svg).toContain("<title>Kite &#38; &#34;Co&#34; &#60;b&#62;</title>");
});

test("groups are cut and closed", async () => {
  const path = parsePath(boxPath(0, 0, 10, 10));
  const svg = await writeSvg(sheet({ kind: "begin", matrix: [1, 0, 0, 1, 5, 5], clip: path }, { kind: "path", path, fill: { hex: "#ff0000", alpha: 0.5 }, stroke: ink, line: 2, dash: [3, 1] }, { kind: "end" }, { kind: "begin" }, { kind: "end" }), options());
  expect(svg).toContain('<g transform="matrix(1 0 0 1 5 5)"><clipPath id="cut1">');
  expect(svg).toContain('fill="#ff0000" fill-opacity="0.5"');
  expect(svg).toContain('stroke-width="2" stroke-dasharray="3 1"');
  expect(svg.match(/<g[ >]/g)).toHaveLength(svg.match(/<\/g>/g)?.length ?? 0);
});

test("two pages lie next to each other and do not run into one another", () => {
  const one = sheet(word("Hi"));
  const both = sideBySide([one, { ...one, title: "Other" }]);
  expect([both.width, both.height]).toEqual([1200, 600]);
  expect(both.ops.filter((op) => op.kind === "begin").map((op) => op.matrix)).toEqual([[1, 0, 0, 1, 0, 0], [1, 0, 0, 1, 600, 0]]);
  expect(sideBySide([one])).toBe(one);
});
