"use client";
// Everything that can be saved, for the buttons, the menu and the keyboard.
// The code that makes the files arrives with the first click on one of them.
import { useCallback, useRef, useState } from "react";
import { describe, ToolError } from "@/brand/errors";
import { logoSvg } from "@/brand/drawn";
import { useBrand } from "@/brand/state";
import { t } from "@/i18n";
import { appOf, save, toast } from "@/kit";
import { deliver } from "@/kit/save";
import type { Spread } from "@/manual/manual";
import { baseOf } from "./list";
import type { Step } from "./make";
import { paletteJson, swatchesOf, tokensCss } from "./tokens";

export type Progress = { done: number; total: number; what: string };
type Made = { blob: Blob; name: string; next?: string[] };
const textFile = (text: string, type: string): Blob => new Blob([text], { type });

export function useFiles() {
  const { brand, texts } = useBrand();
  const [progress, setProgress] = useState<Progress | null>(null);
  const busy = useRef(false);
  const base = baseOf(texts);
  const [main] = brand.colours;

  /** `long` jobs show how far they are. The others are done before anybody could read it. */
  const run = useCallback(async (job: (step: Step) => Promise<Made>, long = false) => {
    if (busy.current) return;
    busy.current = true;
    if (long) setProgress({ done: 0, total: 1, what: t("Getting ready") });
    try {
      const { blob, name, next } = await job((done, total, what) => setProgress({ done, total, what }));
      save(blob, name, { next });
    } catch (error) {
      // Kept for whoever has the developer tools open. The message on the page stays plain.
      if (!(error instanceof ToolError)) console.warn(error);
      toast.error(describe(error, t("This file could not be made.")), { id: "saved", action: { label: t("Try again"), onClick: () => void run(job, long) } });
    } finally {
      busy.current = false;
      setProgress(null);
    }
  }, []);

  const make = () => import("./make");
  return {
    progress,
    kit: () => run(async (step) => ({ blob: await (await make()).makeKit(brand, texts, step), name: `${base}-brand-kit.zip`, next: [] }), true),
    pdf: () => run(async (step) => ({ blob: await (await make()).makePdf(brand, texts, step), name: `${base}-guide.pdf` }), true),
    spread: (spread: Spread, format: "png" | "svg") =>
      run(async () => ({ blob: await (await make()).makeSpread(brand, texts, spread, format), name: `${base}-${spread.pages.length > 1 ? `pages-${spread.first}-${spread.first + 1}` : `page-${spread.first}`}.${format}` }), true),
    css: () => run(async () => ({ blob: textFile(tokensCss(brand), "text/css"), name: `${base}-tokens.css` })),
    json: () => run(async () => ({ blob: textFile(paletteJson(brand, texts, t), "application/json"), name: `${base}-palette.json` })),
    swatches: () => run(async () => ({ blob: new Blob([(await import("@/files/ase")).ase(texts.name || t("Your brand"), swatchesOf(brand, t))]), name: `${base}.ase` })),
    project: () => run(async () => ({ blob: await (await import("@/brand/files")).projectFile(brand), name: `${base}.brandos.json`, next: [] })),
    /** The logo as other apps like it best: outlines when there are any. */
    logo: async (): Promise<File[]> => {
      const svg = logoSvg(brand.mark, "own", main);
      if (svg) return [new File([svg], `${base}-logo.svg`, { type: "image/svg+xml" })];
      const { logoCanvas } = await import("@/brand/drawn");
      const { toPng } = await import("@/files/pictures");
      return [new File([await toPng(await logoCanvas(brand.mark, "own", main, 1024))], `${base}-logo.png`, { type: "image/png" })];
    },
    /** Five flat fields of colour, which PaletteLab picks up again. */
    colours: async () => {
      const app = appOf("palettelab");
      if (!app) return;
      const picture = async () => {
        const { canvasOf, toPng } = await import("@/files/pictures");
        const context = canvasOf(1000, 400);
        brand.colours.forEach((colour, at) => {
          context.fillStyle = colour;
          context.fillRect(at * 200, 0, 200, 400);
        });
        return [new File([await toPng(context.canvas)], `${base}-palette.png`, { type: "image/png" })];
      };
      await deliver(app, picture());
    },
  };
}
export type Files = ReturnType<typeof useFiles>;
