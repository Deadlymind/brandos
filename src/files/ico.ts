// favicon.ico: several PNG pictures in one file.
import { join } from "./bytes";

export function ico(pictures: readonly { size: number; png: Uint8Array<ArrayBuffer> }[]): Uint8Array<ArrayBuffer> {
  const head = new DataView(new ArrayBuffer(6 + 16 * pictures.length));
  head.setUint16(2, 1, true);
  head.setUint16(4, pictures.length, true);
  let at = head.byteLength;
  pictures.forEach(({ size, png }, index) => {
    const line = 6 + 16 * index;
    // 256 does not fit into a byte and is written as 0.
    head.setUint8(line, size % 256);
    head.setUint8(line + 1, size % 256);
    head.setUint16(line + 4, 1, true);
    head.setUint16(line + 6, 32, true);
    head.setUint32(line + 8, png.length, true);
    head.setUint32(line + 12, at, true);
    at += png.length;
  });
  return join([new Uint8Array(head.buffer), ...pictures.map((picture) => picture.png)]);
}
