"use client";
// Cover, the mark, its clear space, and what never to do with it.
import type { CSSProperties, ReactNode } from "react";
import { faint, inkOn, ratio, white } from "@/brand/colour";
import { type Brand, fitMark, isPlain, isRound, isSolid, limits, mostOf, ratioOf, roles, toneOnWhite } from "@/brand/model";
import { t } from "@/i18n";
import { clearSpace, cutOff, drowning, foreign, millimetre, onScreen, sizeSteps, widest } from "./measures";
import { large, MarkArt, MarkIn, type PageProps, Sheet, tied, Title, u } from "./parts";
import { Words } from "./Words";

export function Cover({ brand, texts, edit }: PageProps) {
  return (
    <Sheet ground="main" className="cover-page">
      <Words
        as="h2"
        className="large"
        style={large(brand, texts.name, { most: 110, lines: texts.name.length > 36 ? 3 : 2, tall: 270 })}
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
      <MarkIn brand={brand} width={600} part={0.318} most={0.717} tone="var(--o0)" ground="var(--c0)" />
    </Sheet>
  );
}

/** A mark that is too weak for white has its own colours on the ink, where that is dark enough for it. */
const isAtHome = ({ mark, colours }: Brand): boolean => (isPlain(mark) ? ratio(colours[0], colours[3]) >= 2 : inkOn(colours[3]) === white);

export function MarkText({ brand, texts, edit }: PageProps) {
  const onWhite = toneOnWhite(brand);
  const home = onWhite !== "own" && isAtHome(brand);
  const panels: { ground: string; tone: string }[] = [
    { ground: "#ffffff", tone: onWhite },
    { ground: "var(--c3)", tone: home ? "own" : "var(--o3)" },
    { ground: "var(--c1)", tone: "var(--o1)" },
  ];
  const rule = isSolid(brand.mark)
    ? t("This logo keeps its own colours on every ground. In one colour nothing of it could be recognised.")
    : onWhite === "own"
      ? t("On white it has its own colours. On a colour it is white, or black where white is too weak.")
      : home
        ? t("Its own colours are too weak for white, so there it is black. On {ink} it has its own colours, and on every other colour it is white or black.", { ink: t(roles[3]) })
        : t("Its own colours are too weak for white, so there it is black. On a colour it is white, or black where white is too weak.");
  return (
    <Sheet ground="paper" className="mark-text">
      <div className="pad">
        <Title brand={brand} tall={140}>
          {t("The mark")}
        </Title>
        <div className="cols">
          <Words value={texts.notes} most={limits.notes} label={t("Logo usage")} onChange={edit && ((notes) => edit({ notes }, "notes"))} />
          <p>{rule}</p>
        </div>
      </div>
      <div className="panels">
        {panels.map((panel) => (
          <div key={panel.ground} style={{ background: panel.ground }}>
            <MarkIn brand={brand} width={200} part={0.262} most={0.65} tone={panel.tone} ground={panel.ground} />
          </div>
        ))}
      </div>
    </Sheet>
  );
}

export function SpacePlate({ brand }: PageProps) {
  const { width, height, gap } = clearSpace(ratioOf(brand.mark), brand.space);
  const lines = (size: number) => [300 - size / 2 - gap, 300 - size / 2, 300 + size / 2, 300 + size / 2 + gap];
  return (
    <Sheet ground="white" className="space-plate">
      <span className="zone" style={{ background: ratio(brand.colours[2], white) < faint ? "#ededed" : undefined, left: u(300 - width / 2 - gap), top: u(300 - height / 2 - gap), width: u(width + 2 * gap), height: u(height + 2 * gap) }} />
      <span className="zone core" style={{ left: u(300 - width / 2), top: u(300 - height / 2), width: u(width), height: u(height) }} />
      {lines(width).map((at) => (
        <i key={at} className="line line-down" style={{ left: u(at) }} />
      ))}
      {lines(height).map((at) => (
        <i key={at} className="line" style={{ top: u(at) }} />
      ))}
      <MarkArt mark={brand.mark} tone={toneOnWhite(brand)} style={{ position: "absolute", left: u(300 - width / 2), top: u(300 - height / 2), width: u(width), height: u(height) }} />
      {gap > 24 ? (
        <>
          <span className="letter" style={{ left: u(300 - width / 2 - gap), top: u(300 - height / 2 - gap), width: u(gap), height: u(gap) }} translate="no">
            x
          </span>
          <span className="letter" style={{ left: u(300 + width / 2), top: u(300 + height / 2), width: u(gap), height: u(gap) }} translate="no">
            x
          </span>
        </>
      ) : (
        // Too narrow for a letter: it stands at the edge of the page, on the two lines that it names.
        [300 - height / 2 - gap / 2, 300 + height / 2 + gap / 2].map((at, index) => (
          <span key={at} className="letter letter-beside" style={{ [index ? "right" : "left"]: u(14), top: u(at - 12) }} translate="no">
            x
          </span>
        ))
      )}
    </Sheet>
  );
}

export function SpaceText({ brand }: PageProps) {
  const shape = ratioOf(brand.mark);
  const smallest = brand.smallest * millimetre;
  const steps = sizeSteps(shape, smallest);
  // A very long mark does not fit on the page in its smallest size.
  const part = Math.min(1, widest / (smallest * shape));
  return (
    <Sheet ground="paper" className="mark-text">
      <div className="pad">
        <Title brand={brand} tall={140}>
          {t("Clear space")}
        </Title>
        <div className="cols">
          <p>{tied(t("The space marked x stays empty on every side: no text, no edge, no picture. It is {part} of the height of the mark.", { part: `${Math.round(brand.space * 100)} %` }))}</p>
          <p>
            {tied(
              part < 1
                ? t("In print the mark is never lower than {size} mm, on screen never lower than {pixels} pixels. That is wider than this page, so it is drawn smaller here.", { size: brand.smallest, pixels: onScreen(brand.smallest) })
                : t("In print the mark is never lower than {size} mm, on screen never lower than {pixels} pixels. Printed at full size, this row is true to scale.", { size: brand.smallest, pixels: onScreen(brand.smallest) }),
            )}
          </p>
        </div>
      </div>
      <div className="scale-row on-white">
        {steps.map((step) => (
          <span key={step}>
            <MarkArt mark={brand.mark} tone={toneOnWhite(brand)} style={{ display: "block", width: u(smallest * step * shape * part), height: u(smallest * step * part) }} />
            <span>{t("{size} mm", { size: Math.round(brand.smallest * step) })}</span>
          </span>
        ))}
      </div>
    </Sheet>
  );
}

/** The mark in a middle size, for the wrong examples. */
function Sample({ brand, tone = toneOnWhite(brand), size = 150, style }: { brand: Brand; tone?: string; size?: number; style?: CSSProperties }) {
  const fit = fitMark(ratioOf(brand.mark), size, size, 0.7);
  return (
    <span style={{ display: "block", flex: "none", width: u(fit.width), height: u(fit.height), ...style }}>
      <MarkArt mark={brand.mark} tone={tone} style={{ width: "100%", height: "100%" }} />
    </span>
  );
}

/** A photograph drowns in no flat colour, but it does in stripes. */
function Restless({ brand }: { brand: Brand }) {
  const bars = (from: number) => Array.from({ length: 6 }, (_, index) => `M${from + index * 40} 0h10v190h-10z`).join("");
  return (
    <>
      <svg className="cross" viewBox="0 0 240 190" preserveAspectRatio="none" aria-hidden="true">
        {[1, 3, 4, 0].map((colour, index) => (
          <path key={colour} d={bars(index * 10)} fill={`var(--c${colour})`} />
        ))}
      </svg>
      <Sample brand={brand} style={{ position: "relative" }} />
    </>
  );
}

function mistakes(brand: Brand): { id: string; rule: string; ground?: string; art: ReactNode }[] {
  const main = mostOf(brand);
  const shape = ratioOf(brand.mark);
  const narrow = 126;
  const fit = fitMark(shape, narrow, narrow, 0.7);
  const near = Math.min(9, brand.space * fit.height * 0.3);
  const off = cutOff(shape);
  // The shadow of a picture without a version in one colour is a rectangle, and its other colour lies on it like a foil.
  const solid = isSolid(brand.mark);
  const layer = (by: number, colour: string) => ({ position: "absolute", left: u(by), top: u(by), ...(solid ? { width: "100%", height: "100%", background: colour } : {}) }) as const;
  const shadow = (by: number, tone: string) => (solid ? <i style={layer(by, tone)} /> : <Sample brand={brand} tone={tone} style={layer(by, tone)} />);
  const recoloured = solid ? (
    <span style={{ position: "relative", display: "block" }}>
      <Sample brand={brand} />
      <i style={layer(0, `color-mix(in srgb, ${foreign(main)} 72%, transparent)`)} />
    </span>
  ) : (
    <Sample brand={brand} tone={foreign(main)} />
  );
  return [
    // A long mark is made narrow, because nobody would see that it got even longer.
    { id: "stretch", rule: t("Do not stretch it."), art: <Sample brand={brand} style={{ transform: shape > 3 ? "scale(0.62, 2.1)" : "scale(1.42, 0.62)" }} /> },
    isRound(brand.mark)
      ? {
          // Turned, a ring or a wheel still looks right.
          id: "pattern",
          rule: t("Do not make a pattern of it."),
          art: (
            <span className="pattern">
              {Array.from({ length: 20 }, (_, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: twenty times the same
                <Sample key={index} brand={brand} size={46} />
              ))}
            </span>
          ),
        }
      : { id: "turn", rule: t("Do not turn it."), art: <Sample brand={brand} style={{ transform: "rotate(-24deg)" }} /> },
    { id: "colour", rule: t("Do not give it another colour."), art: recoloured },
    solid
      ? { id: "restless", rule: t("Do not put it on a restless ground."), art: <Restless brand={brand} /> }
      : { id: "ground", rule: t("Do not put it on a ground it drowns in."), ground: drowning(main), art: <Sample brand={brand} tone="own" /> },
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
          <Sample brand={brand} size={narrow} style={{ position: "absolute", left: u(46 + near), top: u(30 + near) }} />
        </span>
      ),
    },
    {
      id: "effects",
      rule: t("Do not add effects."),
      art: (
        <span style={{ position: "relative", display: "block" }}>
          {shadow(12, "#b9b9b9")}
          {shadow(6, "#8f8f8f")}
          <Sample brand={brand} style={{ position: "relative" }} />
        </span>
      ),
    },
    { id: "cut", rule: t("Do not cut it off."), art: <MarkArt mark={brand.mark} tone={toneOnWhite(brand)} style={{ position: "absolute", left: u(off.left), top: u(off.top), width: u(off.width), height: u(off.height) }} /> },
  ];
}

function Mistake({ rule, ground = "#ffffff", art }: ReturnType<typeof mistakes>[number]) {
  const ink = inkOn(ground);
  return (
    <div className="mistake" style={{ background: ground, color: ink }}>
      <div className="mistake-art">
        {art}
        <svg className="cross" viewBox="0 0 240 190" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0L240 190M240 0L0 190" fill="none" stroke={ink} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <p>{rule}</p>
    </div>
  );
}

export function NeverStart(props: PageProps) {
  const [a, b, c] = mistakes(props.brand);
  return (
    <Sheet ground="white" className="quarter">
      <div className="on-main never-title">
        <Title brand={props.brand} room={240} lines={2} tall={130}>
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
          <p className="address">
            <strong>{texts.web}</strong>
            {"\n"}
            {texts.address}
          </p>
        </div>
      </div>
    </Sheet>
  );
}
