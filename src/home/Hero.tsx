"use client";
// The first screen: one flood of the brand's colour and its mark, with the
// lines of its clear space drawn across the whole page. The words stand on the
// same line as the mark.
import type { CSSProperties } from "react";
import { Headline } from "@/app/Headline";
import { fitMark, ratioOf } from "@/brand/model";
import { useBrand } from "@/brand/state";
import { MarkArt } from "@/manual/parts";

const lines = ["left", "right", "left far", "right far", "top", "bottom", "top far", "bottom far"];

export function Hero() {
  const { brand } = useBrand();
  const size = fitMark(ratioOf(brand.mark), 1, 1, 0.8);
  return (
    <section className="hero">
      <Headline>This page is using your brand.</Headline>
      <div className="hero-words">
        <p>Pick a mark, a colour and a typeface, or drop your own logo. This page and the whole guide below change with it.</p>
      </div>
      <div className="hero-mark" style={{ "--mark-wide": size.width, "--mark-high": size.height, "--mark-gap": size.height * brand.space } as CSSProperties} data-wears="">
        {lines.map((line) => (
          <i key={line} className={`rule ${line}`} />
        ))}
        <MarkArt mark={brand.mark} tone="var(--on-brand)" ground="var(--brand)" />
      </div>
    </section>
  );
}
