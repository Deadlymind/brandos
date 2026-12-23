// The colours of a logo: which flat ones it has, and which of them every pixel
// belongs to. Soft edges, shadows and the noise of a JPEG are no colours.
import type { Pixels } from "@/files/sheet";
import { type ColourMap, similar } from "./areas";
import type { Rgb } from "./colour";

/** How far a pixel is from a colour. */
export const apart = (data: Uint8ClampedArray, at: number, [r, g, b]: Rgb): number => Math.hypot(data[at] - r, data[at + 1] - g, data[at + 2] - b);

/** From this opacity on a pixel counts. Fainter ones are the ends of soft edges and shadows. */
export const visible = 40;
/** How far two pixels are apart, squared: this one is asked for millions of times. */
export const step = (data: Uint8ClampedArray, a: number, b: number): number => (data[a] - data[b]) ** 2 + (data[a + 1] - data[b + 1]) ** 2 + (data[a + 2] - data[b + 2]) ** 2;

/** Soft shadows and glows: see-through pixels whose neighbours are a little more or less so. The soft edge of a shape is a step instead. */
function shadowsOf({ width, height, data }: Pixels): Uint8Array {
  const total = width * height;
  const found = new Uint8Array(total);
  const queue: number[] = [];
  const isFaint = (at: number) => data[at * 4 + 3] > 0 && data[at * 4 + 3] < 250;
  const nextTo = (at: number) => [at % width ? at - 1 : -1, at % width < width - 1 ? at + 1 : -1, at - width, at + width < total ? at + width : -1].filter((one) => one >= 0);
  for (let at = 0; at < total; at += 1) {
    if (!isFaint(at)) continue;
    const steps = nextTo(at).map((one) => Math.abs(data[one * 4 + 3] - data[at * 4 + 3]));
    if (steps.filter((one) => one < 34).length < 3 || steps.every((one) => one < 2) || steps.some((one) => one > 90)) continue;
    found[at] = 1;
    queue.push(at);
  }
  // The dense middle of a shadow is even, and belongs to it all the same. A few pixels alone are no shadow.
  if (queue.length < total * 0.002) return new Uint8Array(total);
  while (queue.length) {
    const at = queue.pop() as number;
    for (const one of nextTo(at)) {
      if (found[one] || !isFaint(one) || Math.abs(data[one * 4 + 3] - data[at * 4 + 3]) >= 34) continue;
      found[one] = 1;
      queue.push(one);
    }
  }
  return found;
}

/** The flat colours of a logo, with a pixel count each, and which of them every pixel has. */
export function coloursIn(pixels: Pixels): ColourMap & { flat: { colour: Rgb; pixels: number }[]; strays: number; shadows: Uint8Array } {
  const { width, height, data } = pixels;
  const total = width * height;
  const shadows = shadowsOf(pixels);
  const isFlat = new Uint8Array(total);
  const bins = new Map<number, [number, number, number, number]>();
  const binOf = (at: number) => (data[at] >> 4) * 256 + (data[at + 1] >> 4) * 16 + (data[at + 2] >> 4);
  const isSeen = (at: number) => data[at * 4 + 3] >= visible && !shadows[at];
  const like = (at: number, other: number) => isSeen(other) && step(data, at * 4, other * 4) < 200;
  for (let at = 0; at < total; at += 1) {
    if (!isSeen(at)) continue;
    const x = at % width;
    const same = Number(!x || like(at, at - 1)) + Number(x === width - 1 || like(at, at + 1)) + Number(at < width || like(at, at - width)) + Number(at >= total - width || like(at, at + width));
    if (same < 3) continue;
    isFlat[at] = 1;
    const key = binOf(at * 4);
    const bin = bins.get(key) ?? [0, 0, 0, 0];
    for (let channel = 0; channel < 3; channel += 1) bin[channel] += data[at * 4 + channel];
    bin[3] += 1;
    bins.set(key, bin);
  }
  const flat: { colour: Rgb; pixels: number }[] = [];
  let strays = 0;
  for (const [r, g, b, pixels] of [...bins.values()].sort((one, other) => other[3] - one[3])) {
    const colour: Rgb = [r / pixels, g / pixels, b / pixels];
    const near = flat.find((one) => Math.hypot(...one.colour.map((value, at) => value - colour[at])) < 44);
    if (near) {
      // A soft gradient drifts away from the colour that it started with.
      if (near === flat[0] && Math.hypot(...near.colour.map((value, at) => value - colour[at])) > 24) strays += pixels;
      near.pixels += pixels;
    } else if (flat.length < 40 && pixels >= Math.max(5, total * 0.00002)) flat.push({ colour, pixels });
  }
  // Tiny and very thin drawings have no flat place at all.
  if (!flat.length) for (let at = 0; at < total && flat.length < 1; at += 1) if (isSeen(at)) flat.push({ colour: [data[at * 4], data[at * 4 + 1], data[at * 4 + 2]], pixels: 1 });

  const known = new Map<number, number>();
  const nearest = (at: number): number => {
    const key = binOf(at);
    let best = known.get(key);
    if (best === undefined) {
      best = 0;
      for (let one = 1; one < flat.length; one += 1) if (apart(data, at, flat[one].colour) < apart(data, at, flat[best].colour)) best = one;
      known.set(key, best);
    }
    return best;
  };
  const map = new Int16Array(total).fill(-1);
  for (let at = 0; at < total; at += 1) if (isFlat[at]) map[at] = nearest(at * 4);
  const around = new Set<number>();
  for (let at = 0; at < total; at += 1) {
    if (isFlat[at] || !isSeen(at)) continue;
    // A soft edge lies between the colours on its two sides, even when it looks like a third colour of the logo.
    const x = at % width;
    const y = (at - x) / width;
    around.clear();
    for (let v = Math.max(0, y - 2); v <= Math.min(height - 1, y + 2); v += 1) for (let u = Math.max(0, x - 2); u <= Math.min(width - 1, x + 2); u += 1) if (isFlat[v * width + u]) around.add(map[v * width + u]);
    const sides = [...around];
    let best = nearest(at * 4);
    // Beside a single colour it is the end of that one, though a JPEG makes it look a little different.
    if (sides.length === 1 && apart(data, at * 4, flat[sides[0]].colour) < similar) best = sides[0];
    let far = 30;
    for (let one = 0; one < sides.length; one += 1) {
      for (let other = one + 1; other < sides.length; other += 1) {
        const a = flat[sides[one]].colour;
        const b = flat[sides[other]].colour;
        const way = shareOf(data, at * 4, a, b);
        if (way <= 0 || way >= 1) continue;
        const off = apart(data, at * 4, [a[0] + way * (b[0] - a[0]), a[1] + way * (b[1] - a[1]), a[2] + way * (b[2] - a[2])]);
        if (off < far) {
          far = off;
          best = way < 0.5 ? sides[one] : sides[other];
        }
      }
    }
    map[at] = best;
  }
  return { width, height, at: map, flat, strays, shadows };
}

/** Where a colour lies on the way from `a` to `b`: 0 is the first, 1 the second. */
export function shareOf(data: Uint8ClampedArray, at: number, a: Rgb, b: Rgb): number {
  const way = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const long = way[0] ** 2 + way[1] ** 2 + way[2] ** 2;
  return long ? ((data[at] - a[0]) * way[0] + (data[at + 1] - a[1]) * way[1] + (data[at + 2] - a[2]) * way[2]) / long : 0;
}
