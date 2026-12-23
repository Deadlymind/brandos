// What this browser keeps of somebody's work: the brand that is open here,
// what a second tab has put aside, and the brand of the classic design.
import { asideOf, earlyOf, readKey, writeKeys } from "@/kit";
import type { Kept } from "@/kit/keep";
import { type Brand, textsOf } from "./model";

/** The name of the draft, see useDraft in state.tsx. */
export const draftName = "brandos";

/** Where the classic design keeps its project, and the names of the texts in it that nobody has changed. They belong to that design. */
const classicKeys = ["brandos.draft.v1", "brandos.draft.v1.defaults"] as const;
export type ClassicSave = { stored: string; marker: string | null };

export function readClassic(): ClassicSave | null {
  try {
    const [stored, marker] = classicKeys.map((key) => localStorage.getItem(key));
    return stored ? { stored, marker } : null;
  } catch {
    // Storage is closed, so there is nothing in it.
    return null;
  }
}
/** Only for the button that clears everything, and for its way back. */
function writeClassic(save: ClassicSave | null): void {
  try {
    [save?.stored, save?.marker].forEach((text, at) => {
      if (text) localStorage.setItem(classicKeys[at], text);
      else localStorage.removeItem(classicKeys[at]);
    });
  } catch {
    // Nothing is kept there either.
  }
}

const places = [draftName, asideOf(draftName), earlyOf(draftName)];
const readAll = (): Promise<(Kept<Brand> | undefined)[]> => Promise.all(places.map((place) => readKey<Kept<Brand>>(place)));

export type Saved = { name: string; at: number };
/** Every version that is stored, the newest one first. */
export async function savedHere(): Promise<Saved[]> {
  const all = await readAll();
  return all.flatMap((one) => (one ? { name: textsOf(one.value).name, at: one.at } : [])).sort((one, other) => other.at - one.at);
}

/** Leaves nothing of it in this browser, not even in the classic design. Gives back a way to undo that. */
export async function clearAll(): Promise<() => Promise<void>> {
  const [classic, stored] = [readClassic(), await readAll()];
  await writeKeys(places.map((place) => [place, undefined]));
  writeClassic(null);
  return async () => {
    if (classic) writeClassic(classic);
    await writeKeys(places.map((place, at) => [place, stored[at]]));
  };
}

/** Takes a brand out of the storage, but only the version of this moment. Another tab may have saved its own work there since. */
export async function dropSaved(savedAt: number): Promise<void> {
  if ((await readKey<Kept<Brand>>(draftName))?.at === savedAt) await writeKeys([[draftName, undefined]]);
}
