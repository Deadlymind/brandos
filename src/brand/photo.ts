// Tells photographs from logos. A photograph stays as it is: with one colour
// nothing of it could be recognised. A logo has to be told apart also when it
// is a small JPEG full of noise, or when it runs through many colours.
import type { Pixels } from "@/files/sheet";
import { areasOf } from "./areas";
import { apart, coloursIn, step, visible } from "./pixels";

/** The picture no larger than this, every pixel the average of those that it stands for: the noise of a JPEG goes, the light and shade of a photograph stays. */
function smaller(pixels: Pixels, side: number): Pixels {
  const by = Math.ceil(Math.max(pixels.width, pixels.height) / side);
  if (by < 2) return pixels;
  const width = Math.max(1, Math.floor(pixels.width / by));
  const height = Math.max(1, Math.floor(pixels.height / by));
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const sums = [0, 0, 0, 0];
      for (let v = 0; v < Math.min(by, pixels.height); v += 1) {
        for (let u = 0; u < Math.min(by, pixels.width); u += 1) {
          const at = ((y * by + v) * pixels.width + x * by + u) * 4;
          const alpha = pixels.data[at + 3];
          for (let channel = 0; channel < 3; channel += 1) sums[channel] += pixels.data[at + channel] * alpha;
          sums[3] += alpha;
        }
      }
      const at = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel += 1) data[at + channel] = sums[3] ? sums[channel] / sums[3] : 0;
      data[at + 3] = sums[3] / (Math.min(by, pixels.height) * Math.min(by, pixels.width));
    }
  }
  return { width, height, data };
}

/** The largest groups of like colours, no more than three. */
function mainColours(bins: ReadonlyMap<number, number>): number[][] {
  const main: number[][] = [];
  for (const [bin] of [...bins].sort((one, other) => other[1] - one[1])) {
    const colour = middleOf(bin);
    if (main.length < 3 && main.every((one) => between(one, colour) > 48)) main.push(colour);
  }
  return main;
}
const binOf = (data: Uint8ClampedArray, at: number): number => (data[at] >> 4) * 256 + (data[at + 1] >> 4) * 16 + (data[at + 2] >> 4);
const middleOf = (bin: number): number[] => [bin >> 8, (bin >> 4) & 15, bin & 15].map((part) => part * 16 + 8);
const between = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** How much of these colours is close to one of the main ones. */
function nearMain(bins: ReadonlyMap<number, number>): number {
  const main = mainColours(bins);
  let near = 0;
  let all = 0;
  for (const [bin, count] of bins) {
    all += count;
    if (main.some((one) => between(one, middleOf(bin)) <= 40)) near += count;
  }
  return all ? near / all : 1;
}

/** What the areas of a picture are like: do several large ones touch each other, and how far are their pixels from their average colour? */
function areasIn(pixels: Pixels): { isBroken: boolean; drift: number } {
  const { of, list, seams } = areasOf(coloursIn(pixels), pixels.data, 5);
  const all = list.reduce((sum, { size }) => sum + size, 0);
  let drift = 0;
  let counted = 0;
  for (let at = 0; at < of.length; at += 1) {
    if (of[at] < 0 || pixels.data[at * 4 + 3] < 250) continue;
    drift += apart(pixels.data, at * 4, list[of[at]].colour);
    counted += 1;
  }
  return { isBroken: seams.length > 0 && list.filter(({ size }) => size > all * 0.002).length > 3, drift: counted ? drift / counted : 0 };
}

/**
 * A photograph has many colours that change from place to place, also within
 * its areas, and it fills its frame or has very many tones. The areas of a
 * colourful logo are even, and the ones of a gradient do not touch each other.
 */
export function isPhoto(pixels: Pixels): boolean {
  const small = smaller(pixels, 240);
  const { width, height, data } = small;
  const bins = new Map<number, number>();
  const rim = new Map<number, number>();
  const tones = new Uint8Array(32_768);
  let seen = 0;
  let solid = 0;
  let grey = 0;
  let pairs = 0;
  let soft = 0;
  let hard = 0;
  let many = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const at = (y * width + x) * 4;
      if (data[at + 3] >= visible) seen += 1;
      if (data[at + 3] < 250) continue;
      solid += 1;
      if (Math.max(data[at], data[at + 1], data[at + 2]) - Math.min(data[at], data[at + 1], data[at + 2]) < 20) grey += 1;
      const bin = binOf(data, at);
      bins.set(bin, (bins.get(bin) ?? 0) + 1);
      if (!x || !y || x === width - 1 || y === height - 1) rim.set(bin, (rim.get(bin) ?? 0) + 1);
      const tone = (data[at] >> 3) * 1024 + (data[at + 1] >> 3) * 32 + (data[at + 2] >> 3);
      if (tones[tone] < 3) {
        tones[tone] += 1;
        if (tones[tone] === 3) many += 1;
      }
      if (x === width - 1 || data[at + 7] < 250) continue;
      const away = step(data, at, at + 4);
      pairs += 1;
      if (away >= 1600) hard += 1;
      else if (away > 6) soft += 1;
    }
  }
  // In black and white there are far fewer tones to tell apart.
  const isGrey = grey > solid * 0.95;
  if (!pairs || soft < pairs * 0.12 || hard > pairs * 0.25 || nearMain(bins) > (isGrey ? 0.97 : 0.86)) return false;
  // Up to all four edges, and those are not all of one colour.
  const [first] = [...rim].sort((one, other) => other[1] - one[1]);
  const even = first ? [...rim].reduce((sum, [bin, count]) => (between(middleOf(bin), middleOf(first[0])) <= 40 ? sum + count : sum), 0) / [...rim.values()].reduce((sum, count) => sum + count, 0) : 1;
  const fills = seen > width * height * 0.97 && even < 0.8;
  if (!fills && many < (isGrey ? 24 : 400)) return false;
  const { isBroken, drift } = areasIn(small);
  return drift > 15 && (isBroken || many > 700);
}
