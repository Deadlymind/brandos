"use client";
// Shows spreads of the guide: flowing on the home page, exact everywhere else.
import { type CSSProperties, memo } from "react";
import { dressPages } from "@/brand/dress";
import type { Brand, Texts } from "@/brand/model";
import { useLocale } from "@/use-locale";
import type { Spread } from "./manual";
import type { Edit } from "./parts";
import "./manual.css";

type Props = {
  spread: Spread;
  brand: Brand;
  texts: Texts;
  edit?: Edit;
  /** Lets pages grow with their text and keeps small text readable. For reading on the web, not for files. */
  flowing?: boolean;
  /** Shows only one page of the spread. */
  only?: number;
};

export const SpreadView = memo(function SpreadView({ spread, brand, texts, edit, flowing = false, only }: Props) {
  // Texts drawn with t() change when the language does.
  useLocale();
  const pages = spread.pages.map((Page, index) => ({ Page, index })).filter(({ index }) => only === undefined || index === only);
  return (
    <div className={`spread${flowing ? " flowing" : ""}${pages.length === 1 ? " single" : ""}`} style={dressPages(brand) as CSSProperties} data-user-content="">
      {pages.map(({ Page, index }) => (
        <div key={index} className="page" data-page={spread.first + index}>
          <Page brand={brand} texts={texts} edit={edit} />
        </div>
      ))}
    </div>
  );
});
