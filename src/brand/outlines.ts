// SVG logos: made safe, taken apart by the browser, and kept as plain
// outlines, so that they stay sharp in every size and can change colour.
import { boundsOf, chain, type Matrix, move, parsePath, scaleOf, type Segment } from "@/files/path";
import { drawn, matrixOf, outlineOf, stored, tintOf, writeSegments } from "@/files/svg";
import { apart, isWhite, luminance } from "./colour";
import { ToolError } from "./errors";
import type { Shape } from "./model";

const space = "http://www.w3.org/2000/svg";
const unsafe = "script,foreignObject,iframe,object,embed,audio,video,animate,animateMotion,animateTransform,set,discard,handler,listener";
/** Those of them that somebody would miss. A drawing program leaves notes to itself in the rest. */
const seen = "foreignObject:not([requiredExtensions]),iframe,object,embed,video";

/** An SVG as a document. Code that was copied out of a web page has no namespace, which only the reader for web pages forgives. */
function parse(text: string): SVGSVGElement {
  const page = new DOMParser().parseFromString(text, "image/svg+xml");
  const strict = page.querySelector("parsererror") ? null : page.documentElement;
  const root = strict?.localName === "svg" && strict.namespaceURI === space ? strict : /<svg[\s>]/i.test(text) ? new DOMParser().parseFromString(text, "text/html").querySelector("svg") : null;
  if (!root?.childElementCount) throw new ToolError("This SVG file is damaged. Export it again and try once more.");
  return root as unknown as SVGSVGElement;
}

/** Lays a drawing out beside the page. In a shadow tree the styles of the file cannot reach the page, nor the other way round. */
function laidOut<T>(svg: SVGSVGElement, read: (root: SVGSVGElement, host: HTMLElement) => T): T {
  const host = document.createElement("div");
  host.style.cssText = "all:initial;color-scheme:light;position:fixed;left:-10000px;top:0;width:1000px;height:1000px;pointer-events:none";
  host.setAttribute("aria-hidden", "true");
  const shadow = host.attachShadow({ mode: "open" });
  document.body.append(host);
  try {
    const root = document.importNode(svg, true);
    root.style.color = "#000";
    shadow.append(root);
    return read(root, host);
  } finally {
    host.remove();
  }
}

const units: Record<string, number> = { "": 1, px: 1, mm: 96 / 25.4, cm: 96 / 2.54, in: 96, pt: 96 / 72, pc: 16 };
/** "210mm" in the units of a drawing. 0 when it says nothing, as with "100%". */
export function lengthOf(value: string | null): number {
  const [, number = "", unit = ""] = value?.trim().match(/^([\d.]+)([a-z]*)$/i) ?? [];
  return Number(number) * (units[unit.toLowerCase()] ?? 0) || 0;
}

/** Reads an SVG and removes everything that could run, move or load something. `lost` tells whether anything of that could be seen. */
export function cleanSvg(text: string): { svg: SVGSVGElement; lost: boolean } {
  const svg = parse(text);
  let lost = [...svg.querySelectorAll(seen)].some((element) => element.childElementCount || element.localName !== "foreignObject");
  for (const element of svg.querySelectorAll(unsafe)) element.remove();
  for (const element of [svg, ...svg.querySelectorAll("*")]) {
    for (const { name, value } of [...element.attributes]) {
      const local = /^\s*(#|data:image\/(png|jpe?g|webp|gif);)/i.test(value);
      const loads = /(^|:)href$/i.test(name) && !local;
      if (loads && /^(image|use)$/.test(element.localName)) lost = true;
      if (/^on/i.test(name) || loads || /url\(\s*(?!['"]?#)/i.test(value)) element.removeAttribute(name);
      // A logo has one look, whatever the device of the visitor prefers.
      else if (name === "media") element.setAttribute(name, steady(value));
    }
    // Fonts inside of the file may stay: they are part of the drawing and cannot do anything.
    if (element.localName === "style") element.textContent = steady((element.textContent ?? "").replace(/@import[^;]*;?/gi, "").replace(/url\(\s*(?!['"]?(#|data:(font\/|application\/(x-)?font|application\/octet-stream)))[^)]*\)/gi, "none"));
  }
  if (!svg.hasAttribute("viewBox")) {
    const [width, height] = ["width", "height"].map((name) => lengthOf(svg.getAttribute(name)));
    if (width && height) svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    else {
      // Without any size the drawing itself tells how large it is. Lines reach a little further than their outline.
      const box = laidOut(svg, (root) => root.getBBox());
      const more = Math.max(box.width, box.height) * 0.05;
      svg.setAttribute("viewBox", `${box.x - more} ${box.y - more} ${box.width + 2 * more} ${box.height + 2 * more}`);
    }
  }
  const [, , width, height] = (svg.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
  if (!(width > 0 && height > 0)) throw new ToolError("This SVG file has no size. Export it again and try once more.");
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  return { svg, lost };
}
/** Rules for a dark or a light device become rules that never or always hold. */
const steady = (css: string): string => css.replace(/prefers-color-scheme\s*:\s*(dark|light)/gi, (_, scheme: string) => (scheme.toLowerCase() === "dark" ? "max-width: 0px" : "min-width: 0px"));

const generic = /^(serif|sans-serif|monospace|cursive|fantasy|math|emoji|system-ui|ui-.*)$/i;
/** The typefaces that the live text of a drawing asks for, without those that the file brings along. */
export function facesIn(svg: SVGSVGElement): string[] {
  const rules = [...svg.querySelectorAll("style")].flatMap((style) => (style.textContent ?? "").match(/@font-face\s*\{[^}]*\}/gi) ?? []);
  const own = rules.filter((rule) => /url\(\s*['"]?data:/i.test(rule)).map((rule) => rule.match(/font-family\s*:\s*['"]?([^;'"}]+)/i)?.[1].trim().toLowerCase());
  const nameOf = (element: Element) => getComputedStyle(element).fontFamily.split(",")[0].trim().replace(/^['"]|['"]$/g, "");
  return laidOut(svg, (root, host) => {
    const written = [...root.querySelectorAll("text,tspan,textPath")].filter((element) => !element.closest(stored) && [...element.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()));
    return [...new Set(written.map(nameOf))].filter((name) => name && name !== nameOf(host) && !generic.test(name) && !own.includes(name.toLowerCase()));
  });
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

type Raw = { path: Segment[]; fill: string | null; stroke?: string } & Pick<Shape, "rule" | "line" | "cap" | "join" | "miter">;
/** A line has the same width on all sides only when the drawing is not stretched in one direction. */
const isEven = ([a, b, c, d]: Matrix): boolean => Math.abs(Math.hypot(a, b) - Math.hypot(c, d)) < 0.01 * Math.hypot(a, b) && Math.abs(a * c + b * d) < 0.01 * (a * a + b * b);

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
    const says = (name: string) => !["", "none"].includes(style.getPropertyValue(name));
    if (says("marker-start") || says("marker-mid") || says("marker-end") || (lined && (says("vector-effect") || !isEven(matrix)))) return null;
    const path = move(parsePath(outlineOf(element)), matrix);
    if (!path.length) continue;
    const one: Raw = { path, fill: filled && fill ? fill.hex : null };
    if (style.fillRule === "evenodd") one.rule = "evenodd";
    if (lined && stroke) {
      one.stroke = stroke.hex;
      one.line = Number.parseFloat(style.strokeWidth) * scaleOf(matrix);
      if (style.strokeLinecap !== "butt") one.cap = style.strokeLinecap as Shape["cap"];
      if (style.strokeLinejoin !== "miter") one.join = style.strokeLinejoin as Shape["join"];
      else if (Number.parseFloat(style.strokeMiterlimit) !== 4) one.miter = Number.parseFloat(style.strokeMiterlimit);
    }
    // Letters with an outline often have the line drawn first, so that it does not eat into them.
    if (one.fill && one.stroke && /^\s*(markers\s+)?stroke/.test(style.paintOrder)) {
      const { rule, ...line } = one;
      found.push({ ...line, fill: null }, { path, fill: one.fill, ...(rule ? { rule } : {}) });
    } else found.push(one);
    if (found.length > 3000) return null;
  }
  return found;
}

/**
 * The outlines of an SVG, cut to their own size with the longer side 100
 * units long. Null when the file uses gradients, masks, letters or pictures.
 */
export function readOutlines(svg: SVGSVGElement): { width: number; height: number; shapes: Shape[]; main?: string } | null {
  return laidOut(svg, (root) => {
    const all = unfold(root) ? collect(root) : null;
    if (!all) return null;
    const page = root.viewBox.baseVal;
    // What stands beside the sheet is not shown, and what reaches over its edge is cut there. Only a picture can do that.
    const over = Math.max(page.width, page.height) * 0.02;
    const boxes = new Map(all.map((one) => [one, boundsOf(one.path)]));
    const raw = all.filter((one) => {
      const box = boxes.get(one) as ReturnType<typeof boundsOf>;
      return box.x < page.x + page.width && box.x + box.width > page.x && box.y < page.y + page.height && box.y + box.height > page.y;
    });
    if (!raw.length || raw.some((one) => {
      const box = boxes.get(one) as ReturnType<typeof boundsOf>;
      return box.x < page.x - over || box.y < page.y - over || box.x + box.width > page.x + page.width + over || box.y + box.height > page.y + page.height + over;
    })) return null;
    const [bottom] = raw;
    if (raw.length > 1 && bottom.fill && !bottom.stroke && luminance(bottom.fill) > 0.8) {
      const box = boundsOf(bottom.path);
      // A sheet of white behind everything is paper and not part of the logo.
      if (bottom.path.length <= 6 && box.width >= page.width * 0.98 && box.height >= page.height * 0.98) raw.shift();
    }
    let [left, top, right, low] = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY];
    for (const one of raw) {
      const box = boxes.get(one) as ReturnType<typeof boundsOf>;
      const { line = 0 } = one;
      left = Math.min(left, box.x - line / 2);
      top = Math.min(top, box.y - line / 2);
      right = Math.max(right, box.x + box.width + line / 2);
      low = Math.max(low, box.y + box.height + line / 2);
    }
    if (!(right > left && low > top)) return null;
    const scale = 100 / Math.max(right - left, low - top);
    const colours = [...new Set(raw.flatMap(({ fill, stroke }) => [fill, stroke ?? null]).filter((colour) => colour !== null))];
    // A logo in one colour follows the main colour of the brand from now on. A white one stays white: what it looks like on paper is not known.
    const plain = colours.every((colour) => apart(colour, colours[0]) < 12) && !isWhite(colours[0]);
    const paint = (colour: string | null) => (colour && plain ? "brand" : colour);
    const shapes = raw.map(({ path, fill, stroke, line, ...rest }): Shape => {
      const shape: Shape = { ...rest, d: writeSegments(move(path, [scale, 0, 0, scale, -left * scale, -top * scale])), fill: paint(fill) };
      return stroke ? { ...shape, stroke: paint(stroke) ?? undefined, line: +((line ?? 1) * scale).toFixed(3) } : shape;
    });
    if (shapes.reduce((sum, shape) => sum + shape.d.length, 0) > 1.5e6) return null;
    return { width: +((right - left) * scale).toFixed(3), height: +((low - top) * scale).toFixed(3), shapes, ...(plain ? { main: colours[0] } : {}) };
  });
}
