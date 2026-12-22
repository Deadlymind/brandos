"use client";
// Puts a logo file, a font or a project into the brand, whichever way it came.
import { useCallback, useState } from "react";
import { t } from "@/i18n";
import { toast } from "@/kit";
import { describe } from "./errors";
import { uploaded } from "./faces";
import { logoFiles, readLogo } from "./logo";
import { ratioOf } from "./model";
import { replaced, useBrand } from "./state";
import { fontFiles, readUpload } from "./upload";

export const everyFile = `${logoFiles},${fontFiles},.json`;
const ends = (file: File, list: string) => list.split(",").some((ending) => file.name.toLowerCase().endsWith(ending));

export function useTake(): { take: (files: File[]) => Promise<void>; busy: boolean } {
  const { change, undo } = useBrand();
  const [busy, setBusy] = useState(false);

  const take = useCallback(
    async ([file]: File[]) => {
      if (!file) return;
      setBusy(true);
      try {
        if (ends(file, ".json")) {
          const { openProject } = await import("./files");
          const project = await openProject(await file.text());
          change(project);
          replaced(t("Opened {name}", { name: file.name }), undo);
        } else if (ends(file, fontFiles)) {
          const upload = await readUpload(file);
          change({ upload, display: uploaded });
          replaced(t("Headlines are now set in {name}", { name: upload.name }), undo);
        } else {
          const { mark, colours, name, note } = await readLogo(file);
          // Long logos nearly always spell the name.
          change((now) => ({ mark, colours, named: ratioOf(mark) > 2.6, ...(now.name === null || now.guessed ? { name: name || null, guessed: true } : {}) }));
          replaced(t("Your logo is in place"), undo, note ?? undefined);
        }
      } catch (error) {
        toast.error(describe(error));
      } finally {
        setBusy(false);
      }
    },
    [change, undo],
  );
  return { take, busy };
}
