// Finds out which shapes of an outline logo are left out when there is only
// one colour. Every shape is drawn in a number of its own instead of a colour,
// so the picture tells what is visible where, and `areasOf` does the rest.
import { boundsOf, parsePath, type Segment } from "@/files/path";
import { canvasOf } from "@/files/pictures";
import { writeSegments } from "@/files/svg";
import { type Areas, areasOf } from "./areas";
import { rgb } from "./colour";
import { drawShapes, trace } from "./drawn";
import type { Drawing, Shape } from "./model";
import { gapOf, type Look, lookOf } from "./stencil";

/** Pixels of the longer side: enough for the thin lines of a coat of arms. */
const side = 900;
/** Shape 3 is number 6 where it is filled, and number 7 where it has a line. */
type Numbers = { width: number; height: number; of: Int32Array };

/** Which paint every pixel shows, or -1. */
function numbered({ width, height, shapes }: Drawing): Numbers {
  const scale = side / Math.max(width, height);
  const context = canvasOf(width * scale, height * scale);
  context.scale(scale, scale);
  const known = new Map<number, number>();
  // Neighbours get colours that have nothing in common, so that no mixture of two looks like a third.
  const secret = (number: number): string => {
    const colour = Math.imul(number + 1, 0x9e3779) & 0xffffff;
    known.set(colour, number);
    return `#${colour.toString(16).padStart(6, "0")}`;
  };
  shapes.forEach((shape, index) => trace(context, shape, shape.fill ? secret(index * 2) : null, shape.stroke ? secret(index * 2 + 1) : null));
  const { width: wide, height: high } = context.canvas;
  const { data } = context.getImageData(0, 0, wide, high);
  const of = new Int32Array(wide * high).fill(-1);
  const open: number[] = [];
  for (let at = 0; at < of.length; at += 1) {
    if (data[at * 4 + 3] < 128) continue;
    const number = data[at * 4 + 3] === 255 ? known.get(data[at * 4] * 65_536 + data[at * 4 + 1] * 256 + data[at * 4 + 2]) : undefined;
    if (number === undefined) open.push(at);
    else of[at] = number;
  }
  // Soft edges take the number of the closest pixel that shows one paint alone.
  const found = open.map((at) => {
    const x = at % wide;
    const y = (at - x) / wide;
    let best = -1;
    let near = 9;
    for (let v = Math.max(0, y - 2); v <= Math.min(high - 1, y + 2); v += 1) {
      for (let u = Math.max(0, x - 2); u <= Math.min(wide - 1, x + 2); u += 1) {
        const away = (u - x) ** 2 + (v - y) ** 2;
        if (away < near && of[v * wide + u] >= 0) {
          near = away;
          best = of[v * wide + u];
        }
      }
    }
    return best;
  });
  open.forEach((at, index) => {
    of[at] = found[index];
  });
  return { width: wide, height: high, of };
}

/** Takes an outline apart into pieces that lie next to each other. Together they look as before. */
function piecesOf(shape: Shape): Shape[] {
  const parts: Segment[][] = [];
  for (const one of parsePath(shape.d)) {
    if (one.kind === "M" || !parts.length) parts.push([]);
    parts[parts.length - 1].push(one);
  }
  if (parts.length < 2 || parts.length > 600) return [shape];
  const reach = (shape.line ?? 0) / 2;
  const boxes = parts.map((part) => boundsOf(part));
  const group = parts.map((_, at) => at);
  const find = (at: number): number => (group[at] === at ? at : find(group[at]));
  for (let a = 0; a < parts.length; a += 1) {
    for (let b = 0; b < a; b += 1) {
      const [one, other] = [boxes[a], boxes[b]];
      const apart = one.x - reach > other.x + other.width + reach || other.x - reach > one.x + one.width + reach || one.y - reach > other.y + other.height + reach || other.y - reach > one.y + one.height + reach;
      if (!apart) group[find(a)] = find(b);
    }
  }
  const joined = new Map<number, Segment[]>();
  parts.forEach((part, at) => joined.set(find(at), [...(joined.get(find(at)) ?? []), ...part]));
  return [...joined.values()].map((path) => ({ ...shape, d: writeSegments(path) }));
}

type Found = Numbers & { areas: Areas; /** For every number: its pixels in areas that are drawn, and in those that are left out. */ votes: { drawn: number; out: number; area: number }[] };

function examine(drawing: Drawing, main: string): Found {
  const numbers = numbered(drawing);
  const colours = [...new Set(drawing.shapes.flatMap(({ fill, stroke }) => [fill, stroke]).filter((colour) => typeof colour === "string"))];
  const at = new Int16Array(numbers.of.length).fill(-1);
  const data = new Uint8ClampedArray(numbers.of.length * 4);
  const values = colours.map((colour) => rgb(colour === "brand" ? main : colour));
  const colourOf = drawing.shapes.flatMap(({ fill, stroke }) => [fill, stroke].map((colour) => (colour ? colours.indexOf(colour) : -1)));
  numbers.of.forEach((number, pixel) => {
    if (number < 0) return;
    at[pixel] = colourOf[number];
    data.set(values[at[pixel]], pixel * 4);
    data[pixel * 4 + 3] = 255;
  });
  const areas = areasOf({ width: numbers.width, height: numbers.height, at }, data);
  const counts = colourOf.map(() => new Map<number, number>());
  numbers.of.forEach((number, pixel) => {
    if (number >= 0) counts[number].set(areas.of[pixel], (counts[number].get(areas.of[pixel]) ?? 0) + 1);
  });
  const votes = counts.map((count) => {
    const sum = (out: boolean) => [...count].reduce((all, [area, pixels]) => (areas.list[area].out === out ? all + pixels : all), 0);
    const [first] = [...count].sort((a, b) => b[1] - a[1]);
    return { drawn: sum(false), out: sum(true), area: first ? first[0] : -1 };
  });
  return { ...numbers, areas, votes };
}

/** A paint that is nowhere to be seen is hidden, or a hairline. It is left out where it lies on something that is drawn. */
function hairline({ width, height, areas }: Found, shape: Shape, lined: boolean, scale: number): boolean {
  const context = canvasOf(width, height);
  context.scale(scale, scale);
  trace(context, shape, lined || !shape.fill ? null : "#000000", lined ? "#000000" : null);
  const { data } = context.getImageData(0, 0, width, height);
  let sum = 0;
  for (let at = 0; at < areas.of.length; at += 1) if (data[at * 4 + 3] > 20) sum += areas.of[at] < 0 || areas.list[areas.of[at]].out ? -1 : 1;
  return sum > 0;
}

/** The same outlines, with a mark on everything that one colour leaves out, and what is known about the logo now. */
export function inOneColour(drawing: Drawing, main: string): { shapes: Shape[]; look: Look } {
  let shapes = drawing.shapes.map(({ out: _, lineOut: __, apart: ___, ...shape }): Shape => shape);
  let found = examine({ ...drawing, shapes }, main);
  // White words and the white star of a sign are often one single outline. Then the words stay and the star goes.
  const isTorn = (index: number) => [index * 2, index * 2 + 1].some((number) => Math.min(found.votes[number].drawn, found.votes[number].out) > Math.max(16, (found.votes[number].drawn + found.votes[number].out) * 0.03));
  if (shapes.some((_, index) => isTorn(index))) {
    const next = shapes.flatMap((shape, index) => (isTorn(index) ? piecesOf(shape) : shape));
    if (next.length > shapes.length && next.length <= 4000) {
      shapes = next;
      found = examine({ ...drawing, shapes }, main);
    }
  }
  const scale = side / Math.max(drawing.width, drawing.height);
  let hairlines = 0;
  const isOut = (index: number, lined: boolean): boolean => {
    const { drawn, out } = found.votes[index * 2 + Number(lined)];
    if (drawn + out) return out > drawn;
    hairlines += 1;
    return hairlines < 60 && hairline(found, shapes[index], lined, scale);
  };
  shapes = shapes.map((shape, index) => ({ ...shape, ...(shape.fill && isOut(index, false) ? { out: true } : {}), ...(shape.stroke && isOut(index, true) ? { lineOut: true } : {}) }));
  for (const { from, to } of found.areas.seams) {
    const inside = (area: number) => shapes.flatMap((_, index) => ([index * 2, index * 2 + 1].some((number) => found.votes[number].area === area) ? index : []));
    const [below, above] = [inside(from), inside(to)].sort((a, b) => a[0] - b[0]);
    // The line runs around the upper one of the two, so that it is drawn over the lower one.
    if (!below?.length || above?.length !== 1 || below.includes(above[0])) continue;
    const area = found.areas.list[from];
    if (area.out && found.areas.list[found.votes[above[0] * 2 + Number(!shapes[above[0]].fill)].area].free > 0.05) continue;
    shapes[above[0]] = { ...shapes[above[0]], apart: +(gapOf(side, area) / scale).toFixed(3) };
  }
  const context = drawShapes({ ...drawing, shapes }, "own", main, 300);
  const { width, height } = context.canvas;
  const covered = found.areas.of.reduce((sum, area) => (area >= 0 && !found.areas.list[area].out ? sum + 1 : sum), 0);
  const blank = covered > found.areas.of.length * 0.996 && !found.areas.seams.length;
  return { shapes, look: { ...lookOf({ width, height, data: context.getImageData(0, 0, width, height).data }, found.areas), ...(blank ? { blank } : {}) } };
}
