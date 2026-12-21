"use client";

import { useEffect, useRef } from "react";
import { t } from "@/i18n";
import { useLocale } from "@/use-locale";
import { guideFonts, guideText, paint } from "../tool/paint";
import { displayedProject, sample } from "../tool/sample";
import { product } from "./product";

export function BrandExample() {
  const lang = useLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    const project = displayedProject(sample, t);
    const copy = guideText(lang);
    let live = true;
    const render = () => {
      if (live) paint(target, project, null, 0, copy);
    };
    render();
    void guideFonts(project, copy).then(render);
    return () => {
      live = false;
    };
  }, [lang]);

  // Keep the fast, server-rendered English image for the default locale.
  if (lang === "en") {
    return (
      <img
        src="/example.jpg"
        alt={product.headline}
        width="1024"
        height="620"
        fetchPriority="high"
      />
    );
  }
  return (
    <canvas
      ref={canvas}
      width={1800}
      height={1272}
      translate="no"
      role="img"
      aria-label={t(product.headline)}
    />
  );
}
