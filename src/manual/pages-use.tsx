"use client";
// The brand at work: on paper, on screens and on the street. Everything is
// drawn flat and in proportion, from the mark, the colours and the words above.
import type { CSSProperties, ReactNode } from "react";
import { inkOn } from "@/brand/colour";
import { cut, toneOnWhite } from "@/brand/model";
import { rtl, t } from "@/i18n";
import { large, Lockup, MarkIn, type PageProps, Sheet, TitleLine, u } from "./parts";

/** A rectangle on the page, in units from the top and from the side on which reading begins. */
function Box({ x, y, width, height, colour, ink, radius = 0, className, style, children }: { x: number; y: number; width: number; height: number; colour?: string; ink?: string; radius?: number; className?: string; style?: CSSProperties; children?: ReactNode }) {
  return (
    <div className={className} style={{ position: "absolute", insetInlineStart: u(x), top: u(y), width: u(width), height: u(height), background: colour, color: ink, borderRadius: radius ? u(radius) : undefined, ...style }}>
      {children}
    </div>
  );
}
const ink = "var(--ink-on-white)";

export function Letterhead({ brand, texts }: PageProps) {
  return (
    <Sheet ground="main">
      <div className="pad over">
        <TitleLine brand={brand}>{t("On paper")}</TitleLine>
      </div>
      <div role="img" aria-label={t("A letterhead with the mark in the upper corner")}>
        <Box x={122} y={168} width={356} height={440} colour="#ffffff" ink={ink} className="letterhead">
          <div className="letter-head">
            <Lockup brand={brand} texts={texts} height={34} width={190} tone={toneOnWhite(brand)} ink={ink} />
            <p className="address" translate="no">
              {texts.address}
              {"\n"}
              {texts.web}
            </p>
          </div>
          <div className="letter-text">
            <p>{t("Good morning,")}</p>
            <p>{t("This sheet shows how our letters are laid out. The mark stands in the upper corner with nothing around it, the text begins a third of the way down, and nobody has to search for the address.")}</p>
            <p>{t("If a letter gets longer than one page, it is usually the second page that should not have been written.")}</p>
            <p>{t("With kind regards")}</p>
            <p>
              <strong translate="no">{texts.name}</strong>
            </p>
          </div>
        </Box>
      </div>
    </Sheet>
  );
}

export function Stationery({ brand, texts }: PageProps) {
  return (
    <Sheet ground="light">
      <div role="img" aria-label={t("An envelope and both sides of a business card")}>
        <Box x={122} y={60} width={478} height={230} colour="#ffffff" ink={ink}>
          <div style={{ position: "absolute", insetInlineStart: u(26), top: u(26), display: "flex" }}>
            <Lockup brand={brand} texts={texts} height={34} width={210} tone={toneOnWhite(brand)} ink={ink} />
          </div>
          <p className="address" translate="no" style={{ position: "absolute", insetInlineStart: u(230), top: u(132) }}>
            {texts.address}
          </p>
          <Box x={404} y={26} width={44} height={54} colour="var(--c0)">
            <MarkIn brand={brand} width={44} height={54} part={0.42} most={0.84} tone="var(--o0)" ground="var(--c0)" />
          </Box>
        </Box>
        <Box x={30} y={340} width={264} height={171} colour="#ffffff" ink={ink}>
          <div style={{ position: "absolute", insetInlineStart: u(18), top: u(18), display: "flex" }}>
            <Lockup brand={brand} texts={texts} height={38} width={220} tone={toneOnWhite(brand)} ink={ink} />
          </div>
          <p className="address" translate="no" style={{ position: "absolute", insetInlineStart: u(18), bottom: u(15) }}>
            {texts.web}
            {"\n"}
            {texts.address}
          </p>
        </Box>
        <Box x={306} y={340} width={264} height={171} colour="var(--c0)">
          <MarkIn brand={brand} width={264} height={171} part={0.4} most={0.84} tone="var(--o0)" ground="var(--c0)" />
        </Box>
      </div>
    </Sheet>
  );
}

export function Website({ brand, texts }: PageProps) {
  const sentence = texts.write[0];
  return (
    <Sheet ground="accent">
      <div className="pad over">
        <TitleLine brand={brand}>{t("On screen")}</TitleLine>
      </div>
      <div role="img" aria-label={t("A website in the colours and typefaces of the brand")}>
        <Box x={30} y={168} width={570} height={440} colour="#ffffff" ink={ink}>
          <Box x={0} y={0} width={570} height={34} colour="var(--c3)" ink="var(--o3)" className="browser">
            <i />
            <i />
            <i />
            <span translate="no">{texts.web}</span>
          </Box>
          <Box x={0} y={34} width={570} height={62} className="site-head">
            <Lockup brand={brand} texts={texts} height={30} width={220} tone={toneOnWhite(brand)} ink={ink} />
            <span className="bars">
              <i style={{ width: u(44) }} />
              <i style={{ width: u(58) }} />
              <i style={{ width: u(36) }} />
            </span>
          </Box>
          <Box x={0} y={96} width={570} height={236} colour="var(--c0)" ink="var(--o0)" className="site-hero">
            <span className="large" style={large(brand, sentence, { room: 490, most: 70, lines: 2, tall: 200 })}>
              {sentence}
            </span>
          </Box>
          <Box x={24} y={352} width={162} height={90} colour="var(--c2)" />
          <Box x={204} y={352} width={162} height={90} colour="var(--c1)" />
          <Box x={384} y={352} width={162} height={90} colour="var(--c4)" />
        </Box>
      </div>
    </Sheet>
  );
}

export function PhoneScreen({ brand, texts }: PageProps) {
  // The clock shows the hour that the voice page promises.
  const icons = Array.from({ length: 16 }, (_, index) => index);
  const own = 5;
  return (
    <Sheet ground="main">
      <div role="img" aria-label={t("The mark as an app icon on a phone")}>
        <Box x={140} y={76} width={320} height={560} colour="#141414" radius={52} />
        <Box x={152} y={88} width={296} height={560} colour="var(--c2)" ink="var(--o2)" radius={42} style={{ overflow: "hidden" }}>
          <span className="clock" translate="no">
            9:00
          </span>
          {icons.map((index) => {
            const x = 22 + (index % 4) * 66;
            const y = 66 + Math.floor(index / 4) * 92;
            return index === own ? (
              <Box key={index} x={x} y={y} width={54} height={54} colour="var(--c0)" radius={13}>
                <MarkIn brand={brand} width={54} part={0.44} most={0.84} tone="var(--o0)" ground="var(--c0)" />
              </Box>
            ) : (
              <Box key={index} x={x} y={y} width={54} height={54} colour={inkOn(brand.colours[2]) === "#ffffff" ? "rgb(255 255 255 / 0.16)" : "rgb(20 20 20 / 0.1)"} radius={13} />
            );
          })}
          <Box x={22 + 66 - 33} y={66 + 92 + 58} width={120} height={16} className="icon-name">
            <span translate="no">{texts.name.length > 14 ? `${cut(texts.name, 13)}…` : texts.name}</span>
          </Box>
        </Box>
      </div>
    </Sheet>
  );
}

export function Shopfront({ brand, texts }: PageProps) {
  return (
    <Sheet ground="light">
      <div className="pad over">
        <TitleLine brand={brand}>{t("On the street")}</TitleLine>
      </div>
      <div role="img" aria-label={t("A shop front with the mark and the name above the window")}>
        <Box x={0} y={176} width={600} height={424} colour="var(--c4)" />
        <Box x={0} y={176} width={600} height={12} colour="var(--c3)" />
        <Box x={30} y={212} width={570} height={96} colour="var(--c0)" className="fascia">
          <Lockup brand={brand} texts={texts} height={58} width={500} tone="var(--o0)" ground="var(--c0)" />
        </Box>
        <Box x={30} y={320} width={382} height={210} colour="var(--c3)" />
        <Box x={40} y={330} width={176} height={176} colour="var(--c2)" />
        <Box x={226} y={330} width={176} height={176} colour="var(--c2)" />
        <Box x={69} y={359} width={118} height={118}>
          <MarkIn brand={brand} width={118} part={0.7} tone="var(--o2)" ground="var(--c2)" />
        </Box>
        <Box x={440} y={320} width={130} height={240} colour="var(--c3)" />
        <Box x={450} y={330} width={110} height={150} colour="var(--c1)" />
        <Box x={450} y={490} width={110} height={70} colour="var(--c0)" />
        <Box x={0} y={560} width={600} height={40} colour="var(--c3)" />
      </div>
    </Sheet>
  );
}

export function Street({ brand, texts }: PageProps) {
  return (
    <Sheet ground="light">
      <div role="img" aria-label={t("A hanging sign and a delivery van with the mark")}>
        <Box x={0} y={176} width={190} height={424} colour="var(--c4)" />
        <Box x={0} y={176} width={190} height={12} colour="var(--c3)" />
        <Box x={190} y={86} width={180} height={8} colour="var(--c3)" />
        <Box x={186} y={70} width={8} height={120} colour="var(--c3)" />
        <Box x={226} y={94} width={4} height={18} colour="var(--c3)" />
        <Box x={330} y={94} width={4} height={18} colour="var(--c3)" />
        <Box x={210} y={112} width={140} height={140} colour="var(--c0)">
          <MarkIn brand={brand} width={140} part={0.5} most={0.84} tone="var(--o0)" ground="var(--c0)" />
        </Box>
        <Box x={30} y={320} width={130} height={160} colour="var(--c3)" />
        <Box x={40} y={330} width={110} height={140} colour="var(--c1)" />
        <Box x={0} y={560} width={600} height={40} colour="var(--c3)" />
        <svg viewBox="0 0 600 600" className="whole" aria-hidden="true">
          {/* It drives in the direction of reading. */}
          <g transform={rtl() ? "matrix(-1 0 0 1 600 0)" : undefined}>
            <path d="M196 330H466V544H196Z" fill="#ffffff" />
            <path d="M466 372H530L576 452V544H466Z" fill="var(--c0)" />
            <path d="M482 388H522L552 446H482Z" fill="var(--c2)" />
            <path d="M196 520H576V544H196Z" fill="var(--c3)" />
            <path d="M222 544a34 34 0 0 1 68 0ZM476 544a34 34 0 0 1 68 0Z" fill="var(--c3)" />
            <path d="M232 544a24 24 0 1 0 48 0a24 24 0 1 0 -48 0ZM486 544a24 24 0 1 0 48 0a24 24 0 1 0 -48 0Z" fill="#141414" />
            <path d="M246 544a10 10 0 1 0 20 0a10 10 0 1 0 -20 0ZM500 544a10 10 0 1 0 20 0a10 10 0 1 0 -20 0Z" fill="#ffffff" />
          </g>
        </svg>
        <Box x={212} y={346} width={238} height={158} ink={ink} className="van-side">
          <Lockup brand={brand} texts={texts} height={64} width={226} tone={toneOnWhite(brand)} ink={ink} />
        </Box>
      </div>
    </Sheet>
  );
}
