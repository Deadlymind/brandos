// Reads shapes from an SVG that the browser has laid out.
import { type Matrix, type Segment } from "./path";
import type { Tint } from "./sheet";

/** The elements that draw something with an outline. */
export const drawn = "path,rect,circle,ellipse,line,polyline,polygon";
/** Places whose content only shows when something else refers to it. */
export const stored = "defs,clipPath,mask,symbol,marker,pattern";

const ellipse = (x: number, y: number, rx: number, ry: number): string => `M${x - rx} ${y}A${rx} ${ry} 0 0 1 ${x + rx} ${y}A${rx} ${ry} 0 0 1 ${x - rx} ${y}Z`;

/** Any shape in the notation of a path. */
export function outlineOf(element: Element): string {
  const value = (name: string): number => {
    const length = (element as unknown as Record<string, SVGAnimatedLength | undefined>)[name];
    return length?.baseVal?.value ?? 0;
  };
  switch (element.localName) {
    case "path":
      return element.getAttribute("d") ?? "";
    case "rect": {
      const [x, y, width, height] = ["x", "y", "width", "height"].map(value);
      if (!(width > 0 && height > 0)) return "";
      const rx = Math.min(width / 2, element.hasAttribute("rx") ? value("rx") : value("ry"));
      const ry = Math.min(height / 2, element.hasAttribute("ry") ? value("ry") : value("rx"));
      if (!rx || !ry) return `M${x} ${y}H${x + width}V${y + height}H${x}Z`;
      return `M${x + rx} ${y}H${x + width - rx}A${rx} ${ry} 0 0 1 ${x + width} ${y + ry}V${y + height - ry}A${rx} ${ry} 0 0 1 ${x + width - rx} ${y + height}H${x + rx}A${rx} ${ry} 0 0 1 ${x} ${y + height - ry}V${y + ry}A${rx} ${ry} 0 0 1 ${x + rx} ${y}Z`;
    }
    case "circle":
      return value("r") > 0 ? ellipse(value("cx"), value("cy"), value("r"), value("r")) : "";
    case "ellipse":
      return value("rx") > 0 && value("ry") > 0 ? ellipse(value("cx"), value("cy"), value("rx"), value("ry")) : "";
    case "line":
      return `M${value("x1")} ${value("y1")}L${value("x2")} ${value("y2")}`;
    default: {
      const points = (element.getAttribute("points") ?? "").match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi) ?? [];
      const pairs = Array.from({ length: Math.floor(points.length / 2) }, (_, index) => `${points[index * 2]} ${points[index * 2 + 1]}`);
      return pairs.length ? `M${pairs.join("L")}${element.localName === "polygon" ? "Z" : ""}` : "";
    }
  }
}

/** Where the element stands in the window. */
export function matrixOf(element: SVGGraphicsElement): Matrix {
  const { a, b, c, d, e, f } = element.getScreenCTM() ?? new DOMMatrix();
  return [a, b, c, d, e, f];
}

let probe: CanvasRenderingContext2D | null | undefined;
/** A colour as the browser reports it, or null for "nothing" and for patterns. */
export function tintOf(value: string): Tint | null {
  if (!value || value === "none" || value === "transparent" || value.startsWith("url(")) return null;
  let found = value.match(/^rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)(?:[,/ ]+([\d.]+%?))?\)$/);
  if (!found) {
    // Newer notations: let a pixel tell.
    probe ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!probe) return null;
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = "#000";
    probe.fillStyle = value;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    found = ["", String(r), String(g), String(b), String(a / 255)];
  }
  const alpha = found[4] === undefined ? 1 : found[4].endsWith("%") ? Number.parseFloat(found[4]) / 100 : Number(found[4]);
  if (alpha <= 0) return null;
  return { hex: `#${found.slice(1, 4).map((part) => Number(part).toString(16).padStart(2, "0")).join("")}`, alpha };
}

const near = (value: number): string => String(+value.toFixed(3));
/** Back to the notation of SVG, with three decimals. */
export const writeSegments = (path: readonly Segment[]): string =>
  path
    .map((one) => (one.kind === "Z" ? "Z" : one.kind === "C" ? `C${near(one.x1)} ${near(one.y1)} ${near(one.x2)} ${near(one.y2)} ${near(one.x)} ${near(one.y)}` : `${one.kind}${near(one.x)} ${near(one.y)}`))
    .join("");
