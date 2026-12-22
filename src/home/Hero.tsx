"use client";
// The first screen: one flood of the brand's colour and its mark, with the
// lines of its clear space drawn across the whole page.
import Link from "next/link";
import type { CSSProperties } from "react";
import { fitMark, ratioOf } from "@/brand/model";
import { useBrand } from "@/brand/state";
import { MarkArt } from "@/manual/parts";

export function Hero() {
  const { brand } = useBrand();
  const size = fitMark(ratioOf(brand.mark), 1, 1, 0.8);
  const gap = size.height * brand.space;
  return (
    <section className="hero">
      <div className="hero-words">
        <h1>This page is using your brand.</h1>
        <p>Pick a mark, a colour and a typeface, or drop your own logo anywhere on this page. The header, the buttons and every page of the guide below change with it.</p>
        <Link href="/editor/" className="button hero-go">
          Open this in the editor
        </Link>
      </div>
      <div className="hero-mark" style={{ "--wide": size.width, "--high": size.height, "--gap": gap } as CSSProperties} data-wears="">
        {["left", "right"].flatMap((side) => [<i key={side} className={`rule rule-down ${side}`} />, <i key={`${side}-far`} className={`rule rule-down ${side} far`} />])}
        {["top", "bottom"].flatMap((side) => [<i key={side} className={`rule ${side}`} />, <i key={`${side}-far`} className={`rule ${side} far`} />])}
        <MarkArt mark={brand.mark} tone="var(--on-brand)" ground="var(--brand)" />
      </div>
    </section>
  );
}
