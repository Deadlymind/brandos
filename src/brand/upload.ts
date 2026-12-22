"use client";
// Fonts that visitors bring along.
import { useEffect } from "react";
import { ToolError } from "./errors";
import { faces, lowOf, roughWidth, uploadFamily } from "./faces";
import type { Upload } from "./model";

export const fontFiles = ".ttf,.otf,.woff,.woff2";
const refusal = "Use a TTF, OTF, WOFF or WOFF2 file up to 4 MB.";

/** Every weight is asked for by one name, so the browser never thickens a font by itself. */
const faceFrom = async (file: Blob, family = uploadFamily): Promise<FontFace> => new FontFace(family, await file.arrayBuffer(), { weight: "100 900" });

/** How much room the letters take, and how much they leave free. Headings get their size and their place from it. */
function measure(face: FontFace): Pick<Upload, "wide" | "low" | "edge"> {
  const text = "Handgloves in the rain";
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return {};
  document.fonts.add(face);
  context.font = `700 100px "${face.family.replaceAll('"', "")}", sans-serif`;
  const wide = context.measureText(text).width / 100 / roughWidth(text, faces[0], 0);
  const { fontBoundingBoxAscent, fontBoundingBoxDescent, actualBoundingBoxDescent } = context.measureText("gjpqy");
  // Otherwise a page that is read from the right would measure from the other side.
  context.textAlign = "left";
  const free = (...letters: string[]) => Math.min(0.2, Math.max(-0.1, letters.reduce((sum, letter) => sum - context.measureText(letter).actualBoundingBoxLeft, 0) / letters.length / 100));
  const edge = [free("H"), free("O"), free("T", "V", "W")] as const;
  document.fonts.delete(face);
  return { wide: Math.min(2.5, Math.max(0.4, wide)), low: lowOf(fontBoundingBoxAscent / 100, fontBoundingBoxDescent / 100, actualBoundingBoxDescent / 100), edge };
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
  const { readFont } = await import("@/files/font");
  const drawn = (await readFont(new Uint8Array(await file.arrayBuffer())).catch(() => null)) === null;
  return { name: file.name.replace(/\.[^.]*$/, "").slice(0, 70), file: new Blob([file], { type: "font/sfnt" }), ...measure(face), drawn };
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
