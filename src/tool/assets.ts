import { imageFile } from "./ui";
import { palette } from "./colour";
import type { Project } from "./model";
import type { Editable } from "./sample";
import { ToolError } from "./errors";

export type Session = Editable & {
  image?: HTMLCanvasElement;
  fontFace?: FontFace;
};
export const sampleColors = (img: HTMLCanvasElement) =>
  palette(img.getContext("2d")!.getImageData(0, 0, img.width, img.height).data);
export function dataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new ToolError("Unable to open this file."));
    reader.readAsDataURL(file);
  });
}
export async function loadFace(face: NonNullable<Project["face"]>) {
  const bytes = Uint8Array.from(atob(face.data), (c) => c.charCodeAt(0));
  if (
    bytes.length > 4e6 ||
    !["\x00\x01\x00\x00", "OTTO", "wOFF", "wOF2", "true"].includes(
      String.fromCharCode(...bytes.slice(0, 4)),
    )
  )
    throw new ToolError("Use a TTF, OTF, WOFF or WOFF2 file up to 4 MB.");
  return new FontFace(
    "BrandOS-" + crypto.getRandomValues(new Uint32Array(1))[0],
    bytes,
  ).load();
}
export async function restore(project: Project): Promise<Session> {
  const result: Session = { project };
  if (project.logo) {
    const bytes = Uint8Array.from(atob(project.logo.split(",")[1]), (c) =>
      c.charCodeAt(0),
    );
    const header = new DataView(bytes.buffer);
    if (header.getUint32(16) > 1200 || header.getUint32(20) > 1200)
      throw new ToolError("Invalid project logo.");
    result.image = await imageFile(
      new File([bytes], "logo.png", { type: "image/png" }),
      1200,
    );
    sampleColors(result.image);
  }
  if (project.face) result.fontFace = await loadFace(project.face);
  return result;
}
