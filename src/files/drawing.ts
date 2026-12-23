// Writes sheets as SVG. Letters become outlines, so the file looks the same on
// a computer that has never heard of the typeface.
import type { Font } from "./font";
import { type Matrix, move, type Segment } from "./path";
import { coloured, joined, type Pixels, type Sheet, type Tint, type Word } from "./sheet";
import { writeSegments } from "./svg";

export type SvgOptions = {
  title: string;
  font: (word: Word) => Font | null;
  /** Draws a text whose font has no outlines to read. */
  picture: (word: Word) => { pixels: Pixels; matrix: Matrix };
  /** Turns pixels into an address that fits into the file. */
  address: (pixels: Pixels, tint?: Tint) => Promise<string>;
};

const near = (value: number): string => String(+value.toFixed(3));
const escaped = (text: string): string => text.replace(/[<>&"]/g, (sign) => `&#${sign.charCodeAt(0)};`);
const shown = (name: string, { hex, alpha }: Tint): string => ` ${name}="${hex}"${alpha < 0.999 ? ` ${name}-opacity="${near(alpha)}"` : ""}`;

/** All letters of a word as one outline, or null when the font does not have them. */
export function lettersOf(word: Word, font: Font | null): Segment[] | null {
  if (!font || joined.test(word.text)) return null;
  const scale = word.size / font.em;
  const out: Segment[] = [];
  let { x } = word;
  for (const [index, letter] of [...word.text].entries()) {
    const glyph = font.glyph(letter);
    const outline = glyph ? font.outline(glyph) : null;
    if (!outline) return null;
    out.push(...move(outline, [scale, 0, 0, -scale, x, word.y]));
    x += word.steps[index];
  }
  return out;
}

export async function writeSvg(sheet: Sheet, options: SvgOptions): Promise<string> {
  let body = "";
  let clips = 0;
  const image = async (pixels: Pixels, matrix: Matrix, tint?: Tint) => `<image width="1" height="1" preserveAspectRatio="none" transform="matrix(${matrix.map(near).join(" ")})" href="${await options.address(pixels, tint)}"/>`;
  for (const op of sheet.ops) {
    if (op.kind === "begin") {
      let clip = "";
      if (op.clip) {
        clips += 1;
        clip = ` clip-path="url(#cut${clips})"`;
        // The cut belongs to the inside of the group, after its matrix.
        body += `<g${op.matrix ? ` transform="matrix(${op.matrix.map(near).join(" ")})"` : ""}><clipPath id="cut${clips}"><path d="${writeSegments(op.clip)}"/></clipPath><g${clip}>`;
      } else body += `<g${op.matrix ? ` transform="matrix(${op.matrix.map(near).join(" ")})"` : ""}><g>`;
    } else if (op.kind === "end") body += "</g></g>";
    else if (op.kind === "image") body += await image(op.pixels, op.matrix);
    else if (op.kind === "stencil") body += await image(op.pixels, op.matrix, op.tint);
    else if (op.kind === "text") {
      const letters = lettersOf(op, options.font(op));
      if (letters) body += `<path d="${writeSegments(letters)}"${shown("fill", op.tint)}/>`;
      else {
        const { pixels, matrix } = options.picture(op);
        body += await image(pixels, matrix, coloured.test(op.text) ? undefined : op.tint);
      }
    } else if (op.path.length && (op.fill || op.stroke)) {
      const { path, rule, fill, stroke, line = 1, cap, join, miter = 4, dash } = op;
      body += `<path d="${writeSegments(path)}"${fill ? shown("fill", fill) : ' fill="none"'}${rule ? ' fill-rule="evenodd"' : ""}${
        stroke ? `${shown("stroke", stroke)} stroke-width="${near(line)}"${cap && cap !== "butt" ? ` stroke-linecap="${cap}"` : ""}${join && join !== "miter" ? ` stroke-linejoin="${join}"` : miter !== 4 ? ` stroke-miterlimit="${miter}"` : ""}${dash?.length ? ` stroke-dasharray="${dash.map(near).join(" ")}"` : ""}` : ""
      }/>`;
    }
  }
  const [width, height] = [near(sheet.width), near(sheet.height)];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>${escaped(options.title)}</title>${body}</svg>\n`;
}

/** Two sheets side by side, as one. */
export function sideBySide(sheets: readonly Sheet[]): Sheet {
  if (sheets.length === 1) return sheets[0];
  let x = 0;
  const ops = sheets.flatMap((sheet) => {
    const { width, height } = sheet;
    const clip: Segment[] = [{ kind: "M", x: 0, y: 0 }, { kind: "L", x: width, y: 0 }, { kind: "L", x: width, y: height }, { kind: "L", x: 0, y: height }, { kind: "Z" }];
    const placed: Sheet["ops"] = [{ kind: "begin", matrix: [1, 0, 0, 1, x, 0], clip }, ...sheet.ops, { kind: "end" }];
    x += width;
    return placed;
  });
  return { title: sheets[0].title, width: x, height: Math.max(...sheets.map((sheet) => sheet.height)), ops };
}
