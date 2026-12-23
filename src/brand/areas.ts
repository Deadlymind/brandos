// Takes a logo apart into areas of one colour, and finds out what has to be
// left out when there is only one colour to draw with. That way a yellow face
// on a red square stays a face, and white words beside a blue sign stay words.
// It only knows pixels, so it works for outlines and for pictures alike.
import { luminanceOf, type Rgb } from "./colour";

/** Which colour every pixel has, as a number, and -1 where there is nothing. */
export type ColourMap = { width: number; height: number; at: Int16Array };
export type Area = {
  /** In pixels. */
  size: number;
  colour: Rgb;
  /** Length of its outline, and the part of that with nothing on the other side. */
  outline: number;
  free: number;
  /** Not drawn when there is only one colour: what lies behind the logo shows there. */
  out: boolean;
};
export type Areas = {
  /** The area that every pixel belongs to, or -1. */
  of: Int32Array;
  list: Area[];
  /** Neighbours that would run into each other in one colour. A line keeps them apart, and it goes through the first of the two. */
  seams: { from: number; to: number }[];
};

/** Colours closer than this are steps of one colour to the eye. */
const close = 40;
/** So far the colours in a JPEG are off along an edge. */
export const similar = 130;
const between = (a: Rgb, b: Rgb): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Contrast to white paper. */
export const onWhite = (colour: Rgb): number => 1.05 / (luminanceOf(colour) + 0.05);

/** Gives every group of pixels that hang together and share a colour a number. */
function flood({ width, height, at }: ColourMap): { of: Int32Array; count: number } {
  const of = new Int32Array(at.length).fill(-1);
  const stack = new Int32Array(at.length);
  let count = 0;
  for (let start = 0; start < at.length; start += 1) {
    const colour = at[start];
    if (colour < 0 || of[start] >= 0) continue;
    let top = 1;
    stack[0] = start;
    of[start] = count;
    const visit = (next: number) => {
      if (at[next] !== colour || of[next] >= 0) return;
      of[next] = count;
      stack[top] = next;
      top += 1;
    };
    while (top) {
      top -= 1;
      const here = stack[top];
      const x = here % width;
      if (x) visit(here - 1);
      if (x < width - 1) visit(here + 1);
      if (here >= width) visit(here - width);
      if (here < width * (height - 1)) visit(here + width);
    }
    count += 1;
  }
  return { of, count };
}

type Edge = { a: number; b: number; length: number; /** How far the colours on both sides are apart, added up. */ step: number };
type Measured = { size: Float64Array; free: Float64Array; sums: Float64Array; edges: Edge[] };

/** Sizes and colours of the areas, and the edges that they share. */
function measure({ width, height }: ColourMap, of: Int32Array, count: number, data: Uint8ClampedArray): Measured {
  const size = new Float64Array(count);
  const free = new Float64Array(count);
  const sums = new Float64Array(count * 3);
  const edges = new Map<number, Edge>();
  const meet = (here: number, there: number, step: number, reach: number, back: number) => {
    const a = of[here];
    const b = of[there];
    if (a === b) return;
    if (a < 0 || b < 0) {
      free[Math.max(a, b)] += 1;
      return;
    }
    const key = a < b ? a * count + b : b * count + a;
    let edge = edges.get(key);
    if (!edge) {
      edge = { a: Math.min(a, b), b: Math.max(a, b), length: 0, step: 0 };
      edges.set(key, edge);
    }
    // Edges are soft, so the colours are taken a little further inside of both areas.
    let most = 0;
    for (let away = 0; away < 3; away += 1) {
      const from = (here - away * step) * 4;
      const to = (there + away * step) * 4;
      if (away > back || away > reach || of[from / 4] !== a || of[to / 4] !== b) break;
      most = Math.max(most, Math.hypot(data[from] - data[to], data[from + 1] - data[to + 1], data[from + 2] - data[to + 2]));
    }
    edge.length += 1;
    edge.step += most;
  };
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const here = y * width + x;
      const area = of[here];
      if (area >= 0) {
        size[area] += 1;
        for (let channel = 0; channel < 3; channel += 1) sums[area * 3 + channel] += data[here * 4 + channel];
        if (!x || x === width - 1) free[area] += 1;
        if (!y || y === height - 1) free[area] += 1;
      }
      if (x < width - 1) meet(here, here + 1, 1, width - 2 - x, x);
      if (y < height - 1) meet(here, here + width, width, height - 2 - y, y);
    }
  }
  return { size, free, sums, edges: [...edges.values()] };
}

/** Joins numbers: every one points to another one, and the last of them stands for all. */
function joiner(count: number): { find: (one: number) => number; join: (one: number, other: number) => void } {
  const parent = Int32Array.from({ length: count }, (_, at) => at);
  const find = (one: number): number => {
    let at = one;
    while (parent[at] !== at) {
      parent[at] = parent[parent[at]];
      at = parent[at];
    }
    return at;
  };
  const join = (one: number, other: number): void => {
    parent[find(one)] = find(other);
  };
  return { find, join };
}

/** The average colour of every area. */
const tonesOf = ({ size, sums }: Measured): Rgb[] => Array.from(size, (all, at): Rgb => [sums[at * 3] / all, sums[at * 3 + 1] / all, sums[at * 3 + 2] / all]);

/**
 * Specks of a few pixels become a part of the neighbour with the longest edge.
 * So do the thin rims that a JPEG leaves along the edge of a colour. They are
 * two or three pixels wide, and look much like the colour itself or lie at the
 * outside of the logo. Null when there are none of both.
 */
function absorb(found: Measured, least: number, side: number): ReturnType<typeof joiner> | null {
  const thin = Math.max(2.2, side * 0.003);
  const { size, free, edges } = found;
  const tones = tonesOf(found);
  const outline = Float64Array.from(free);
  for (const { a, b, length } of edges) {
    outline[a] += length;
    outline[b] += length;
  }
  const best = new Map<number, { to: number; length: number }>();
  const offer = (speck: number, to: number, length: number) => {
    const rim = between(tones[speck], tones[to]) < similar ? thin * 1.5 : free[speck] > outline[speck] * 0.25 ? thin : side < 160 ? 0 : 1.6;
    if ((size[speck] < least || (2 * size[speck]) / outline[speck] < rim) && length > (best.get(speck)?.length ?? 0) && (size[to] > size[speck] || (size[to] === size[speck] && to > speck))) best.set(speck, { to, length });
  };
  for (const { a, b, length } of edges) {
    offer(a, b, length);
    offer(b, a, length);
  }
  if (!best.size) return null;
  const joined = joiner(size.length);
  for (const [speck, { to }] of best) joined.join(speck, to);
  return joined;
}

/**
 * The bands of a gradient have no edge that anybody could see: together they
 * are one area. The blurred tip of a figure touches both sides of a sharp
 * edge, so what counts is the longer part of all edges between two groups.
 */
function blend(total: number, edges: readonly Edge[]): ReturnType<typeof joiner> | null {
  const isSoft = ({ length, step }: Edge) => step / length < close;
  const soft = edges.filter(isSoft).sort((one, other) => other.length - one.length);
  if (!soft.length) return null;
  const bands = joiner(total);
  /** For every group its neighbours, and by how much the soft edges to them are longer than the sharp ones. */
  const beside: Map<number, number>[] = Array.from({ length: total }, () => new Map());
  for (const edge of edges) {
    const more = isSoft(edge) ? edge.length : -edge.length;
    beside[edge.a].set(edge.b, more);
    beside[edge.b].set(edge.a, more);
  }
  for (const { a, b } of soft) {
    const from = bands.find(a);
    const to = bands.find(b);
    if (from === to || (beside[to].get(from) ?? 0) <= 0) continue;
    bands.join(from, to);
    beside[to].delete(from);
    for (const [next, more] of beside[from]) {
      if (next === to) continue;
      const all = (beside[to].get(next) ?? 0) + more;
      beside[to].set(next, all);
      beside[next].set(to, all);
      beside[next].delete(from);
    }
  }
  return bands;
}

/** Numbers without gaps again, after some were joined. Returns how many there are. */
function rename(of: Int32Array, total: number, find: (one: number) => number): number {
  const names = new Int32Array(total).fill(-1);
  let count = 0;
  for (let at = 0; at < total; at += 1) {
    const last = find(at);
    if (names[last] < 0) {
      names[last] = count;
      count += 1;
    }
    names[at] = names[last];
  }
  for (let at = 0; at < of.length; at += 1) if (of[at] >= 0) of[at] = names[of[at]];
  return count;
}

/**
 * The areas of a logo, and which of them are left out in one colour. `data`
 * holds the real colours of the pixels, `least` the size of a speck.
 */
export function areasOf(map: ColourMap, data: Uint8ClampedArray, least = 6): Areas {
  const side = Math.max(map.width, map.height);
  const { of, count: raw } = flood(map);
  let total = raw;
  let found = measure(map, of, total, data);
  /** Gives joined areas one number, and measures again. */
  const settle = ({ find }: ReturnType<typeof joiner>) => {
    total = rename(of, total, find);
    found = measure(map, of, total, data);
  };
  const specks = absorb(found, least, side);
  if (specks) settle(specks);
  const bands = blend(total, found.edges);
  if (bands) settle(bands);

  const { size, free, edges } = found;
  const outline = Float64Array.from(free);
  const near: { to: number; length: number }[][] = Array.from({ length: total }, () => []);
  for (const { a, b, length } of edges) {
    outline[a] += length;
    outline[b] += length;
    near[a].push({ to: b, length });
    near[b].push({ to: a, length });
  }
  const colours = tonesOf(found);
  const light = colours.map(luminanceOf);

  /** 1 is drawn, 2 is left out, 0 is not known yet. */
  const state = new Uint8Array(total);
  for (let at = 0; at < total; at += 1) {
    if (free[at] < outline[at] * 0.15) continue;
    // A white card under a logo and a white line around it are paper. White words beside a sign are not.
    const dark = near[at].reduce((sum, { to, length }) => (light[to] < light[at] - 0.1 ? sum + length : sum), 0);
    state[at] = light[at] > 0.8 && dark > outline[at] * 0.3 ? 2 : 1;
  }
  // Nothing is left when all of it was paper.
  if (!state.includes(1) && !state.includes(0)) state.fill(1);
  // From the outside to the inside, what lies on something else is its opposite: of the neighbour along most of its outline.
  for (const list of near) list.sort((one, other) => other.length - one.length);
  for (;;) {
    let next = -1;
    let known = -1;
    for (let at = 0; at < total; at += 1) {
      if (state[at]) continue;
      const first = near[at].findIndex(({ to }) => state[to]);
      const share = first < 0 ? 0 : first === 0 ? 1 : near[at][first].length / outline[at];
      if (share > known) {
        next = at;
        known = share;
      }
    }
    if (next < 0) break;
    const over = near[next].find(({ to }) => state[to]);
    state[next] = over ? 3 - state[over.to] : 1;
  }
  const seams = edges
    .filter(({ a, b, length }) => state[a] === state[b] && length > Math.min(outline[a], outline[b]) * 0.2)
    .map(({ a, b }) => (size[a] > size[b] ? { from: a, to: b } : { from: b, to: a }));
  return { of, seams, list: colours.map((colour, at) => ({ size: size[at], colour, outline: outline[at], free: free[at] / outline[at], out: state[at] === 2 })) };
}
