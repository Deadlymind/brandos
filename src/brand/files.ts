// Opens and saves brands: project files, and the draft of the first version.
import { addressOfBlob } from "@/files/pictures";
import { ToolError } from "./errors";
import { markFromPicture } from "./logo";
import type { Brand, Mark } from "./model";
import { fromBase64, oldDraft, parseProject, type Project, projectText, toProject } from "./project";
import { readUpload } from "./upload";

async function markOf(logo: Project["logo"]): Promise<Mark> {
  if (logo.kind === "sample") return logo;
  if (logo.kind === "svg") return { ...logo, kind: "shapes" };
  const file = fromBase64(logo.data.slice(logo.data.indexOf(",") + 1), "image/png");
  try {
    return (await markFromPicture(addressOfBlob(file))).mark;
  } catch {
    throw new ToolError("Invalid project logo.");
  }
}

async function complete({ logo, font, ...rest }: Project): Promise<Brand> {
  const [mark, upload] = await Promise.all([markOf(logo), font ? readUpload(new File([fromBase64(font.data, "font/sfnt")], `${font.name}.ttf`)) : null]);
  return { ...rest, mark, upload: upload && font ? { ...upload, name: font.name } : null };
}

export const openProject = async (text: string): Promise<Brand> => complete(parseProject(text));

export async function openOld(stored: string, marker: string | null): Promise<Brand | null> {
  const project = oldDraft(stored, marker);
  return project && complete(project);
}

export const projectFile = async (brand: Brand): Promise<Blob> => new Blob([projectText(await toProject(brand))], { type: "application/json" });
