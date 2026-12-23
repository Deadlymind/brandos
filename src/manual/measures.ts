// What the pages of the guide calculate: measures, contrast pairs and the
// colours of the wrong examples.
import { fromLch, ratio, toLch } from "@/brand/colour";
import { fitMark } from "@/brand/model";
import { locale } from "@/i18n";

/** One millimetre on a page that is 210 millimetres wide. */
export const millimetre = 600 / 210;
/** Pixels of a millimetre at 96 to the inch, which is what browsers count with. */
export const onScreen = (height: number): number => Math.round((height * 96) / 25.4);

/** Where the lines of the clear-space drawing run, all in units of the page. */
export function clearSpace(shape: number, space: number, room = 470): { width: number; height: number; gap: number } {
  const size = fitMark(shape, 330);
  const scale = Math.min(1, room / (size.width + 2 * space * size.height), room / (size.height * (1 + 2 * space)));
  return { width: size.width * scale, height: size.height * scale, gap: size.height * scale * space };
}

/** The widest row on a page, between its margins. */
export const widest = 540;

/**
 * Where a mark lies that is cut off by its cell, in units from the corner of
 * the drawing. The cell shows 30 units before that corner and 270 to the
 * right of it, and 190 below is the rule. Around two thirds of the mark can be seen.
 */
export function cutOff(shape: number): { left: number; top: number; width: number; height: number } {
  if (shape > 1.5) {
    const width = 370;
    return { left: 0, top: 95 - width / shape / 2, width, height: width / shape };
  }
  if (shape < 0.7) {
    const height = 330;
    return { left: 120 - (height * shape) / 2, top: -140, width: height * shape, height };
  }
  const { width, height } = fitMark(shape, 330, 330, 0.7);
  return { left: 84, top: 190 - height, width, height };
}

/** How many times the smallest size: that size itself, and two larger ones when the row has room for them. */
export function sizeSteps(shape: number, smallest: number): number[] {
  const most = Math.min(3, 170 / smallest, (480 / (smallest * shape) - 1.5) / 1.5);
  return most < 1.3 ? [1] : [most, (1 + most) / 2, 1];
}

/** A tone so close to the main colour that the mark drowns in it. */
export function drowning(main: string): string {
  const tone = toLch(main);
  const way = tone.l > 0.55 ? -1 : 1;
  for (let step = 0.05; step < 0.4; step += 0.02) {
    const ground = fromLch({ ...tone, l: tone.l + way * step });
    if (ratio(ground, main) > 1.32) return ground;
  }
  return "#8a8a8a";
}
/** A colour that has nothing to do with the palette. */
export function foreign(main: string): string {
  const { l, c, h } = toLch(main);
  return fromLch({ l: Math.min(0.74, Math.max(0.55, l)), c: Math.max(0.16, c), h: h + 150 });
}

export type Pair = { ground: string; ink: string; ratio: number; use: "text" | "shapes" | "none" };
/** Every colour on every other, white and black included. */
export function pairsOf(colours: readonly string[]): { all: string[]; rows: (Pair | null)[][]; count: number; text: number } {
  const every = [...colours, "#ffffff", "#000000"];
  const all = every.filter((colour, index) => every.indexOf(colour) === index);
  const rows = all.map((ground) =>
    all.map((ink): Pair | null => {
      if (ink === ground) return null;
      const value = ratio(ground, ink);
      return { ground, ink, ratio: value, use: value >= 4.5 ? "text" : value >= 3 ? "shapes" : "none" };
    }),
  );
  const pairs = rows.flat().filter((pair) => pair !== null);
  return { all, rows, count: pairs.length, text: pairs.filter((pair) => pair.use === "text").length };
}

/** Rounded down, so that 4.499 never looks like a pass. The tiny part more is for 21, which a computer gets as 20.999999. */
export const readableRatio = (value: number): string => (Math.floor(value * 100 + 1e-6) / 100).toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** The strongest pairs of the palette itself, without repeating a ground. */
export function bestPairs(colours: readonly string[], most = 3): Pair[] {
  const pairs = pairsOf(colours)
    .rows.flat()
    .filter((pair) => pair !== null)
    .filter((pair) => pair.use === "text" && colours.includes(pair.ground) && colours.includes(pair.ink));
  const chosen: Pair[] = [];
  // The main colour comes first, wherever it can carry text.
  for (const pair of pairs.sort((a, b) => Number(b.ground === colours[0]) - Number(a.ground === colours[0]) || b.ratio - a.ratio)) {
    if (chosen.length < most && !chosen.some((other) => other.ground === pair.ground)) chosen.push(pair);
  }
  return chosen;
}
