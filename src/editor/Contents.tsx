"use client";
// The column beside the table is the contents page of the guide. Every part has
// its line with the page numbers. The open one is set as large as a title on
// the pages and holds its settings.
import { type CSSProperties, type ReactNode, useEffect, useRef } from "react";
import { SmallPrint } from "@/app/SmallPrint";
import { hang, roughWidth } from "@/brand/faces";
import { displayFace } from "@/brand/model";
import { useBrand } from "@/brand/state";
import { t } from "@/i18n";
import { type Section, sections } from "@/manual/manual";

export function Contents({ open, onOpen, children }: { open: Section | null; onOpen: (section: Section | null) => void; children: Record<Section, ReactNode> }) {
  const { brand } = useBrand();
  const face = displayFace(brand);
  const at = sections.findIndex(({ id }) => id === open);
  const column = useRef<HTMLElement>(null);
  const last = useRef(open);
  const pressed = useRef(false);
  // The part above has closed and everything has moved up, so the open one is
  // brought back into view, all of it or from its heading on. On a small screen
  // that moves the whole page: there only a press on the heading may do it.
  useEffect(() => {
    if (last.current === open) return;
    last.current = open;
    const part = column.current?.querySelector('[data-open="true"]');
    if (part && column.current && (pressed.current || getComputedStyle(column.current).overflowY !== "visible")) {
      part.scrollIntoView({ block: "nearest" });
      part.firstElementChild?.scrollIntoView({ block: "nearest" });
    }
    pressed.current = false;
  }, [open]);
  return (
    // Arrow keys move sliders and choices in here. They must not turn the pages as well.
    <section ref={column} className="contents" aria-label={t("Settings")} style={{ "--above": Math.max(0, at), "--below": at < 0 ? 0 : sections.length - 1 - at } as CSSProperties} onKeyDown={(event) => event.key.startsWith("Arrow") && event.stopPropagation()}>
      {sections.map(({ id, title, pages }, index) => {
        const name = t(title);
        const active = index === at;
        return (
          <div key={id} className="part" data-open={active} data-place={at < 0 || active ? undefined : index < at ? "above" : "below"} style={{ "--row": index < at ? index : sections.length - 1 - index } as CSSProperties}>
            <h2 style={{ "--fit": (1 / roughWidth(name, face)).toFixed(4), "--hang": `${-hang(name, face)}em` } as CSSProperties}>
              <button type="button" aria-expanded={active} aria-controls={`part-${id}`} onClick={() => {
                  pressed.current = true;
                  onOpen(active ? null : id);
                }}
              >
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
