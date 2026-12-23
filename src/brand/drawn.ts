// The mark by itself, as outlines and as pictures: in its own colours, in
// black, in white, and as an icon on a square of the main colour.
import { addressOfBlob, canvasOf, loadImage } from "@/files/pictures";
import { inkOn } from "./colour";
import { type Air, type Drawing, fitMark, isSolid, type Mark, ratioOf, type Shape, shapesOf } from "./model";

/** "own" for the colours of the mark, or one colour for everything. */
export type Tone = "own" | string;

const written = ({ d, rule, line, cap, join, miter }: Shape, fill: string, stroke: string | null): string =>
  `<path d="${d}" fill="${fill}"${rule ? ' fill-rule="evenodd"' : ""}${stroke ? ` stroke="${stroke}" stroke-width="${line ?? 1}"${cap ? ` stroke-linecap="${cap}"` : ""}${join ? ` stroke-linejoin="${join}"` : ""}${miter ? ` stroke-miterlimit="${miter}"` : ""}` : ""}/>`;

/**
 * One outline as it is drawn with a single colour: first the line that keeps
 * it apart from its neighbour, if there is one, then the outline itself.
 * `paint` is the colour, `ground` stands for what shows through the holes.
 */
export function inOne(shape: Shape, paint: string, ground: string): { shape: Shape; fill: string | null; stroke: string | null }[] {
  const { fill, stroke, out, lineOut, apart, line = 0 } = shape;
  const whole = { shape, fill: fill ? (out ? ground : paint) : null, stroke: stroke ? (lineOut ? ground : paint) : null };
  if (!apart) return [whole];
  return [{ shape: { ...shape, line: line + 2 * apart, cap: undefined, join: "round" }, fill: null, stroke: (stroke ? lineOut : out) ? paint : ground }, whole];
}
const hasHoles = ({ shapes }: Drawing): boolean => shapes.some(({ out, lineOut, apart }) => out || lineOut || apart);

function outlines(drawing: Drawing, tone: Tone, main: string): string {
  const { width, height, shapes } = drawing;
  const own = (colour: string | null | undefined) => (colour === "brand" ? main : (colour ?? null));
  if (tone === "own") return shapes.map((shape) => written(shape, own(shape.fill) ?? "none", own(shape.stroke))).join("");
  const one = (paint: string, ground: string) => shapes.flatMap((shape) => inOne(shape, paint, ground)).map(({ shape, fill, stroke }) => written(shape, fill ?? "none", stroke)).join("");
  if (!hasHoles(drawing)) return one(tone, tone);
  // What lies behind the logo shows through its holes.
  return `<mask id="holes" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">${one("#ffffff", "#000000")}</mask><path d="M0 0H${width}V${height}H0Z" fill="${tone}" mask="url(#holes)"/>`;
}

/** An SVG file of the mark, or null when it is made of pixels. */
export function logoSvg(mark: Mark, tone: Tone, main: string): string | null {
  const drawing = shapesOf(mark);
  if (!drawing) return null;
  const { width, height } = drawing;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 5}" height="${height * 5}" viewBox="0 0 ${width} ${height}">${outlines(drawing, isSolid(mark) ? "own" : tone, main)}</svg>\n`;
}

/** Draws one outline. A colour that is null is not drawn, and "" makes a hole. */
export function trace(context: CanvasRenderingContext2D, { d, rule, line, cap, join, miter }: Shape, fill: string | null, stroke: string | null): void {
  const path = new Path2D(d);
  const take = (colour: string): string => {
    context.globalCompositeOperation = colour ? "source-over" : "destination-out";
    return colour || "#000000";
  };
  if (fill !== null) {
    context.fillStyle = take(fill);
    context.fill(path, rule ?? "nonzero");
  }
  if (stroke !== null) {
    context.strokeStyle = take(stroke);
    context.lineWidth = line ?? 1;
    context.lineCap = cap ?? "butt";
    context.lineJoin = join ?? "miter";
    // A canvas would let corners reach out further than an SVG does.
    context.miterLimit = miter ?? 4;
    context.stroke(path);
  }
}

/** Draws outlines with the longer side this many pixels long. */
export function drawShapes({ width, height, shapes }: Drawing, tone: Tone, main: string, size: number): CanvasRenderingContext2D {
  const scale = size / Math.max(width, height);
  const context = canvasOf(width * scale, height * scale);
  context.scale(scale, scale);
  const own = (colour: string | null | undefined) => (colour === "brand" ? main : (colour ?? null));
  for (const shape of shapes) {
    if (tone === "own") trace(context, shape, own(shape.fill), own(shape.stroke));
    else for (const one of inOne(shape, tone, "")) trace(context, one.shape, one.fill, one.stroke);
  }
  return context;
}

export async function logoCanvas(mark: Mark, tone: Tone, main: string, size: number): Promise<HTMLCanvasElement> {
  const drawing = shapesOf(mark);
  if (drawing) return drawShapes(drawing, isSolid(mark) ? "own" : tone, main, size).canvas;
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

/** `part` is the share of the square that the mark covers. */
export type Icon = Air & { size: number; part: number };

/** A square of the main colour with the mark on it. */
export async function iconCanvas(mark: Mark, main: string, { size, part, ...air }: Icon): Promise<HTMLCanvasElement> {
  const context = canvasOf(size, size);
  context.fillStyle = main;
  context.fillRect(0, 0, size, size);
  const fit = fitMark(ratioOf(mark), size, size, part, air);
  // Drawn larger first, because small pictures are where thin lines get lost.
  const logo = await logoCanvas(mark, inkOn(main), main, Math.max(fit.width, fit.height) * (size < 200 ? 4 : 1));
  context.imageSmoothingQuality = "high";
  context.drawImage(logo, (size - fit.width) / 2, (size - fit.height) / 2, fit.width, fit.height);
  return context.canvas;
}

export function iconSvg(mark: Mark, main: string, { part, ...air }: Omit<Icon, "size">): string | null {
  const drawing = shapesOf(mark);
  if (!drawing) return null;
  const fit = fitMark(ratioOf(mark), 100, 100, part, air);
  const near = (value: number) => +value.toFixed(3);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M0 0H100V100H0Z" fill="${main}"/><g transform="translate(${near((100 - fit.width) / 2)} ${near((100 - fit.height) / 2)}) scale(${near(fit.width / drawing.width)})">${outlines(drawing, isSolid(mark) ? "own" : inkOn(main), main)}</g></svg>\n`;
}
