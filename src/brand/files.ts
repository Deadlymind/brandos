// Opens and saves brands: project files, and the brand that is open in the classic design.
import { addressOfBlob } from "@/files/pictures";
import { apart } from "./colour";
import { ToolError } from "./errors";
import type { ClassicSave } from "./kept";
import { markFromPicture, measured, storedPicture } from "./logo";
import { type Brand, type Mark, spells } from "./model";
import { fromBase64, oldDraft, parseProject, type Project, projectText, toProject } from "./project";
import { readUpload } from "./upload";

async function markOf(logo: Project["logo"]): Promise<Mark> {
  if (logo.kind === "sample") return logo;
  if (logo.kind === "svg") return measured({ ...logo, kind: "shapes" });
  const file = fromBase64(logo.data.slice(logo.data.indexOf(",") + 1), "image/png");
  try {
    const mark = logo.raw ? (await markFromPicture(addressOfBlob(file))).mark : await storedPicture(file);
    return logo.plain === false ? inItsColour(mark) : mark;
  } catch {
    throw new ToolError("Invalid project logo.");
  }
}

/** A logo in one colour that does not follow the primary colour. */
const inItsColour = (mark: Mark): Mark => (mark.kind === "picture" ? { ...mark, plain: false } : mark);
/** The classic design leaves the colour of a logo alone, whatever the primary colour is. So a logo that has another one keeps it. */
const asItWas = (mark: Mark, primary: string): Mark => (mark.kind === "picture" && mark.look && apart(mark.look.most, primary) > 12 ? inItsColour(mark) : mark);

export async function complete({ logo, font, ...rest }: Project): Promise<Brand> {
  const [mark, upload] = await Promise.all([markOf(logo), font ? readUpload(new File([fromBase64(font.data, "font/sfnt")], `${font.name}.ttf`)) : null]);
  const old = logo.kind === "png" && logo.raw === true;
  return { ...rest, ...(old ? { mark: asItWas(mark, rest.colours[0]), named: spells(mark) } : { mark }), upload: upload && font ? { ...upload, name: font.name } : null };
}

export const openProject = async (text: string): Promise<Brand> => complete(parseProject(text));

/** Null when nobody has changed anything in the classic design. */
export const classicProject = ({ stored, marker }: ClassicSave): Project | null => oldDraft(stored, marker);

export const projectFile = async (brand: Brand): Promise<Blob> => new Blob([projectText(await toProject(brand))], { type: "application/json" });
