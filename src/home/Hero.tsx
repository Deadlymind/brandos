"use client";
// The first screen: one flood of the brand's colour and its mark, with the
// lines of its clear space drawn across the whole page. The words stand on the
// same line as the mark.
import Link from "next/link";
import type { CSSProperties } from "react";
import { fitMark, ratioOf } from "@/brand/model";
import { useBrand } from "@/brand/state";
import { MarkArt } from "@/manual/parts";

const lines = ["left", "right", "left far", "right far", "top", "bottom", "top far", "bottom far"];

export function Hero() {
  const { brand } = useBrand();
  const size = fitMark(ratioOf(brand.mark), 1, 1, 0.8);
  return (
    <section className="hero">
      <h1>This page is using your brand.</h1>
      <div className="hero-words">
        <p>Pick a mark, a colour and a typeface, or drop your own logo anywhere on this page. The header, the buttons and every page of the guide below change with it.</p>
        <Link href="/editor/" className="button hero-go">
          Open editor
        </Link>
      </div>
      <div className="hero-mark" style={{ "--wide": size.width, "--high": size.height, "--gap": size.height * brand.space } as CSSProperties} data-wears="">
        {lines.map((line) => (
          <i key={line} className={`rule ${line}`} />
        ))}
        <MarkArt mark={brand.mark} tone="var(--on-brand)" ground="var(--brand)" />
      </div>
    </section>
  );
}
