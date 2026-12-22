"use client";
// The one brand that every page of this site shows. It lives above the pages,
// so it survives going from one to the next, and on this device, so it is
// still there tomorrow.
import { createContext, type ReactNode, use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type History, toast, useDraft, useHistory } from "@/kit";
import { useLocale } from "@/use-locale";
import { t } from "@/i18n";
import { ToolError } from "./errors";
import { wear } from "./dress";
import { type Brand, first, type Texts, textsOf } from "./model";
import { useUpload } from "./upload";

export type Change = Partial<Brand> | ((brand: Brand) => Partial<Brand>);
type Store = Omit<History<Brand>, "value" | "set"> & {
  brand: Brand;
  texts: Texts;
  /** Changes with the same label in quick succession are undone together. */
  change: (change: Change, label?: string) => void;
  /** False while the page shows nothing but the sample. */
  own: boolean;
  /** True once the last session is back, or it is clear that there was none. */
  ready: boolean;
  savedAt: number | null;
  /** A change waits to be stored. */
  pending: boolean;
  /** This device does not store anything. */
  refused: boolean;
  /** Puts the sample back. Undo brings the work back. */
  restore: () => void;
  /** Removes the stored work and starts with the sample. */
  forget: () => Promise<void>;
};

const Context = createContext<Store | null>(null);
export function useBrand(): Store {
  const store = use(Context);
  if (!store) throw new Error("useBrand needs the BrandProvider.");
  return store;
}

/** Where the first version of this site kept its work: the project, and the texts in it that nobody had changed. */
const oldKeys = ["brandos.draft.v1", "brandos.draft.v1.defaults"] as const;
function readOld(): (string | null)[] {
  try {
    return oldKeys.map((key) => localStorage.getItem(key));
  } catch {
    // Storage is closed, so there is nothing to bring along.
    return [null, null];
  }
}
function dropOld(): void {
  try {
    for (const key of oldKeys) localStorage.removeItem(key);
  } catch {
    // Nothing is kept there either.
  }
}

export function BrandProvider({ children }: { children: ReactNode }) {
  const language = useLocale();
  const { value: brand, set, undo, redo, canUndo, canRedo, reset } = useHistory<Brand>(first);
  const [moved, setMoved] = useState(false);
  const own = brand !== first;
  const draft = useDraft<Brand>("brandos", own ? brand : null, (stored) => reset({ ...first, ...stored }), 2, 350);
  const { ready, savedAt, pending, refused, forget: drop } = draft;
  useUpload(brand.upload);

  // biome-ignore lint/correctness/useExhaustiveDependencies: every change of the brand counts
  useEffect(() => {
    if (announced) announced = false;
    else toast.dismiss("replaced");
  }, [brand]);

  // Work of the first version moves in. Its old place is only emptied once the new one holds it.
  const looked = useRef(false);
  useEffect(() => {
    if (!ready || looked.current) return;
    looked.current = true;
    const finish = () => setMoved(true);
    const [stored, marker] = readOld();
    if (!stored || savedAt !== null) {
      finish();
      return;
    }
    import("./files")
      .then(({ openOld }) => openOld(stored, marker))
      .then((old) => (old ? reset(old) : dropOld()))
      .catch((error: unknown) => {
        // What is damaged stays damaged. Without a connection it may work the next time.
        const damaged = error instanceof ToolError;
        if (damaged) dropOld();
        toast.error(t("Could not restore this draft."), { description: damaged ? undefined : t("It is still on this device. Reload the page to try again.") });
      })
      .finally(finish);
  }, [ready, savedAt, reset]);
  useEffect(() => {
    if (savedAt !== null) dropOld();
  }, [savedAt]);

  useEffect(() => {
    if (!moved) return;
    wear(own ? brand : null, brand);
    document.documentElement.removeAttribute("data-restoring");
    if (!own && savedAt !== null) void drop();
  }, [moved, brand, own, savedAt, drop]);

  const change = useCallback(
    (next: Change, label?: string) =>
      set((now) => {
        const patch = typeof next === "function" ? next(now) : next;
        // A name that somebody has written is no guess any more.
        return { ...now, ...("name" in patch ? { guessed: false } : {}), ...patch };
      }, label),
    [set],
  );
  const restore = useCallback(() => set(first), [set]);
  const forget = useCallback(async () => {
    reset(first);
    dropOld();
    await drop();
  }, [drop, reset]);

  // The sample's texts change with the language of the page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the language is read inside of textsOf
  const texts = useMemo(() => textsOf(brand), [brand, language]);
  const store = useMemo<Store>(() => ({ brand, texts, change, own, ready: moved, savedAt, pending, refused, restore, forget, undo, redo, canUndo, canRedo, reset }), [brand, texts, change, own, moved, savedAt, pending, refused, restore, forget, undo, redo, canUndo, canRedo, reset]);
  return <Context value={store}>{children}</Context>;
}

/** True from such a message until the change that it speaks of has arrived. The change after that takes the message away: its Undo would mean something else. */
let announced = false;
/** Says that something was replaced, with a way back. */
export function replaced(text: string, undo: () => void, description?: string): void {
  announced = true;
  toast.success(text, { id: "replaced", description, action: { label: t("Undo"), onClick: undo } });
}
