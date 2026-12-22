// Outlines of TrueType glyphs, for drawings that must not depend on a font.
import { move, type Segment } from "./path";

type Point = { x: number; y: number; on: boolean };
const view = (bytes: Uint8Array): DataView => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

function contours(bytes: Uint8Array): Point[][] {
  const data = view(bytes);
  const count = data.getInt16(0);
  const ends = Array.from({ length: count }, (_, index) => data.getUint16(10 + index * 2));
  let at = 10 + count * 2;
  // The hints for old screens are skipped.
  at += 2 + data.getUint16(at);
  const total = count ? ends[count - 1] + 1 : 0;
  const flags: number[] = [];
  while (flags.length < total) {
    const flag = data.getUint8(at);
    at += 1;
    let times = 1;
    if (flag & 8) {
      times += data.getUint8(at);
      at += 1;
    }
    for (let turn = 0; turn < times; turn += 1) flags.push(flag);
  }
  /** One coordinate of every point. Each is stored as the way from the point before. */
  const along = (short: number, same: number): number[] => {
    let value = 0;
    return flags.map((flag) => {
      if (flag & short) {
        value += flag & same ? data.getUint8(at) : -data.getUint8(at);
        at += 1;
      } else if (!(flag & same)) {
        value += data.getInt16(at);
        at += 2;
      }
      return value;
    });
  };
  const xs = along(2, 16);
  const ys = along(4, 32);
  return ends.map((end, index) => {
    const start = index ? ends[index - 1] + 1 : 0;
    return Array.from({ length: end - start + 1 }, (_, step) => ({ x: xs[start + step], y: ys[start + step], on: (flags[start + step] & 1) === 1 }));
  });
}

const between = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true });

/** Two bends in a row have an invisible point halfway between them. */
function trace(points: readonly Point[]): Segment[] {
  if (points.length < 2) return [];
  const first = points.findIndex((point) => point.on);
  const begin = first < 0 ? between(points[0], points[points.length - 1]) : points[first];
  const rest = first < 0 ? points : [...points.slice(first + 1), ...points.slice(0, first)];
  const out: Segment[] = [{ kind: "M", x: begin.x, y: begin.y }];
  let from = begin;
  let bend: Point | null = null;
  const curve = (over: Point, to: Point) => {
    out.push({ kind: "C", x1: from.x + (2 / 3) * (over.x - from.x), y1: from.y + (2 / 3) * (over.y - from.y), x2: to.x + (2 / 3) * (over.x - to.x), y2: to.y + (2 / 3) * (over.y - to.y), x: to.x, y: to.y });
    from = to;
  };
  for (const point of [...rest, begin]) {
    if (point.on) {
      if (bend) curve(bend, point);
      else out.push({ kind: "L", x: point.x, y: point.y });
      from = point;
      bend = null;
    } else {
      if (bend) curve(bend, between(bend, point));
      bend = point;
    }
  }
  out.push({ kind: "Z" });
  return out;
}

/** A glyph in units of the em, y pointing up. Letters such as "é" are put together from others. */
export function glyphOutline(body: (glyph: number) => Uint8Array, glyph: number, depth = 0): Segment[] {
  const bytes = body(glyph);
  if (bytes.length < 12 || depth > 6) return [];
  const data = view(bytes);
  if (data.getInt16(0) >= 0) return contours(bytes).flatMap(trace);
  const out: Segment[] = [];
  let at = 10;
  let flags = 0x20;
  const next = (): number => {
    at += 2;
    return data.getInt16(at - 2) / 16_384;
  };
  while (flags & 0x20 && at + 4 <= bytes.length) {
    flags = data.getUint16(at);
    const part = data.getUint16(at + 2);
    at += 4;
    const wide = (flags & 1) === 1;
    // Rarely the two numbers name points that should meet. Those parts stay where they are.
    const [x, y] = flags & 2 ? (wide ? [data.getInt16(at), data.getInt16(at + 2)] : [data.getInt8(at), data.getInt8(at + 1)]) : [0, 0];
    at += wide ? 4 : 2;
    let [a, b, c, d] = [1, 0, 0, 1];
    if (flags & 8) {
      a = next();
      d = a;
    } else if (flags & 0x40) {
      a = next();
      d = next();
    } else if (flags & 0x80) {
      a = next();
      b = next();
      c = next();
      d = next();
    }
    out.push(...move(glyphOutline(body, part, depth + 1), [a, b, c, d, x, y]));
  }
  return out;
}
