// Makes the files: the guide as a PDF, spreads as pictures, and the brand kit.
import { type Brand, type Texts, toneOnWhite } from "@/brand/model";
import { white } from "@/brand/colour";
import { iconCanvas, iconSvg, logoCanvas, logoSvg } from "@/brand/drawn";
import { projectFile } from "@/brand/files";
import { ase } from "@/files/ase";
import { sideBySide, writeSvg } from "@/files/drawing";
import { ico } from "@/files/ico";
import { paintSheet, wordPicture } from "@/files/paint";
import { writePdf } from "@/files/pdf";
import { canvasFrom, toPng } from "@/files/pictures";
import type { Pixels, Sheet, Tint } from "@/files/sheet";
import { zip } from "@/files/zip";
import { locale, rtl, t } from "@/i18n";
import { type Spread, spreads } from "@/manual/manual";
import { Lockup } from "@/manual/parts";
import { SpreadView } from "@/manual/Spread";
import { ArtView, artOf, Bare } from "./art";
import { headHtml, readme, webManifest } from "./around";
import { baseOf, fontFilesOf, icons, kitCount, kitFolders, logoSizesOf, social, tonesOf } from "./list";
import { type Leaf, sheetsOf } from "./stage";
import { swatchesOf, tokensCss, tokensJson, paletteJson } from "./tokens";
import { fontFile, fontsOf } from "./type";

/** How far a job is: `done` of `total`, and what it is busy with. */
export type Step = (done: number, total: number, what: string) => void;
/** Millimetres on every side of a page. */
const paper = 210;

/** The title of a file. A brand without a name has the second part only. */
const titled = (texts: Texts, what: string): string => [texts.name, what].filter(Boolean).join(" – ");

const leavesOf = (spread: Spread, brand: Brand, texts: Texts): Leaf[] =>
  spread.pages.map((_, index) => ({ title: t(spread.title), width: 600, pixels: 1200, part: ".page", node: <SpreadView spread={spread} brand={brand} texts={texts} only={index} /> }));

export async function makePdf(brand: Brand, texts: Texts, step: Step = () => undefined): Promise<Blob> {
  const leaves = spreads.flatMap((spread) => leavesOf(spread, brand, texts));
  const page = (done: number) => step(done, leaves.length, t("Page {number} of {total}", { number: Math.min(done + 1, leaves.length), total: leaves.length }));
  page(0);
  const sheets = await sheetsOf(leaves, page);
  return writePdf(sheets, { title: titled(texts, t("Brand guidelines")), language: locale(), rightToLeft: rtl(), width: paper, font: await fontsOf(sheets, brand.upload), picture: wordPicture });
}

const inside = async (pixels: Pixels, tint?: Tint): Promise<string> => {
  const canvas = canvasFrom(pixels);
  if (tint) {
    const context = canvas.getContext("2d") as CanvasRenderingContext2D;
    context.globalCompositeOperation = "source-in";
    context.fillStyle = tint.hex;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas.toDataURL("image/png");
};
const svgOf = async (sheet: Sheet, title: string, brand: Brand): Promise<string> => writeSvg(sheet, { title, font: await fontsOf([sheet], brand.upload), picture: wordPicture, address: inside });

/** Both pages of a spread as one picture, in the order in which they lie on the table. */
export async function makeSpread(brand: Brand, texts: Texts, spread: Spread, format: "png" | "svg"): Promise<Blob> {
  const sheets = await sheetsOf(leavesOf(spread, brand, texts));
  const whole = sideBySide(rtl() ? sheets.reverse() : sheets);
  if (format === "svg") return new Blob([await svgOf(whole, titled(texts, t(spread.title)), brand)], { type: "image/svg+xml" });
  return toPng(paintSheet(whole, whole.width * 2));
}

/** The mark with the name, 1600 pixels wide or 320 high, whichever comes first. A mark that is too weak for white belongs on dark grounds, and so does its name. */
async function lockup(brand: Brand, texts: Texts, tone: string): Promise<Sheet> {
  const ink = toneOnWhite(brand) === "own" ? "var(--ink-on-white)" : white;
  const node = (
    <Bare brand={brand}>
      <Lockup brand={brand} texts={texts} height={320} width={1600} tone={tone} ink={tone === "own" ? ink : undefined} />
    </Bare>
  );
  const [sheet] = await sheetsOf([{ title: texts.name, width: 1600, pixels: 1600, part: ".lockup", node }]);
  return sheet;
}

type Content = Blob | string | Uint8Array<ArrayBuffer>;
const bytesOf = async (content: Content): Promise<Uint8Array<ArrayBuffer>> => (content instanceof Uint8Array ? content : new Uint8Array(await new Blob([content]).arrayBuffer()));

/** One maker for every file that the list of the kit can hold. */
function makers(brand: Brand, texts: Texts, step: Step): Map<string, () => Content | Promise<Content>> {
  const [main] = brand.colours;
  const base = baseOf(texts);
  const all = new Map<string, () => Content | Promise<Content>>([
    ["readme.txt", () => readme(brand, texts)],
    [`${base}-guide.pdf`, () => makePdf(brand, texts, step)],
    [`${base}.brandos.json`, () => projectFile(brand)],
    ["favicon/favicon.ico", async () => ico(await Promise.all(icons.slice(0, 3).map(async ({ size, part }) => ({ size, png: await bytesOf(await toPng(await iconCanvas(brand.mark, main, size, part))) }))))],
    ["favicon/favicon.svg", () => iconSvg(brand.mark, main, icons[1].part) ?? ""],
    ["favicon/site.webmanifest", () => webManifest(brand, texts)],
    ["favicon/head.html", () => headHtml(brand)],
    ["colours/tokens.css", () => tokensCss(brand)],
    ["colours/tokens.json", () => tokensJson(brand)],
    ["colours/palette.json", () => paletteJson(brand, texts, t)],
    [`colours/${base}.ase`, () => ase(texts.name || t("Your brand"), swatchesOf(brand, t))],
  ]);
  for (const { ending, tone } of tonesOf(brand.mark)) {
    all.set(`logo/${base}-logo${ending}.svg`, () => logoSvg(brand.mark, tone, main) ?? "");
    for (const size of logoSizesOf(brand.mark)) all.set(`logo/${base}-logo${ending}-${size}.png`, async () => toPng(await logoCanvas(brand.mark, tone, main, size)));
    let drawn: Promise<Sheet> | undefined;
    const sheet = () => {
      drawn ??= lockup(brand, texts, tone);
      return drawn;
    };
    all.set(`logo/${base}-logo-with-name${ending}.svg`, async () => svgOf(await sheet(), texts.name, brand));
    all.set(`logo/${base}-logo-with-name${ending}.png`, async () => toPng(paintSheet(await sheet(), Math.round((await sheet()).width))));
  }
  for (const { file, width, height } of social) {
    all.set(`social/${base}-${file}-${width}x${height}.png`, async () => {
      const [sheet] = await sheetsOf([{ title: file, width, pixels: width, node: <ArtView art={artOf(file)} brand={brand} texts={texts} /> }]);
      return toPng(paintSheet(sheet, width));
    });
  }
  for (const { file, size, part } of icons) all.set(`favicon/${file}`, async () => toPng(await iconCanvas(brand.mark, main, size, part)));
  for (const file of fontFilesOf(brand)) all.set(`fonts/${file}`, () => fontFile(file));
  return all;
}

export async function makeKit(brand: Brand, texts: Texts, step: Step = () => undefined): Promise<Blob> {
  const folders = kitFolders(brand, texts);
  const names = folders.flatMap(({ name, files }) => files.map((file) => (name ? `${name}/${file}` : file)));
  // The guide has many pages and takes the longest, so every page counts as one step.
  const pages = spreads.reduce((sum, spread) => sum + spread.pages.length, 0);
  const total = pages + kitCount(folders);
  let before = 0;
  const all = makers(brand, texts, (done, _, what) => step(before + done, total, what));
  const entries: { name: string; data: Uint8Array<ArrayBuffer> }[] = [];
  for (const [index, name] of names.entries()) {
    const maker = all.get(name);
    if (!maker) throw new Error(`Nothing makes ${name}.`);
    if (!name.endsWith("-guide.pdf")) step(before + index, total, t("File {number} of {total}", { number: index + 1, total: names.length }));
    entries.push({ name, data: await bytesOf(await maker()) });
    if (name.endsWith("-guide.pdf")) before = pages;
  }
  step(total, total, t("Packing the ZIP"));
  return zip(entries);
}
