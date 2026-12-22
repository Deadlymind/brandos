// What a logo file needs before it can stand on any page: the white ground
// goes away, empty margins are cut off, and a stencil is made for versions in
// one colour.
import type { Pixels } from "@/files/sheet";

type Colour = [number, number, number];
const apart = (data: Uint8ClampedArray, at: number, [r, g, b]: Colour): number => Math.hypot(data[at] - r, data[at + 1] - g, data[at + 2] - b);

/** The one colour around the edge of a picture, or null when the edge is empty or mixed. */
export function groundOf({ width, height, data }: Pixels): Colour | null {
  const edge: number[] = [];
  for (let x = 0; x < width; x += 1) edge.push(x, x + (height - 1) * width);
  for (let y = 1; y < height - 1; y += 1) edge.push(y * width, y * width + width - 1);
  const solid = edge.filter((at) => data[at * 4 + 3] > 250);
  if (solid.length < edge.length * 0.98) return null;
  const middle = (channel: number): number => solid.map((at) => data[at * 4 + channel]).sort((a, b) => a - b)[solid.length >> 1];
  const ground: Colour = [middle(0), middle(1), middle(2)];
  const same = solid.filter((at) => apart(data, at * 4, ground) < 20);
  return same.length >= solid.length * 0.96 ? ground : null;
}

/** Only light grounds are paper. A white sign on a red square is a logo with a red square. */
const isPaper = ([r, g, b]: Colour): boolean => 0.2126 * r + 0.7152 * g + 0.0722 * b > 205;

/**
 * Makes the paper around a logo transparent, starting at the edge, so that a
 * white eye inside of it stays white. Returns whether there was any.
 */
export function removeGround(pixels: Pixels): boolean {
  const ground = groundOf(pixels);
  if (!ground || !isPaper(ground)) return false;
  const { width, height, data } = pixels;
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
    data[at * 4 + 3] = 0;
    const x = at % width;
    if (x > 0) visit(at - 1);
    if (x < width - 1) visit(at + 1);
    if (at >= width) visit(at - width);
    if (at < width * (height - 1)) visit(at + width);
  }
  // Nothing left would mean that the file was an empty sheet.
  if (removed === width * height) {
    for (let at = 3; at < data.length; at += 4) data[at] = 255;
    return false;
  }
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

/**
 * The logo as a cut-out, white where there is colour and empty where there was
 * none. Light details inside, such as white letters on a red sign, are cut out
 * too. Null when nothing recognisable would be left, as with a photograph.
 */
export function stencilOf({ width, height, data }: Pixels): Pixels | null {
  const depth = new Float32Array(width * height);
  const steps = new Uint32Array(442);
  let seen = 0;
  for (let at = 0; at < depth.length; at += 1) {
    if (data[at * 4 + 3] < 128) continue;
    depth[at] = apart(data, at * 4, [255, 255, 255]);
    steps[Math.min(441, Math.floor(depth[at]))] += 1;
    seen += 1;
  }
  if (!seen) return null;
  // Compared with the strong parts of the logo, not with black: a yellow logo counts as well.
  let strong = 441;
  for (let rest = seen * 0.12; strong > 0 && rest > 0; strong -= 1) rest -= steps[strong];
  if (strong < 24) {
    // A white logo on nothing: all of it is the logo.
    depth.fill(1);
    strong = 1;
  }
  const out = new Uint8ClampedArray(data.length).fill(255);
  let kept = 0;
  let solid = 0;
  for (let at = 0; at < depth.length; at += 1) {
    const share = Math.min(1, Math.max(0, (depth[at] / strong - 0.14) / 0.2));
    const alpha = data[at * 4 + 3] >= 128 ? data[at * 4 + 3] * share : data[at * 4 + 3];
    out[at * 4 + 3] = alpha;
    if (alpha > 128) kept += 1;
    if (data[at * 4 + 3] > 250) solid += 1;
  }
  const area = width * height;
  return solid > area * 0.985 && kept > area * 0.93 ? null : { width, height, data: out };
}

/** Whether a logo is drawn in one colour, give or take the softness of its edges. */
export function isOneColour({ data }: Pixels, main: Colour): boolean {
  let seen = 0;
  let same = 0;
  for (let at = 0; at < data.length; at += 4) {
    if (data[at + 3] < 200) continue;
    seen += 1;
    if (apart(data, at, main) < 48) same += 1;
  }
  return seen > 0 && same / seen > 0.97;
}
