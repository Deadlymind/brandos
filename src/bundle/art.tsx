"use client";
// The pictures of the brand kit. They are pages like those of the guide, in
// the sizes that the networks ask for, measured in the pixels of the file.
import type { ComponentType, CSSProperties, ReactNode } from "react";
import { dressPages } from "@/brand/dress";
import { type Brand, fitMark, ratioOf } from "@/brand/model";
import { large, Lockup, MarkArt, MarkIn, type PageProps, u } from "@/manual/parts";
import { social, type SocialFile } from "./list";
import "@/manual/manual.css";
import "./art.css";

export type Art = { file: SocialFile; width: number; height: number };
type Picture = ComponentType<PageProps & { art: Art }>;

function Flood({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`sheet art on-main ${className}`}>{children}</div>;
}

const Avatar = ({ brand }: PageProps) => (
  <Flood className="centred">
    {/* Small enough for the networks that cut a circle out of it. */}
    <MarkIn brand={brand} width={660} tone="var(--o0)" ground="var(--c0)" part={0.6} />
  </Flood>
);

/** Height of the mark on a cover, as a part of the picture. */
const covers: Partial<Record<SocialFile, number>> = { "x-header": 0.34, "linkedin-cover": 0.42, "facebook-cover": 0.32, "youtube-banner": 0.13 };
/** Covers are cut differently on every device, so everything stays in the middle. */
const Cover = ({ brand, texts, art }: PageProps & { art: Art }) => (
  <Flood className="centred">
    <Lockup brand={brand} texts={texts} height={art.height * (covers[art.file] ?? 0.3)} width={art.width * 0.52} tone="var(--o0)" ground="var(--c0)" />
  </Flood>
);

const Post = ({ brand, texts }: PageProps) => (
  <Flood className="post">
    <span className="large" style={large(brand, texts.write[2], { room: 930, most: 220, lines: 4, tall: 760 })}>
      {texts.write[2]}
    </span>
    <MarkIn brand={brand} width={220} height={130} part={0.9} tone="var(--o0)" ground="var(--c0)" style={{ justifyContent: "flex-start", alignItems: "flex-end" }} />
  </Flood>
);

const Story = ({ brand, texts }: PageProps) => {
  const size = fitMark(ratioOf(brand.mark), 900, 900, 0.72);
  return (
    <Flood className="post story">
      <MarkArt mark={brand.mark} tone="var(--o0)" ground="var(--c0)" style={{ display: "block", flex: "none", width: u(size.width), height: u(size.height) }} />
      <span className="large" style={large(brand, texts.write[0], { room: 900, most: 200, tall: 1380 - size.height })}>
        {texts.write[0]}
      </span>
    </Flood>
  );
};

const LinkPreview = ({ brand, texts }: PageProps) => (
  <Flood className="post">
    <span className="large" style={large(brand, texts.tagline || texts.name, { room: 1060, most: 150, lines: 2, tall: 370 })}>
      {texts.tagline || texts.name}
    </span>
    <Lockup brand={brand} texts={texts} height={92} width={900} tone="var(--o0)" ground="var(--c0)" />
  </Flood>
);

const pictures: Record<SocialFile, Picture> = { avatar: Avatar, "x-header": Cover, "linkedin-cover": Cover, "facebook-cover": Cover, "youtube-banner": Cover, post: Post, story: Story, "link-preview": LinkPreview };
export const artOf = (file: SocialFile): Art => social.find((one) => one.file === file) ?? social[0];

/** A picture of the kit, as large as the place it stands in. */
export function ArtView({ art, brand, texts }: { art: Art } & PageProps) {
  const Picture = pictures[art.file];
  return (
    <div className="art-frame" style={{ ...dressPages(brand), "--wide": art.width, "--high": art.height } as CSSProperties} data-art={art.file} data-user-content="">
      <Picture brand={brand} texts={texts} art={art} />
    </div>
  );
}

/** A place without paper, for what is saved on its own. One unit is 1/1600 of its width. */
export function Bare({ brand, children }: { brand: Brand; children: ReactNode }) {
  return (
    <div className="bare" style={dressPages(brand) as CSSProperties} data-user-content="">
      {children}
    </div>
  );
}
