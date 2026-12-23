"use client";
// Puts a logo, a font or a project into the brand, whichever way the files came.
import { useCallback, useRef, useState } from "react";
import { plural, t } from "@/i18n";
import { toast } from "@/kit";
import { describe } from "./errors";
import { uploaded } from "./faces";
import { logoFiles, readLogo } from "./logo";
import { type Brand, ratioOf, withSample } from "./model";
import { replaced, useBrand } from "./state";
import { fontFiles, readUpload } from "./upload";

export const everyFile = `${logoFiles},${fontFiles},.json`;
const kinds = ["project", "font", "logo"] as const;
const ends = (file: File, list: string) => list.split(",").some((ending) => file.name.toLowerCase().endsWith(ending));
const kindOf = (file: File): (typeof kinds)[number] => (ends(file, ".json") ? "project" : ends(file, fontFiles) ? "font" : "logo");

export function useTake(): { take: (files: File[]) => Promise<void>; busy: boolean } {
  const { change, undo } = useBrand();
  const [jobs, setJobs] = useState(0);
  const latest = useRef({ project: 0, font: 0, logo: 0 });

  const takeOne = useCallback(
    async (file: File) => {
      const kind = kindOf(file);
      // A project brings its own logo and font. Those that are still being read are not part of it.
      for (const one of kind === "project" ? kinds : [kind]) latest.current[one] += 1;
      const turn = latest.current[kind];
      // A large file can take longer than a small one that was chosen after it. The last choice counts.
      const late = () => turn !== latest.current[kind];
      setJobs((count) => count + 1);
      try {
        if (kind === "project") {
          const { openProject } = await import("./files");
          const project = await openProject(await file.text());
          if (late()) return;
          change(project);
          replaced(t("Opened {name}", { name: file.name }), undo);
        } else if (kind === "font") {
          const upload = await readUpload(file);
          if (late()) return;
          change({ upload, display: uploaded });
          replaced(t("Headlines are now set in {name}", { name: upload.name }), undo);
        } else {
          const { mark, colours, name, note } = await readLogo(file);
          if (late()) return;
          // Long logos nearly always spell the name.
          change((now) => ({ mark, colours: colours ?? now.colours, named: ratioOf(mark) > 2.6, ...(now.name === null || now.guessed ? { name: name || null, guessed: true } : {}) }));
          replaced(t("Your logo is in place"), undo, note ?? undefined);
        }
      } catch (error) {
        if (!late()) toast.error(describe(error));
      } finally {
        setJobs((count) => count - 1);
      }
    },
    [change, undo],
  );
  /** A logo and its font may come together. A project holds both, so it comes alone. Of several files of one kind the first counts. */
  const take = useCallback(
    async (files: File[]) => {
      const project = files.find((file) => kindOf(file) === "project");
      const chosen = project ? [project] : kinds.flatMap((kind) => files.find((file) => kindOf(file) === kind) ?? []);
      await Promise.all(chosen.map(takeOne));
      const left = files.length - chosen.length;
      if (left) toast(plural(left, "{count} file was left out. A guide takes one logo and one font, or one project.", "{count} files were left out. A guide takes one logo and one font, or one project."), { id: "left-out" });
    },
    [takeOne],
  );
  return { take, busy: jobs > 0 };
}

/** Puts a sample mark in place. The visitor's own logo stays within reach, also when several samples are tried after it. */
export function useSample(): (id: string) => void {
  const { brand, change } = useBrand();
  const before = useRef<Brand | null>(null);
  return (id) => {
    if (brand.mark.kind !== "sample") before.current = brand;
    change((now) => withSample(now, id), "sample");
    const own = before.current;
    if (!own) return;
    // Only the logo comes back, and the name that was read from its file unless somebody has written one since.
    replaced(t("A sample has taken the place of your logo"), () => change((now) => ({ mark: own.mark, named: own.named, ...(own.guessed && now.name === null ? { name: own.name, guessed: true } : {}) })));
  };
}
