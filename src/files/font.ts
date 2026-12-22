// Reads TrueType and OpenType fonts as far as a PDF needs them: which glyph
// belongs to a letter, how wide it is, and a copy with only the used glyphs.
import { ascii, inflate, join } from "./bytes";
import { glyphOutline } from "./glyph";
import type { Segment } from "./path";

type Tables = Map<string, Uint8Array<ArrayBuffer>>;
export type Font = {
  name: string;
  outlines: "truetype" | "cff";
  /** Units per em, and the measures below in the same units. */
  em: number;
  ascent: number;
  descent: number;
  capitals: number;
  box: [number, number, number, number];
  slant: number;
  glyph: (letter: string) => number;
  advance: (glyph: number) => number;
  /** The shape of a glyph, y pointing up, or null for fonts with outlines of the PostScript kind. */
  outline: (glyph: number) => Segment[] | null;
  /** The font file for a PDF, reduced to these glyphs where the format allows it. */
  file: (used: ReadonlySet<number>) => Uint8Array<ArrayBuffer>;
};

const view = (bytes: Uint8Array): DataView => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const tag = (bytes: Uint8Array, at: number): string => String.fromCharCode(...bytes.subarray(at, at + 4));

/** The tables of an OpenType file, or of a WOFF, which holds the same tables compressed. */
async function tablesOf(file: Uint8Array<ArrayBuffer>): Promise<Tables | null> {
  if (file.length < 12) return null;
  const data = view(file);
  const kind = tag(file, 0);
  const tables: Tables = new Map();
  if (kind === "wOFF") {
    for (let index = 0; index < data.getUint16(12); index += 1) {
      const line = 44 + index * 20;
      const start = data.getUint32(line + 4);
      const body = file.slice(start, start + data.getUint32(line + 8));
      tables.set(tag(file, line), body.length < data.getUint32(line + 12) ? await inflate(body) : body);
    }
    return tables;
  }
  if (kind !== "OTTO" && kind !== "true" && data.getUint32(0) !== 0x00010000) return null;
  for (let index = 0; index < data.getUint16(4); index += 1) {
    const line = 12 + index * 16;
    const start = data.getUint32(line + 8);
    tables.set(tag(file, line), file.slice(start, start + data.getUint32(line + 12)));
  }
  return tables;
}

/** Which glyph stands for which character. */
function characters(cmap: Uint8Array): Map<number, number> {
  const data = view(cmap);
  const map = new Map<number, number>();
  let best = -1;
  let start = 0;
  for (let index = 0; index < data.getUint16(2); index += 1) {
    const platform = data.getUint16(4 + index * 8);
    const encoding = data.getUint16(6 + index * 8);
    const at = data.getUint32(8 + index * 8);
    const format = data.getUint16(at);
    // Full Unicode first, then the common part of it.
    const rank = platform === 3 && encoding === 10 && format === 12 ? 3 : platform === 0 && format === 12 ? 2 : (platform === 3 && encoding === 1) || platform === 0 ? (format === 4 ? 1 : -1) : -1;
    if (rank > best) {
      best = rank;
      start = at;
    }
  }
  if (best > 1) {
    for (let index = 0; index < data.getUint32(start + 12); index += 1) {
      const line = start + 16 + index * 12;
      const from = data.getUint32(line);
      const to = Math.min(data.getUint32(line + 4), from + 0xffff);
      for (let code = from; code <= to; code += 1) map.set(code, data.getUint32(line + 8) + code - from);
    }
  } else if (best === 1) {
    const count = data.getUint16(start + 6) / 2;
    for (let index = 0; index < count; index += 1) {
      const to = data.getUint16(start + 14 + index * 2);
      const from = data.getUint16(start + 16 + (count + index) * 2);
      const delta = data.getUint16(start + 16 + (2 * count + index) * 2);
      const place = start + 16 + (3 * count + index) * 2;
      const offset = data.getUint16(place);
      for (let code = from; code <= to && code < 0xffff; code += 1) {
        const found = offset ? data.getUint16(place + offset + (code - from) * 2) : code;
        const glyph = offset && !found ? 0 : (found + delta) & 0xffff;
        if (glyph) map.set(code, glyph);
      }
    }
  }
  return map;
}

/** Glyphs such as "é" are put together from others, which then have to come along. */
function withParts(used: ReadonlySet<number>, body: (glyph: number) => Uint8Array): number[] {
  const all = new Set([0, ...used]);
  for (const glyph of all) {
    const bytes = body(glyph);
    if (bytes.length < 12) continue;
    const data = view(bytes);
    if (data.getInt16(0) >= 0) continue;
    let at = 10;
    let flags = 0x20;
    while (flags & 0x20 && at + 4 <= bytes.length) {
      flags = data.getUint16(at);
      all.add(data.getUint16(at + 2));
      at += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
    }
  }
  return [...all].sort((a, b) => a - b);
}

const sum = (bytes: Uint8Array): number => {
  let total = 0;
  for (let at = 0; at < bytes.length; at += 4) total = (total + ((bytes[at] << 24) | ((bytes[at + 1] ?? 0) << 16) | ((bytes[at + 2] ?? 0) << 8) | (bytes[at + 3] ?? 0))) >>> 0;
  return total;
};

/** Puts tables together to a font file again. */
export function buildFont(kind: Uint8Array<ArrayBuffer>, tables: Tables): Uint8Array<ArrayBuffer> {
  const names = [...tables.keys()].sort();
  const power = 2 ** Math.floor(Math.log2(names.length));
  const head = new DataView(new ArrayBuffer(12 + names.length * 16));
  const bytes = new Uint8Array(head.buffer);
  bytes.set(kind);
  head.setUint16(4, names.length);
  head.setUint16(6, power * 16);
  head.setUint16(8, Math.log2(power));
  head.setUint16(10, (names.length - power) * 16);
  const bodies: Uint8Array<ArrayBuffer>[] = [];
  let at = head.byteLength;
  names.forEach((name, index) => {
    const body = tables.get(name) as Uint8Array<ArrayBuffer>;
    const line = 12 + index * 16;
    bytes.set(ascii(name), line);
    head.setUint32(line + 4, sum(body));
    head.setUint32(line + 8, at);
    head.setUint32(line + 12, body.length);
    const room = new Uint8Array(Math.ceil(body.length / 4) * 4);
    room.set(body);
    bodies.push(room);
    at += room.length;
  });
  const whole = join([bytes, ...bodies]);
  const place = names.indexOf("head");
  if (place >= 0) {
    const start = head.getUint32(12 + place * 16 + 8);
    view(whole).setUint32(start + 8, (0xb1b0afba - sum(whole)) >>> 0);
  }
  return whole;
}

/** Null for fonts that cannot go into a PDF as they are: WOFF2, variable fonts and fonts whose maker forbids it. */
export async function readFont(file: Uint8Array<ArrayBuffer>, fallbackName = "Font"): Promise<Font | null> {
  const tables = await tablesOf(file).catch(() => null);
  const need = (name: string) => tables?.get(name);
  const [head, hhea, maxp, hmtx, cmap] = ["head", "hhea", "maxp", "hmtx", "cmap"].map(need);
  if (!tables || !head || !hhea || !maxp || !hmtx || !cmap || tables.has("fvar")) return null;
  const os2 = tables.get("OS/2");
  if (os2 && (view(os2).getUint16(8) & 0xf) === 2) return null;
  const loca = tables.get("loca");
  const glyf = tables.get("glyf");
  const outlines = tables.has("CFF ") ? "cff" : "truetype";
  if (outlines === "truetype" && !(loca && glyf)) return null;

  const h = view(head);
  const em = h.getUint16(18);
  const count = view(maxp).getUint16(4);
  const wide = Math.min(count, view(hhea).getUint16(34));
  const metrics = view(hmtx);
  const map = characters(cmap);
  const advance = (glyph: number): number => metrics.getUint16(Math.min(glyph, wide - 1) * 4);
  const long = h.getInt16(50) === 1;
  const starts = loca ? view(loca) : null;
  const start = (glyph: number): number => (starts ? (long ? starts.getUint32(glyph * 4) : starts.getUint16(glyph * 2) * 2) : 0);
  const body = (glyph: number): Uint8Array<ArrayBuffer> => (glyph < count && glyf ? glyf.slice(start(glyph), start(glyph + 1)) : new Uint8Array());

  const subset = (used: ReadonlySet<number>): Uint8Array<ArrayBuffer> => {
    const kept = withParts(used, body);
    const last = (kept.at(-1) ?? 0) + 1;
    const places = new DataView(new ArrayBuffer((last + 1) * 4));
    const widths = new DataView(new ArrayBuffer(last * 4));
    const shapes: Uint8Array<ArrayBuffer>[] = [];
    let at = 0;
    for (let glyph = 0, next = 0; glyph < last; glyph += 1) {
      places.setUint32(glyph * 4, at);
      if (kept[next] !== glyph) continue;
      next += 1;
      const shape = body(glyph);
      const room = new Uint8Array(Math.ceil(shape.length / 4) * 4);
      room.set(shape);
      shapes.push(room);
      at += room.length;
      widths.setUint16(glyph * 4, advance(glyph));
      widths.setInt16(glyph * 4 + 2, glyph < wide ? metrics.getInt16(glyph * 4 + 2) : metrics.getInt16(wide * 4 + (glyph - wide) * 2));
    }
    places.setUint32(last * 4, at);
    const newHead = head.slice();
    view(newHead).setUint32(8, 0);
    view(newHead).setInt16(50, 1);
    const newHhea = hhea.slice();
    view(newHhea).setUint16(34, last);
    const newMaxp = maxp.slice();
    view(newMaxp).setUint16(4, last);
    const small: Tables = new Map([
      ["head", newHead],
      ["hhea", newHhea],
      ["maxp", newMaxp],
      ["hmtx", new Uint8Array(widths.buffer)],
      ["loca", new Uint8Array(places.buffer)],
      ["glyf", join(shapes)],
    ]);
    for (const name of ["cvt ", "fpgm", "prep"]) {
      const table = tables.get(name);
      if (table) small.set(name, table);
    }
    return buildFont(Uint8Array.of(0, 1, 0, 0), small);
  };

  const hh = view(hhea);
  const o = os2 ? view(os2) : null;
  return {
    name: fallbackName.replace(/[^A-Za-z0-9-]+/g, "") || "Font",
    outlines,
    em,
    ascent: hh.getInt16(4),
    descent: hh.getInt16(6),
    capitals: o && o.getUint16(0) >= 2 && o.byteLength >= 90 ? o.getInt16(88) : Math.round(hh.getInt16(4) * 0.75),
    box: [h.getInt16(36), h.getInt16(38), h.getInt16(40), h.getInt16(42)],
    slant: tables.has("post") ? view(tables.get("post") as Uint8Array).getInt32(4) / 65_536 : 0,
    glyph: (letter) => map.get(letter.codePointAt(0) ?? 0) ?? 0,
    advance,
    outline: (glyph) => (outlines === "truetype" ? glyphOutline(body, glyph) : null),
    file: (used) => (outlines === "cff" ? buildFont(ascii("OTTO"), tables) : subset(used)),
  };
}
