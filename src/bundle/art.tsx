"use client";
// The pictures of the brand kit. They are pages like those of the guide, in
// the sizes that the networks ask for, measured in the pixels of the file.
import type { ComponentType, CSSProperties, ReactNode } from "react";
import { dressPages } from "@/brand/dress";
import { fitMark, ratioOf } from "@/brand/model";
import { largeSize, Lockup, MarkArt, MarkIn, type PageProps, u } from "@/manual/parts";
import "@/manual/manual.css";
import "./art.css";

export type Art = {
  file: string;
  title: string;
  width: number;
  height: number;
  /** Height of the mark on a cover, as a part of the picture. */
  share?: number;
  Art: ComponentType<PageProps & { art: Art }>;
};

function Flood({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`sheet art on-main ${className}`}>{children}</div>;
}

const Avatar = ({ brand }: PageProps) => (
  <Flood className="centred">
    {/* Small enough for the networks that cut a circle out of it. */}
    <MarkIn brand={brand} width={660} tone="var(--o0)" ground="var(--c0)" part={0.6} />
  </Flood>
);

/** Covers are cut differently on every device, so everything stays in the middle. */
const Cover = ({ brand, texts, art }: PageProps & { art: Art }) => (
  <Flood className="centred">
    <Lockup brand={brand} texts={texts} height={art.height * (art.share ?? 0.3)} width={art.width * 0.52} tone="var(--o0)" ground="var(--c0)" />
  </Flood>
);

const Post = ({ brand, texts }: PageProps) => (
  <Flood className="post">
    <span className="large" style={{ fontSize: u(largeSize(brand, texts.write[2], 930, 220, 4)) }}>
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
      <span className="large" style={{ fontSize: u(largeSize(brand, texts.write[0], 900, 200, 3)) }}>
        {texts.write[0]}
      </span>
    </Flood>
  );
};

const LinkPreview = ({ brand, texts }: PageProps) => (
  <Flood className="post">
    <span className="large" style={{ fontSize: u(largeSize(brand, texts.tagline || texts.name, 1060, 150, 2)) }}>
      {texts.tagline || texts.name}
    </span>
    <Lockup brand={brand} texts={texts} height={92} width={900} tone="var(--o0)" ground="var(--c0)" />
  </Flood>
);

export const socialArt: readonly Art[] = [
  { file: "avatar", title: "Avatar", width: 1024, height: 1024, Art: Avatar },
  { file: "x-header", title: "X header", width: 1500, height: 500, share: 0.34, Art: Cover },
  { file: "linkedin-cover", title: "LinkedIn cover", width: 1128, height: 191, share: 0.42, Art: Cover },
  { file: "facebook-cover", title: "Facebook cover", width: 1640, height: 624, share: 0.32, Art: Cover },
  { file: "youtube-banner", title: "YouTube banner", width: 2560, height: 1440, share: 0.13, Art: Cover },
  { file: "post", title: "Post", width: 1080, height: 1080, Art: Post },
  { file: "story", title: "Story", width: 1080, height: 1920, Art: Story },
  { file: "link-preview", title: "Link preview", width: 1200, height: 630, Art: LinkPreview },
];
export const artOf = (file: string): Art => socialArt.find((art) => art.file === file) ?? socialArt[0];

/** A picture of the kit, as large as the place it stands in. */
export function ArtView({ art, brand, texts, style }: { art: Art; style?: CSSProperties } & PageProps) {
  return (
    <div className="art-frame" style={{ ...(dressPages(brand) as CSSProperties), "--wide": art.width, "--high": art.height, ...style } as CSSProperties} data-art={art.file} data-user-content="">
      <art.Art brand={brand} texts={texts} art={art} />
    </div>
  );
}
