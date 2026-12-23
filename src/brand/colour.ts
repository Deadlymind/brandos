// Colour arithmetic: contrast as WCAG defines it, OKLCH for changes that look
// even to the eye, and the five colours of a brand.
import { ToolError } from "./errors";

export type Rgb = [red: number, green: number, blue: number];
export const white = "#ffffff";
export const black = "#000000";

export const rgb = (hex: string): Rgb => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)) as Rgb;

const toHex = (channels: readonly number[]): string =>
  `#${channels
    .map((value) =>
      Math.round(Math.min(255, Math.max(0, value)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

/** "#abc", "ABCDEF" and " #AbCdEf " all become "#aabbcc" and "#abcdef". Anything else is null. */
export function hex(input: string): string | null {
  const text = input.trim().replace(/^#/, "").toLowerCase();
  if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/.test(text)) return null;
  return `#${text.length === 3 ? [...text].map((digit) => digit + digit).join("") : text}`;
}

const linear = (value: number): number => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const encoded = (value: number): number => (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055);

/** Relative luminance, 0 for black and 1 for white. */
export const luminanceOf = ([red, green, blue]: Rgb): number => 0.2126 * linear(red / 255) + 0.7152 * linear(green / 255) + 0.0722 * linear(blue / 255);
export const luminance = (colour: string): number => luminanceOf(rgb(colour));

/** Contrast ratio of two colours, from 1 to 21. */
export function ratio(a: string, b: string): number {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** The black of this site, a little softer than the pure black of the guide. */
export const soft = "#141414";
/** Below this contrast a colour is white to the eye. */
export const faint = 1.12;
export const isWhite = (colour: string): boolean => ratio(colour, white) < faint;

/** White where white can carry text, else black. One of them always reaches 4.5:1. */
export const inkOn = (ground: string): string => (ratio(ground, white) >= 4.5 ? white : black);

/* OKLCH: lightness 0 to 1, chroma 0 to about 0.32, hue in degrees. */

export type Lch = { l: number; c: number; h: number };

export function toLch(colour: string): Lch {
  const [r, g, b] = rgb(colour).map((value) => linear(value / 255));
  const long = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const medium = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const short = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const l = 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short;
  const a = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short;
  const bb = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short;
  return { l, c: Math.hypot(a, bb), h: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360 };
}

function channels({ l, c, h }: Lch): number[] {
  const angle = (h * Math.PI) / 180;
  const a = c * Math.cos(angle);
  const b = c * Math.sin(angle);
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ];
}

/** The nearest colour a screen can show: lightness and hue stay, chroma gives way. */
export function fromLch({ l, c, h }: Lch): string {
  const inside = (chroma: number) => channels({ l, c: chroma, h }).every((value) => value >= -0.0005 && value <= 1.0005);
  let chroma = c;
  if (!inside(c)) {
    let low = 0;
    let high = c;
    for (let step = 0; step < 18; step += 1) {
      const middle = (low + high) / 2;
      if (inside(middle)) low = middle;
      else high = middle;
    }
    chroma = low;
  }
  return toHex(channels({ l, c: chroma, h }).map((value) => encoded(Math.min(1, Math.max(0, value))) * 255));
}

/**
 * The contrast guard. Gives the colour back when it can be read on this
 * ground; otherwise the closest darker or lighter tone of it that can.
 */
export function readable(colour: string, ground: string, wanted = 4.5): string {
  if (ratio(colour, ground) >= wanted) return colour;
  const { l, c, h } = toLch(colour);
  const end = inkOn(ground) === white ? 1 : 0;
  let near = l;
  let far = end;
  for (let step = 0; step < 18; step += 1) {
    const middle = (near + far) / 2;
    if (ratio(fromLch({ l: middle, c, h }), ground) >= wanted) far = middle;
    else near = middle;
  }
  const found = fromLch({ l: far, c, h });
  return ratio(found, ground) >= wanted ? found : inkOn(ground);
}

/* Notations */

/** Rounds a fraction of two whole numbers, with a half going up. Calculated in whole numbers, because 42.5 is easily 42.49999 otherwise. */
const share = (part: number, whole: number): number => Math.floor((2 * part + whole) / (2 * whole));

/** Hue in degrees, saturation and lightness in percent. */
export function hsl(colour: string): [number, number, number] {
  const [r, g, b] = rgb(colour);
  const top = Math.max(r, g, b);
  const low = Math.min(r, g, b);
  const spread = top - low;
  const light = share((top + low) * 100, 510);
  if (!spread) return [0, 0, light];
  const hue = top === r ? 60 * (g - b) + (g < b ? 360 * spread : 0) : top === g ? 60 * (b - r) + 120 * spread : 60 * (r - g) + 240 * spread;
  return [share(hue, spread) % 360, share(spread * 100, 255 - Math.abs(top + low - 255)), light];
}

/** Plain arithmetic, without a print profile: a starting point for the printer, not a promise. */
export function cmyk(colour: string): [number, number, number, number] {
  const channels = rgb(colour);
  const top = Math.max(...channels);
  if (!top) return [0, 0, 0, 100];
  const [c, m, y] = channels.map((value) => share((top - value) * 100, top));
  return [c, m, y, share((255 - top) * 100, 255)];
}

/** How far two colours are from each other, from 0 to 441. */
export const apart = (a: string, b: string): number => Math.hypot(...rgb(a).map((value, at) => value - rgb(b)[at]));

/* Palettes. The five places are always the same: main, accent, light, ink, support. */

/** Four companions for one colour: a pale neighbour, a paper tone, an ink and a greyed opposite. */
export function derive(main: string): string[] {
  const { l, c, h } = toLch(main);
  // Black, white and greys have no hue to work with, so they get a yellow neighbour.
  const grey = c < 0.03;
  const colours = [
    main,
    fromLch(grey ? { l: 0.88, c: 0.16, h: 95 } : { l: 0.86, c: 0.08, h: h - 26 }),
    fromLch({ l: 0.955, c: grey ? 0 : 0.005, h }),
    fromLch({ l: 0.2, c: grey ? 0 : 0.018, h }),
    fromLch(grey ? { l: 0.62, c: 0, h } : { l: 0.6, c: 0.035, h: h + 180 }),
  ];
  // A main colour close to one of its companions would leave two places looking the same.
  for (let at = 1; at < 5; at += 1) {
    // The ink gets lighter and pale tones get darker. The greyed one moves away from the main colour.
    const way = at === 3 || (at === 4 && l < toLch(colours[4]).l) ? 1 : -1;
    for (let step = 1; step < 12 && colours.some((other, index) => index !== at && apart(other, colours[at]) < 34); step += 1) {
      const tone = toLch(colours[at]);
      colours[at] = fromLch({ ...tone, l: Math.min(0.99, Math.max(0.05, tone.l + way * 0.05)) });
    }
  }
  return colours;
}

/** The colours a logo is drawn in, most telling first, from its visible pixels. */
function found(data: Uint8ClampedArray): string[] {
  const bins = new Map<number, [number, number, number, number]>();
  let seen = 0;
  for (let at = 0; at < data.length; at += 4) {
    if (data[at + 3] < 110) continue;
    seen += 1;
    const key = (data[at] >> 5) * 64 + (data[at + 1] >> 5) * 8 + (data[at + 2] >> 5);
    const bin = bins.get(key);
    if (bin) {
      bin[0] += data[at];
      bin[1] += data[at + 1];
      bin[2] += data[at + 2];
      bin[3] += 1;
    } else bins.set(key, [data[at], data[at + 1], data[at + 2], 1]);
  }
  if (!seen) throw new ToolError("No visible colours. Choose a different image.");
  const colours: { hex: string; weight: number }[] = [];
  for (const [r, g, b, count] of [...bins.values()].sort((a, b) => b[3] - a[3])) {
    const colour = toHex([r / count, g / count, b / count]);
    // Soft edges make many small mixtures. They are not colours of the logo.
    if (count < seen * 0.004 && colours.length) continue;
    if (colours.some((other) => apart(other.hex, colour) <= 60)) continue;
    // A small red sign beside a long black name is still the red brand.
    const { l, c } = toLch(colour);
    colours.push({ hex: colour, weight: (count / seen) * (0.12 + Math.min(c, 0.2) * 5) * (l > 0.94 ? 0.2 : 1) });
    if (colours.length === 8) break;
  }
  return colours.sort((a, b) => b.weight - a.weight).map((one) => one.hex);
}

/**
 * Five brand colours from the pixels of a logo. What the logo has is used;
 * places it leaves empty are filled with companions of its main colour.
 */
export function palette(data: Uint8ClampedArray): string[] {
  const [main, ...others] = found(data);
  const own = derive(main);
  const take = (fits: (tone: Lch) => boolean, best: (a: Lch, b: Lch) => number): string | undefined => {
    const [first] = others.filter((one) => fits(toLch(one))).sort((a, b) => best(toLch(a), toLch(b)));
    if (first) others.splice(others.indexOf(first), 1);
    return first;
  };
  const light = take(({ l }) => l > 0.9, (a, b) => b.l - a.l);
  const ink = take(({ l }) => l < 0.36, (a, b) => a.l - b.l);
  const [accent, support] = others;
  const chosen = [main, accent, light, ink, support];
  const result = [main];
  for (let at = 1; at < 5; at += 1) {
    let colour = chosen[at] ?? own[at];
    // A companion may come out next to a colour the logo already has.
    for (let step = 0; step < 14 && result.some((other) => apart(other, colour) < 30); step += 1) {
      const tone = toLch(colour);
      colour = fromLch({ ...tone, l: tone.l > 0.5 ? tone.l - 0.06 : tone.l + 0.06 });
    }
    result.push(colour);
  }
  return result;
}
