// Writes PDF files from sheets: shapes stay shapes, and letters stay letters
// that can be searched and copied whenever their font may be embedded.
import { rgb } from "@/brand/colour";
import { ascii, deflate, join } from "./bytes";
import type { Font } from "./font";
import type { Matrix, Segment } from "./path";
import { coloured, type Op, type Pixels, type Sheet, type Tint, type Word } from "./sheet";

export type PdfOptions = {
  title: string;
  language: string;
  rightToLeft?: boolean;
  /** Width of a page in millimetres. */
  width: number;
  /** The font that a word is set in, or null when there is none to embed. */
  font: (word: Word) => Font | null;
  /** Draws a text whose font cannot be embedded, or whose script needs a layout engine. */
  picture: (word: Word) => { pixels: Pixels; matrix: Matrix } | null;
  time?: Date;
};

const n = (value: number): string => {
  const text = value.toFixed(3).replace(/\.?0+$/, "");
  return text === "-0" || text === "" ? "0" : text;
};
const all = (values: readonly number[]): string => values.map(n).join(" ");
/** Text outside of the pages, such as titles, in the form that allows every script. */
const spoken = (text: string): string => `<feff${[...text].flatMap((letter) => Array.from({ length: letter.length }, (_, at) => letter.charCodeAt(at).toString(16).padStart(4, "0"))).join("")}>`;
const colour = (tint: Tint): string => all(rgb(tint.hex).map((value) => value / 255));

function outline(path: readonly Segment[]): string {
  let text = "";
  for (const one of path) {
    if (one.kind === "Z") text += "h\n";
    else if (one.kind === "C") text += `${all([one.x1, one.y1, one.x2, one.y2, one.x, one.y])} c\n`;
    else text += `${n(one.x)} ${n(one.y)} ${one.kind === "M" ? "m" : "l"}\n`;
  }
  return text;
}

/** Letters that a font places one after the other. Others need shaping, which a PDF cannot do. */
const plain = /^[\u0020-\u02ff\u0370-\u052f\u1e00-\u1fff\u2000-\u27ff]*$/u;

class Writer {
  private readonly objects: (Uint8Array<ArrayBuffer> | null)[] = [];
  /** Keeps a number free for an object that others mention before it is written. */
  reserve(): number {
    this.objects.push(null);
    return this.objects.length;
  }
  put(content: string | Uint8Array<ArrayBuffer>, at = this.reserve()): number {
    this.objects[at - 1] = typeof content === "string" ? ascii(content) : content;
    return at;
  }
  async stream(content: Uint8Array<ArrayBuffer>, entries = "", at = this.reserve()): Promise<number> {
    const small = await deflate(content).catch(() => null);
    const body = small ?? content;
    return this.put(join([ascii(`<< ${entries}${small ? " /Filter /FlateDecode" : ""} /Length ${body.length} >>\nstream\n`), body, ascii("\nendstream")]), at);
  }
  finish(root: number, info: number, stamp: string): Blob {
    const parts: Uint8Array<ArrayBuffer>[] = [ascii("%PDF-1.7\n%\xe2\xe3\xcf\xd3\n")];
    let at = parts[0].length;
    const starts = this.objects.map((object, index) => {
      const whole = join([ascii(`${index + 1} 0 obj\n`), object ?? ascii("null"), ascii("\nendobj\n")]);
      const start = at;
      parts.push(whole);
      at += whole.length;
      return start;
    });
    const rows = starts.map((start) => `${String(start).padStart(10, "0")} 00000 n \n`).join("");
    parts.push(ascii(`xref\n0 ${starts.length + 1}\n0000000000 65535 f \n${rows}trailer\n<< /Size ${starts.length + 1} /Root ${root} 0 R /Info ${info} 0 R /ID [<${stamp}> <${stamp}>] >>\nstartxref\n${at}\n%%EOF\n`));
    return new Blob(parts, { type: "application/pdf" });
  }
}

type Embedded = { font: Font; label: string; object: number; used: Map<number, string> };

export async function writePdf(sheets: readonly Sheet[], options: PdfOptions): Promise<Blob> {
  const writer = new Writer();
  const fonts = new Map<Font, Embedded>();
  const images = new Map<string, number>();
  const pictures = new Map<Pixels, number>();
  const clear = new Map<number, string>();

  const embedded = (font: Font): Embedded => {
    const known = fonts.get(font);
    if (known) return known;
    const next = { font, label: `F${fonts.size + 1}`, object: writer.reserve(), used: new Map<number, string>() };
    fonts.set(font, next);
    return next;
  };

  const image = async (pixels: Pixels, tint?: Tint): Promise<string> => {
    let number = pictures.get(pixels);
    if (number === undefined) {
      number = pictures.size + 1;
      pictures.set(pixels, number);
    }
    const label = `I${number}${tint ? tint.hex.slice(1) : ""}`;
    if (images.has(label)) return label;
    const { width, height, data } = pixels;
    const colours = new Uint8Array(width * height * 3);
    const cover = new Uint8Array(width * height);
    const fixed = tint ? rgb(tint.hex) : null;
    for (let at = 0; at < width * height; at += 1) {
      colours[at * 3] = fixed ? fixed[0] : data[at * 4];
      colours[at * 3 + 1] = fixed ? fixed[1] : data[at * 4 + 1];
      colours[at * 3 + 2] = fixed ? fixed[2] : data[at * 4 + 2];
      cover[at] = data[at * 4 + 3];
    }
    const size = `/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /BitsPerComponent 8`;
    const mask = await writer.stream(cover, `${size} /ColorSpace /DeviceGray`);
    images.set(label, await writer.stream(colours, `${size} /ColorSpace /DeviceRGB /SMask ${mask} 0 R`));
    return label;
  };

  /** Sets the opacity for what follows, only where it is not full. */
  const opacity = (alpha: number): string => {
    if (alpha >= 0.999) return "";
    const percent = Math.round(alpha * 100);
    clear.set(percent, `<< /ca ${n(percent / 100)} /CA ${n(percent / 100)} >>`);
    return `/A${percent} gs\n`;
  };

  const place = async (pixels: Pixels, matrix: Matrix, tint?: Tint): Promise<string> => {
    // Pictures stand on their feet in a PDF, with y pointing up.
    const [a, b, c, d, e, f] = matrix;
    return `q ${tint ? opacity(tint.alpha) : ""}${all([a, b, -c, -d, e + c, f + d])} cm /${await image(pixels, tint)} Do Q\n`;
  };

  const letters = async (word: Word): Promise<string> => {
    const font = plain.test(word.text) ? options.font(word) : null;
    const signs = [...word.text];
    const glyphs = font ? signs.map(font.glyph) : [];
    if (!font || glyphs.includes(0)) {
      const picture = options.picture(word);
      return picture ? place(picture.pixels, picture.matrix, coloured.test(word.text) ? undefined : word.tint) : "";
    }
    const { label, used } = embedded(font);
    let line = "";
    let open = false;
    glyphs.forEach((glyph, index) => {
      used.set(glyph, signs[index]);
      line += `${open ? "" : "<"}${glyph.toString(16).padStart(4, "0")}`;
      open = true;
      // The browser has kerned the text. The difference to the plain width goes in between.
      const extra = (font.advance(glyph) * 1000) / font.em - (word.steps[index] * 1000) / word.size;
      if (index < glyphs.length - 1 && Math.abs(extra) > 0.5) {
        line += `> ${n(extra)} `;
        open = false;
      }
    });
    // A space at the end keeps words apart when the text is copied out of the PDF.
    const space = word.goesOn ? 0 : font.glyph(" ");
    if (space) {
      used.set(space, " ");
      line += `${open ? "" : "<"}${space.toString(16).padStart(4, "0")}`;
      open = true;
    }
    const shade = opacity(word.tint.alpha);
    return `${shade ? "q " : ""}${shade}BT /${label} ${n(word.size)} Tf ${colour(word.tint)} rg 1 0 0 -1 ${n(word.x)} ${n(word.y)} Tm [${line}${open ? ">" : ""}] TJ ET${shade ? " Q" : ""}\n`;
  };

  const draw = async (op: Op): Promise<string> => {
    if (op.kind === "end") return "Q\n";
    if (op.kind === "begin") return `q ${op.matrix ? `${all(op.matrix)} cm\n` : ""}${op.clip ? `${outline(op.clip)}W n\n` : ""}`;
    if (op.kind === "text") return letters(op);
    if (op.kind === "image") return place(op.pixels, op.matrix);
    if (op.kind === "stencil") return place(op.pixels, op.matrix, op.tint);
    const { fill, stroke, line = 1 } = op;
    if (!fill && !stroke) return "";
    const alpha = opacity((fill ?? stroke)?.alpha ?? 1);
    let text = alpha ? `q ${alpha}` : "";
    if (fill) text += `${colour(fill)} rg `;
    if (stroke) {
      text += `${colour(stroke)} RG ${n(line)} w ${["butt", "round", "square"].indexOf(op.cap ?? "butt")} J ${["miter", "round", "bevel"].indexOf(op.join ?? "miter")} j ${(op.join ?? "miter") === "miter" ? `${n(op.miter ?? 4)} M ` : ""}[${all(op.dash ?? [])}] 0 d `;
    }
    const rule = op.rule ? "*" : "";
    text += `${outline(op.path)}${fill && stroke ? `B${rule}` : fill ? `f${rule}` : "S"}\n`;
    return alpha ? `${text}Q\n` : text;
  };

  const pages = writer.reserve();
  const resources = writer.reserve();
  const leaves: number[] = [];
  for (const sheet of sheets) {
    const scale = (options.width * 72) / 25.4 / sheet.width;
    let content = `${all([scale, 0, 0, -scale, 0, sheet.height * scale])} cm\n`;
    for (const op of sheet.ops) content += await draw(op);
    const stream = await writer.stream(ascii(content));
    leaves.push(writer.put(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 ${n(sheet.width * scale)} ${n(sheet.height * scale)}] /Resources ${resources} 0 R /Contents ${stream} 0 R >>`));
  }
  writer.put(`<< /Type /Pages /Kids [${leaves.map((leaf) => `${leaf} 0 R`).join(" ")}] /Count ${leaves.length} >>`, pages);

  let place6 = 0;
  for (const { font, object, used } of fonts.values()) {
    place6 += 1;
    // Six letters in front of the name say that this is only a part of the font.
    const name = `${String.fromCharCode(...[5, 4, 3, 2, 1, 0].map((power) => 65 + (Math.floor((place6 * 7919) / 26 ** power) % 26)))}+${font.name}`;
    const per = (value: number) => Math.round((value * 1000) / font.em);
    const glyphs = [...used.keys()].sort((a, b) => a - b);
    const truetype = font.outlines === "truetype";
    const bytes = font.file(new Set(glyphs));
    const file = await writer.stream(bytes, truetype ? `/Length1 ${bytes.length}` : "/Subtype /OpenType");
    const descriptor = writer.put(
      `<< /Type /FontDescriptor /FontName /${name} /Flags 4 /FontBBox [${font.box.map(per).join(" ")}] /ItalicAngle ${n(font.slant)} /Ascent ${per(font.ascent)} /Descent ${per(font.descent)} /CapHeight ${per(font.capitals)} /StemV 90 /${truetype ? "FontFile2" : "FontFile3"} ${file} 0 R >>`,
    );
    const widths = glyphs.map((glyph) => `${glyph} [${per(font.advance(glyph))}]`).join(" ");
    const child = writer.put(
      `<< /Type /Font /Subtype /${truetype ? "CIDFontType2 /CIDToGIDMap /Identity" : "CIDFontType0"} /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descriptor} 0 R /DW 1000 /W [${widths}] >>`,
    );
    const rows = glyphs.map((glyph) => `<${glyph.toString(16).padStart(4, "0")}> ${spoken(used.get(glyph) as string).replace("feff", "")}`);
    let map = "/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <ffff>\nendcodespacerange\n";
    for (let at = 0; at < rows.length; at += 100) {
      const some = rows.slice(at, at + 100);
      map += `${some.length} beginbfchar\n${some.join("\n")}\nendbfchar\n`;
    }
    map += "endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend";
    const unicode = await writer.stream(ascii(map));
    writer.put(`<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${child} 0 R] /ToUnicode ${unicode} 0 R >>`, object);
  }
  writer.put(
    `<< /Font << ${[...fonts.values()].map(({ label, object }) => `/${label} ${object} 0 R`).join(" ")} >> /XObject << ${[...images].map(([label, object]) => `/${label} ${object} 0 R`).join(" ")} >> /ExtGState << ${[...clear].map(([percent, state]) => `/A${percent} ${state}`).join(" ")} >> >>`,
    resources,
  );

  // Bookmarks: one for every title, pointing at the first page that has it.
  const marks = sheets.flatMap((sheet, index) => (sheet.title && sheet.title !== sheets[index - 1]?.title ? [{ title: sheet.title, page: leaves[index] }] : []));
  const outlines = writer.reserve();
  const numbers = marks.map(() => writer.reserve());
  marks.forEach(({ title, page }, index) => {
    const before = index ? ` /Prev ${numbers[index - 1]} 0 R` : "";
    const after = index < marks.length - 1 ? ` /Next ${numbers[index + 1]} 0 R` : "";
    writer.put(`<< /Title ${spoken(title)} /Parent ${outlines} 0 R /Dest [${page} 0 R /Fit]${before}${after} >>`, numbers[index]);
  });
  writer.put(marks.length ? `<< /Type /Outlines /First ${numbers[0]} 0 R /Last ${numbers.at(-1)} 0 R /Count ${marks.length} >>` : "<< /Type /Outlines /Count 0 >>", outlines);

  const root = writer.put(
    `<< /Type /Catalog /Pages ${pages} 0 R /Outlines ${outlines} 0 R /Lang (${options.language.replace(/[^\w-]/g, "")}) /PageLayout /TwoPageRight /ViewerPreferences << /DisplayDocTitle true${options.rightToLeft ? " /Direction /R2L" : ""} >> >>`,
  );
  const time = options.time ?? new Date();
  const digits = time.toISOString().replace(/\D/g, "").slice(0, 14);
  const info = writer.put(`<< /Title ${spoken(options.title)} /Creator (BrandOS) /Producer (BrandOS) /CreationDate (D:${digits}Z) >>`);
  return writer.finish(root, info, `${digits}${leaves.length.toString(16).padStart(4, "0")}${fonts.size.toString(16).padStart(4, "0")}`.padEnd(32, "0"));
}
