"use client";
// Where files leave the editor. Always in the same corner: the whole kit in
// one press, single files and other apps above it.
import { FileDown } from "lucide-react";
import { useId, useRef } from "react";
import { shapesOf } from "@/brand/model";
import { useBrand } from "@/brand/state";
import { kitCount, kitFolders } from "@/bundle/list";
import type { Files } from "@/bundle/useFiles";
import { plural, rtl, t } from "@/i18n";
import { SendMenu } from "@/kit";
import { pageCount, pagesOf, type Spread } from "@/manual/manual";

/** The same words in the menu and in the list of commands. The covers are single pages. */
export const savePng = (spread: Spread): string => plural(spread.pages.length, "Save page {pages} as PNG", "Save pages {pages} as PNG", { pages: pagesOf(spread) });
export const saveSvg = (spread: Spread): string => plural(spread.pages.length, "Save page {pages} as SVG", "Save pages {pages} as SVG", { pages: pagesOf(spread) });

export function OtherFiles({ files, spread, onOpen }: { files: Files; spread: Spread; onOpen: () => void }) {
  const { brand } = useBrand();
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const place = () => {
    const from = button.current?.getBoundingClientRect();
    if (!from || !menu.current) return;
    const wide = Math.min(420, innerWidth - 16);
    const start = rtl() ? from.right - wide : from.left;
    Object.assign(menu.current.style, { width: `${wide}px`, left: `${Math.min(Math.max(8, start), innerWidth - wide - 8)}px`, bottom: `${innerHeight - from.top + 6}px`, maxHeight: `${from.top - 14}px` });
  };
  const item = (title: string, about: string, make: () => unknown) => (
    <button
      type="button"
      onClick={() => {
        menu.current?.hidePopover();
        void make();
      }}
    >
      <strong>{title}</strong>
      <span>{about}</span>
    </button>
  );
  return (
    <div className="others">
      <button ref={button} type="button" popoverTarget={id} disabled={files.progress !== null}>
        <FileDown size={18} aria-hidden="true" />
        {t("Other files")}
      </button>
      <SendMenu like={shapesOf(brand.mark) ? { name: "logo.svg", type: "image/svg+xml" } : { name: "logo.png", type: "image/png" }} make={files.logo} disabled={files.progress !== null} />
      <div ref={menu} id={id} popover="auto" className="file-menu" onBeforeToggle={(event) => (event.newState === "open" ? place() : undefined)}>
        {item(t("Download PDF"), plural(pageCount, "{count} page of 210 by 210 mm", "{count} pages of 210 by 210 mm"), files.pdf)}
        {item(savePng(spread), t("A picture with {width} by {height} pixels", { width: 1200 * spread.pages.length, height: 1200 }), () => files.spread(spread, "png"))}
        {item(saveSvg(spread), t("Shapes and outlined letters for drawing programs"), () => files.spread(spread, "svg"))}
        {item(t("Export CSS"), t("Colours and typefaces as variables"), files.css)}
        {item(t("Palette JSON"), t("The five colours as a list"), files.json)}
        {item(t("Swatches"), t("An ASE file for Illustrator, InDesign and Photoshop"), files.swatches)}
        {item(t("Save project"), t("Opens here again, on any computer"), files.project)}
        {item(t("Open project"), t("A file that was saved here before"), onOpen)}
      </div>
    </div>
  );
}

export function KitButton({ files }: { files: Files }) {
  const { brand, texts } = useBrand();
  const { progress, kit } = files;
  const count = kitCount(kitFolders(brand, texts));
  return (
    // Not switched off while it works, because that would take the keyboard's place on the page away.
    <button type="button" className="kit-button" aria-busy={progress !== null} aria-disabled={progress !== null} onClick={() => void kit()}>
      <strong>{t("Download brand kit")}</strong>
      <span>{progress ? progress.what : plural(count, "{count} file in one ZIP", "{count} files in one ZIP")}</span>
      {progress ? <progress max={progress.total} value={progress.done} aria-label={t("Progress")} /> : null}
    </button>
  );
}
