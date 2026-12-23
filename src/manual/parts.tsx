"use client";
// What the pages of the guide are made of. All measures are units of 1/600 of
// the width of a page, so a page looks the same as a thumbnail, on a screen
// and on paper.
import type { CSSProperties, ReactNode } from "react";
import { fitType, hang, lineOf, roughWidth, tightOf } from "@/brand/faces";
import { inOne } from "@/brand/drawn";
import { type Brand, displayFace, fitMark, isSolid, type Mark, ratioOf, shapesOf, type Texts } from "@/brand/model";
import { addressOfBlob } from "@/files/pictures";
import { joined } from "@/files/sheet";

/** Changes to the brand that are made on the page itself. Missing on pages that are only shown. */
export type Edit = (change: Partial<Brand>, label: string) => void;
export type PageProps = { brand: Brand; texts: Texts; edit?: Edit };

/** Keeps a number and its unit on one line. */
export const tied = (text: string): string => text.replace(/(\d) (?=[\p{L}%])/gu, "$1\u00a0");

export const u = (value: number): string => `calc(${+value.toFixed(3)} * var(--u))`;

/**
 * The mark, filling its box. `tone` is "own" for its colours, or one colour
 * for everything; what is left out then takes the colour of the ground.
 */
export function MarkArt({ mark, tone, ground = "#ffffff", main = "var(--c0)", className, style }: { mark: Mark; tone: string; ground?: string; main?: string; className?: string; style?: CSSProperties }) {
  const drawing = shapesOf(mark);
  if (drawing) {
    const own = (colour: string | null | undefined) => (colour === "brand" ? main : (colour ?? null));
    const parts = drawing.shapes.flatMap((shape) => (tone === "own" || isSolid(mark) ? { shape, fill: own(shape.fill), stroke: own(shape.stroke) } : inOne(shape, tone, ground)));
    return (
      <svg className={className} style={style} viewBox={`0 0 ${drawing.width} ${drawing.height}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-wears="">
        {parts.map(({ shape, fill, stroke }, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the outlines of a logo never change places
          <path key={index} d={shape.d} fill={fill ?? "none"} fillRule={shape.rule} stroke={stroke ?? "none"} strokeWidth={shape.line} strokeLinecap={shape.cap} strokeLinejoin={shape.join} strokeMiterlimit={shape.miter} />
        ))}
      </svg>
    );
  }
  if (mark.kind !== "picture") return null;
  const flat = tone !== "own" || mark.plain;
  if (flat && mark.stencil) {
    const address = `url("${addressOfBlob(mark.stencil)}")`;
    return <span className={className} style={{ ...style, display: "block", backgroundColor: tone === "own" ? main : tone, maskImage: address, WebkitMaskImage: address, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" }} data-wears="" />;
  }
  return <img className={className} style={style} src={addressOfBlob(mark.image)} alt="" data-wears="" />;
}

/**
 * The mark at a size that looks right in a box of this many units, in the middle of it. With `most` the box is a ground
 * of its own: the mark takes no larger part of its width or height, and keeps its clear space on it.
 */
export function MarkIn({ brand, width, height = width, part, most, free = brand.space, tone, ground, main, style }: { brand: Brand; width: number; height?: number; part?: number; most?: number; free?: number; tone: string; ground?: string; main?: string; style?: CSSProperties }) {
  const size = fitMark(ratioOf(brand.mark), width, height, part, most ? { most, free } : undefined);
  return (
    <span className="mark-in" style={{ width: u(width), height: u(height), ...style }}>
      <MarkArt mark={brand.mark} tone={tone} ground={ground} main={main} style={{ width: u(size.width), height: u(size.height) }} />
    </span>
  );
}

/** A long name in two lines, broken between two words so that both are about equally wide. */
export function halves(name: string, widthOf: (text: string) => number): [string, string] | null {
  const words = name.trim().split(/\s+/);
  const ways = words.slice(1).map((_, at): [string, string] => [words.slice(0, at + 1).join(" "), words.slice(at + 1).join(" ")]);
  const wider = (way: [string, string]) => Math.max(...way.map(widthOf));
  return ways.length ? ways.reduce((a, b) => (wider(b) < wider(a) ? b : a)) : null;
}

/** The mark with the name beside it, no higher than `height` and no wider than `width`. The script of the name decides on which side, so that the logo is the same in every language of the site. */
export function Lockup({ brand, texts, height, width, tone, ground, ink }: { brand: Brand; texts: Texts; height: number; width: number; tone: string; ground?: string; ink?: string }) {
  const ratio = ratioOf(brand.mark);
  if (brand.named || !texts.name) {
    const size = fitMark(ratio, width, height * 1.25, 1);
    return <MarkArt mark={brand.mark} tone={tone} ground={ground} style={{ display: "block", flex: "none", width: u(size.width), height: u(size.height) }} />;
  }
  const size = fitMark(ratio, width * 0.45, height, 1);
  const gap = height * 0.32;
  const spacing = joined.test(texts.name) ? 0 : -0.02;
  const room = width - size.width - gap;
  const widthOf = (text: string) => roughWidth(text, displayFace(brand), spacing);
  const whole = Math.min(height * 0.72, room / widthOf(texts.name));
  const parts = halves(texts.name, widthOf);
  const line = Math.max(1.1, lineOf(texts.name, displayFace(brand)));
  const half = parts ? Math.min((height * 0.97) / (2 * line), room / Math.max(...parts.map(widthOf))) : 0;
  // Two lines only where they make the letters clearly larger.
  const two = parts && half > whole * 1.2 ? parts : null;
  return (
    <span className="lockup" dir="auto" style={{ gap: u(gap) }}>
      <MarkArt mark={brand.mark} tone={tone} ground={ground} style={{ flex: "none", width: u(size.width), height: u(size.height) }} />
      <span className="lockup-name" translate="no" style={{ fontSize: u(two ? half : whole), lineHeight: two ? line : undefined, letterSpacing: `${spacing}em`, color: ink ?? (tone === "own" ? undefined : tone) }}>
        {two ? (
          <>
            <span>{two[0]}</span> <span>{two[1]}</span>
          </>
        ) : (
          texts.name
        )}
      </span>
    </span>
  );
}

type Ground = "main" | "accent" | "light" | "ink" | "support" | "paper" | "white";
/** One page. "white" is white in every theme, for marks that are shown in their own colours. */
export function Sheet({ ground, className = "", children }: { ground: Ground; className?: string; children: ReactNode }) {
  return <div className={`sheet on-${ground} ${className}`}>{children}</div>;
}

/** How much room there is for very large type, in units, and the size it would like. */
type Room = { room?: number; most?: number; lines?: number; tall?: number };
/** Moves very large type to the line on which the small text begins. */
export const hung = (brand: Brand, text: string): CSSProperties => ({ "--hang": `${-hang(text, displayFace(brand))}em` }) as CSSProperties;
/** Very large type, as large as the room allows. Every entry of a list stands on a line of its own, and is moved on its own. */
export function large(brand: Brand, text: string | readonly string[], { room = 540, most = 92, lines = 3, tall }: Room = {}): CSSProperties {
  const face = displayFace(brand);
  const all = [text].flat().join(" ");
  return { fontSize: u(fitType(text, room, most * face.scale, lines, face, tall)), "--line": lineOf(all, face), "--tight": `${tightOf(all, face)}em`, "--low": `${+(face.low ?? 0).toFixed(3)}em`, ...(typeof text === "string" ? hung(brand, text) : {}) } as CSSProperties;
}

/** The title of a page. In some languages it takes two lines, and still leaves room for what follows. */
export function Title({ brand, children, tall = 190, ...room }: { brand: Brand; children: string } & Room) {
  return (
    <h2 className="large" style={large(brand, children, { ...room, tall })}>
      {children}
    </h2>
  );
}
/** A title on one line, above something that is drawn from a fixed height on. */
export function TitleLine({ brand, children }: { brand: Brand; children: string }) {
  return (
    <h2 className="large" style={{ ...large(brand, children, { lines: 1, tall: 132 }), whiteSpace: "nowrap" }}>
      {children}
    </h2>
  );
}
