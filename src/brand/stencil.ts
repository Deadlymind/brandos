// What is known about a logo once its file was read: how it looks in one
// colour, whether it can stand on white, and whether it has an upright.
import type { Pixels } from "@/files/sheet";
import { type Area, type Areas, areasOf, onWhite } from "./areas";
import { faint, type Rgb } from "./colour";
import { isPhoto } from "./photo";
import { apart, coloursIn, shareOf, visible } from "./pixels";

/** Missing in marks that were stored before it was measured, see `measured` in logo.ts. */
export type Look = {
  /** The colour of its largest part. */
  most: string;
  /** Parts of it would be lost on white: a light logo, made for dark grounds. */
  pale?: true;
  /** It looks the same when it is turned a little. */
  round?: true;
  /** In one colour nothing of it could be recognised. Pictures have no stencil then. */
  blank?: true;
};

/** How opaque the logo is where it is strongest. A logo at half strength is still a logo. */
function strongest(data: Uint8ClampedArray): number {
  const steps = new Uint32Array(256);
  let all = 0;
  for (let at = 3; at < data.length; at += 4) {
    if (data[at] < visible) continue;
    steps[data[at]] += 1;
    all += 1;
  }
  let top = 255;
  for (let rest = all * 0.02; top > visible && rest > 0; top -= 1) rest -= steps[top];
  return all ? Math.min(255, top + 1) : 255;
}

/** How wide the line between two areas is, on a logo whose longer side is this long. Thin parts keep most of their width. */
export const gapOf = (side: number, { size, outline }: Pick<Area, "size" | "outline">): number => Math.max(side * 0.004, Math.min(side * 0.014, size / outline));

/**
 * The logo as a cut-out, white where one colour is painted and empty where the
 * ground shows. Null when the logo fills its frame and nothing would be left.
 */
export function cutOut({ width, height, data }: Pixels, { of, list, seams }: Areas, shadows: Uint8Array): Pixels | null {
  const out = new Uint8ClampedArray(data.length).fill(255);
  const gain = 255 / strongest(data);
  const painted = 1;
  const hole = 2;
  const total = of.length;
  const kind = new Uint8Array(total);
  for (let at = 0; at < total; at += 1) if (of[at] >= 0) kind[at] = list[of[at]].out ? hole : painted;
  /** Everything within a few pixels, by place. */
  const around = (at: number, reach: number, see: (other: number, away: number) => void) => {
    const x = at % width;
    const y = (at - x) / width;
    for (let v = Math.max(0, y - reach); v <= Math.min(height - 1, y + reach); v += 1) for (let u = Math.max(0, x - reach); u <= Math.min(width - 1, x + reach); u += 1) see(v * width + u, Math.hypot(u - x, v - y));
  };
  // Pixels that have another kind close by.
  const mixed = new Uint8Array(total);
  const mark = (other: number) => {
    mixed[other] = 1;
  };
  for (let at = 0; at < total; at += 1) {
    const right = at % width < width - 1 ? kind[at + 1] : kind[at];
    const below = at + width < total ? kind[at + width] : kind[at];
    if (right !== kind[at] || below !== kind[at]) around(at, 2, mark);
  }
  /** Of the pixels of one kind, the colour that is furthest from the average of the other kind: no mixture any more. */
  const pure = (places: number[], others: number[]): Rgb => {
    const middle = [0, 1, 2].map((channel) => others.reduce((sum, place) => sum + data[place * 4 + channel], 0) / others.length) as Rgb;
    const best = places.reduce((a, b) => (apart(data, b * 4, middle) > apart(data, a * 4, middle) ? b : a));
    return [data[best * 4], data[best * 4 + 1], data[best * 4 + 2]];
  };
  for (let at = 0; at < total; at += 1) {
    const alpha = data[at * 4 + 3] * gain;
    let share = kind[at] === painted ? 1 : 0;
    if (alpha && mixed[at] && !shadows[at]) {
      const near: number[][] = [[], [], []];
      around(at, 2, (other) => near[kind[other]].push(other));
      // Faint pixels are the end of what is next to them. All others are a mixture of the two sides.
      if (!kind[at]) share = near[painted].length >= near[hole].length ? 1 : 0;
      else if (near[painted].length && near[hole].length) share = Math.min(1, Math.max(0, shareOf(data, at * 4, pure(near[hole], near[painted]), pure(near[painted], near[hole]))));
    }
    out[at * 4 + 3] = alpha * share;
  }
  for (const { from, to } of seams) {
    // Somebody who cuts a stencil leaves such a line as well: a gap between two painted parts, a bridge between two holes.
    const gap = gapOf(Math.max(width, height), list[from]);
    for (let at = 0; at < of.length; at += 1) {
      if (of[at] !== to) continue;
      const x = at % width;
      if (!((x && of[at - 1] === from) || (x < width - 1 && of[at + 1] === from) || of[at - width] === from || of[at + width] === from)) continue;
      around(at, Math.ceil(gap + 1), (other, away) => {
        if (of[other] !== from) return;
        const alpha = data[other * 4 + 3] * gain;
        const far = alpha * Math.min(1, Math.max(0, away - gap));
        out[other * 4 + 3] = list[from].out ? Math.max(out[other * 4 + 3], alpha - far) : Math.min(out[other * 4 + 3], far);
      });
    }
  }
  let kept = 0;
  for (let at = 3; at < out.length; at += 4) if (out[at] > 128) kept += 1;
  return kept > width * height * 0.996 ? null : { width, height, data: out };
}

const hexOf = (colour: Rgb): string => `#${colour.map((value) => Math.round(value).toString(16).padStart(2, "0")).join("")}`;

/** Turned by a part of a circle it covers itself again: a ring, a wheel, a flower with many petals. */
export function isRound({ width, height, data }: Pixels): boolean {
  const fine = 72;
  const cell = Math.max(width, height) / fine;
  const grid = new Float32Array(fine * fine * 4);
  const edge = [(width - cell * fine) / 2, (height - cell * fine) / 2];
  for (let v = 0; v < fine; v += 1) {
    for (let u = 0; u < fine; u += 1) {
      // Four samples for each place are enough to blur the edges.
      for (const [dx, dy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        const x = Math.floor(edge[0] + (u + dx) * cell);
        const y = Math.floor(edge[1] + (v + dy) * cell);
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const at = (y * width + x) * 4;
        const part = data[at + 3] / 255 / 4;
        for (let channel = 0; channel < 3; channel += 1) grid[(v * fine + u) * 4 + channel] += data[at + channel] * part;
        grid[(v * fine + u) * 4 + 3] += 255 * part;
      }
    }
  }
  const middle = (fine - 1) / 2;
  const turned = (parts: number): number => {
    const angle = (2 * Math.PI) / parts;
    let changed = 0;
    let all = 0;
    for (let v = 0; v < fine; v += 1) {
      for (let u = 0; u < fine; u += 1) {
        const x = middle + (u - middle) * Math.cos(angle) - (v - middle) * Math.sin(angle);
        const y = middle + (u - middle) * Math.sin(angle) + (v - middle) * Math.cos(angle);
        const [left, top] = [Math.floor(x), Math.floor(y)];
        let off = 0;
        let most = 0;
        for (let channel = 0; channel < 4; channel += 1) {
          let value = 0;
          for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
            if (left + a < 0 || top + b < 0 || left + a >= fine || top + b >= fine) continue;
            value += grid[((top + b) * fine + left + a) * 4 + channel] * (a ? x - left : 1 - x + left) * (b ? y - top : 1 - y + top);
          }
          const here = grid[(v * fine + u) * 4 + channel];
          off += (here - value) ** 2;
          most = Math.max(most, here, value);
        }
        changed += Math.sqrt(off);
        all += most;
      }
    }
    return all ? changed / all : 0;
  };
  return Array.from({ length: 11 }, (_, at) => at + 8).some((parts) => turned(parts) < 0.13);
}

/** What the areas of a logo say about it. */
export function lookOf(pixels: Pixels, { list }: Areas): Look {
  const all = list.reduce((sum, { size }) => sum + size, 0);
  const share = (fits: (area: Area) => boolean) => list.reduce((sum, area) => (fits(area) ? sum + area.size : sum), 0) / all;
  const drawn = list.filter(({ out }) => !out);
  const largest = (drawn.length ? drawn : list).reduce((a, b) => (b.size > a.size ? b : a));
  // White parts that stand free are lost on white paper. So is a logo without any strong colour.
  const pale = share(({ colour, out }) => !out && onWhite(colour) < faint) > 0.015 || share(({ colour }) => onWhite(colour) >= 2) < 0.1;
  return { most: hexOf(largest.colour), ...(pale ? { pale } : {}), ...(isRound(pixels) ? { round: true } : {}) };
}

/** The version in one colour, whether the logo has only one anyway, and its look. */
export function readPixels(pixels: Pixels): { stencil: Pixels | null; plain: boolean; look: Look } {
  const map = coloursIn(pixels);
  if (!map.flat.length || isPhoto(pixels)) return { stencil: null, plain: false, look: { most: map.flat.length ? hexOf(map.flat[0].colour) : "#808080", ...(isRound(pixels) ? { round: true } : {}) } };
  const areas = areasOf(map, pixels.data, Math.max(5, (Math.max(pixels.width, pixels.height) / 280) ** 2));
  const stencil = cutOut(pixels, areas, map.shadows);
  // A red dot at the end of a black name is a second colour, however small it is.
  const all = map.flat.reduce((sum, { pixels: count }) => sum + count, 0);
  const few = Math.max(12, all * 0.0005);
  const plain = stencil !== null && map.strays < all * 0.02 && map.flat.slice(1).every(({ pixels: count }) => count < few) && onWhite(map.flat[0].colour) >= faint;
  return { stencil, plain, look: lookOf(pixels, areas) };
}
