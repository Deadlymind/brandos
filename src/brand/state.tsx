"use client";
// The one brand that every page of this site shows. It lives above the pages,
// so it survives going from one to the next, and on this device, so it is
// still there tomorrow.
import { createContext, type ReactNode, use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fromClassic, type History, toast, useClassicWork, useDraft, useHistory } from "@/kit";
import { useLocale } from "@/use-locale";
import { t } from "@/i18n";
import { ToolError } from "./errors";
import { wear } from "./dress";
import { type ClassicSave, clearAll, draftName, dropSaved, readClassic } from "./kept";
import { type Brand, first, type Texts, textsOf } from "./model";
import { useUpload } from "./upload";

export type Change = Partial<Brand> | ((brand: Brand) => Partial<Brand>);
type Store = Pick<History<Brand>, "undo" | "redo" | "canUndo" | "canRedo" | "reset"> & {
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
  /** Removes everything that is stored, also in the classic design, and starts with the sample. Gives back a way to undo that. */
  forget: () => Promise<() => Promise<void>>;
};

const Context = createContext<Store | null>(null);
export function useBrand(): Store {
  const store = use(Context);
  if (!store) throw new Error("useBrand needs the BrandProvider.");
  return store;
}

/** Under this name the kit remembers what was taken over from the classic design. */
const classicName = "brand";
/** Reads the brand of the classic design. It stays there as it is. `brand` is null when it was taken over before. */
async function openClassic(save: ClassicSave): Promise<{ text: string; brand: Brand | null } | null> {
  const { classicProject, complete } = await import("./files");
  const project = classicProject(save);
  if (!project) return null;
  const text = JSON.stringify(project);
  return { text, brand: fromClassic(classicName, [text], String).news.length ? await complete(project) : null };
}
/** What is damaged stays damaged, so that is said once. Without a connection it may work the next time. */
function tellDamage(error: unknown, { stored }: ClassicSave): void {
  if (error instanceof ToolError) {
    const { news, taken } = fromClassic(`${classicName}-damaged`, [stored], String);
    if (!news.length) return;
    taken();
  }
  toast.error(t("Your brand from the classic design could not be opened."), { description: error instanceof ToolError ? undefined : t("It is still on this device. Reload the page to try again.") });
}

export function BrandProvider({ children }: { children: ReactNode }) {
  const language = useLocale();
  const { value: brand, set, amend, undo, redo, canUndo, canRedo, reset } = useHistory<Brand>(first);
  const [looked, setLooked] = useState(false);
  const own = brand !== first;
  const draft = useDraft<Brand>(draftName, own ? brand : null, (stored) => reset({ ...first, ...stored }), 2, 350);
  const { ready: isRead, savedAt, pending, refused, forget: drop } = draft;
  const ready = isRead && (own || looked);
  useUpload(brand.upload);

  // The brand of the classic design opens by itself while nobody has one here. Otherwise a message offers it when it has changed there.
  const theirs = useRef<Brand | null>(null);
  useClassicWork(classicName, {
    ready: isRead,
    empty: !own,
    read: async () => {
      const save = readClassic();
      try {
        const found = save && (await openClassic(save));
        theirs.current = found?.brand ?? null;
        return found?.text ?? null;
      } catch (error) {
        if (save) tellDamage(error, save);
        return null;
      } finally {
        // It opens in this very moment. Right after that everything can be shown.
        setTimeout(() => setLooked(true));
      }
    },
    open: () => {
      const found = theirs.current;
      if (!found) return;
      if (own) {
        set(() => found);
        replaced(t("Opened {name}", { name: textsOf(found).name }), undo);
      } else reset(found);
    },
  });

  // A logo that was stored before all of this was measured. Its picture stays as it is.
  const { mark } = brand;
  useEffect(() => {
    if (mark.kind === "sample" || mark.look) return;
    import("./logo")
      .then(({ measured }) => measured(mark))
      .then((next) => amend((now) => (now.mark === mark ? { ...now, mark: next } : now)))
      .catch(() => undefined);
  }, [mark, amend]);

  useEffect(() => {
    if (!ready) return;
    wear(own ? brand : null, brand);
    document.documentElement.removeAttribute("data-restoring");
    if (!own && savedAt !== null) void dropSaved(savedAt).catch(() => undefined);
  }, [ready, brand, own, savedAt]);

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
    const back = await clearAll();
    reset(first);
    await drop();
    return async () => {
      await back();
      reset(brand);
    };
  }, [brand, drop, reset]);

  // The sample's texts change with the language of the page.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the language is read inside of textsOf
  const texts = useMemo(() => textsOf(brand), [brand, language]);
  const store = useMemo<Store>(() => ({ brand, texts, change, own, ready, savedAt, pending, refused, restore, forget, undo, redo, canUndo, canRedo, reset }), [brand, texts, change, own, ready, savedAt, pending, refused, restore, forget, undo, redo, canUndo, canRedo, reset]);
  return <Context value={store}>{children}</Context>;
}

/** Says that something was replaced, with a way back. The next change of the brand takes the message away. */
export function replaced(text: string, undo: () => void, description?: string): void {
  toast.success(text, { id: "replaced", description, action: { label: t("Undo"), onClick: undo } });
}
