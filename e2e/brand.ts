// Helpers for the tests of this app: logos that cause trouble, and the ways of
// giving a file, taking one along and looking into it.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import AxeBuilder from "@axe-core/playwright";
import type { Download, Page } from "@playwright/test";
import { png, type Sample } from "./samples";
import { settle } from "./site";

export const svg = (name: string, content: string): Sample => ({ name, mimeType: "image/svg+xml", buffer: Buffer.from(content) });
const drawn = (name: string, box: string, content: string): Sample => svg(name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${content}</svg>`);

/** A kite in one colour, as a drawing program would save it. */
export const kite = drawn("kite-logo-final.svg", "0 0 200 200", '<g fill="#0b57d0"><path d="M100 20 150 80 100 150 50 80z"/><path d="m100 150 14 34H86z"/></g>');
/** The same idea as a picture: a red ring on white paper. */
export const ring = png(420, 420, (x, y) => (Math.abs(Math.hypot(x - 210, y - 210) - 130) < 40 ? [216, 16, 31, 255] : [255, 255, 255, 255]), "ring.png");
/** A yellow bar on a red disc, with nothing around it. */
export const badge = png(400, 400, (x, y) => (Math.abs(x - 200) < 90 && Math.abs(y - 200) < 40 ? [255, 210, 0, 255] : [200, 16, 31, Math.max(0, Math.min(1, 196 - Math.hypot(x - 200, y - 200))) * 255]), "badge.png");
/** A blue sign, and beside it two white lines of words that stand on nothing. */
export const reversed = drawn("reversed.svg", "0 0 300 100", '<circle cx="50" cy="50" r="50" fill="#0b57d0"/><path d="M120 28h180v16H120zM120 58h140v16H120z" fill="#fff"/>');
/** A black word with one small red dot. */
export const dotted = drawn("dotted.svg", "0 0 400 100", '<path d="M0 0H340V100H0z"/><circle cx="376" cy="76" r="24" fill="#d8101f"/>');
/** A white mountain, made for dark grounds. */
export const white = drawn("snow.svg", "0 0 100 100", '<path d="M50 0 100 100H0z" fill="#fff"/>');
/** Uneven in large and in small, as clouds and hills are, from 0 to 1. */
const uneven = (x: number, y: number): number => {
  const at = (i: number, j: number) => {
    const value = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const smooth = (px: number, py: number) => {
    const [i, j] = [Math.floor(px), Math.floor(py)];
    const [u, v] = [px - i, py - j].map((part) => part * part * (3 - 2 * part));
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  };
  return [1, 2, 4, 8, 16].reduce((sum, by) => sum + smooth(x * by + by, y * by) / by, 0) / 1.9375;
};
/** Hills under a pale sky: a photograph, with light and shade everywhere. */
export const landscape = png(
  720,
  480,
  (x, y) => {
    const ridge = (base: number, high: number, wide: number) => base - high * uneven(x / wide, base);
    const light = uneven(x / 60, y / 26);
    const mix = (dark: number[], bright: number[], by: number) => [...dark.map((value, channel) => value + ((bright[channel] ?? 0) - value) * Math.max(0, Math.min(1, by))), 255] as [number, number, number, number];
    if (y > ridge(420, 90, 210)) return mix([38, 44, 18], [196, 170, 74], light * 1.5 - 0.3);
    if (y > ridge(330, 130, 170)) return mix([28, 58, 48], [122, 146, 82], light * 1.6 - 0.35);
    if (y > ridge(260, 150, 260)) return mix([88, 108, 128], [168, 170, 172], light);
    return mix([170, 200, 226], [250, 250, 248], uneven(x / 200, y / 70) * 1.2 - 0.25 + y / 700);
  },
  "landscape.png",
);

export const open = async (page: Page, address: string) => {
  await page.goto(address);
  await settle(page);
};
export const give = (page: Page, ...files: Sample[]) => page.locator('input[type="file"]').setInputFiles(files);
export const part = (page: Page, name: string) => page.locator(".contents h2").getByRole("button", { name });
export const brandColour = (page: Page) => page.locator("header").evaluate((band) => getComputedStyle(band).backgroundColor);
export const says = (page: Page, text: string) => page.locator(".k-toast").filter({ hasText: text });

export async function saved(page: Page, click: () => Promise<void>): Promise<{ name: string; bytes: Buffer }> {
  const waiting: Promise<Download> = page.waitForEvent("download", { timeout: 100_000 });
  await click();
  const file = await waiting;
  return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) };
}
/** Keeps a file next to the pictures, for people to look at. */
export const keep = (name: string, bytes: Buffer) => {
  mkdirSync("e2e/.shots", { recursive: true });
  writeFileSync(`e2e/.shots/${name}`, bytes);
};
export const pick = async (page: Page, title: string) => {
  await page.getByRole("button", { name: "Other files" }).click();
  await page.locator(".file-menu").getByRole("button", { name: title }).click();
};

/** Reads a ZIP by the list at its end. */
export function unzip(bytes: Buffer): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  const end = bytes.length - 22;
  let at = bytes.readUInt32LE(end + 16);
  for (let left = bytes.readUInt16LE(end + 10); left > 0; left -= 1) {
    const [size, name, start] = [bytes.readUInt32LE(at + 20), bytes.readUInt16LE(at + 28), bytes.readUInt32LE(at + 42)];
    const body = bytes.subarray(start + 30 + name, start + 30 + name + size);
    files.set(bytes.toString("utf8", at + 46, at + 46 + name), bytes.readUInt16LE(at + 10) ? inflateRawSync(body) : body);
    at += 46 + name;
  }
  return files;
}
export const sizeOf = (picture: Buffer) => `${picture.readUInt32BE(16)}x${picture.readUInt32BE(20)}`;

/** The colours of a picture at some places, each given as parts of its width and height. "clear" where nothing is painted. */
export function look(page: Page, picture: Buffer, places: [number, number][], type = "image/png"): Promise<string[]> {
  return page.evaluate(
    async ([source, all]) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const context = new OffscreenCanvas(image.width, image.height).getContext("2d") as OffscreenCanvasRenderingContext2D;
      context.drawImage(image, 0, 0);
      return all.map(([x, y]) => {
        const [red, green, blue, alpha] = context.getImageData(Math.floor(x * image.width), Math.floor(y * image.height), 1, 1).data;
        return alpha < 8 ? "clear" : `#${[red, green, blue].map((value) => value.toString(16).padStart(2, "0")).join("")}${alpha < 248 ? " half" : ""}`;
      });
    },
    [`data:${type};base64,${picture.toString("base64")}`, places] as const,
  );
}

/** The mark on the three grounds of page 3: on white, on the ink and on the accent colour. A message may stand in front of them. */
export const onPage3 = async (page: Page, at: number, places: [number, number][]) => look(page, await page.locator(".table .panels [data-wears]").nth(at).screenshot({ style: ".k-toast { visibility: hidden !important; }" }), places);

export const serious = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return violations.filter(({ impact }) => impact === "serious" || impact === "critical").map((found) => `${found.id}: ${found.nodes.slice(0, 3).map((node) => `${node.target.join(" ")} ${node.any[0]?.message ?? ""}`).join(" | ")}`);
};

/** What does not fit: words of large type that are broken or cut, and pages of the strip with more lines than room. */
export const crowded = (page: Page, large = ":is(.strip, .book) .large, .contents .part-name"): Promise<string[]> =>
  page.locator(large).evaluateAll((titles) => {
    const found = new Set<string>();
    for (const title of titles) {
      const sheet = title.closest(".page, .contents, .drawer nav")?.getBoundingClientRect();
      const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        // Scripts without spaces may break anywhere.
        if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(node.textContent ?? "")) continue;
        for (const word of (node.textContent ?? "").matchAll(/[^\s-]+/g)) {
          const range = document.createRange();
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          const box = range.getBoundingClientRect();
          const lines = new Set([...range.getClientRects()].map((part) => Math.round(part.top)));
          if (lines.size > 1) found.add(`${word[0]} is broken`);
          if (sheet && (box.left < sheet.left - 0.5 || box.right > sheet.right + 0.5)) found.add(`${word[0]} is cut`);
        }
      }
    }
    // Pages that are set in lines from the top to the foot have room for all of them.
    for (const sheet of document.querySelectorAll(".strip .sheet:is(.split, .cover-page, .mark-text, .quarter, .pair-text, .voice-text)")) if (sheet.scrollHeight > sheet.clientHeight + 8) found.add(`page ${sheet.closest(".page")?.getAttribute("data-page")} is too full by ${sheet.scrollHeight - sheet.clientHeight}`);
    return [...found];
  });
