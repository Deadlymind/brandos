import { readFileSync } from "node:fs";
import { beforeAll, expect, test } from "vitest";
import { ascii } from "./bytes";
import { type Font, readFont } from "./font";
import { boundsOf, type Segment } from "./path";

const file = new Uint8Array(readFileSync("node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf"));
let geist: Font;
beforeAll(async () => {
  geist = (await readFont(file, "Geist Regular")) as Font;
});
const outline = (letter: string): Segment[] => geist.outline(geist.glyph(letter)) ?? [];
const pieces = (letter: string) => outline(letter).filter((one) => one.kind === "M").length;

test("letters have a glyph and a width, others are missing", () => {
  expect(geist.name).toBe("GeistRegular");
  expect(geist.outlines).toBe("truetype");
  expect(geist.glyph("A")).toBeGreaterThan(0);
  expect(geist.glyph("ü")).toBeGreaterThan(0);
  expect(geist.glyph("彩")).toBe(0);
  expect(geist.advance(geist.glyph("i"))).toBeLessThan(geist.advance(geist.glyph("m")));
});

test("outlines have the shape of their letter", () => {
  const box = boundsOf(outline("H"));
  expect(box.y).toBe(0);
  expect(box.height).toBeCloseTo(geist.capitals, 0);
  expect(box.x).toBeGreaterThan(0);
  expect(box.x + box.width).toBeLessThan(geist.advance(geist.glyph("H")));
  expect(pieces("H")).toBe(1);
  expect(pieces("o")).toBe(2);
  expect(pieces("B")).toBe(3);
  expect(outline(" ")).toEqual([]);
});

test("letters that are put together from others are complete", () => {
  expect(pieces("é")).toBe(pieces("e") + 1);
  expect(pieces("ü")).toBe(pieces("u") + 2);
  const [plain, accent] = ["e", "é"].map((letter) => boundsOf(outline(letter)));
  expect(accent.height).toBeGreaterThan(plain.height * 1.2);
});

test("the copy for a PDF is small and a sound font file", () => {
  const small = geist.file(new Set(["S", "é", " "].map(geist.glyph)));
  expect(small.length).toBeLessThan(file.length / 5);
  expect(small.length % 4).toBe(0);
  const view = new DataView(small.buffer);
  // The whole file adds up to this number when no table was damaged.
  let sum = 0;
  for (let at = 0; at < small.length; at += 4) sum = (sum + view.getUint32(at)) >>> 0;
  expect(sum).toBe(0xb1b0afba);
  const names = Array.from({ length: view.getUint16(4) }, (_, index) => String.fromCharCode(...small.subarray(12 + index * 16, 16 + index * 16)));
  expect(names).toEqual([...names].sort());
  for (const name of ["glyf", "head", "hhea", "hmtx", "loca", "maxp"]) expect(names).toContain(name);
});

test("files that cannot be embedded say so instead of failing later", async () => {
  expect(await readFont(new Uint8Array())).toBeNull();
  expect(await readFont(ascii("wOF2 and then some more"))).toBeNull();
  expect(await readFont(ascii("This is a letter and not a font."))).toBeNull();
  expect(await readFont(file.slice(0, 400)).catch(() => null)).toBeNull();
});
