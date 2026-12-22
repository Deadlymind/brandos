"use client";
// Cover, the mark, its clear space, and what never to do with it.
import type { CSSProperties, ReactNode } from "react";
import { fromLch, inkOn, ratio, toLch } from "@/brand/colour";
import { fitMark, limits, ratioOf } from "@/brand/model";
import { t } from "@/i18n";
import { largeSize, MarkArt, MarkIn, type PageProps, Sheet, Title, u } from "./parts";
import { Words } from "./Words";

/** One millimetre on a page that is 210 millimetres wide. */
export const millimetre = 600 / 210;
/** Pixels of a millimetre at 96 to the inch, which is what browsers count with. */
export const onScreen = (height: number): number => Math.round((height * 96) / 25.4);

export function Cover({ brand, texts, edit }: PageProps) {
  return (
    <Sheet ground="main" className="cover-page">
      <Words
        as="h2"
        className="large"
        style={{ fontSize: u(largeSize(brand, texts.name, 540, 110, 2)) }}
        value={texts.name}
        most={limits.name}
        label={t("Brand name")}
        onChange={edit && ((name) => edit({ name }, "name"))}
      />
      <div className="foot-row">
        <div>
          <strong>{t("Brand guidelines")}</strong>
          <Words value={texts.tagline} most={limits.tagline} label={t("Tagline")} onChange={edit && ((tagline) => edit({ tagline }, "tagline"))} />
        </div>
      </div>
      <MarkIn brand={brand} width={330} tone="var(--o0)" ground="var(--c0)" part={0.78} style={{ position: "absolute", insetInlineEnd: u(30), bottom: u(30), justifyContent: "flex-end", alignItems: "flex-end" }} />
    </Sheet>
  );
}

export function MarkPlate({ brand }: PageProps) {
  return (
    <Sheet ground="main" className="centred">
      <MarkIn brand={brand} width={430} tone="var(--o0)" ground="var(--c0)" />
    </Sheet>
  );
}

export function MarkText({ brand, texts, edit }: PageProps) {
  const panels: { ground: string; tone: string; back: string }[] = [
    { ground: "#ffffff", tone: "own", back: "#ffffff" },
    { ground: "var(--c3)", tone: "var(--o3)", back: "var(--c3)" },
    { ground: "var(--c1)", tone: "var(--o1)", back: "var(--c1)" },
  ];
  return (
    <Sheet ground="paper" className="mark-text">
      <div className="pad">
        <Title brand={brand}>{t("The mark")}</Title>
        <div className="cols low">
          <Words value={texts.notes} most={limits.notes} label={t("Logo usage")} onChange={edit && ((notes) => edit({ notes }, "notes"))} />
          <p>{t("On white it has its own colours. On a colour it is white or black, whichever is easier to read.")}</p>
        </div>
      </div>
      <div className="panels">
        {panels.map((panel) => (
          <div key={panel.ground} style={{ background: panel.back }}>
            <MarkIn brand={brand} width={130} tone={panel.tone} ground={panel.ground} />
          </div>
        ))}
      </div>
    </Sheet>
  );
}

/** Where the lines of the clear-space drawing run, all in units of the page. */
export function clearSpace(shape: number, space: number, room = 470): { width: number; height: number; gap: number } {
  const size = fitMark(shape, 330);
  const scale = Math.min(1, room / (size.width + 2 * space * size.height), room / (size.height * (1 + 2 * space)));
  return { width: size.width * scale, height: size.height * scale, gap: size.height * scale * space };
}

export function SpacePlate({ brand }: PageProps) {
  const { width, height, gap } = clearSpace(ratioOf(brand.mark), brand.space);
  const lines = (size: number) => [300 - size / 2 - gap, 300 - size / 2, 300 + size / 2, 300 + size / 2 + gap];
  return (
    <Sheet ground="white" className="space-plate">
      <span className="zone" style={{ left: u(300 - width / 2 - gap), top: u(300 - height / 2 - gap), width: u(width + 2 * gap), height: u(height + 2 * gap) }} />
      <span className="zone core" style={{ left: u(300 - width / 2), top: u(300 - height / 2), width: u(width), height: u(height) }} />
      {lines(width).map((at) => (
        <i key={at} className="line line-down" style={{ left: u(at) }} />
      ))}
      {lines(height).map((at) => (
        <i key={at} className="line" style={{ top: u(at) }} />
      ))}
      <MarkArt mark={brand.mark} tone="own" style={{ position: "absolute", left: u(300 - width / 2), top: u(300 - height / 2), width: u(width), height: u(height) }} />
      {gap > 24 ? (
        <>
          <span className="letter" style={{ left: u(300 - width / 2 - gap), top: u(300 - height / 2 - gap), width: u(gap), height: u(gap) }} translate="no">
            x
          </span>
          <span className="letter" style={{ left: u(300 + width / 2), top: u(300 + height / 2), width: u(gap), height: u(gap) }} translate="no">
            x
          </span>
        </>
      ) : null}
    </Sheet>
  );
}

/** How many times the smallest size: that size itself, and two larger ones when the row has room for them. */
export function sizeSteps(shape: number, smallest: number): number[] {
  const most = Math.min(3, 170 / smallest, (480 / (smallest * shape) - 1.5) / 1.5);
  return most < 1.3 ? [1] : [most, (1 + most) / 2, 1];
}

export function SpaceText({ brand }: PageProps) {
  const shape = ratioOf(brand.mark);
  const smallest = brand.smallest * millimetre;
  const steps = sizeSteps(shape, smallest);
  return (
    <Sheet ground="paper" className="mark-text">
      <div className="pad">
        <Title brand={brand}>{t("Clear space")}</Title>
        <div className="cols">
          <p>{t("The space marked x stays empty on every side: no text, no edge, no picture. It is {part} of the height of the mark.", { part: `${Math.round(brand.space * 100)} %` })}</p>
          <p>{t("In print the mark is never lower than {size} mm, on screen never lower than {pixels} pixels. Printed at full size, this row is true to scale.", { size: brand.smallest, pixels: onScreen(brand.smallest) })}</p>
        </div>
      </div>
      <div className="scale-row on-white">
        {steps.map((step) => (
          <span key={step}>
            <MarkArt mark={brand.mark} tone="own" style={{ display: "block", width: u(smallest * step * shape), height: u(smallest * step) }} />
            <span>{t("{size} mm", { size: Math.round(brand.smallest * step) })}</span>
          </span>
        ))}
      </div>
    </Sheet>
  );
}

/** The mark in a middle size, for the wrong examples. */
function Sample({ brand, tone = "own", ground, main, size = 150, style }: { brand: PageProps["brand"]; tone?: string; ground?: string; main?: string; size?: number; style?: CSSProperties }) {
  const fit = fitMark(ratioOf(brand.mark), size, size, 0.7);
  return (
    <span style={{ display: "block", flex: "none", width: u(fit.width), height: u(fit.height), ...style }}>
      <MarkArt mark={brand.mark} tone={tone} ground={ground} main={main} style={{ width: "100%", height: "100%" }} />
    </span>
  );
}

/** A tone so close to the main colour that the mark drowns in it. */
export function drowning(main: string): string {
  const tone = toLch(main);
  const way = tone.l > 0.55 ? -1 : 1;
  for (let step = 0.05; step < 0.4; step += 0.02) {
    const ground = fromLch({ ...tone, l: tone.l + way * step });
    if (ratio(ground, main) > 1.32) return ground;
  }
  return "#8a8a8a";
}
/** A colour that has nothing to do with the palette. */
const foreign = (main: string): string => {
  const { l, c, h } = toLch(main);
  return fromLch({ l: Math.min(0.74, Math.max(0.55, l)), c: Math.max(0.16, c), h: h + 150 });
};

export function mistakes(brand: PageProps["brand"]): { id: string; rule: string; ground?: string; art: ReactNode }[] {
  const [main] = brand.colours;
  const fit = fitMark(ratioOf(brand.mark), 150, 150, 0.7);
  const near = Math.min(10, brand.space * fit.height * 0.3);
  return [
    { id: "stretch", rule: t("Do not stretch it."), art: <Sample brand={brand} style={{ transform: "scale(1.42, 0.62)" }} /> },
    { id: "turn", rule: t("Do not turn it."), art: <Sample brand={brand} style={{ transform: "rotate(-24deg)" }} /> },
    { id: "colour", rule: t("Do not give it another colour."), art: <Sample brand={brand} tone={foreign(main)} /> },
    { id: "ground", rule: t("Do not put it on a ground it drowns in."), ground: drowning(main), art: <Sample brand={brand} /> },
    {
      id: "crowd",
      rule: t("Do not crowd it."),
      art: (
        <span className="crowd" style={{ width: u(fit.width + 2 * near + 92), height: u(fit.height + 2 * near + 60) }}>
          <i style={{ left: 0, top: 0, right: 0, height: u(30) }} />
          <i style={{ left: 0, top: u(30 + near), width: u(46), height: u(fit.height) }} />
          <i style={{ right: 0, top: u(30 + near), width: u(46), height: u(fit.height) }} />
          <i style={{ left: 0, right: u(40), bottom: u(18), height: u(12) }} />
          <i style={{ left: 0, right: u(110), bottom: 0, height: u(12) }} />
          <Sample brand={brand} style={{ position: "absolute", left: u(46 + near), top: u(30 + near) }} />
        </span>
      ),
    },
    {
      id: "effects",
      rule: t("Do not add effects."),
      art: (
        <span style={{ position: "relative", display: "block" }}>
          <Sample brand={brand} tone="#b9b9b9" style={{ position: "absolute", left: u(12), top: u(12) }} />
          <Sample brand={brand} tone="#8f8f8f" style={{ position: "absolute", left: u(6), top: u(6) }} />
          <Sample brand={brand} style={{ position: "relative" }} />
        </span>
      ),
    },
    { id: "cut", rule: t("Do not cut it off."), art: <Sample brand={brand} size={330} style={{ position: "absolute", left: "42%", top: "34%" }} /> },
  ];
}

function Mistake({ rule, ground = "#ffffff", art, id }: ReturnType<typeof mistakes>[number]) {
  const ink = inkOn(ground);
  return (
    <div className={`mistake mistake-${id}`} style={{ background: ground, color: ink }}>
      <div className="mistake-art">{art}</div>
      <svg className="cross" viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0L300 300M300 0L0 300" fill="none" stroke={ink} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <p style={{ background: ground }}>{rule}</p>
    </div>
  );
}

export function NeverStart(props: PageProps) {
  const [a, b, c] = mistakes(props.brand);
  return (
    <Sheet ground="white" className="quarter">
      <div className="on-main never-title">
        <Title brand={props.brand} room={240} most={92} lines={2}>
          {t("Never")}
        </Title>
        <p>{t("All of these are drawn from the real logo, so that nobody has to imagine them.")}</p>
      </div>
      {[a, b, c].map((one) => (
        <Mistake key={one.id} {...one} />
      ))}
    </Sheet>
  );
}
export function NeverEnd(props: PageProps) {
  return (
    <Sheet ground="white" className="quarter">
      {mistakes(props.brand)
        .slice(3)
        .map((one) => (
          <Mistake key={one.id} {...one} />
        ))}
    </Sheet>
  );
}

export function BackCover({ brand, texts }: PageProps) {
  return (
    <Sheet ground="main" className="cover-page">
      <MarkIn brand={brand} width={120} tone="var(--o0)" ground="var(--c0)" part={0.78} style={{ justifyContent: "flex-start", alignItems: "flex-start" }} />
      <div className="foot-row">
        <div translate="no">
          <strong>{texts.web}</strong>
          <p className="address">{texts.address}</p>
        </div>
      </div>
    </Sheet>
  );
}
