// Outlines: reads the path notation of SVG and gives back plain lines and
// cubic curves in absolute coordinates, which is all that a PDF knows.

export type Segment =
  | { kind: "M" | "L"; x: number; y: number }
  | { kind: "C"; x1: number; y1: number; x2: number; y2: number; x: number; y: number }
  | { kind: "Z" };
/** [a b c d e f], as in an SVG transform. */
export type Matrix = readonly [number, number, number, number, number, number];

export const identity: Matrix = [1, 0, 0, 1, 0, 0];
/** First `inner`, then `outer`. */
export const chain = (outer: Matrix, inner: Matrix): Matrix => [
  outer[0] * inner[0] + outer[2] * inner[1],
  outer[1] * inner[0] + outer[3] * inner[1],
  outer[0] * inner[2] + outer[2] * inner[3],
  outer[1] * inner[2] + outer[3] * inner[3],
  outer[0] * inner[4] + outer[2] * inner[5] + outer[4],
  outer[1] * inner[4] + outer[3] * inner[5] + outer[5],
];
/** How much longer a line gets on average. Used for the width of strokes. */
export const scaleOf = ([a, b, c, d]: Matrix): number => Math.sqrt(Math.abs(a * d - b * c));

const wanted: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

/** Letters and numbers of a path. The two flags of an arc may stand without a space: "a1 1 0 01 5 5". */
function read(path: string): { letter: string; values: number[] }[] {
  const steps: { letter: string; values: number[] }[] = [];
  const number = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iy;
  let at = 0;
  let letter = "";
  const skip = () => {
    while (at < path.length && /[\s,]/.test(path[at])) at += 1;
  };
  for (;;) {
    skip();
    if (at >= path.length) return steps;
    if (/[a-z]/i.test(path[at])) {
      letter = path[at];
      at += 1;
      if (!(letter.toUpperCase() in wanted)) return steps;
    } else if (!letter || letter.toUpperCase() === "Z") return steps;
    const count = wanted[letter.toUpperCase()];
    const values: number[] = [];
    while (values.length < count) {
      skip();
      if (letter.toUpperCase() === "A" && (values.length === 3 || values.length === 4)) {
        if (path[at] !== "0" && path[at] !== "1") return steps;
        values.push(Number(path[at]));
        at += 1;
        continue;
      }
      number.lastIndex = at;
      const found = number.exec(path);
      if (!found) return steps;
      values.push(Number(found[0]));
      at = number.lastIndex;
    }
    steps.push({ letter, values });
    // More pairs after a move are lines.
    if (letter === "M") letter = "L";
    if (letter === "m") letter = "l";
  }
}

/** An arc of an ellipse as cubic curves of at most a quarter turn each. */
function arc(x0: number, y0: number, [rx0, ry0, turn, large, sweep, x, y]: number[]): Segment[] {
  let rx = Math.abs(rx0);
  let ry = Math.abs(ry0);
  if (!rx || !ry) return [{ kind: "L", x, y }];
  if (x0 === x && y0 === y) return [];
  const phi = (turn * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x0 - x) / 2;
  const dy = (y0 - y) / 2;
  const px = cos * dx + sin * dy;
  const py = -sin * dx + cos * dy;
  const size = (px * px) / (rx * rx) + (py * py) / (ry * ry);
  if (size > 1) {
    rx *= Math.sqrt(size);
    ry *= Math.sqrt(size);
  }
  const under = rx * rx * py * py + ry * ry * px * px;
  const factor = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - under) / under));
  const qx = (factor * rx * py) / ry;
  const qy = (-factor * ry * px) / rx;
  const cx = cos * qx - sin * qy + (x0 + x) / 2;
  const cy = sin * qx + cos * qy + (y0 + y) / 2;
  const start = Math.atan2((py - qy) / ry, (px - qx) / rx);
  let delta = Math.atan2((-py - qy) / ry, (-px - qx) / rx) - start;
  if (sweep && delta < 0) delta += 2 * Math.PI;
  if (!sweep && delta > 0) delta -= 2 * Math.PI;
  const parts = Math.max(1, Math.ceil(Math.abs(delta) / (Math.PI / 2) - 1e-9));
  const part = delta / parts;
  const handle = (4 / 3) * Math.tan(part / 4);
  const point = (u: number, v: number) => ({ x: cx + cos * rx * u - sin * ry * v, y: cy + sin * rx * u + cos * ry * v });
  return Array.from({ length: parts }, (_, index) => {
    const from = start + index * part;
    const to = from + part;
    const one = point(Math.cos(from) - handle * Math.sin(from), Math.sin(from) + handle * Math.cos(from));
    const two = point(Math.cos(to) + handle * Math.sin(to), Math.sin(to) - handle * Math.cos(to));
    const end = index === parts - 1 ? { x, y } : point(Math.cos(to), Math.sin(to));
    return { kind: "C", x1: one.x, y1: one.y, x2: two.x, y2: two.y, x: end.x, y: end.y };
  });
}

export function parsePath(path: string): Segment[] {
  const out: Segment[] = [];
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  // The last control point, for the short forms S and T.
  let handle: { x: number; y: number; of: "C" | "Q" } | null = null;
  const cubic = (x1: number, y1: number, x2: number, y2: number, toX: number, toY: number) => {
    out.push({ kind: "C", x1, y1, x2, y2, x: toX, y: toY });
    x = toX;
    y = toY;
  };
  const quadratic = (qx: number, qy: number, toX: number, toY: number) => {
    cubic(x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), toX + (2 / 3) * (qx - toX), toY + (2 / 3) * (qy - toY), toX, toY);
    handle = { x: qx, y: qy, of: "Q" };
  };
  for (const { letter, values: raw } of read(path)) {
    const upper = letter.toUpperCase();
    const own = letter !== upper;
    const values = own && upper !== "A" ? raw.map((value, index) => value + (upper === "V" ? y : upper === "H" ? x : index % 2 ? y : x)) : [...raw];
    if (own && upper === "A") {
      values[5] += x;
      values[6] += y;
    }
    const before = handle as { x: number; y: number; of: "C" | "Q" } | null;
    handle = null;
    if (upper === "M") {
      [x, y] = values;
      startX = x;
      startY = y;
      out.push({ kind: "M", x, y });
    } else if (upper === "L" || upper === "H" || upper === "V") {
      if (upper !== "V") x = values[0];
      if (upper !== "H") y = values.at(-1) as number;
      out.push({ kind: "L", x, y });
    } else if (upper === "C") {
      cubic(values[0], values[1], values[2], values[3], values[4], values[5]);
      handle = { x: values[2], y: values[3], of: "C" };
    } else if (upper === "S") {
      const mirrored = before?.of === "C" ? before : { x, y };
      cubic(2 * x - mirrored.x, 2 * y - mirrored.y, values[0], values[1], values[2], values[3]);
      handle = { x: values[0], y: values[1], of: "C" };
    } else if (upper === "Q") quadratic(values[0], values[1], values[2], values[3]);
    else if (upper === "T") {
      const mirrored = before?.of === "Q" ? before : { x, y };
      quadratic(2 * x - mirrored.x, 2 * y - mirrored.y, values[0], values[1]);
    } else if (upper === "A") {
      out.push(...arc(x, y, values));
      x = values[5];
      y = values[6];
    } else {
      out.push({ kind: "Z" });
      x = startX;
      y = startY;
    }
  }
  return out;
}

export function move(path: readonly Segment[], [a, b, c, d, e, f]: Matrix): Segment[] {
  const px = (x: number, y: number) => a * x + c * y + e;
  const py = (x: number, y: number) => b * x + d * y + f;
  return path.map((one) => {
    if (one.kind === "Z") return one;
    if (one.kind === "C") return { kind: "C", x1: px(one.x1, one.y1), y1: py(one.x1, one.y1), x2: px(one.x2, one.y2), y2: py(one.x2, one.y2), x: px(one.x, one.y), y: py(one.x, one.y) };
    return { kind: one.kind, x: px(one.x, one.y), y: py(one.x, one.y) };
  });
}

/** The box around an outline, measured on the curves themselves and not on their handles. */
export function boundsOf(path: readonly Segment[]): { x: number; y: number; width: number; height: number } {
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  const see = (x: number, y: number) => {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  };
  let fromX = 0;
  let fromY = 0;
  for (const one of path) {
    if (one.kind === "Z") continue;
    if (one.kind === "C") {
      for (const [p0, p1, p2, p3, along] of [
        [fromX, one.x1, one.x2, one.x, "x"],
        [fromY, one.y1, one.y2, one.y, "y"],
      ] as const) {
        // Where the curve turns back: the zeros of its first derivative.
        const a = -p0 + 3 * p1 - 3 * p2 + p3;
        const b = 2 * (p0 - 2 * p1 + p2);
        const c = p1 - p0;
        const root = Math.sqrt(Math.max(0, b * b - 4 * a * c));
        const times = Math.abs(a) < 1e-9 ? [b ? -c / b : -1] : [(-b + root) / (2 * a), (-b - root) / (2 * a)];
        for (const time of times) {
          if (!(time > 0 && time < 1)) continue;
          const rest = 1 - time;
          const value = rest ** 3 * p0 + 3 * rest ** 2 * time * p1 + 3 * rest * time ** 2 * p2 + time ** 3 * p3;
          if (along === "x") see(value, fromY);
          else see(fromX, value);
        }
      }
    }
    see(one.x, one.y);
    fromX = one.x;
    fromY = one.y;
  }
  return left > right ? { x: 0, y: 0, width: 0, height: 0 } : { x: left, y: top, width: right - left, height: bottom - top };
}

/** The outline of a box, with rounded corners when asked. */
export function boxPath(x: number, y: number, width: number, height: number, radius = 0): string {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  if (!r) return `M${x} ${y}H${x + width}V${y + height}H${x}Z`;
  return `M${x + r} ${y}H${x + width - r}A${r} ${r} 0 0 1 ${x + width} ${y + r}V${y + height - r}A${r} ${r} 0 0 1 ${x + width - r} ${y + height}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + height - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
}
