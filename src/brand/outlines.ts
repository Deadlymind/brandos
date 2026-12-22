// SVG logos: made safe, taken apart by the browser, and kept as plain
// outlines, so that they stay sharp in every size and can change colour.
import { boundsOf, chain, type Matrix, move, parsePath, scaleOf, type Segment } from "@/files/path";
import { drawn, matrixOf, outlineOf, stored, tintOf, writeSegments } from "@/files/svg";
import { luminance, rgb } from "./colour";
import { ToolError } from "./errors";
import type { Shape } from "./model";

const unsafe = "script,foreignObject,iframe,object,embed,audio,video,animate,animateMotion,animateTransform,set,discard,handler,listener";

/** Reads an SVG and removes everything that could run, move or load something. */
export function cleanSvg(text: string): SVGSVGElement {
  const page = new DOMParser().parseFromString(text, "image/svg+xml");
  const root = page.documentElement;
  if (page.querySelector("parsererror") || root.localName !== "svg") throw new ToolError("This SVG file is damaged. Export it again and try once more.");
  for (const element of page.querySelectorAll(unsafe)) element.remove();
  for (const element of [root, ...root.querySelectorAll("*")]) {
    for (const { name, value } of [...element.attributes]) {
      const local = /^\s*(#|data:image\/(png|jpe?g|webp|gif);)/i.test(value);
      if (/^on/i.test(name) || (/(^|:)href$/i.test(name) && !local) || /url\(\s*(?!['"]?#)/i.test(value)) element.removeAttribute(name);
    }
    if (element.localName === "style") element.textContent = (element.textContent ?? "").replace(/@import[^;]*;?/gi, "").replace(/url\(\s*(?!['"]?#)[^)]*\)/gi, "none");
  }
  const svg = root as unknown as SVGSVGElement;
  if (!svg.hasAttribute("viewBox")) {
    const [width, height] = ["width", "height"].map((name) => Number.parseFloat(svg.getAttribute(name) ?? ""));
    svg.setAttribute("viewBox", `0 0 ${width > 0 ? width : 300} ${height > 0 ? height : 150}`);
  }
  const [, , width, height] = (svg.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
  if (!(width > 0 && height > 0)) throw new ToolError("This SVG file has no size. Export it again and try once more.");
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  return svg;
}

/** Puts copies in the place of `<use>`, so that every shape can be asked where it stands. */
function unfold(root: SVGSVGElement): boolean {
  for (let round = 0; round < 6; round += 1) {
    const uses = [...root.querySelectorAll("use")].filter((use) => !use.closest(stored));
    if (!uses.length) return true;
    if (uses.length > 400) return false;
    for (const use of uses) {
      const name = (use.getAttribute("href") ?? use.getAttribute("xlink:href") ?? "").trim().slice(1);
      const target = name ? root.querySelector(`#${CSS.escape(name)}`) : null;
      if (!target || target.localName === "symbol" || target.contains(use)) {
        if (target) return false;
        use.remove();
        continue;
      }
      const group = root.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "g");
      for (const { name: key, value } of [...use.attributes]) if (!/^(x|y|width|height|(xlink:)?href)$/.test(key)) group.setAttribute(key, value);
      const [x, y] = ["x", "y"].map((key) => Number.parseFloat(use.getAttribute(key) ?? "0") || 0);
      group.setAttribute("transform", `${use.getAttribute("transform") ?? ""} translate(${x} ${y})`);
      const copy = target.cloneNode(true) as Element;
      copy.removeAttribute("id");
      group.append(copy);
      use.replaceWith(group);
    }
  }
  return false;
}

/** Design programs wrap a whole drawing in a clip as large as the page. That one does nothing. */
function harmless(value: string, root: SVGSVGElement): boolean {
  if (!value || value === "none") return true;
  const name = value.match(/^url\("?#([^")]+)"?\)$/)?.[1];
  const clip = name ? root.querySelector(`#${CSS.escape(name)}`) : null;
  const [only] = clip?.children ?? [];
  if (!clip || clip.children.length !== 1 || only.localName !== "rect" || only.hasAttribute("transform")) return false;
  const { x, y, width, height } = root.viewBox.baseVal;
  const box = boundsOf(parsePath(outlineOf(only)));
  return box.x <= x + 0.01 && box.y <= y + 0.01 && box.x + box.width >= x + width - 0.01 && box.y + box.height >= y + height - 0.01;
}

type Raw = { path: Segment[]; fill: string | null; rule?: "evenodd"; stroke?: string; line?: number; cap?: Shape["cap"]; join?: Shape["join"] };

function collect(root: SVGSVGElement): Raw[] | null {
  const found: Raw[] = [];
  const home = root.getScreenCTM()?.inverse();
  if (!home) return null;
  const back: Matrix = [home.a, home.b, home.c, home.d, home.e, home.f];
  if ([...root.querySelectorAll("text,image")].some((element) => !element.closest(stored) && element.getClientRects().length)) return null;
  for (const element of root.querySelectorAll<SVGGraphicsElement>(drawn)) {
    if (element.closest(stored) || !element.getClientRects().length) continue;
    const style = getComputedStyle(element);
    if (style.visibility === "hidden") continue;
    // Anything that plain outlines cannot say sends the whole file to be kept as a picture.
    for (let up: Element | null = element; up; up = up === root ? null : up.parentElement) {
      const { opacity, filter, maskImage, clipPath, mixBlendMode } = getComputedStyle(up);
      if (Number(opacity) < 0.98 || filter !== "none" || !(maskImage === "none" || maskImage === "") || mixBlendMode !== "normal" || up.hasAttribute("mask") || !harmless(clipPath, root)) return null;
    }
    if (style.fill.startsWith("url(") || style.stroke.startsWith("url(") || (style.stroke !== "none" && style.strokeDasharray !== "none")) return null;
    const fill = element.localName === "line" ? null : tintOf(style.fill);
    const stroke = Number.parseFloat(style.strokeWidth) > 0 ? tintOf(style.stroke) : null;
    const covers = [fill && fill.alpha * Number(style.fillOpacity), stroke && stroke.alpha * Number(style.strokeOpacity)];
    if (covers.some((cover) => cover !== null && cover > 0.02 && cover < 0.98)) return null;
    const [filled, lined] = covers.map((cover) => cover !== null && cover >= 0.98);
    if (!filled && !lined) continue;
    const matrix = chain(back, matrixOf(element));
    const path = move(parsePath(outlineOf(element)), matrix);
    if (!path.length) continue;
    const one: Raw = { path, fill: filled && fill ? fill.hex : null };
    if (style.fillRule === "evenodd") one.rule = "evenodd";
    if (lined && stroke) {
      one.stroke = stroke.hex;
      one.line = Number.parseFloat(style.strokeWidth) * scaleOf(matrix);
      if (style.strokeLinecap !== "butt") one.cap = style.strokeLinecap as Shape["cap"];
      if (style.strokeLinejoin !== "miter") one.join = style.strokeLinejoin as Shape["join"];
    }
    found.push(one);
    if (found.length > 3000) return null;
  }
  return found;
}

const apart = (a: string, b: string): number => Math.hypot(...rgb(a).map((value, at) => value - rgb(b)[at]));

/**
 * The outlines of an SVG, cut to their own size with the longer side 100
 * units long. Null when the file uses gradients, masks, letters or pictures.
 */
export function readOutlines(svg: SVGSVGElement): { width: number; height: number; shapes: Shape[]; main?: string } | null {
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;width:1000px;height:1000px;pointer-events:none";
  host.setAttribute("aria-hidden", "true");
  // In a shadow tree the styles of the file cannot reach the page, nor the other way round.
  const shadow = host.attachShadow({ mode: "open" });
  document.body.append(host);
  try {
    const root = document.importNode(svg, true);
    root.style.color = "#000";
    shadow.append(root);
    const raw = unfold(root) ? collect(root) : null;
    if (!raw) return null;
    const page = root.viewBox.baseVal;
    const [bottom] = raw;
    if (raw.length > 1 && bottom.fill && !bottom.stroke && luminance(bottom.fill) > 0.8) {
      const box = boundsOf(bottom.path);
      // A sheet of white behind everything is paper and not part of the logo.
      if (bottom.path.length <= 6 && box.width >= page.width * 0.98 && box.height >= page.height * 0.98) raw.shift();
    }
    let [left, top, right, low] = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY];
    for (const { path, line = 0 } of raw) {
      const box = boundsOf(path);
      left = Math.min(left, box.x - line / 2);
      top = Math.min(top, box.y - line / 2);
      right = Math.max(right, box.x + box.width + line / 2);
      low = Math.max(low, box.y + box.height + line / 2);
    }
    if (!(right > left && low > top)) return null;
    const scale = 100 / Math.max(right - left, low - top);
    const colours = [...new Set(raw.flatMap(({ fill, stroke }) => [fill, stroke ?? null]).filter((colour) => colour !== null))];
    // A logo in one colour follows the main colour of the brand from now on.
    const plain = colours.every((colour) => apart(colour, colours[0]) < 40);
    const paint = (colour: string | null) => (colour && plain ? "brand" : colour);
    const shapes = raw.map(({ path, fill, stroke, line, ...rest }): Shape => {
      const shape: Shape = { ...rest, d: writeSegments(move(path, [scale, 0, 0, scale, -left * scale, -top * scale])), fill: paint(fill) };
      return stroke ? { ...shape, stroke: paint(stroke) ?? undefined, line: +((line ?? 1) * scale).toFixed(3) } : shape;
    });
    if (shapes.reduce((sum, shape) => sum + shape.d.length, 0) > 1.5e6) return null;
    return { width: +((right - left) * scale).toFixed(3), height: +((low - top) * scale).toFixed(3), shapes, ...(plain ? { main: colours[0] } : {}) };
  } finally {
    host.remove();
  }
}
