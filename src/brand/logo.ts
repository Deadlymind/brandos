// From a file to a mark: finds out what kind of picture it is, cleans it and
// reads its colours.
import { addressOfBlob, canvasFrom, canvasOf, pixelsOf, toPng } from "@/files/pictures";
import type { Pixels } from "@/files/sheet";
import { palette, rgb } from "./colour";
import { ToolError } from "./errors";
import { type Mark, nameFrom, type Shape } from "./model";
import { cleanSvg, readOutlines } from "./outlines";
import { contentOf, isOneColour, removeGround, stencilOf } from "./pixels";

export type Logo = { mark: Mark; colours: string[]; name: string; /** What was changed on the way in. */ note: string | null };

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
  const stencil = stencilOf(pixels);
  const image = await toPng(canvasFrom(pixels));
  return {
    mark: { kind: "picture", width: pixels.width, height: pixels.height, image, stencil: stencil ? await toPng(canvasFrom(stencil)) : null, plain: stencil !== null && isOneColour(pixels, rgb(colours[0])) },
    colours,
    cleaned,
  };
}

/** Draws outlines small, to see how much of each colour there is. */
export function drawShapes(width: number, height: number, shapes: readonly Shape[], main: string, size: number): CanvasRenderingContext2D {
  const scale = size / Math.max(width, height);
  const context = canvasOf(width * scale, height * scale);
  context.scale(scale, scale);
  const colour = (value: string) => (value === "brand" ? main : value);
  for (const { d, fill, rule, stroke, line, cap, join } of shapes) {
    const path = new Path2D(d);
    if (fill) {
      context.fillStyle = colour(fill);
      context.fill(path, rule ?? "nonzero");
    }
    if (stroke) {
      context.strokeStyle = colour(stroke);
      context.lineWidth = line ?? 1;
      context.lineCap = cap ?? "butt";
      context.lineJoin = join ?? "miter";
      context.stroke(path);
    }
  }
  return context;
}

export async function readLogo(file: File): Promise<Logo> {
  if (file.size > largest) throw new ToolError("This file is larger than 32 MB. Export the logo smaller.");
  if (!file.size) throw new ToolError("This file is empty.");
  const name = nameFrom(file.name);
  const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
  if (!isSvg) {
    const { mark, colours, cleaned } = await markFromPicture(addressOfBlob(file));
    return { mark, colours, name, note: cleaned ? "Its white background was removed." : null };
  }
  const svg = cleanSvg(await file.text());
  const outlines = readOutlines(svg);
  if (outlines) {
    const { main = "#000000", ...drawing } = outlines;
    const context = drawShapes(drawing.width, drawing.height, drawing.shapes, main, 300);
    const colours = palette(context.getImageData(0, 0, context.canvas.width, context.canvas.height).data);
    return { mark: { kind: "shapes", ...drawing }, colours, name, note: null };
  }
  // The browser draws it once, large.
  const { width, height } = svg.viewBox.baseVal;
  const scale = side / Math.max(width, height);
  svg.setAttribute("width", String(width * scale));
  svg.setAttribute("height", String(height * scale));
  const drawing = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" });
  const { mark, colours } = await markFromPicture(addressOfBlob(drawing));
  return { mark, colours, name, note: "It uses gradients, masks or live text, so it is kept as a picture." };
}
