// What a brand is here: a mark, five colours, two typefaces and some words.
import { t } from "@/i18n";
import { black, derive, ratio, white } from "./colour";
import { type Face, faceOf, uploaded, type Weight } from "./faces";
import { sampleOf, samples } from "./samples";
import type { Look } from "./stencil";

/** One outline of a logo. The colour "brand" stands for the main colour of the palette. */
export type Shape = {
  d: string;
  fill: string | null;
  rule?: "evenodd";
  stroke?: string;
  line?: number;
  cap?: "round" | "square";
  join?: "round" | "bevel";
  /** How far a sharp corner may reach out, when it is not the usual 4. */
  miter?: number;
  /** In a version with one colour the filled part, or the line, is a hole. */
  out?: true;
  lineOut?: true;
  /** There, a line as wide as this keeps it apart from its neighbour. */
  apart?: number;
};
export type Mark =
  | { kind: "sample"; id: string }
  /** Outlines, from an SVG file. `main` is the colour that the file had where the shapes now say "brand". */
  | { kind: "shapes"; width: number; height: number; shapes: Shape[]; main?: string; look?: Look }
  /** Pixels: the picture in its colours, and a stencil for one-colour versions unless it is a photograph. */
  | { kind: "picture"; width: number; height: number; image: Blob; stencil: Blob | null; plain: boolean; look?: Look };
/** `wide`, `low` and `edge` are measured, see Face. They are missing in work from before that. `drawn`: a PDF cannot hold this file, so its words become pictures there. */
export type Upload = { name: string; file: Blob; wide?: number; low?: number; edge?: Face["edge"]; drawn?: boolean };

/** The parts of the brand that are words. `null` means nobody has written them yet: the sample's text stands in. */
export type Words = {
  name: string | null;
  tagline: string | null;
  notes: string | null;
  /** Three adjectives, three sentences to write, and the three to avoid. */
  voice: readonly (string | null)[];
  web: string | null;
  address: string | null;
};
export type Brand = Words & {
  mark: Mark;
  /** The name was read from the name of the logo file, so the next logo may replace it. */
  guessed: boolean;
  /** The logo already shows the name, so it is not set beside it again. */
  named: boolean;
  /** Primary, accent, light, ink, support. */
  colours: readonly string[];
  display: string;
  body: string;
  weight: Weight;
  upload: Upload | null;
  /** Clear space around the mark, as a part of its height. */
  space: number;
  /** Smallest height of the mark in print, in millimetres. */
  smallest: number;
};

export const roles = ["Primary", "Accent", "Light", "Ink", "Support"] as const;
/** How much of a layout each colour takes, in percent. */
export const shares = [50, 9, 24, 12, 5] as const;

export const limits = { name: 60, tagline: 66, notes: 200, word: 18, sentence: 90, web: 40, address: 90 } as const;
export const spaces = { least: 0.1, most: 1 } as const;
export const sizes = { least: 4, most: 40 } as const;

/** Ready palettes. The first three have been part of BrandOS from the start. */
export const palettes: readonly (readonly string[])[] = [
  ["#ad3d2b", "#f49a65", "#f5e8ce", "#313832", "#aaba96"],
  ["#183f38", "#d4f46f", "#e6ede0", "#314842", "#30ae82"],
  ["#3b32a1", "#d5c6f8", "#f8d151", "#1b1d36", "#ec749f"],
  derive("#0b57d0"),
  derive("#ffc800"),
  derive("#141414"),
];
/** Main colours for a first try, next to the standards red. */
export const starters = ["#d8101f", "#ff6a13", "#ffc800", "#007a4d", "#0b57d0", "#f59ac0", "#141414"] as const;

const voice = [
  "Calm",
  "Warm",
  "Exact",
  "We open at nine.",
  "We made a mistake. Here is how we fix it.",
  "Thank you for waiting.",
  "Our doors unlock your potential from 09:00.",
  "Mistakes may have been made.",
  "Your patience is important to us!",
] as const;
const notes = "Keep the original proportions and leave clear space around the logo.";
const address = "14 Long Way Round\nNether Dawdling";

export const first: Brand = {
  name: null,
  tagline: null,
  notes: null,
  voice: voice.map(() => null),
  web: null,
  address: null,
  mark: { kind: "sample", id: samples[0].id },
  guessed: false,
  named: false,
  colours: derive(starters[0]),
  display: "Schibsted Grotesk",
  body: "Schibsted Grotesk",
  weight: 700,
  upload: null,
  space: 0.25,
  smallest: 8,
};

/** "Müller & Söhne" becomes "muller-sohne". */
export const slug = (text: string): string =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

export type Texts = { name: string; tagline: string; notes: string; words: string[]; write: string[]; avoid: string[]; web: string; address: string };

/** An address for a website, made from a name. Of a long one only the first words are used. */
function siteOf(name: string): string {
  const [first = "", ...words] = slug(name).split("-");
  let site = first;
  for (const word of words) {
    if (site.length + word.length > 24) break;
    site += word;
  }
  return `${site || "brand"}.example`;
}

/** All words of the brand, with the sample's where the visitor has not written any. */
export function textsOf(brand: Brand): Texts {
  const sample = brand.mark.kind === "sample" ? sampleOf(brand.mark.id) : undefined;
  const name = brand.name ?? sample?.name ?? t("Your brand");
  const said = brand.voice.map((text, index) => text ?? t(voice[index] ?? ""));
  return {
    name,
    tagline: brand.tagline ?? (sample ? t(sample.tagline) : ""),
    notes: brand.notes ?? t(notes),
    words: said.slice(0, 3),
    write: said.slice(3, 6),
    avoid: said.slice(6, 9),
    web: brand.web ?? siteOf(name),
    address: brand.address ?? address,
  };
}

/** Width divided by height. */
export function ratioOf(mark: Mark): number {
  if (mark.kind !== "sample") return mark.width / mark.height;
  const sample = sampleOf(mark.id) ?? samples[0];
  return sample.width / sample.height;
}

/** Long logos nearly always spell the name, so it does not stand beside them once more. */
export const spells = (mark: Mark): boolean => ratioOf(mark) > 2.6;

/** Nothing of it could be recognised in one colour, as with a photograph. So there is no black or white version of it. */
export const isSolid = (mark: Mark): boolean => (mark.kind === "picture" ? !mark.stencil : mark.kind === "shapes" && mark.look?.blank === true);
/** It has one colour, and that follows the primary colour of the brand. */
export const isPlain = (mark: Mark): boolean => mark.kind === "sample" || (mark.kind === "shapes" ? mark.main !== undefined : mark.plain);
/** It looks the same when it is turned a little. */
export const isRound = (mark: Mark): boolean => (mark.kind === "sample" ? sampleOf(mark.id)?.round === true : mark.look?.round === true);
/** The mark on white paper: in its own colours, or in black where those are too weak. */
export function toneOnWhite({ mark, colours }: Pick<Brand, "mark" | "colours">): "own" | typeof black {
  if (mark.kind !== "sample" && isSolid(mark)) return "own";
  const weak = isPlain(mark) ? ratio(colours[0], white) < 2 : mark.kind !== "sample" && mark.look?.pale === true;
  return weak ? black : "own";
}
/** The colour that most of the mark has. */
export const mostOf = ({ mark, colours }: Pick<Brand, "mark" | "colours">): string => (isPlain(mark) || mark.kind === "sample" ? colours[0] : (mark.look?.most ?? colours[0]));

export type Drawing = { width: number; height: number; shapes: readonly Shape[] };

/** The mark as outlines, or null when it is made of pixels. */
export function shapesOf(mark: Mark): Drawing | null {
  if (mark.kind === "picture") return null;
  if (mark.kind === "shapes") return mark;
  const { width, height, d } = sampleOf(mark.id) ?? samples[0];
  return { width, height, shapes: [{ d, fill: "brand" }] };
}

/** What stays empty around a mark that stands on a ground of its own, such as a card, a sign or an icon. */
export type Air = {
  /** The clear space on every side, as a part of the height of the mark. */
  free: number;
  /** The largest part of the width and of the height of the ground that the mark may take. */
  most: number;
};

/**
 * The size of a logo in a box. Wide logos get more width and tall ones more
 * height, so that all of them look equally large.
 */
export function fitMark(ratio: number, width: number, height = width, part = 0.62, { free, most }: Air = { free: 0, most: 1 }): { width: number; height: number } {
  const wide = Math.sqrt(width * height * part * ratio);
  const high = wide / ratio;
  const scale = Math.min(1, (width * most) / wide, (height * most) / high, width / (wide + 2 * free * high), height / (high + 2 * free * high));
  return { width: wide * scale, height: high * scale };
}

/** Takes a sample mark, with its name unless the visitor has written one. */
export const withSample = (brand: Brand, id: string): Partial<Brand> => ({ mark: { kind: "sample", id }, named: false, guessed: false, name: brand.guessed ? null : brand.name });

/** Takes a typeface for headings together with the one for small text that suits it. */
export const withFace = (brand: Brand, id: string): Partial<Brand> => {
  const face = faceOf(id);
  return { display: id, body: face.partner, weight: Math.min(brand.weight, face.heaviest) as Weight };
};

/** The name of a family as people know it, also for a font that the visitor uploaded. */
export const familyOf = (brand: Pick<Brand, "upload">, id: string): string => (id === uploaded ? (brand.upload?.name ?? faceOf(id).partner) : id);

/** The family for very large type, with the measures of the font that the visitor uploaded. */
export function displayFace({ display, upload }: Pick<Brand, "display" | "upload">): Face {
  const face = faceOf(display);
  return display === uploaded && upload?.wide ? { ...face, wide: upload.wide, low: upload.low, edge: upload.edge, scale: Math.min(1.1, Math.max(0.45, 1.05 / upload.wide)) } : face;
}

/** Put another colour of the palette in the first place. */
export function makePrimary(colours: readonly string[], at: number): string[] {
  const next = [...colours];
  [next[0], next[at]] = [next[at], next[0]];
  return next;
}

/** The beginning of a text, without half an emoji at its end. */
export const cut = (text: string, most: number): string => text.slice(0, most).replace(/[\ud800-\udbff]$/, "");

/** A company name from a file name: "acme_logo-final2.svg" becomes "Acme". A Mac may write accents as signs of their own, so they are joined first. */
export function nameFrom(file: string): string {
  const words = file
    .normalize("NFC")
    .replace(/\.[^.]*$/, "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[\s_.\-()[\]]+/)
    .filter((word) => word && !/^(logo|logotype|mark|icon|final|copy|draft|export|untitled|image|img|picture|colou?r|black|white|dark|light|rgb|cmyk|new|v?\d+|\d+x\d*)\d*$/i.test(word));
  const name = words.map((word) => (/^\p{Ll}/u.test(word) ? word[0].toUpperCase() + word.slice(1) : word)).join(" ");
  return cut(name, limits.name);
}
