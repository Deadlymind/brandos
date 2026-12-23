"use client";
// The home page is a standards manual, and the brand in it is the visitor's.
import { Upload } from "lucide-react";
import Link from "next/link";
import { useCallback, useRef } from "react";
import { Headline } from "@/app/Headline";
import { logoFiles } from "@/brand/logo";
import { replaced, useBrand } from "@/brand/state";
import { useTake } from "@/brand/take";
import { t } from "@/i18n";
import { useCommands, useIntake } from "@/kit";
import { pageCount, spreadOf } from "@/manual/manual";
import { SpreadView } from "@/manual/Spread";
import { useLocale } from "@/use-locale";
import { Hero } from "./Hero";
import { KitWall } from "./KitWall";
import { Picker } from "./Picker";
import "./home.css";

const shown = ["space", "never", "colour", "pairs", "type", "voice", "screen", "street"].map(spreadOf);
const shownPages = shown.reduce((sum, spread) => sum + spread.pages.length, 0);
const goTo = (top: number) => scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });

export function Home() {
  useLocale();
  const { brand, texts, own, restore, undo, redo, canUndo, canRedo } = useBrand();
  const { take, busy } = useTake();
  const book = useRef<HTMLDivElement>(null);
  const intake = useIntake({ accept: logoFiles, dropText: t("Drop your logo to put it on every page"), onFiles: (files) => void take(files).then(() => goTo(0)) });

  /** Goes to the spread before or after the one on screen. */
  const turn = useCallback((step: 1 | -1) => {
    const band = document.querySelector("header")?.offsetHeight ?? 0;
    const tops = [0, ...[...(book.current?.children ?? [])].map((spread) => spread.getBoundingClientRect().top + scrollY - band)];
    const now = scrollY;
    const next = step > 0 ? tops.find((top) => top > now + 8) : tops.findLast((top) => top < now - 8);
    if (next !== undefined) goTo(next);
  }, []);
  const across = (step: 1 | -1) => () => turn(document.dir === "rtl" ? (-step as 1 | -1) : step);
  const reset = () => {
    restore();
    replaced(t("The sample is back"), undo);
  };
  useCommands([
    { id: "undo", title: t("Undo"), group: t("Guide"), keys: "mod+z", run: undo, when: canUndo },
    { id: "redo", title: t("Redo"), group: t("Guide"), keys: ["mod+shift+z", "mod+y"], run: redo, when: canRedo },
    { id: "restore", title: t("Restore sample"), group: t("Guide"), when: own, run: reset },
    { id: "next-spread", title: t("Next spread"), group: t("Guide"), keys: "right", run: across(1) },
    { id: "previous-spread", title: t("Previous spread"), group: t("Guide"), keys: "left", run: across(-1) },
    { id: "open-logo", title: t("Use my logo"), group: t("Guide"), keys: "mod+o", run: intake.pick },
  ]);

  return (
    <div className="home">
      <Hero />
      <Picker onLogo={intake.pick} busy={busy} onReset={reset} />
      <section className="book" aria-label={t("Pages of the guide")}>
        <p className="book-note">
          <span>{t("Below are {some} of the {all} pages of the guide.", { some: shownPages, all: pageCount })}</span> <span className="for-keys">{t("The left and right arrow keys turn them.")}</span>
        </p>
        <div ref={book}>
          {shown.map((spread) => (
            <SpreadView key={spread.id} spread={spread} brand={brand} texts={texts} flowing />
          ))}
        </div>
      </section>
      <KitWall />
      <section className="yours" aria-labelledby="yours-title">
        <div>
          <Headline as="h2" id="yours-title" room={480}>
            Now with your logo.
          </Headline>
          <p>An SVG stays sharp in every size. PNG, JPG, WebP, AVIF, GIF and BMP work too, and a white background is removed. The file stays on this device.</p>
          <div className="yours-buttons">
            <button type="button" className="button" onClick={intake.pick} disabled={busy}>
              <Upload size={18} aria-hidden="true" />
              {busy ? t("Reading your logo") : t("Use my logo")}
            </button>
            <Link href="/editor/" className="button quiet">
              {t("Open editor")}
            </Link>
          </div>
        </div>
      </section>
      {intake.field}
    </div>
  );
}
