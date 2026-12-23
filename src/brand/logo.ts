// From a file to a mark: finds out what kind of picture it is, cleans it and
// reads its colours.
import { addressOfBlob, canvasFrom, loadImage, pixelsOf, toPng } from "@/files/pictures";
import type { Pixels } from "@/files/sheet";
import { t } from "@/i18n";
import { isWhite, palette } from "./colour";
import { drawShapes } from "./drawn";
import { ToolError } from "./errors";
import { type Drawing, type Mark, nameFrom, shapesOf, toneOnWhite } from "./model";
import { cleanSvg, facesIn, readOutlines } from "./outlines";
import { contentOf, removeGround } from "./paper";
import { inOneColour } from "./shapes";
import { isRound, readPixels } from "./stencil";

export type Logo = {
  mark: Mark;
  /** Five colours for the brand, or null when the logo is white: nothing can be derived from white. */
  colours: string[] | null;
  name: string;
  /** What was changed on the way in, or what the visitor has to look at. */
  note: string | null;
};

/** What the file picker offers. */
export const logoFiles = ".svg,.png,.jpg,.jpeg,.webp,.avif,.gif,.bmp";
const largest = 32e6;
/** Longer side of a logo that is kept as pixels. Enough for a page in print. */
const side = 1600;

function cut(pixels: Pixels): Pixels {
  const box = contentOf(pixels);
  if (!box) throw new ToolError("No visible colours. Choose a different image.");
  if (box.width === pixels.width && box.height === pixels.height) return pixels;
  const context = canvasFrom(pixels).getContext("2d") as CanvasRenderingContext2D;
  return { width: box.width, height: box.height, data: context.getImageData(box.x, box.y, box.width, box.height).data };
}

/** The same colour in every place. */
const isBlank = ({ data }: Pixels): boolean => {
  for (let at = 0; at < data.length; at += 4) if (data[at + 3] < 250 || Math.abs(data[at] - data[0]) + Math.abs(data[at + 1] - data[1]) + Math.abs(data[at + 2] - data[2]) > 24) return false;
  return true;
};

/** The mark that some pixels make. */
async function pictureOf(pixels: Pixels, image: Blob): Promise<Mark> {
  const { stencil, plain, look } = readPixels(pixels);
  return { kind: "picture", width: pixels.width, height: pixels.height, image, stencil: stencil ? await toPng(canvasFrom(stencil)) : null, plain, look };
}

/** A mark made of pixels, from any picture the browser can show. */
export async function markFromPicture(address: string): Promise<{ mark: Mark; colours: string[]; cleaned: boolean }> {
  let pixels: Pixels;
  try {
    pixels = await pixelsOf(address, side);
  } catch {
    throw new ToolError("This picture cannot be read. Save it as PNG or SVG and try again.");
  }
  const cleaned = removeGround(pixels);
  pixels = cut(pixels);
  const colours = palette(pixels.data);
  // A white logo on white paper: there is nothing that anybody could see.
  if (isWhite(colours[0]) && isBlank(pixels)) throw new ToolError("No visible colours. Choose a different image.");
  return { mark: await pictureOf(pixels, await toPng(canvasFrom(pixels))), colours, cleaned };
}

/** A picture that was cleaned when it was opened first, as it stands in a project file. */
export async function storedPicture(image: Blob): Promise<Mark> {
  return pictureOf(await pixelsOf(addressOfBlob(image), side), image);
}

const raster = (drawing: Drawing, main: string): Pixels => {
  const context = drawShapes(drawing, "own", main, 300);
  const { width, height } = context.canvas;
  return { width, height, data: context.getImageData(0, 0, width, height).data };
};

/**
 * Adds what has to be known about a mark: what is left out of it in one
 * colour, and whether it can stand on white. Marks that were stored before
 * this was measured go through here when they are opened.
 */
export async function measured(mark: Mark): Promise<Mark> {
  if (mark.kind === "sample" || mark.look) return mark;
  if (mark.kind === "picture") return storedPicture(mark.image);
  if (mark.main === undefined) return { ...mark, ...inOneColour(mark, "#000000") };
  return { ...mark, look: { most: mark.main, ...(isRound(raster(mark, mark.main)) ? { round: true } : {}) } };
}

/** Nothing can be derived from white, so a white logo leaves the palette as it is. */
const unlessWhite = (colours: string[]): string[] | null => (isWhite(colours[0]) ? null : colours);

/** The five colours of a mark, read again from its pixels, or null when it is white. */
export async function coloursOf(mark: Mark): Promise<string[] | null> {
  if (mark.kind === "picture") return unlessWhite(palette((await pixelsOf(addressOfBlob(mark.image), 600)).data));
  const drawing = shapesOf(mark);
  if (!drawing) throw new ToolError("No visible colours. Choose a different image.");
  return unlessWhite(palette(raster(drawing, (mark.kind === "shapes" && mark.main) || "#000000").data));
}

/** How the browser draws a word in some typeface inside of a picture, where the fonts of this page do not count. */
async function drawnIn(family: string): Promise<string> {
  const text = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="60"><text x="4" y="40" font-size="30" font-family="${family}">HamburgWie@0123</text></svg>`;
  const { data } = await pixelsOf(addressOfBlob(new Blob([text], { type: "image/svg+xml" })));
  return data.join();
}
/** The first typeface that a drawing asks for and that is neither in the file nor on this device. */
async function missingFace(svg: SVGSVGElement): Promise<string | null> {
  for (const face of facesIn(svg).slice(0, 6)) {
    const name = face.replace(/[<>&"']/g, "");
    const pairs = await Promise.all(["serif", "monospace"].map(async (other) => (await drawnIn(`'${name}', ${other}`)) === (await drawnIn(other))));
    if (pairs.every(Boolean)) return face;
  }
  return null;
}

/** What the visitor should know about a logo that can hardly be seen on white. */
function light(mark: Mark, colours: string[] | null): string | null {
  if (!colours) return "It is white, so your palette stays as it is. On white the guide shows it in black.";
  return toneOnWhite({ mark, colours }) === "own" ? null : "Its colours are too weak for white, so on white the guide shows it in black.";
}

export async function readLogo(file: File): Promise<Logo> {
  if (file.size > largest) throw new ToolError("This file is larger than 32 MB. Export the logo smaller.");
  if (!file.size) throw new ToolError("This file is empty.");
  const name = nameFrom(file.name);
  const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
  if (!isSvg) {
    const { mark, cleaned, ...found } = await markFromPicture(addressOfBlob(file));
    const colours = unlessWhite(found.colours);
    return { mark, colours, name, note: light(mark, colours) ?? (cleaned ? "Its white background was removed." : null) };
  }
  const { svg, lost } = cleanSvg(await file.text());
  const warning = lost ? "A part of the file was left out, because it is a web page or loads something. Check whether anything is missing." : null;
  const outlines = readOutlines(svg);
  if (outlines) {
    const mark = await measured({ kind: "shapes", ...outlines });
    const colours = await coloursOf(mark);
    return { mark, colours, name, note: warning ?? light(mark, colours) };
  }
  const face = await missingFace(svg);
  // The browser draws it once, large.
  const { width, height } = svg.viewBox.baseVal;
  const scale = side / Math.max(width, height);
  svg.setAttribute("width", String(width * scale));
  svg.setAttribute("height", String(height * scale));
  const address = addressOfBlob(new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }));
  // Pictures and fonts inside of a drawing may arrive a moment after the drawing itself.
  await loadImage(address).catch(() => undefined);
  const { mark, ...found } = await markFromPicture(address);
  const colours = unlessWhite(found.colours);
  const letters = face && t("The typeface {name} is not on this device, so the letters look different. Turn them into outlines in your drawing program and save the file again.", { name: face });
  return { mark, colours, name, note: letters ?? warning ?? light(mark, colours) ?? "It uses gradients, masks or live text, so it is kept as a picture." };
}
