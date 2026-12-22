import { inflateRawSync } from "node:zlib";
import { expect, test } from "vitest";
import { ase } from "./ase";
import { ascii, crc32, deflate, inflate, utf8 } from "./bytes";
import { ico } from "./ico";
import { zip } from "./zip";

const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

/** Reads a ZIP by its list at the end, as an unpacking program does. */
async function unzip(blob: Blob): Promise<Map<string, Uint8Array>> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const end = bytes.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const files = new Map<string, Uint8Array>();
  let at = view.getUint32(end + 16, true);
  for (let index = 0; index < view.getUint16(end + 10, true); index += 1) {
    expect(view.getUint32(at, true)).toBe(0x02014b50);
    const [method, sum, size, whole, label] = [view.getUint16(at + 10, true), view.getUint32(at + 16, true), view.getUint32(at + 20, true), view.getUint32(at + 24, true), view.getUint16(at + 28, true)];
    const name = text(bytes.subarray(at + 46, at + 46 + label));
    const start = view.getUint32(at + 42, true);
    expect(view.getUint32(start, true)).toBe(0x04034b50);
    const body = bytes.subarray(start + 30 + label, start + 30 + label + size);
    const data = method ? new Uint8Array(inflateRawSync(body)) : body;
    expect(data.length).toBe(whole);
    expect(crc32(data)).toBe(sum);
    files.set(name, data);
    at += 46 + label;
  }
  return files;
}

test("a ZIP gives back every file, with its folder and its accents", async () => {
  const long = utf8("Slow ".repeat(500));
  const picture = Uint8Array.from({ length: 300 }, (_, index) => index % 7);
  const packed = await zip([{ name: "logo/彩り.svg", data: long }, { name: "a.png", data: picture }, { name: "empty.txt", data: new Uint8Array() }], new Date(2026, 9, 6, 9, 0, 2));
  expect(packed.type).toBe("application/zip");
  expect(packed.size).toBeLessThan(1000);
  const files = await unzip(packed);
  expect([...files.keys()]).toEqual(["logo/彩り.svg", "a.png", "empty.txt"]);
  expect(files.get("logo/彩り.svg")).toEqual(long);
  expect(files.get("a.png")).toEqual(picture);
});

test("two files with one name are a mistake and not a surprise for whoever unpacks them", async () => {
  await expect(zip([{ name: "Logo.svg", data: ascii("a") }, { name: "logo.svg", data: ascii("b") }])).rejects.toThrow("same name");
});

test("checksums and compression", async () => {
  expect(crc32(ascii("123456789"))).toBe(0xcbf43926);
  const bytes = utf8("Letters that take their time. ".repeat(40));
  const small = await deflate(bytes);
  expect(small.length).toBeLessThan(bytes.length / 4);
  expect(await inflate(small)).toEqual(bytes);
});

test("a favicon holds its pictures one after the other", () => {
  const pictures = [16, 48, 256].map((size) => ({ size, png: Uint8Array.from({ length: size }, () => size % 251) }));
  const file = ico(pictures);
  const view = new DataView(file.buffer);
  expect([view.getUint16(0, true), view.getUint16(2, true), view.getUint16(4, true)]).toEqual([0, 1, 3]);
  pictures.forEach(({ size, png }, index) => {
    const line = 6 + index * 16;
    expect(view.getUint8(line)).toBe(size % 256);
    const start = view.getUint32(line + 12, true);
    expect(file.slice(start, start + view.getUint32(line + 8, true))).toEqual(png);
  });
});

test("swatches carry names and colours", () => {
  const file = ase("Kite", [{ name: "Primary", hex: "#ff0000" }, { name: "Ink", hex: "#003366" }]);
  const view = new DataView(file.buffer);
  expect(text(file.subarray(0, 4))).toBe("ASEF");
  expect(view.getUint32(8)).toBe(4);
  const names: string[] = [];
  const colours: number[][] = [];
  let at = 12;
  for (let index = 0; index < 4; index += 1) {
    const [type, length] = [view.getUint16(at), view.getUint32(at + 2)];
    if (type !== 0xc002) {
      const letters = view.getUint16(at + 6);
      names.push(Array.from({ length: letters - 1 }, (_, letter) => String.fromCharCode(view.getUint16(at + 8 + letter * 2))).join(""));
      const next = at + 8 + letters * 2;
      if (type === 1) colours.push([0, 1, 2].map((channel) => Math.round(view.getFloat32(next + 4 + channel * 4) * 255)));
    }
    at += 6 + length;
  }
  expect(at).toBe(file.length);
  expect(names).toEqual(["Kite", "Primary", "Ink"]);
  expect(colours).toEqual([[255, 0, 0], [0, 51, 102]]);
});
