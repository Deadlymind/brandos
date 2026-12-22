"use client";
// The contact strip: every spread of the guide, small, on black. The chosen
// one is framed by hand, as with a grease pencil on a sheet of negatives.
import { memo, useDeferredValue, useEffect, useRef } from "react";
import type { Brand, Texts } from "@/brand/model";
import { t } from "@/i18n";
import { type Spread, spreads } from "@/manual/manual";
import { SpreadView } from "@/manual/Spread";
import { useLocale } from "@/use-locale";

/** "Pages 4 and 5", or "Page 1" for a cover. */
export const pagesOf = (spread: Spread): string => (spread.pages.length === 1 ? t("Page {number}", { number: spread.first }) : t("Pages {first} and {second}", { first: spread.first, second: spread.first + 1 }));

const Thumbnail = memo(function Thumbnail({ spread, brand, texts }: { spread: Spread; brand: Brand; texts: Texts }) {
  return (
    <span className="thumb" inert aria-hidden="true" data-wide={spread.pages.length}>
      <span className="thumb-sheet">
        <SpreadView spread={spread} brand={brand} texts={texts} />
      </span>
    </span>
  );
});

export function Strip({ brand, texts, chosen, onChoose }: { brand: Brand; texts: Texts; chosen: Spread; onChoose: (spread: Spread) => void }) {
  useLocale();
  // The small pages may lag behind the large one while somebody is typing.
  const late = useDeferredValue(brand);
  const lateTexts = useDeferredValue(texts);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const frame = list.current?.querySelector<HTMLElement>("[aria-current]");
    const room = list.current;
    if (!frame || !room) return;
    // Only the strip moves, never the page around it.
    const box = frame.getBoundingClientRect();
    const view = room.getBoundingClientRect();
    if (box.left < view.left + 24 || box.right > view.right - 24) room.scrollBy({ left: box.left + box.width / 2 - view.left - view.width / 2, behavior: "smooth" });
  }, [chosen]);
  return (
    <nav className="strip" aria-label={t("Pages of the guide")}>
      <ol ref={list}>
        {spreads.map((spread) => (
          <li key={spread.id}>
            <button type="button" aria-current={spread === chosen ? "true" : undefined} aria-label={`${t(spread.title)}, ${pagesOf(spread)}`} onClick={() => onChoose(spread)}>
              <Thumbnail spread={spread} brand={late} texts={lateTexts} />
              {spread === chosen ? (
                <svg className="pencil" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M6 7C52 2 141 6 195 3C199 31 193 66 197 96C140 92 63 99 3 95C6 64 1 36 5 2M2 10C18 6 31 7 44 5" vectorEffect="non-scaling-stroke" />
                </svg>
              ) : null}
              <span className="thumb-number" aria-hidden="true">
                {spread.pages.length === 1 ? spread.first : `${spread.first} ${spread.first + 1}`}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
