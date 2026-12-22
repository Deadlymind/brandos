"use client";
// The column beside the table is the contents page of the guide. Every part has
// its line with the page numbers. The open one is set as large as a title on
// the pages and holds its settings.
import type { CSSProperties, ReactNode } from "react";
import { SmallPrint } from "@/app/SmallPrint";
import { roughWidth } from "@/brand/faces";
import { displayFace } from "@/brand/model";
import { useBrand } from "@/brand/state";
import { t } from "@/i18n";
import { type Section, sections } from "@/manual/manual";

export function Contents({ open, onOpen, children }: { open: Section | null; onOpen: (section: Section | null) => void; children: Record<Section, ReactNode> }) {
  const { brand } = useBrand();
  const face = displayFace(brand);
  const at = sections.findIndex(({ id }) => id === open);
  return (
    // Arrow keys move sliders and choices in here. They must not turn the pages as well.
    <section className="contents" aria-label={t("Settings")} style={{ "--above": Math.max(0, at), "--below": at < 0 ? 0 : sections.length - 1 - at } as CSSProperties} onKeyDown={(event) => event.key.startsWith("Arrow") && event.stopPropagation()}>
      {sections.map(({ id, title, pages }, index) => {
        const name = t(title);
        const active = index === at;
        return (
          <div key={id} className="part" data-open={active} data-place={at < 0 || active ? undefined : index < at ? "above" : "below"} style={{ "--row": index < at ? index : sections.length - 1 - index } as CSSProperties}>
            <h2 style={{ "--fit": (1 / roughWidth(name, face)).toFixed(4) } as CSSProperties}>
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
      <SmallPrint />
    </section>
  );
}
