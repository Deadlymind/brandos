// Lays pages out where nobody sees them and reads them back, one after the
// other, so that the page in front stays usable meanwhile.
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { type PictureCache, readSheet } from "@/files/read";
import type { Sheet } from "@/files/sheet";

export type Leaf = {
  title: string;
  /** Width of the paper in its own units. */
  width: number;
  /** Width on the stage in pixels. */
  pixels: number;
  /** What to read, when that is not everything. */
  part?: string;
  node: ReactNode;
};

/** Lets the browser draw and answer clicks before the next piece of work. */
const breathe = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

export async function sheetsOf(leaves: readonly Leaf[], step: (done: number) => void = () => undefined): Promise<Sheet[]> {
  const stage = document.createElement("div");
  stage.style.cssText = "position:fixed;left:-30000px;top:0;pointer-events:none";
  stage.setAttribute("aria-hidden", "true");
  stage.setAttribute("data-user-content", "");
  stage.inert = true;
  document.body.append(stage);
  const root = createRoot(stage);
  const pictures: PictureCache = new Map();
  try {
    const sheets: Sheet[] = [];
    for (const [index, leaf] of leaves.entries()) {
      flushSync(() =>
        root.render(
          <div key={index} style={{ width: leaf.pixels }}>
            {leaf.node}
          </div>,
        ),
      );
      // Measuring once makes the browser ask for the fonts that are still missing.
      stage.getBoundingClientRect();
      await document.fonts.ready;
      const page = stage.querySelector<HTMLElement>(leaf.part ?? "div");
      if (!page) throw new Error("There is nothing to read on this page.");
      sheets.push(await readSheet(page, leaf.part === undefined ? leaf.width : (page.getBoundingClientRect().width * leaf.width) / leaf.pixels, leaf.title, pictures));
      step(index + 1);
      await breathe();
    }
    return sheets;
  } finally {
    root.unmount();
    stage.remove();
  }
}
