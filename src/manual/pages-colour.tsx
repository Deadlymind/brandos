"use client";
// The palette in the proportions it is meant for, and which colours may stand on which.
import { cmyk, hsl, inkOn, ratio, rgb } from "@/brand/colour";
import { roles, shares } from "@/brand/model";
import { locale, plural, t } from "@/i18n";
import { type PageProps, Sheet, Title } from "./parts";

function Values({ hex, full = false }: { hex: string; full?: boolean }) {
  const rows = [["HEX", hex.toUpperCase()], ["RGB", rgb(hex).join(" ")], ...(full ? [["HSL", hsl(hex).join(" ")]] : []), ["CMYK", cmyk(hex).join(" ")]];
  return (
    <dl className="values" translate="no">
      {rows.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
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
        <Values hex={brand.colours[0]} full />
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

export type Pair = { ground: string; ink: string; ratio: number; use: "text" | "shapes" | "none" };
/** Every colour on every other, white and black included. */
export function pairsOf(colours: readonly string[]): { all: string[]; rows: (Pair | null)[][]; count: number; text: number } {
  const every = [...colours, "#ffffff", "#000000"];
  const all = every.filter((colour, index) => every.indexOf(colour) === index);
  const rows = all.map((ground) =>
    all.map((ink): Pair | null => {
      if (ink === ground) return null;
      const value = ratio(ground, ink);
      return { ground, ink, ratio: value, use: value >= 4.5 ? "text" : value >= 3 ? "shapes" : "none" };
    }),
  );
  const pairs = rows.flat().filter((pair) => pair !== null);
  return { all, rows, count: pairs.length, text: pairs.filter((pair) => pair.use === "text").length };
}

/** Rounded down, so that 4.46 never looks like a pass. */
export const readableRatio = (value: number): string => (Math.floor(value * 10) / 10).toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function PairMatrix({ brand }: PageProps) {
  const { all, rows } = pairsOf(brand.colours);
  const name = (colour: string) => {
    const at = brand.colours.indexOf(colour);
    return at >= 0 ? t(roles[at]) : colour === "#ffffff" ? t("White") : t("Black");
  };
  return (
    <Sheet ground="white" className="matrix">
      <table>
        <thead>
          <tr>
            <td />
            {all.map((ink) => (
              <th key={ink} scope="col" aria-label={`${name(ink)} ${ink}`} style={{ background: ink, color: inkOn(ink) }}>
                <span translate="no">{ink}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={all[index]}>
              <th scope="row" aria-label={`${name(all[index])} ${all[index]}`} style={{ background: all[index], color: inkOn(all[index]) }}>
                <span translate="no">{all[index]}</span>
              </th>
              {row.map((pair, at) =>
                pair === null ? (
                  <td key={all[at]} />
                ) : pair.use === "text" ? (
                  <td key={all[at]} style={{ background: pair.ground, color: pair.ink }}>
                    {readableRatio(pair.ratio)}
                  </td>
                ) : pair.use === "shapes" ? (
                  <td key={all[at]} className="weak" style={{ background: pair.ground, color: inkOn(pair.ground) }}>
                    <svg viewBox="0 0 10 10" aria-hidden="true">
                      <path d="M10 5V10H5Z" fill={pair.ink} />
                    </svg>
                    {readableRatio(pair.ratio)}
                  </td>
                ) : (
                  <td key={all[at]} className="weak weak-none">
                    <svg viewBox="0 0 10 10" aria-hidden="true">
                      <path d="M0 0L10 10" stroke="#c4c4c4" strokeWidth="0.13" />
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

/** The strongest pairs of the palette itself, without repeating a ground. */
export function bestPairs(colours: readonly string[], most = 3): Pair[] {
  const pairs = pairsOf(colours)
    .rows.flat()
    .filter((pair) => pair?.use === "text" && colours.includes(pair.ground) && colours.includes(pair.ink)) as Pair[];
  const chosen: Pair[] = [];
  // The main colour comes first, wherever it can carry text.
  for (const pair of pairs.sort((a, b) => Number(b.ground === colours[0]) - Number(a.ground === colours[0]) || b.ratio - a.ratio)) {
    if (chosen.length < most && !chosen.some((other) => other.ground === pair.ground)) chosen.push(pair);
  }
  return chosen;
}

export function PairText({ brand, texts }: PageProps) {
  const { count, text } = pairsOf(brand.colours);
  return (
    <Sheet ground="paper" className="pair-text">
      <div className="pad">
        <Title brand={brand}>{t("Colour pairs")}</Title>
        <p className="narrow">
          {plural(text, "{count} of {all} pairs can carry text.", "{count} of {all} pairs can carry text.", { all: count })} {t("They reach a contrast of 4.5 to 1. Those with a coloured corner reach 3 to 1, enough for shapes and very large type. The crossed ones are never used together.")}
        </p>
      </div>
      <div className="pair-bands">
        {bestPairs(brand.colours).map((pair) => (
          <p key={pair.ground} style={{ background: pair.ground, color: pair.ink }}>
            <strong>{texts.tagline || texts.name}</strong>
            <span translate="no">
              {pair.ink} / {pair.ground}
            </span>
          </p>
        ))}
      </div>
    </Sheet>
  );
}
