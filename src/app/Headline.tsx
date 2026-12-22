"use client";
// The very large headings of the site. Where a language or a typeface needs
// more room than there is, the heading gets smaller before a word is broken.
import type { CSSProperties } from "react";
import { fitType, hang, lineOf, roughWidth } from "@/brand/faces";
import { type Brand, displayFace } from "@/brand/model";
import { useBrand } from "@/brand/state";
import { t } from "@/i18n";
import { useLocale } from "@/use-locale";

/**
 * How much of its full size a heading keeps, so that it fits on three lines, and
 * the distance between these that its letters need. `room` is the width of its
 * column in hundredths of the full size.
 */
export function headSize(text: string, brand: Brand, room: number): CSSProperties {
  const face = displayFace(brand);
  return { "--head": fitType(text, room / face.scale, 100, 3, face, 385 / face.scale) / 100, "--line-of": lineOf(text, face) } as CSSProperties;
}

/** The usual room is that of a narrow phone. On wide screens half of the page is as much. */
export function Headline({ as: Tag = "h1", id, room = 580, children }: { as?: "h1" | "h2"; id?: string; room?: number; children: string }) {
  useLocale();
  const { brand } = useBrand();
  const text = t(children);
  // Pages to read give the heading their whole width, and only its longest word counts.
  const face = displayFace(brand);
  const longest = Math.max(...text.split(/\s+/).map((word) => roughWidth(word, face)));
  return (
    <Tag id={id} className="display" data-words={text} style={{ ...headSize(text, brand, room), "--longest": (longest * 1.02).toFixed(3), "--hang": `${-hang(text, face)}em` } as CSSProperties}>
      {text}
    </Tag>
  );
}
