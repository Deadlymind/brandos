// Project files: everything needed to go on working on another computer, in
// one JSON file. Files of the first version of BrandOS open too.
import { hex } from "./colour";
import { ToolError } from "./errors";
import { currentName, faceOf, faces, uploaded, type Weight, weights } from "./faces";
import { type Brand, first, limits, type Mark, type Shape, sizes, spaces } from "./model";
import { sampleOf } from "./samples";

export type StoredLogo =
  | { kind: "sample"; id: string }
  | { kind: "svg"; width: number; height: number; shapes: Shape[]; main?: string }
  /** `raw` when it still has the ground of its file, as in the classic design. `plain` is false when it does not follow the primary colour. */
  | { kind: "png"; data: string; raw?: true; plain?: false };
export type StoredFont = { name: string; data: string };
/** A brand with its files as text. */
export type Project = Omit<Brand, "mark" | "upload"> & { logo: StoredLogo; font: StoredFont | null };

const wrong = () => new ToolError("Choose a valid BrandOS project file.");
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

function text(value: unknown, most: number): string {
  if (typeof value !== "string" || value.length > most) throw wrong();
  return value;
}
/** A text that may be missing, for "still the sample's". */
const maybe = (value: unknown, most: number): string | null => (value === null || value === undefined ? null : text(value, most));

function amount(value: unknown, least: number, most: number): number {
  if (typeof value !== "number" || !(value >= least && value <= most)) throw wrong();
  return value;
}

function colours(value: unknown): string[] {
  if (!Array.isArray(value) || value.length !== 5) throw wrong();
  return value.map((one) => {
    if (typeof one !== "string" || one.length !== 7 || hex(one) !== one) throw wrong();
    return one;
  });
}

function font(value: unknown): StoredFont | null {
  if (value === null || value === undefined) return null;
  if (!isRecord(value)) throw wrong();
  const data = text(value.data, longest.font);
  if (!/^[\w+/]+={0,2}$/.test(data)) throw wrong();
  return { name: text(value.name, 70), data };
}

/** The most letters a logo of 1600 by 1600 pixels can take, and a font of 4 MB. Whatever can be saved has to open again. */
const longest = { logo: 24e6, font: 6e6, file: 48e6 } as const;

const png = (value: unknown): Extract<StoredLogo, { kind: "png" }> => {
  const data = text(value, longest.logo);
  if (!/^data:image\/png;base64,iVBORw0KGgo[\w+/]+={0,2}$/.test(data)) throw wrong();
  return { kind: "png", data };
};

const paint = (value: unknown): string | null => {
  if (value === null || value === "brand") return value;
  if (typeof value !== "string" || hex(value) !== value) throw wrong();
  return value;
};

function shape(value: unknown): Shape {
  if (!isRecord(value)) throw wrong();
  const d = text(value.d, 1e6);
  // Letters and numbers of an outline and nothing else.
  if (!/^[MLHVCSQTAZmlhvcsqtaz\d\s,.+\-eE]+$/.test(d)) throw wrong();
  const one: Shape = { d, fill: paint(value.fill) };
  if (value.rule === "evenodd") one.rule = "evenodd";
  if (value.stroke !== undefined) {
    one.stroke = paint(value.stroke) ?? undefined;
    one.line = amount(value.line, 0, 1e5);
    if (value.cap === "round" || value.cap === "square") one.cap = value.cap;
    if (value.join === "round" || value.join === "bevel") one.join = value.join;
    if (value.miter !== undefined) one.miter = amount(value.miter, 1, 1e5);
  }
  return one;
}

function logo(value: unknown): StoredLogo {
  if (!isRecord(value)) throw wrong();
  if (value.kind === "png") return { ...png(value.data), ...(value.plain === false ? { plain: false } : {}) };
  if (value.kind === "svg" && Array.isArray(value.shapes) && value.shapes.length <= 4000) {
    const main = value.main === undefined ? null : paint(value.main);
    return { kind: "svg", width: amount(value.width, 1e-3, 1e6), height: amount(value.height, 1e-3, 1e6), shapes: value.shapes.map(shape), ...(main && main !== "brand" ? { main } : {}) };
  }
  if (value.kind === "sample" && typeof value.id === "string" && sampleOf(value.id)) return { kind: "sample", id: value.id };
  throw wrong();
}

/** The two families and the weight, which has to exist in the family for headings. */
function type(display: unknown, body: unknown, weight: unknown, hasFont: boolean): Pick<Brand, "display" | "body" | "weight"> {
  const known = (value: unknown): string => {
    const id = currentName(text(value, 70));
    if (id === uploaded ? !hasFont : !faces.some((face) => face.id === id)) throw wrong();
    return id;
  };
  if (!weights.includes(weight as Weight)) throw wrong();
  const family = known(display);
  return { display: family, body: known(body), weight: Math.min(weight as Weight, faceOf(family).heaviest) as Weight };
}

/** The first version kept a logo as PNG and knew nothing of voice and clear space. */
function fromFirstVersion(file: Record<string, unknown>): Project {
  const upload = font(file.face);
  return {
    ...first,
    name: text(file.brand, limits.name),
    tagline: text(file.tagline, limits.tagline),
    notes: text(file.notes, limits.notes),
    colours: colours(file.colors),
    ...type(file.font, file.body, file.weight, upload !== null),
    logo: file.logo === null ? { kind: "sample", id: "flower" } : { ...png(file.logo), raw: true },
    // It kept the name of the file.
    font: upload && { ...upload, name: upload.name.replace(/\.(ttf|otf|woff2?)$/i, "") || upload.name },
  };
}

export function parseProject(content: string): Project {
  if (content.length > longest.file) throw wrong();
  let file: unknown;
  try {
    file = JSON.parse(content);
  } catch {
    throw wrong();
  }
  if (!isRecord(file) || file.format !== "brandos") throw wrong();
  if (file.version === 1) return fromFirstVersion(file);
  if (file.version !== 2) throw new ToolError("This project was made with a newer BrandOS. Reload the page and try again.");
  const upload = font(file.font);
  if (!Array.isArray(file.voice) || file.voice.length !== 9) throw wrong();
  return {
    name: maybe(file.name, limits.name),
    tagline: maybe(file.tagline, limits.tagline),
    notes: maybe(file.notes, limits.notes),
    voice: file.voice.map((one, index) => maybe(one, index < 3 ? limits.word : limits.sentence)),
    web: maybe(file.web, limits.web),
    address: maybe(file.address, limits.address),
    named: file.named === true,
    guessed: file.guessed === true,
    colours: colours(file.colours),
    ...type(file.display, file.body, file.weight, upload !== null),
    space: amount(file.space, spaces.least, spaces.most),
    smallest: amount(file.smallest, sizes.least, sizes.most),
    logo: logo(file.logo),
    font: upload,
  };
}

export const projectText = (project: Project): string => `${JSON.stringify({ format: "brandos", version: 2, ...project })}\n`;

/**
 * The brand that is open in the classic design, or null when it is nothing but
 * the sample. Its marker names the texts that nobody has changed there; they
 * stay open for the visitor's language.
 */
export function oldDraft(stored: string, marker: string | null): Project | null {
  const project = parseProject(stored);
  const untouched = marker?.split(",") ?? [];
  if (untouched.includes("brand")) project.name = null;
  if (untouched.includes("tagline")) project.tagline = null;
  if (untouched.includes("notes")) project.notes = null;
  const { colours, display, body, weight } = project;
  const isSample = untouched.length === 3 && project.logo.kind === "sample" && !project.font && [colours, display, body, weight].join() === "#ad3d2b,#f49a65,#f5e8ce,#313832,#aaba96,Georgia,DM Sans,700";
  return isSample ? null : project;
}

export async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  // In pieces, because a call can only take so many arguments.
  for (let at = 0; at < bytes.length; at += 32_768) binary += String.fromCharCode(...bytes.subarray(at, at + 32_768));
  return btoa(binary);
}
export const fromBase64 = (data: string, type: string): Blob => new Blob([Uint8Array.from(atob(data), (letter) => letter.charCodeAt(0))], { type });

/** What was measured about a logo is measured again when the project is opened. */
const bare = ({ out: _out, lineOut: _lineOut, apart: _apart, ...shape }: Shape): Shape => shape;
async function stored(mark: Mark): Promise<StoredLogo> {
  if (mark.kind === "sample") return { kind: "sample", id: mark.id };
  if (mark.kind === "picture") return { kind: "png", data: `data:image/png;base64,${await toBase64(mark.image)}`, ...(mark.plain ? {} : { plain: false }) };
  const { width, height, shapes, main } = mark;
  return { kind: "svg", width, height, shapes: shapes.map(bare), ...(main === undefined ? {} : { main }) };
}

/** Turns the files of a brand into text, for saving. */
export const toProject = async ({ mark, upload, ...brand }: Brand): Promise<Project> => ({ ...brand, logo: await stored(mark), font: upload && { name: upload.name, data: await toBase64(upload.file) } });
