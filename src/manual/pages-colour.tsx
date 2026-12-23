"use client";
// The palette in the proportions it is meant for, and which colours may stand on which.
import type { CSSProperties } from "react";
import { cmyk, hsl, inkOn, rgb } from "@/brand/colour";
import { roles, shares } from "@/brand/model";
import { plural, t } from "@/i18n";
import { bestPairs, pairsOf, readableRatio } from "./measures";
import { type PageProps, Sheet, Title } from "./parts";

function Values({ hex }: { hex: string }) {
  const rows = [
    ["HEX", hex.toUpperCase()],
    ["RGB", rgb(hex).join(" ")],
    ["HSL", hsl(hex).join(" ")],
    ["CMYK", cmyk(hex).join(" ")],
  ];
  return (
    <dl className="values" translate="no">
      {rows.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>
            <bdi dir="ltr">{value}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ColourPlate({ brand }: PageProps) {
  return (
    <Sheet ground="main" className="pad split">
      <Title brand={brand}>{t("Colour")}</Title>
      <div className="colour-foot">
        <p>
          <strong>{t(roles[0])}</strong>
          <br />
          {t("{part} % of a layout", { part: shares[0] })}
        </p>
        <Values hex={brand.colours[0]} />
        <p>{t("The CMYK values are worked out without a print profile. Agree on the exact inks with your printer.")}</p>
      </div>
    </Sheet>
  );
}

/** The other four, largest first, each as high as its share of a layout. */
export function ColourBands({ brand }: PageProps) {
  const order = [1, 2, 3, 4].sort((a, b) => shares[b] - shares[a]);
  return (
    <Sheet ground="white" className="bands">
      {order.map((at) => (
        <div key={at} style={{ flexGrow: shares[at], background: `var(--c${at})`, color: `var(--o${at})` }}>
          <p>
            <strong>{t(roles[at])}</strong> {shares[at]} %
          </p>
          <Values hex={brand.colours[at]} />
        </div>
      ))}
    </Sheet>
  );
}

export function PairMatrix({ brand }: PageProps) {
  const { all, rows } = pairsOf(brand.colours);
  const name = (colour: string) => {
    const at = brand.colours.indexOf(colour);
    return at >= 0 ? t(roles[at]) : colour === "#ffffff" ? t("White") : t("Black");
  };
  return (
    <Sheet ground="white" className="matrix">
      <table style={{ "--inks": all.length } as CSSProperties}>
        <thead>
          <tr>
            <td />
            {all.map((ink) => (
              <th key={ink} scope="col" aria-label={`${name(ink)} ${ink.toUpperCase()}`} style={{ background: ink, color: inkOn(ink) }}>
                <bdi dir="ltr" translate="no">
                  {ink.toUpperCase()}
                </bdi>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={all[index]}>
              <th scope="row" aria-label={`${name(all[index])} ${all[index].toUpperCase()}`} style={{ background: all[index], color: inkOn(all[index]) }}>
                <span className="ground-name">{name(all[index])}</span>
                <bdi dir="ltr" translate="no">
                  {all[index].toUpperCase()}
                </bdi>
              </th>
              {row.map((pair, at) =>
                pair === null ? (
                  <td key={all[at]} />
                ) : pair.use === "text" ? (
                  <td key={all[at]} style={{ background: pair.ground, color: pair.ink }}>
                    {readableRatio(pair.ratio)}
                  </td>
                ) : pair.use === "shapes" ? (
                  <td key={all[at]} style={{ background: pair.ground, color: inkOn(pair.ground) }}>
                    <svg viewBox="0 0 10 10" preserveAspectRatio="none" aria-hidden="true">
                      <path d="M10 5V10H5Z" fill={pair.ink} />
                    </svg>
                    {readableRatio(pair.ratio)}
                  </td>
                ) : (
                  <td key={all[at]} className="weak-none">
                    <svg viewBox="0 0 10 10" preserveAspectRatio="none" aria-hidden="true">
                      <path d="M0 0L10 10" stroke="#c4c4c4" vectorEffect="non-scaling-stroke" />
                    </svg>
                    <span>{readableRatio(pair.ratio)}</span>
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </Sheet>
  );
}

export function PairText({ brand, texts }: PageProps) {
  const { count, text } = pairsOf(brand.colours);
  return (
    <Sheet ground="paper" className="pair-text">
      <div className="pad">
        <Title brand={brand} tall={140}>
          {t("Colour pairs")}
        </Title>
        <p className="narrow">
          {plural(text, "{count} of {all} pairs can carry text.", "{count} of {all} pairs can carry text.", { all: count })} {t("They reach a contrast of 4.5 to 1. Those with a coloured corner reach 3 to 1, enough for shapes and very large type. The crossed ones carry nothing that has to be read.")}
        </p>
      </div>
      <div className="pair-bands">
        {bestPairs(brand.colours).map((pair) => (
          <p key={pair.ground} style={{ background: pair.ground, color: pair.ink }}>
            <strong>{texts.tagline || texts.name}</strong>
            <bdi dir="ltr" translate="no">
              {pair.ink.toUpperCase()} / {pair.ground.toUpperCase()}
            </bdi>
          </p>
        ))}
      </div>
    </Sheet>
  );
}
