// Finds the font file behind the words of a page.
import { ToolError } from "@/brand/errors";
import { type Face, faces, uploadFamily } from "@/brand/faces";
import type { Upload } from "@/brand/model";
import { type Font, readFont } from "@/files/font";
import type { Sheet, Word } from "@/files/sheet";

const files = new Map<string, Promise<Uint8Array<ArrayBuffer>>>();
/** A font file of this site. It is kept, because the guide, the pictures and the kit ask for the same ones. */
export function fontFile(name: string): Promise<Uint8Array<ArrayBuffer>> {
  let file = files.get(name);
  if (!file) {
    file = fetch(`/type/${name}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        return new Uint8Array(await response.arrayBuffer());
      })
      .catch(() => {
        files.delete(name);
        throw new ToolError("The typeface for this file could not be loaded. Check the connection and try again.");
      });
    files.set(name, file);
  }
  return file;
}

/** The first name in a list of families. */
const firstOf = (list: string): string => (list.match(/^\s*(?:"([^"]*)"|'([^']*)'|([^,]*))/)?.slice(1).find(Boolean) ?? "").trim();
/** What the browser calls the families of this site. The build tool chooses their names. */
function namesOnPage(): Map<string, Face> {
  const probe = document.createElement("span");
  document.body.append(probe);
  const names = new Map<string, Face>();
  for (const face of faces) {
    if (!face.file) continue;
    probe.style.fontFamily = face.css;
    names.set(firstOf(getComputedStyle(probe).fontFamily), face);
  }
  probe.remove();
  return names;
}

const keyOf = ({ family, weight, axes }: Word): string => [family, weight, axes].join();

export async function fontsOf(sheets: readonly Sheet[], upload: Upload | null): Promise<(word: Word) => Font | null> {
  const names = namesOnPage();
  const own = upload && (await readFont(new Uint8Array(await upload.file.arrayBuffer()), upload.name));
  const found = new Map<string, Font | null>();
  for (const { ops } of sheets) {
    for (const word of ops) {
      if (word.kind !== "text" || found.has(keyOf(word))) continue;
      if (word.family === uploadFamily) {
        found.set(keyOf(word), own);
        continue;
      }
      const face = names.get(word.family);
      const file = word.axes === "normal" ? (face?.textFile ?? face?.file) : face?.file;
      found.set(keyOf(word), face && file ? await readFont(await fontFile(`${file}-${word.weight}.ttf`), `${face.id}-${word.weight}`) : null);
    }
  }
  return (word) => found.get(keyOf(word)) ?? null;
}
