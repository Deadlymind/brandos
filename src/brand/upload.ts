"use client";
// Fonts that visitors bring along.
import { useEffect } from "react";
import { ToolError } from "./errors";
import { faces, roughWidth, uploadFamily } from "./faces";
import type { Upload } from "./model";

export const fontFiles = ".ttf,.otf,.woff,.woff2";
const refusal = "Use a TTF, OTF, WOFF or WOFF2 file up to 4 MB.";

/** Every weight is asked for by one name, so the browser never thickens a font by itself. */
const faceFrom = async (file: Blob, family = uploadFamily): Promise<FontFace> => new FontFace(family, await file.arrayBuffer(), { weight: "100 900" });

/** How much room the letters take, compared with those of the first family. Sizes of headings depend on it. */
function widthOf(face: FontFace): number {
  const text = "Handgloves in the rain";
  document.fonts.add(face);
  const context = document.createElement("canvas").getContext("2d");
  if (context) context.font = `700 100px "${face.family.replaceAll('"', "")}", sans-serif`;
  const width = context ? context.measureText(text).width / 100 : 0;
  document.fonts.delete(face);
  return Math.min(2.5, Math.max(0.4, width / roughWidth(text, faces[0], 0)));
}

/** Makes sure that the browser can use the font before anything is replaced by it. */
export async function readUpload(file: File): Promise<Upload> {
  const start = String.fromCharCode(...new Uint8Array(await file.slice(0, 4).arrayBuffer()));
  if (file.size > 4e6 || !["\x00\x01\x00\x00", "OTTO", "wOFF", "wOF2", "true"].includes(start)) throw new ToolError(refusal);
  let face: FontFace;
  try {
    face = await (await faceFrom(file, "Brand measure")).load();
  } catch {
    throw new ToolError("This font is damaged. Try the original file or another format.");
  }
  return { name: file.name.replace(/\.[^.]*$/, "").slice(0, 70), file: new Blob([file], { type: "font/sfnt" }), wide: widthOf(face) };
}

/** Keeps the uploaded font of the brand known to the page. */
export function useUpload(upload: Upload | null): void {
  useEffect(() => {
    if (!upload) return;
    let face: FontFace | undefined;
    let active = true;
    faceFrom(upload.file)
      .then((next) => next.load())
      .then((next) => {
        if (!active) return;
        face = next;
        document.fonts.add(next);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      if (face) document.fonts.delete(face);
    };
  }, [upload]);
}
