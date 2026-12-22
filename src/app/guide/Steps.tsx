"use client";
// The explanation, with pages of the visitor's own guide beside it.
import Link from "next/link";
import type { ReactNode } from "react";
import { ArtView, artOf } from "@/bundle/art";
import { useBrand } from "@/brand/state";
import { t } from "@/i18n";
import { pageCount, spreadOf } from "@/manual/manual";
import { SpreadView } from "@/manual/Spread";
import { useLocale } from "@/use-locale";

export function Steps() {
  useLocale();
  const { brand, texts } = useBrand();
  const plate = (id: string) => (
    <div className="step-plate" aria-hidden="true" inert>
      <SpreadView spread={spreadOf(id)} brand={brand} texts={texts} />
    </div>
  );
  const steps: { title: string; text: string; picture: ReactNode }[] = [
    { title: t("Open the logo"), text: t("Drop the file anywhere in the editor, paste it or choose it. An SVG is kept as outlines. PNG, JPG, WebP, AVIF, GIF and BMP files lose their white background and their empty margins."), picture: plate("space") },
    { title: t("Check the colours"), text: t("Five colours are read from the visible pixels. When a logo has fewer, matching tones fill the empty places. The table shows which pairs can carry text."), picture: plate("pairs") },
    { title: t("Choose the typefaces"), text: t("Eight families belong to BrandOS and travel with the kit. A font from your device works too, or your own as TTF, OTF, WOFF or WOFF2."), picture: plate("type") },
    { title: t("Write how the brand sounds"), text: t("Three adjectives, three sentences you would write and three you would not. On a large screen you can click any text on a page and change it there."), picture: plate("voice") },
    {
      title: t("Take it with you"),
      text: t("The PDF has {count} square pages with real text and sharp shapes. The kit adds logos, pictures for social networks, favicons, colour files and fonts. A project file opens everything again on another computer.", { count: pageCount }),
      picture: (
        <div className="step-plate step-art" aria-hidden="true" inert>
          <ArtView art={artOf("x-header")} brand={brand} texts={texts} />
          <ArtView art={artOf("avatar")} brand={brand} texts={texts} />
        </div>
      ),
    },
  ];
  return (
    <>
      <div className="rows steps">
        {steps.map(({ title, text, picture }) => (
          <section key={title}>
            <div className="step-words">
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
            {picture}
          </section>
        ))}
      </div>
      <div className="text-buttons">
        <Link href="/editor/" className="button">
          Open editor
        </Link>
        <Link href="/faq/" className="button quiet">
          FAQ
        </Link>
      </div>
    </>
  );
}
