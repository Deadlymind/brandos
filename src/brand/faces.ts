// The typefaces a brand can choose from. The first group is part of this site
// and goes into the PDF and the kit; the second is what most devices have.

export type Face = {
  id: string;
  /** What a style sheet asks for. */
  css: string;
  /** The heaviest weight the family has, up to 800. */
  heaviest: 700 | 800;
  /** Size of very large type, so that wide letters take the same room as narrow ones. */
  scale: number;
  /** Letter spacing of very large type, in em. */
  tight: number;
  /** The family for small text that goes with it. */
  partner: string;
  /** Settings for very large type, where the family has a drawing of its own for it. */
  axes?: string;
  /** Start of the names of its font files in /type/. Missing: the family belongs to the device. */
  file?: string;
  /** The same for small text, where that has a drawing of its own. */
  textFile?: string;
};

export const weights = [400, 500, 600, 700, 800] as const;
export type Weight = (typeof weights)[number];
/** Name of the family that the visitor uploads. */
export const uploaded = "Custom";

export const faces: readonly Face[] = [
  { id: "Schibsted Grotesk", css: "var(--f-schibsted), 'Loadout Script', sans-serif", heaviest: 800, scale: 1, tight: -0.045, partner: "Schibsted Grotesk", file: "schibsted-grotesk" },
  { id: "Bodoni Moda", css: "var(--f-bodoni), 'Loadout Script', serif", heaviest: 800, scale: 1.02, tight: -0.03, partner: "DM Sans", axes: '"opsz" 96', file: "bodoni-moda", textFile: "bodoni-moda-text" },
  { id: "Bitter", css: "var(--f-bitter), 'Loadout Script', serif", heaviest: 800, scale: 0.94, tight: -0.035, partner: "Bitter", file: "bitter" },
  { id: "Oswald", css: "var(--f-oswald), 'Loadout Script', sans-serif", heaviest: 700, scale: 1.12, tight: -0.015, partner: "DM Sans", file: "oswald" },
  { id: "Nunito", css: "var(--f-nunito), 'Loadout Script', sans-serif", heaviest: 800, scale: 0.98, tight: -0.04, partner: "Nunito", file: "nunito" },
  { id: "JetBrains Mono", css: "var(--f-jetbrains), 'Loadout Script', monospace", heaviest: 800, scale: 0.84, tight: -0.07, partner: "JetBrains Mono", file: "jetbrains-mono" },
  { id: "DM Sans", css: "var(--f-dm), 'Loadout Script', sans-serif", heaviest: 800, scale: 1, tight: -0.045, partner: "DM Sans", file: "dm-sans" },
  { id: "Space Grotesk", css: "var(--f-space), 'Loadout Script', sans-serif", heaviest: 700, scale: 0.96, tight: -0.045, partner: "Space Grotesk", file: "space-grotesk" },
  { id: "Georgia", css: "Georgia, 'Loadout Script', serif", heaviest: 700, scale: 0.92, tight: -0.03, partner: "Georgia" },
  { id: "Arial", css: "Arial, Helvetica, 'Loadout Script', sans-serif", heaviest: 700, scale: 0.95, tight: -0.045, partner: "Arial" },
  { id: "Verdana", css: "Verdana, Geneva, 'Loadout Script', sans-serif", heaviest: 700, scale: 0.8, tight: -0.05, partner: "Verdana" },
  { id: "Times New Roman", css: "'Times New Roman', Times, 'Loadout Script', serif", heaviest: 700, scale: 1.04, tight: -0.03, partner: "Times New Roman" },
  { id: "Courier New", css: "'Courier New', Courier, 'Loadout Script', monospace", heaviest: 700, scale: 0.84, tight: -0.06, partner: "Courier New" },
];
/** The six that the picker on the first page shows. */
export const chosen = faces.slice(0, 6);
/** The family name that an uploaded font is registered under. */
export const uploadFamily = "Brand upload";

const own: Face = { id: uploaded, css: `"${uploadFamily}", var(--f-schibsted), 'Loadout Script', sans-serif`, heaviest: 800, scale: 0.96, tight: -0.03, partner: "Schibsted Grotesk" };
export const faceOf = (id: string): Face => (id === uploaded ? own : (faces.find((face) => face.id === id) ?? faces[0]));

/** Earlier versions called two families by the names of their packages. */
export const currentName = (id: string): string => id.replace(/^(DM Sans|Space Grotesk) Variable$/, "$1");

/** Rough width of a text in em. Good enough to choose a size before the browser has drawn anything. */
export function roughWidth(text: string, face: Face = faces[0]): number {
  let width = 0;
  for (const letter of text) {
    // Every letter of a monospaced family is as wide as the next.
    if (face.css.endsWith("monospace")) width += 0.6 * face.scale;
    else if (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/u.test(letter)) width += 1;
    else if (/[iljtfrI.,:;'’|!()[\] ]/.test(letter)) width += 0.32;
    else if (/[mwMW@%—]/.test(letter)) width += 0.88;
    else if (/\p{Lu}|\d/u.test(letter)) width += 0.63;
    else width += 0.55;
  }
  return width / face.scale;
}

/**
 * The size at which a heading fits: no word wider than `room`, and no more
 * than `lines` lines. All in the same unit as `most`, the size it would like.
 */
export function fitType(text: string, room: number, most: number, lines: number, face: Face = faces[0]): number {
  // Scripts without spaces may break anywhere.
  const words = /[\u3040-\u30ff\u4e00-\u9fff]/u.test(text) ? [...text] : text.split(/\s+/).filter(Boolean);
  const widths = words.map((word) => roughWidth(word, face));
  let size = most;
  for (let step = 0; step < 40; step += 1) {
    let count = 1;
    let line = 0;
    let fits = true;
    for (const width of widths) {
      const wide = width * size;
      if (wide > room) fits = false;
      if (line && line + 0.26 * size + wide > room) {
        count += 1;
        line = wide;
      } else line += (line ? 0.26 * size : 0) + wide;
    }
    if (fits && count <= lines) break;
    size *= 0.95;
  }
  return Math.round(size * 10) / 10;
}
