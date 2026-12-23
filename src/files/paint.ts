// Draws sheets on a canvas, for PNG files.
import type { Matrix, Segment } from "./path";
import { canvasFrom, canvasOf } from "./pictures";
import { coloured, joined, type Pixels, type Sheet, type Tint, type Word } from "./sheet";
import { rgb } from "@/brand/colour";

function trace(path: readonly Segment[]): Path2D {
  const outline = new Path2D();
  for (const one of path) {
    if (one.kind === "Z") outline.closePath();
    else if (one.kind === "C") outline.bezierCurveTo(one.x1, one.y1, one.x2, one.y2, one.x, one.y);
    else if (one.kind === "M") outline.moveTo(one.x, one.y);
    else outline.lineTo(one.x, one.y);
  }
  return outline;
}
const css = ({ hex, alpha }: Tint): string => `rgba(${rgb(hex).join(", ")}, ${alpha})`;

function write(context: CanvasRenderingContext2D, word: Word): void {
  context.font = word.font(word.size);
  context.textBaseline = "alphabetic";
  context.textAlign = "left";
  if (joined.test(word.text) || coloured.test(word.text)) {
    context.direction = word.back ? "rtl" : "ltr";
    context.fillText(word.text, word.x, word.y);
    return;
  }
  // Letter by letter, at the places the browser gave them on the page.
  let { x } = word;
  [...word.text].forEach((letter, index) => {
    context.fillText(letter, x, word.y);
    x += word.steps[index];
  });
}

/** A picture in one colour. */
function tinted(pixels: Pixels, tint: Tint): HTMLCanvasElement {
  const canvas = canvasFrom(pixels);
  const context = canvas.getContext("2d") as CanvasRenderingContext2D;
  context.globalCompositeOperation = "source-in";
  context.fillStyle = css(tint);
  context.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

const place = (context: CanvasRenderingContext2D, picture: CanvasImageSource, matrix: Matrix) => {
  context.save();
  context.transform(...matrix);
  context.imageSmoothingQuality = "high";
  context.drawImage(picture, 0, 0, 1, 1);
  context.restore();
};

export function paintSheet(sheet: Sheet, width: number): HTMLCanvasElement {
  const scale = width / sheet.width;
  const context = canvasOf(width, sheet.height * scale);
  context.scale(scale, scale);
  for (const op of sheet.ops) {
    if (op.kind === "begin") {
      context.save();
      if (op.matrix) context.transform(...op.matrix);
      if (op.clip) context.clip(trace(op.clip));
    } else if (op.kind === "end") context.restore();
    else if (op.kind === "text") {
      context.fillStyle = css(op.tint);
      write(context, op);
    } else if (op.kind === "image") place(context, canvasFrom(op.pixels), op.matrix);
    else if (op.kind === "stencil") place(context, tinted(op.pixels, op.tint), op.matrix);
    else if (op.path.length) {
      const outline = trace(op.path);
      if (op.fill) {
        context.fillStyle = css(op.fill);
        context.fill(outline, op.rule ?? "nonzero");
      }
      if (op.stroke) {
        context.strokeStyle = css(op.stroke);
        context.lineWidth = op.line ?? 1;
        context.lineCap = op.cap ?? "butt";
        context.lineJoin = op.join ?? "miter";
        context.miterLimit = op.miter ?? 4;
        context.setLineDash(op.dash ?? []);
        context.stroke(outline);
      }
    }
  }
  return context.canvas;
}

/** A word as a picture, for a PDF that cannot hold its font. Four pixels for every unit of the page. */
export function wordPicture(word: Word): { pixels: Pixels; matrix: Matrix } {
  const room = word.size * 0.35;
  const width = word.width + 2 * room;
  const height = word.above + word.below + 2 * room;
  const context = canvasOf(width * 4, height * 4);
  context.scale(4, 4);
  context.fillStyle = coloured.test(word.text) ? css(word.tint) : "#000";
  write(context, { ...word, x: room, y: room + word.above });
  const { width: w, height: h } = context.canvas;
  return { pixels: { width: w, height: h, data: context.getImageData(0, 0, w, h).data }, matrix: [width, 0, 0, height, word.x - room, word.y - word.above - room] };
}
