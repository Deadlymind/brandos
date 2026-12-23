// Reads a page back from the browser's own layout. Whatever the style sheet
// has placed becomes a list of shapes, pictures and words with exact places,
// so that a file looks like the page on screen without a second layout engine.
import { boxPath, chain, type Matrix, move, parsePath, scaleOf } from "./path";
import { pixelsOf } from "./pictures";
import { type Letter, runsOf } from "./runs";
import { coloured, type Op, type Pixels, type Sheet, type Tint, type Word } from "./sheet";
import { drawn, matrixOf, outlineOf, stored, tintOf } from "./svg";

type Waiting = { address: string; use: (pixels: Pixels) => Op; at: number };

class Reader {
  readonly ops: Op[] = [];
  readonly waiting: Waiting[] = [];
  private readonly meter = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
  constructor(
    private readonly left: number,
    private readonly top: number,
    /** Units of the page per pixel on screen. */
    private readonly unit: number,
  ) {}

  private readonly x = (value: number) => (value - this.left) * this.unit;
  private readonly y = (value: number) => (value - this.top) * this.unit;

  element(element: Element): void {
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") return;
    if (element instanceof SVGSVGElement) {
      this.svg(element);
      return;
    }
    if (!(element instanceof HTMLElement)) return;
    const { transform } = style;
    if (transform === "none") {
      this.box(element, style);
      return;
    }
    // Turned or stretched: read it straight, and move the result.
    const [ox, oy] = style.transformOrigin.split(" ").map(Number.parseFloat);
    const own = element.style.transform;
    element.style.transform = "none";
    const box = element.getBoundingClientRect();
    const cx = this.x(box.left + ox);
    const cy = this.y(box.top + oy);
    const { a, b, c, d, e, f } = new DOMMatrix(transform);
    this.ops.push({ kind: "begin", matrix: chain([1, 0, 0, 1, cx, cy], chain([a, b, c, d, e * this.unit, f * this.unit], [1, 0, 0, 1, -cx, -cy])) });
    this.box(element, getComputedStyle(element));
    this.ops.push({ kind: "end" });
    element.style.transform = own;
  }

  private box(element: HTMLElement, style: CSSStyleDeclaration): void {
    const rect = element.getBoundingClientRect();
    const [x, y, width, height] = [this.x(rect.left), this.y(rect.top), rect.width * this.unit, rect.height * this.unit];
    const round = style.borderTopLeftRadius;
    const radius = round.endsWith("%") ? (Number.parseFloat(round) / 100) * Math.min(width, height) : Number.parseFloat(round) * this.unit;
    const outline = parsePath(boxPath(x, y, width, height, radius));
    const fill = tintOf(style.backgroundColor);
    const stencil = style.maskImage.match(/^url\("?(.*?)"?\)$/)?.[1];
    if (stencil) {
      if (fill) this.picture(stencil, (pixels) => ({ kind: "stencil", pixels, matrix: [width, 0, 0, height, x, y], tint: fill }));
      return;
    }
    if (fill && width && height) this.ops.push({ kind: "path", path: outline, fill });
    if (element instanceof HTMLImageElement) {
      this.picture(element.currentSrc || element.src, (pixels) => ({ kind: "image", pixels, matrix: [width, 0, 0, height, x, y] }));
      return;
    }
    this.borders(style, x, y, width, height, radius);
    const cut = style.overflowX !== "visible";
    if (cut) this.ops.push({ kind: "begin", clip: outline });
    for (const child of element.childNodes) {
      if (child instanceof Text) this.text(child, style);
      else if (child instanceof Element) this.element(child);
    }
    if (cut) this.ops.push({ kind: "end" });
  }

  private borders(style: CSSStyleDeclaration, x: number, y: number, width: number, height: number, radius: number): void {
    const side = (name: "Top" | "Right" | "Bottom" | "Left") => ({ wide: style[`border${name}Style`] === "none" ? 0 : Number.parseFloat(style[`border${name}Width`]) * this.unit, tint: tintOf(style[`border${name}Color`]) });
    const [top, right, bottom, left] = [side("Top"), side("Right"), side("Bottom"), side("Left")];
    if (radius && top.wide && top.tint) {
      const half = top.wide / 2;
      this.ops.push({ kind: "path", path: parsePath(boxPath(x + half, y + half, width - top.wide, height - top.wide, radius - half)), stroke: top.tint, line: top.wide });
      return;
    }
    const strip = (wide: number, tint: Tint | null, path: string) => {
      if (wide && tint) this.ops.push({ kind: "path", path: parsePath(path), fill: tint });
    };
    strip(top.wide, top.tint, boxPath(x, y, width, top.wide));
    strip(right.wide, right.tint, boxPath(x + width - right.wide, y, right.wide, height));
    strip(bottom.wide, bottom.tint, boxPath(x, y + height - bottom.wide, width, bottom.wide));
    strip(left.wide, left.tint, boxPath(x, y, left.wide, height));
  }

  private picture(address: string, use: (pixels: Pixels) => Op): void {
    this.waiting.push({ address, use, at: this.ops.length });
    this.ops.push({ kind: "path", path: [] });
  }

  private svg(root: SVGSVGElement): void {
    const box = root.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const cut = getComputedStyle(root).overflowX !== "visible";
    if (cut) this.ops.push({ kind: "begin", clip: parsePath(boxPath(this.x(box.left), this.y(box.top), box.width * this.unit, box.height * this.unit)) });
    for (const element of root.querySelectorAll<SVGGraphicsElement>(drawn)) {
      if (element.closest(stored)) continue;
      const style = getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const matrix: Matrix = chain([this.unit, 0, 0, this.unit, -this.left * this.unit, -this.top * this.unit], matrixOf(element));
      const path = move(parsePath(outlineOf(element)), matrix);
      if (!path.length) continue;
      const fixed = style.getPropertyValue("vector-effect") === "non-scaling-stroke";
      const stroke = tintOf(style.stroke);
      const scale = fixed ? this.unit : scaleOf(matrix);
      const dash = style.strokeDasharray === "none" ? undefined : style.strokeDasharray.split(/[, ]+/).map((part) => Number.parseFloat(part) * scale);
      this.ops.push({
        kind: "path",
        path,
        rule: style.fillRule === "evenodd" ? "evenodd" : undefined,
        fill: element.localName === "line" ? undefined : (tintOf(style.fill) ?? undefined),
        ...(stroke ? { stroke, line: Number.parseFloat(style.strokeWidth) * scale, dash, cap: style.strokeLinecap as "butt", join: style.strokeLinejoin as "miter", miter: Number.parseFloat(style.strokeMiterlimit) || undefined } : {}),
      });
    }
    if (cut) this.ops.push({ kind: "end" });
  }

  private text(node: Text, style: CSSStyleDeclaration): void {
    if (!node.data.trim()) return;
    const tint = tintOf(style.color);
    if (!tint) return;
    // An accent may be a sign of its own. Fonts have it as one with its letter.
    const whole = node.data.normalize("NFC");
    if (node.data !== whole) node.data = whole;
    const range = document.createRange();
    const size = Number.parseFloat(style.fontSize);
    const font = (pixels: number) => `${style.fontStyle} ${style.fontWeight} ${pixels}px ${style.fontFamily}`;
    const setting = font(100);
    this.meter.font = setting;
    const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = this.meter.measureText("x");
    const family = (style.fontFamily.match(/^\s*(?:"([^"]*)"|'([^']*)'|([^,]*))/)?.slice(1).find(Boolean) ?? "").trim();
    const weight = Number(style.fontWeight);
    const signs: (Letter | null)[] = [];
    let at = 0;
    for (const sign of node.data) {
      const start = at;
      at += sign.length;
      if (/\s/.test(sign)) {
        signs.push(null);
        continue;
      }
      range.setStart(node, start);
      range.setEnd(node, at);
      const { left, right, top, bottom } = range.getBoundingClientRect();
      // Signs without a width only count inside of a word.
      if (left < right || signs.at(-1) || coloured.test(sign)) signs.push({ sign, left, right, top, bottom });
    }
    for (const { letters, back, goesOn } of runsOf(signs)) {
      const left = Math.min(...letters.map((one) => one.left));
      const right = Math.max(...letters.map((one) => one.right));
      const { top, bottom } = letters[0];
      const above = ((bottom - top) * ascent) / (ascent + descent);
      const word: Word = {
        kind: "text",
        text: letters.map((one) => one.sign).join(""),
        x: this.x(left),
        y: this.y(top + above),
        width: (right - left) * this.unit,
        above: above * this.unit,
        below: (bottom - top - above) * this.unit,
        size: size * this.unit,
        steps: letters.map((one, index) => ((letters[index + 1]?.left ?? one.right) - one.left) * this.unit),
        family,
        weight,
        axes: style.fontVariationSettings,
        tint,
        font: (units) => setting.replace("100px", `${units}px`),
        back,
        goesOn,
      };
      this.ops.push(word);
    }
  }
}

export type PictureCache = Map<string, Promise<Pixels>>;
/**
 * Reads one page. `width` is the width of the page in its own units. Pages
 * that share a cache also share their pictures, which then go into a file once.
 */
export async function readSheet(page: HTMLElement, width: number, title: string, pictures: PictureCache = new Map()): Promise<Sheet> {
  const box = page.getBoundingClientRect();
  const reader = new Reader(box.left, box.top, width / box.width);
  reader.element(page);
  await Promise.all(
    reader.waiting.map(async ({ address, use, at }) => {
      let pixels = pictures.get(address);
      if (!pixels) {
        pixels = pixelsOf(address);
        pictures.set(address, pixels);
      }
      reader.ops[at] = use(await pixels);
    }),
  );
  return { title, width, height: (box.height * width) / box.width, ops: reader.ops };
}
