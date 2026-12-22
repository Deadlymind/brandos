import { readFileSync } from "node:fs";
import { decodePDFRawStream, PDFDocument, PDFRawStream } from "pdf-lib";
import { beforeAll, expect, test } from "vitest";
import { type Font, readFont } from "./font";
import { boxPath, parsePath } from "./path";
import { type PdfOptions, writePdf } from "./pdf";
import type { Pixels, Sheet, Word } from "./sheet";

let geist: Font;
beforeAll(async () => {
  geist = (await readFont(new Uint8Array(readFileSync("node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf")), "Geist")) as Font;
});

const red = { hex: "#d8101f", alpha: 1 };
const dot: Pixels = { width: 2, height: 1, data: new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 255, 128]) };
const word = (text: string, more: Partial<Word> = {}): Word => ({ kind: "text", text, x: 30, y: 50, width: 100, above: 12, below: 4, size: 20, steps: [...text].map(() => 11), family: "Geist", weight: 400, axes: "normal", tint: red, font: (size) => `${size}px Geist`, ...more });
const sheet = (title: string, ...ops: Sheet["ops"]): Sheet => ({ title, width: 600, height: 600, ops });

async function write(sheets: Sheet[], more: Partial<PdfOptions> = {}) {
  const drawn: string[] = [];
  const picture: PdfOptions["picture"] = ({ text }) => {
    drawn.push(text);
    return { pixels: dot, matrix: [10, 0, 0, 5, 0, 0] };
  };
  const blob = await writePdf(sheets, { title: "Kite – Müller", language: "en", width: 210, font: () => geist, picture, ...more });
  const pdf = await PDFDocument.load(await blob.arrayBuffer(), { updateMetadata: false });
  const streams = pdf.context
    .enumerateIndirectObjects()
    .map(([, object]) => object)
    .filter((object) => object instanceof PDFRawStream);
  const contents = streams.filter((stream) => !stream.dict.toString().includes("/Type")).map((stream) => new TextDecoder("latin1").decode(decodePDFRawStream(stream).decode()));
  return { blob, pdf, drawn, contents, pictures: streams.filter((stream) => stream.dict.toString().includes("/Subtype /Image")).length, page: contents.find((content) => content.includes(" cm\n")) ?? "" };
}

test("a page has the size it was asked for, and the file its title", async () => {
  const { blob, pdf } = await write([sheet("Cover"), sheet("Mark"), sheet("Mark")]);
  expect(blob.type).toBe("application/pdf");
  expect(pdf.getPageCount()).toBe(3);
  expect(pdf.getPage(0).getWidth()).toBeCloseTo(595.276, 2);
  expect(pdf.getPage(0).getHeight()).toBeCloseTo(595.276, 2);
  expect(pdf.getTitle()).toBe("Kite – Müller");
  // One bookmark for every title and not for every page.
  const bookmarks = pdf.context.enumerateIndirectObjects().filter(([, object]) => object.toString().includes("/Dest")).length;
  expect(bookmarks).toBe(2);
});

test("letters stay letters: the font comes along and every sign can be copied", async () => {
  const { page, contents, drawn } = await write([sheet("Mark", word("Café"))]);
  expect(drawn).toEqual([]);
  expect(page).toContain("BT /F1 20 Tf 0.847 0.063 0.122 rg 1 0 0 -1 30 50 Tm");
  const map = contents.find((content) => content.includes("begincmap")) ?? "";
  for (const letter of ["C", "a", "f", "é"]) expect(map).toContain(`<${geist.glyph(letter).toString(16).padStart(4, "0")}> <${(letter.codePointAt(0) ?? 0).toString(16).padStart(4, "0")}>`);
});

test("words are kept apart when they are copied, and the parts of one word are not", async () => {
  const space = `${geist.glyph(" ").toString(16).padStart(4, "0")}>] TJ`;
  expect((await write([sheet("Mark", word("time"))])).page).toContain(space);
  expect((await write([sheet("Mark", word("time", { goesOn: true }))])).page).not.toContain(space);
});

test("what a font cannot say is drawn as a picture", async () => {
  const { drawn } = await write([sheet("Mark", word("Café"), word("彩り"), word("مرحبا"))]);
  expect(drawn).toEqual(["彩り", "مرحبا"]);
  expect((await write([sheet("Mark", word("Café"))], { font: () => null })).drawn).toEqual(["Café"]);
  // Letters take the colour of the text, and emoji keep their own.
  expect((await write([sheet("Mark", word("彩り"))])).page).toContain("/I1d8101f Do");
  expect((await write([sheet("Mark", word("🐌"))])).page).toContain("/I1 Do");
});

test("shapes keep their fill, their holes, their lines and their transparency", async () => {
  const path = parsePath(boxPath(0, 0, 10, 10));
  const { page } = await write([
    sheet(
      "Mark",
      { kind: "begin", matrix: [1, 0, 0, 1, 5, 5], clip: path },
      { kind: "path", path, fill: red, rule: "evenodd" },
      { kind: "end" },
      { kind: "path", path, stroke: { hex: "#000000", alpha: 1 }, line: 2, dash: [4, 2], cap: "round", join: "bevel" },
      { kind: "path", path, fill: { hex: "#000000", alpha: 0.25 } },
      { kind: "path", path },
    ),
  ]);
  expect(page).toContain("q 1 0 0 1 5 5 cm");
  expect(page).toContain("W n");
  expect(page).toContain("h\nf*\n");
  expect(page).toContain("0 0 0 RG 2 w 1 J 2 j [4 2] 0 d ");
  expect(page).toContain("/A25 gs");
  expect(page.match(/^q /gm)).toHaveLength(page.match(/Q$/gm)?.length ?? 0);
});

test("a picture that is used often is stored once for every colour it is shown in", async () => {
  const at = [10, 0, 0, 5, 0, 0] as const;
  const { pictures } = await write([sheet("Mark", { kind: "image", pixels: dot, matrix: at }, { kind: "image", pixels: dot, matrix: at }), sheet("Again", { kind: "image", pixels: dot, matrix: at }, { kind: "stencil", pixels: dot, matrix: at, tint: red })]);
  // Two pictures, each with a mask for its transparency.
  expect(pictures).toBe(4);
});
