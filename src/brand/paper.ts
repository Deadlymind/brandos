// What a logo file needs before it can stand on any page: the white ground
// goes away, and empty margins are cut off.
import type { Pixels } from "@/files/sheet";
import type { Rgb } from "./colour";
import { isPhoto } from "./photo";
import { apart } from "./pixels";

/** Only light grounds are paper. A white sign on a red square is a logo with a red square. */
const isPaper = (data: Uint8ClampedArray, at: number): boolean => 0.2126 * data[at] + 0.7152 * data[at + 1] + 0.0722 * data[at + 2] > 205;

/** Without a colour of its own, apart from the tint that paper may have. */
const isNeutral = (data: Uint8ClampedArray, at: number): boolean => Math.max(data[at], data[at + 1], data[at + 2]) - Math.min(data[at], data[at + 1], data[at + 2]) < 50;
/** How much of the edge has to have the same colour before a coloured ground is taken for paper. */
const whole = 0.96;

/** The light colour that most of the edge of a picture has, and how much of the edge that is. Null when there is none, or when the edge is empty already. */
export function paperOf({ width, height, data }: Pixels): { colour: Rgb; share: number } | null {
  const edge: number[] = [];
  for (let x = 0; x < width; x += 1) edge.push(x, x + (height - 1) * width);
  for (let y = 1; y < height - 1; y += 1) edge.push(y * width, y * width + width - 1);
  const solid = edge.filter((at) => data[at * 4 + 3] > 250);
  if (solid.length < edge.length * 0.98) return null;
  const most = (fits: (data: Uint8ClampedArray, at: number) => boolean): { colour: Rgb; share: number } | null => {
    const tones = new Map<number, number[]>();
    for (const at of solid) {
      if (!isPaper(data, at * 4) || !fits(data, at * 4)) continue;
      const tone = (data[at * 4] >> 4) * 256 + (data[at * 4 + 1] >> 4) * 16 + (data[at * 4 + 2] >> 4);
      const alike = tones.get(tone);
      if (alike) alike.push(at);
      else tones.set(tone, [at]);
    }
    if (!tones.size) return null;
    const best = [...tones.values()].reduce((a, b) => (b.length > a.length ? b : a));
    const middle = (channel: number): number => best.map((at) => data[at * 4 + channel]).sort((a, b) => a - b)[best.length >> 1];
    const colour: Rgb = [middle(0), middle(1), middle(2)];
    return { colour, share: solid.filter((at) => apart(data, at * 4, colour) < 20).length / solid.length };
  };
  const all = most(() => true);
  // Yellow letters that touch the edge are no paper, however much of it they take.
  return !all || all.share >= whole ? all : most(isNeutral);
}

/** A JPEG leaves pale crumbs on the paper around a logo. On a dark ground they would be seen, so they go with the paper. */
function dust({ width, height, data }: Pixels, seen: Uint8Array, ground: Rgb): void {
  const most = Math.max(4, Math.max(width, height) / 40);
  const known = new Uint8Array(seen.length);
  for (let start = 0; start < seen.length; start += 1) {
    if (seen[start] === 1 || known[start]) continue;
    const group = [start];
    known[start] = 1;
    let strongest = 0;
    for (let next = 0; next < group.length; next += 1) {
      const at = group[next];
      const x = at % width;
      strongest = Math.max(strongest, apart(data, at * 4, ground));
      for (const one of [x ? at - 1 : -1, x < width - 1 ? at + 1 : -1, at - width, at + width]) {
        if (one < 0 || one >= seen.length || seen[one] === 1 || known[one]) continue;
        known[one] = 1;
        group.push(one);
      }
    }
    if (group.length < most && strongest < 70) for (const at of group) seen[at] = 1;
  }
}

/**
 * Makes the paper around a logo transparent, starting at the edge, so that a
 * white eye inside of it stays white. Returns whether there was any.
 */
export function removeGround(pixels: Pixels): boolean {
  const found = paperOf(pixels);
  if (!found || found.share < 0.2) return false;
  const { width, height, data } = pixels;
  const ground = found.colour;
  // A logo that is cropped tightly touches the edge of its file here and there.
  const isTight = found.share < whole;
  if (isTight && isPhoto(pixels)) return false;
  const near = 26;
  const seen = new Uint8Array(width * height);
  const queue: number[] = [];
  const visit = (at: number) => {
    if (seen[at]) return;
    const distance = apart(data, at * 4, ground);
    if (distance < near) {
      seen[at] = 1;
      queue.push(at);
    } else seen[at] = 2;
  };
  for (let x = 0; x < width; x += 1) {
    visit(x);
    visit(x + (height - 1) * width);
  }
  for (let y = 0; y < height; y += 1) {
    visit(y * width);
    visit(y * width + width - 1);
  }
  let removed = 0;
  while (queue.length) {
    const at = queue.pop() as number;
    removed += 1;
    const x = at % width;
    if (x > 0) visit(at - 1);
    if (x < width - 1) visit(at + 1);
    if (at >= width) visit(at - width);
    if (at < width * (height - 1)) visit(at + width);
  }
  // Nothing left would mean that the file was an empty sheet.
  if (removed === width * height) return false;
  if (isTight) {
    // The white half of a flag is no paper: without it the rest would no longer come close to all four edges.
    const sides = [0, 0, 0, 0];
    for (let at = 0; at < seen.length; at += 1) {
      if (seen[at] === 1) continue;
      const x = at % width;
      const y = (at - x) / width;
      if (x < width * 0.12) sides[0] = 1;
      if (x >= width * 0.88) sides[1] = 1;
      if (y < height * 0.12) sides[2] = 1;
      if (y >= height * 0.88) sides[3] = 1;
    }
    if (sides.includes(0)) return false;
  }
  dust(pixels, seen, ground);
  for (let at = 0; at < seen.length; at += 1) if (seen[at] === 1) data[at * 4 + 3] = 0;
  // The soft edge is a mixture of logo and paper. The strongest pixel close by
  // shows how much of each: take the paper out of the colour and make the rest clear.
  const source = data.slice();
  const strength = (x: number, y: number): number => {
    let most = 0;
    for (let v = Math.max(0, y - 2); v <= Math.min(height - 1, y + 2); v += 1) {
      for (let u = Math.max(0, x - 2); u <= Math.min(width - 1, x + 2); u += 1) most = Math.max(most, apart(source, (v * width + u) * 4, ground));
    }
    return most;
  };
  for (let at = 0; at < seen.length; at += 1) {
    if (seen[at] !== 2) continue;
    const cover = apart(source, at * 4, ground) / strength(at % width, Math.floor(at / width));
    if (cover > 0.92) continue;
    for (let channel = 0; channel < 3; channel += 1) data[at * 4 + channel] = ground[channel] + (source[at * 4 + channel] - ground[channel]) / cover;
    data[at * 4 + 3] = Math.round(cover * 255);
  }
  return true;
}

/** The part of a picture that is not empty. */
export function contentOf({ width, height, data }: Pixels): { x: number; y: number; width: number; height: number } | null {
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] < 14) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      bottom = y;
    }
  }
  return right < 0 ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}
