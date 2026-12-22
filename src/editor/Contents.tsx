"use client";
// The column beside the table is the contents page of the guide. Every part has
// its line with the page numbers. The open one is set as large as a title on
// the pages and holds its settings.
import type { CSSProperties, ReactNode } from "react";
import { faceOf, fitType } from "@/brand/faces";
import { useBrand } from "@/brand/state";
import { t } from "@/i18n";
import { type Section, sections } from "@/manual/manual";

export function Contents({ open, onOpen, children }: { open: Section | null; onOpen: (section: Section | null) => void; children: Record<Section, ReactNode> }) {
  const { brand } = useBrand();
  const face = faceOf(brand.display);
  return (
    // Arrow keys move sliders and choices in here. They must not turn the pages as well.
    <section className="contents" aria-label={t("Settings")} onKeyDown={(event) => event.key.startsWith("Arrow") && event.stopPropagation()}>
      {sections.map(({ id, title, pages }) => {
        const name = t(title);
        const active = open === id;
        return (
          <div key={id} className="part" data-open={active}>
            <h2 style={{ "--title": `${fitType(name, 210, 52 * face.scale, 1, face)}px` } as CSSProperties}>
              <button type="button" aria-expanded={active} aria-controls={`part-${id}`} onClick={() => onOpen(active ? null : id)}>
                <span className="part-name">{name}</span>
                <span className="part-pages">{pages}</span>
              </button>
            </h2>
            <div id={`part-${id}`} className="part-body" hidden={!active}>
              {active ? children[id] : null}
            </div>
          </div>
        );
      })}
    </section>
  );
}
