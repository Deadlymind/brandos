// Adobe Swatch Exchange, the palette file that Illustrator, InDesign and
// Photoshop open.
import { ascii, join } from "./bytes";
import { rgb } from "@/brand/colour";

const wide = (text: string): Uint8Array<ArrayBuffer> => {
  const view = new DataView(new ArrayBuffer(2 + (text.length + 1) * 2));
  view.setUint16(0, text.length + 1);
  for (let at = 0; at < text.length; at += 1) view.setUint16(2 + at * 2, text.charCodeAt(at));
  return new Uint8Array(view.buffer);
};
function block(type: number, content: readonly Uint8Array<ArrayBuffer>[]): Uint8Array<ArrayBuffer> {
  const body = join(content);
  const head = new DataView(new ArrayBuffer(6));
  head.setUint16(0, type);
  head.setUint32(2, body.length);
  return join([new Uint8Array(head.buffer), body]);
}

export function ase(group: string, colours: readonly { name: string; hex: string }[]): Uint8Array<ArrayBuffer> {
  const start = new DataView(new ArrayBuffer(8));
  start.setUint16(0, 1);
  start.setUint32(4, colours.length + 2);
  const swatches = colours.map(({ name, hex }) => {
    const values = new DataView(new ArrayBuffer(14));
    rgb(hex).forEach((value, index) => {
      values.setFloat32(index * 4, value / 255);
    });
    // 2 stands for a plain process colour.
    values.setUint16(12, 2);
    return block(1, [wide(name), ascii("RGB "), new Uint8Array(values.buffer)]);
  });
  return join([ascii("ASEF"), new Uint8Array(start.buffer), block(0xc001, [wide(group)]), ...swatches, block(0xc002, [])]);
}
