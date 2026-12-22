// Writes ZIP files: names in UTF-8, contents compressed where that helps.
import { crc32, deflate, join, utf8 } from "./bytes";

export type Entry = { name: string; data: Uint8Array<ArrayBuffer> };

/** Already compressed. Doing it again costs time and gains nothing. */
const packed = /\.(png|jpe?g|webp|pdf|woff2?|zip)$/i;

export async function zip(entries: readonly Entry[], time = new Date()): Promise<Blob> {
  const names = new Set(entries.map((entry) => entry.name.toLowerCase()));
  if (names.size !== entries.length) throw new Error("Two files in the ZIP have the same name.");
  const clock = (time.getHours() << 11) | (time.getMinutes() << 5) | (time.getSeconds() >> 1);
  const day = ((Math.max(1980, time.getFullYear()) - 1980) << 9) | ((time.getMonth() + 1) << 5) | time.getDate();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const directory: Uint8Array<ArrayBuffer>[] = [];
  let at = 0;
  for (const { name, data } of entries) {
    const small = packed.test(name) ? data : await deflate(data, "deflate-raw");
    const stored = small.length >= data.length;
    const body = stored ? data : small;
    const label = utf8(name);
    // The part that both headers share: version, flags, method, time, sums and sizes.
    const common = new DataView(new ArrayBuffer(26));
    common.setUint16(0, 20, true);
    common.setUint16(2, 0x0800, true);
    common.setUint16(4, stored ? 0 : 8, true);
    common.setUint16(6, clock, true);
    common.setUint16(8, day, true);
    common.setUint32(10, crc32(data), true);
    common.setUint32(14, body.length, true);
    common.setUint32(18, data.length, true);
    common.setUint16(22, label.length, true);
    const shared = new Uint8Array(common.buffer);
    parts.push(Uint8Array.of(0x50, 0x4b, 3, 4), shared, label, body);
    const tail = new DataView(new ArrayBuffer(14));
    tail.setUint32(10, at, true);
    directory.push(Uint8Array.of(0x50, 0x4b, 1, 2, 20, 0), shared, new Uint8Array(tail.buffer), label);
    at += 30 + label.length + body.length;
  }
  const list = join(directory);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, list.length, true);
  end.setUint32(16, at, true);
  return new Blob([...parts, list, new Uint8Array(end.buffer)], { type: "application/zip" });
}
