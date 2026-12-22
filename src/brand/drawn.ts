// The mark by itself, as outlines and as pictures: in its own colours, in
// black, in white, and as an icon on a square of the main colour.
import { addressOfBlob, canvasOf, loadImage } from "@/files/pictures";
import { inkOn } from "./colour";
import { type Drawing, fitMark, isCut, type Mark, ratioOf, type Shape, shapesOf } from "./model";

/** "own" for the colours of the mark, or one colour for everything. */
export type Tone = "own" | string;

const attributes = ({ d, fill, rule, stroke, line, cap, join }: Shape, paint: (colour: string) => string): string =>
  `<path d="${d}" fill="${fill ? paint(fill) : "none"}"${rule ? ' fill-rule="evenodd"' : ""}${stroke ? ` stroke="${paint(stroke)}" stroke-width="${line ?? 1}"${cap ? ` stroke-linecap="${cap}"` : ""}${join ? ` stroke-linejoin="${join}"` : ""}` : ""}/>`;

const hasCuts = ({ shapes }: Drawing): boolean => shapes.some(({ fill, stroke }) => [fill, stroke].some((colour) => colour && isCut(colour, shapes)));

function outlines(drawing: Drawing, tone: Tone, main: string): string {
  const { width, height, shapes } = drawing;
  if (tone === "own") return shapes.map((shape) => attributes(shape, (colour) => (colour === "brand" ? main : colour))).join("");
  if (!hasCuts(drawing)) return shapes.map((shape) => attributes(shape, () => tone)).join("");
  // In one colour, light details are holes: what lies behind the logo shows through them.
  return `<mask id="holes" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">${shapes.map((shape) => attributes(shape, (colour) => (isCut(colour, shapes) ? "#000000" : "#ffffff"))).join("")}</mask><path d="M0 0H${width}V${height}H0Z" fill="${tone}" mask="url(#holes)"/>`;
}

/** An SVG file of the mark, or null when it is made of pixels. */
export function logoSvg(mark: Mark, tone: Tone, main: string): string | null {
  const drawing = shapesOf(mark);
  if (!drawing) return null;
  const { width, height } = drawing;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 5}" height="${height * 5}" viewBox="0 0 ${width} ${height}">${outlines(drawing, tone, main)}</svg>\n`;
}

/** Draws outlines with the longer side this many pixels long. */
export function drawShapes({ width, height, shapes }: Drawing, tone: Tone, main: string, size: number): CanvasRenderingContext2D {
  const scale = size / Math.max(width, height);
  const context = canvasOf(width * scale, height * scale);
  context.scale(scale, scale);
  const paint = (colour: string): string => {
    const cut = tone !== "own" && isCut(colour, shapes);
    context.globalCompositeOperation = cut ? "destination-out" : "source-over";
    return tone !== "own" ? (cut ? "#000000" : tone) : colour === "brand" ? main : colour;
  };
  for (const { d, fill, rule, stroke, line, cap, join } of shapes) {
    const path = new Path2D(d);
    if (fill) {
      context.fillStyle = paint(fill);
      context.fill(path, rule ?? "nonzero");
    }
    if (stroke) {
      context.strokeStyle = paint(stroke);
      context.lineWidth = line ?? 1;
      context.lineCap = cap ?? "butt";
      context.lineJoin = join ?? "miter";
      context.stroke(path);
    }
  }
  return context;
}

export async function logoCanvas(mark: Mark, tone: Tone, main: string, size: number): Promise<HTMLCanvasElement> {
  const drawing = shapesOf(mark);
  if (drawing) return drawShapes(drawing, tone, main, size).canvas;
  if (mark.kind !== "picture") throw new Error("This mark cannot be drawn.");
  const flat = (tone !== "own" || mark.plain) && mark.stencil;
  const picture = await loadImage(addressOfBlob(flat || mark.image));
  const scale = size / Math.max(mark.width, mark.height);
  const context = canvasOf(mark.width * scale, mark.height * scale);
  const { width, height } = context.canvas;
  context.imageSmoothingQuality = "high";
  context.drawImage(picture, 0, 0, width, height);
  if (flat) {
    context.globalCompositeOperation = "source-in";
    context.fillStyle = tone === "own" ? main : tone;
    context.fillRect(0, 0, width, height);
  }
  return context.canvas;
}

/** A square of the main colour with the mark on it. `part` is the share of the area that the mark covers. */
export async function iconCanvas(mark: Mark, main: string, size: number, part: number): Promise<HTMLCanvasElement> {
  const context = canvasOf(size, size);
  context.fillStyle = main;
  context.fillRect(0, 0, size, size);
  const fit = fitMark(ratioOf(mark), size, size, part);
  // Drawn larger first, because small pictures are where thin lines get lost.
  const logo = await logoCanvas(mark, inkOn(main), main, Math.max(fit.width, fit.height) * (size < 200 ? 4 : 1));
  context.imageSmoothingQuality = "high";
  context.drawImage(logo, (size - fit.width) / 2, (size - fit.height) / 2, fit.width, fit.height);
  return context.canvas;
}

export function iconSvg(mark: Mark, main: string, part: number): string | null {
  const drawing = shapesOf(mark);
  if (!drawing) return null;
  const fit = fitMark(ratioOf(mark), 100, 100, part);
  const near = (value: number) => +value.toFixed(3);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M0 0H100V100H0Z" fill="${main}"/><g transform="translate(${near((100 - fit.width) / 2)} ${near((100 - fit.height) / 2)}) scale(${near(fit.width / drawing.width)})">${outlines(drawing, inkOn(main), main)}</g></svg>\n`;
}
