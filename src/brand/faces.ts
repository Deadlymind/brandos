// The typefaces a brand can choose from. The first group is part of this site
// and goes into the PDF and the kit; the second is what most devices have.
import { coloured, joined } from "@/files/sheet";
import { rtl } from "@/i18n";

export type Face = {
  id: string;
  /** What a style sheet asks for. */
  css: string;
  /** The heaviest weight the family has, up to 800. */
  heaviest: 700 | 800;
  /** Size of very large type, so that all families look equally large. */
  scale: number;
  /** How much room its bold letters take, compared with those of the first family. */
  wide: number;
  /** Letter spacing of very large type, in em. */
  tight: number;
  /** How much further than the first family it reaches below its line, in em. The next line of text keeps clear of that. */
  low?: number;
  /** The free space in front of its bold letters, in em: of those that begin with an upright stroke, with a curve, and of all others. */
  edge?: readonly [number, number, number];
  /** The family for small text that goes with it. */
  partner: string;
  /** Settings for very large type, where the family has a drawing of its own for it. */
  axes?: string;
  /** Start of the names of its font files in /type/. Missing: the family belongs to the device. */
  file?: string;
  /** The same for small text, where that has a drawing of its own. */
  textFile?: string;
  /** What a family of this site has besides Western and Central European letters. Those with Cyrillic have Vietnamese too. */
  also?: "cyrillic" | "vietnamese";
};

export const weights = [400, 500, 600, 700, 800] as const;
export type Weight = (typeof weights)[number];
/** Name of the family that the visitor uploads. */
export const uploaded = "Custom";

export const faces: readonly Face[] = [
  { id: "Schibsted Grotesk", css: "var(--f-schibsted), 'Loadout Script', sans-serif", heaviest: 800, scale: 1, wide: 1, tight: -0.045, partner: "Schibsted Grotesk", edge: [0.069, 0.034, 0.02], file: "schibsted-grotesk" },
  { id: "Bodoni Moda", css: "var(--f-bodoni), 'Loadout Script', serif", heaviest: 800, scale: 1.02, wide: 1.02, tight: -0.03, low: 0.07, partner: "DM Sans", axes: '"opsz" 96', edge: [0.019, 0.04, 0.015], file: "bodoni-moda", textFile: "bodoni-moda-text" },
  { id: "Bitter", css: "var(--f-bitter), 'Loadout Script', serif", heaviest: 800, scale: 0.94, wide: 0.98, tight: -0.035, low: 0.02, partner: "Bitter", edge: [0.034, 0.042, 0.01], file: "bitter", also: "cyrillic" },
  { id: "Oswald", css: "var(--f-oswald), 'Loadout Script', sans-serif", heaviest: 700, scale: 1.12, wide: 0.84, tight: -0.015, low: 0.09, partner: "DM Sans", edge: [0.058, 0.046, 0.018], file: "oswald", also: "cyrillic" },
  { id: "Nunito", css: "var(--f-nunito), 'Loadout Script', sans-serif", heaviest: 800, scale: 0.98, wide: 0.98, tight: -0.04, partner: "Nunito", edge: [0.073, 0.05, 0.015], file: "nunito", also: "cyrillic" },
  { id: "JetBrains Mono", css: "var(--f-jetbrains), 'Loadout Script', monospace", heaviest: 800, scale: 0.84, wide: 1, tight: -0.07, partner: "JetBrains Mono", edge: [0.077, 0.071, 0.036], file: "jetbrains-mono", also: "cyrillic" },
  { id: "DM Sans", css: "var(--f-dm), 'Loadout Script', sans-serif", heaviest: 800, scale: 1, wide: 1, tight: -0.045, partner: "DM Sans", edge: [0.068, 0.047, 0.022], file: "dm-sans" },
  { id: "Space Grotesk", css: "var(--f-space), 'Loadout Script', sans-serif", heaviest: 700, scale: 0.96, wide: 1, tight: -0.045, partner: "Space Grotesk", edge: [0.067, 0.049, 0.022], file: "space-grotesk", also: "vietnamese" },
  { id: "Georgia", css: "Georgia, 'Loadout Script', serif", heaviest: 700, scale: 0.92, wide: 1.06, tight: -0.03, edge: [0.032, 0.035, 0], partner: "Georgia" },
  { id: "Arial", css: "Arial, Helvetica, 'Loadout Script', sans-serif", heaviest: 700, scale: 0.95, wide: 0.98, tight: -0.045, edge: [0.073, 0.043, 0.008], partner: "Arial" },
  { id: "Verdana", css: "Verdana, Geneva, 'Loadout Script', sans-serif", heaviest: 700, scale: 0.8, wide: 1.19, tight: -0.05, low: 0.05, edge: [0.093, 0.05, 0.016], partner: "Verdana" },
  { id: "Times New Roman", css: "'Times New Roman', Times, 'Loadout Script', serif", heaviest: 700, scale: 1.04, wide: 0.9, tight: -0.03, edge: [0.021, 0.04, 0.012], partner: "Times New Roman" },
  { id: "Courier New", css: "'Courier New', Courier, 'Loadout Script', monospace", heaviest: 700, scale: 0.84, wide: 1, tight: -0.06, edge: [0.014, 0.031, 0], partner: "Courier New" },
];
/** The six that the picker on the first page shows. */
export const chosen = faces.slice(0, 6);
/** The same for a font of the visitor's, from its measures in em: the line, and how deep its letters go. */
export const lowOf = (ascent: number, descent: number, depth: number): number => Math.min(0.4, Math.max(0, depth - (0.94 - ascent + descent) / 2 - 0.09));
/** The family name that an uploaded font is registered under. */
export const uploadFamily = "Brand upload";

const own: Face = { id: uploaded, css: `"${uploadFamily}", var(--f-schibsted), 'Loadout Script', sans-serif`, heaviest: 800, scale: 0.96, wide: 1.1, tight: -0.03, partner: "Schibsted Grotesk" };
export const faceOf = (id: string): Face => (id === uploaded ? own : (faces.find((face) => face.id === id) ?? faces[0]));

/** Whether these words have letters that a family of this site does not. The browser then borrows them from another one. */
export function borrows({ file, also }: Face, words: string): boolean {
  if (!file) return false;
  const text = words.normalize("NFC");
  if (coloured.test(text) || /[^\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Common}\p{Script=Inherited}]/u.test(text)) return true;
  return (also !== "cyrillic" && /\p{Script=Cyrillic}/u.test(text)) || (!also && /[\u01a0\u01a1\u01af\u01b0\u1ea0-\u1ef9]/.test(text));
}

/** Earlier versions called two families by the names of their packages. */
export const currentName = (id: string): string => id.replace(/^(DM Sans|Space Grotesk) Variable$/, "$1");

/** How wide the letters of the first family are in bold, in thousandths of the type size. */
const advances = new Map(
  [..."a596b628c583d627e597f370g579h604i284j303k607l298m913n617o611p628q628r458s544t380u617v604w880x606y609z542A738B679C717D736E605F584G730H753I426J589K726L579M936N768O768P672Q768R689S648T689U718V714W1008X735Y659Z634 210".matchAll(/(\D)(\d+)/g)].map(([, letter, width]) => [letter, Number(width) / 1000] as const),
);
/** Signs of Chinese, Japanese and Korean, which fill a square. */
const square = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/;
function advance(letter: string, face: Face): number {
  if (square.test(letter)) return 1;
  if (coloured.test(letter)) return 1.3;
  // The widest letters of Hindi and Bengali, as measured in their font.
  if (/[अआऑओऔঅআও]/u.test(letter)) return 1.12;
  // Every letter of a monospaced family is as wide as the next.
  if (face.css.endsWith("monospace")) return 0.6;
  const width = advances.get(letter) ?? (/[.,:;'’|!()[\]-]/.test(letter) ? 0.35 : /[жмфшщыюЖМФШЩЫЮДЪ@%—]/.test(letter) ? 0.92 : /\p{Lu}/u.test(letter) ? 0.72 : 0.61);
  // Letters that a family does not have come from the device. Some of its typefaces are a fifth wider.
  return width * (/[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(letter) && borrows(face, letter) ? 1.2 : face.wide);
}

/** Room below the last line of very large type, in em. The same number stands in manual.css. */
const belowLast = 0.06;

/** Letter spacing of very large type, in em. Letters that hold hands, as in Arabic, cannot be pushed together, and squares only a little. */
export const tightOf = (text: string, face: Face): number => (joined.test(text) ? 0 : square.test(text) ? -0.02 : face.tight);

/** Letters that begin with an upright stroke, and those that begin with a curve. */
const upright = /[BDEFHIKLMNPRUbhiklmnpruБВГЕИІКНПРЦШЩЫЬЮвгикнпрцшщыьюі]/;
const curved = /[CGOQSacdegoqsСОЭЄФсоэєфабе]/;
/**
 * How far very large type moves towards the edge, in em, so that its first
 * letter stands on the same line as the small text below. Fonts leave some
 * space in front of every letter, and in this size it can be seen. Pages that
 * are read from the right have the end of the line there, and stay as they are.
 */
export function hang(text: string, { edge }: Face): number {
  // Accents change nothing about the left side of a letter.
  const letter = text.trim().normalize("NFD").charAt(0);
  if (!edge || rtl() || !/[\p{Script=Latin}\p{Script=Cyrillic}]/u.test(letter)) return 0;
  return edge[upright.test(letter) ? 0 : curved.test(letter) ? 1 : 2];
}

/** Rough width of a line of bold letters in em. Good enough to choose a size before the browser has drawn anything. */
export function roughWidth(text: string, face: Face = faces[0], spacing = tightOf(text, face)): number {
  // Accents stand above their letter and take no room of their own.
  const letters = [...text.normalize("NFD").replace(/\p{Mn}/gu, "").normalize("NFC")];
  return letters.reduce((width, letter) => width + advance(letter, face) + spacing, 0);
}

/**
 * The distance between the lines of very large type, in em: as tight as these
 * letters allow before a "p" touches the dot of the "i" below it.
 */
export function lineOf(text: string, face: Face = faces[0]): number {
  const letters = text.normalize("NFD");
  if (/[\u0600-\u06ff\u0900-\u09ff]/.test(letters)) return 1.3;
  if (square.test(text)) return 1.12;
  const below = /[gjpqyQ,;руфцщдЦЩД]|\u0323|\u0327|\u0328/.test(letters) ? 0.2 + (face.low ?? 0) : 0;
  // Capitals with an accent, and letters with two of them, are the tallest.
  const above = /\p{Lu}\p{Mn}|\p{Mn}{2}/u.test(letters) ? 0.96 : 0.78;
  return +Math.max(0.94, below + above + 0.02).toFixed(3);
}

/**
 * The size at which a heading fits: no word wider than `room`, no more than
 * `lines` lines, and all of them together no higher than `tall`. All in the
 * same unit as `most`, the size it would like. A list has a new line for every entry.
 */
export function fitType(text: string | readonly string[], room: number, most: number, lines: number, face: Face = faces[0], tall = Number.POSITIVE_INFINITY): number {
  const parts = [text].flat();
  const spacing = tightOf(parts.join(), face);
  // Scripts without spaces may break anywhere.
  const words = parts.map((part) => (/[\u3040-\u30ff\u4e00-\u9fff]/u.test(part) ? [...part] : part.split(/\s+/).filter(Boolean)).map((word) => roughWidth(word, face, spacing)));
  const space = roughWidth(" ", face, spacing);
  const high = lineOf(parts.join(" "), face);
  let size = most;
  for (let step = 0; step < 160; step += 1) {
    let count = parts.length;
    let fits = true;
    for (const widths of words) {
      let line = 0;
      for (const width of widths) {
        const wide = width * size;
        if (wide > room) fits = false;
        if (line && line + space * size + wide > room) {
          count += 1;
          line = wide;
        } else line += (line ? space * size : 0) + wide;
      }
    }
    if (fits && count <= lines && (count * high + belowLast + (face.low ?? 0)) * size <= tall) break;
    size *= 0.98;
  }
  return Math.floor(size * 10) / 10;
}
