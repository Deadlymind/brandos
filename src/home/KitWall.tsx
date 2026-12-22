"use client";
// What the download holds: the real pictures at work, and the real list of files.
import type { CSSProperties } from "react";
import { ArtView, artOf } from "@/bundle/art";
import { kitCount, kitFolders } from "@/bundle/list";
import { tokensCss } from "@/bundle/tokens";
import { useBrand } from "@/brand/state";
import { plural, t } from "@/i18n";
import { MarkIn } from "@/manual/parts";
import { useLocale } from "@/use-locale";

/** The favicon at its true sizes, one pixel for one pixel. */
function Icon({ size }: { size: number }) {
  const { brand } = useBrand();
  return (
    <figure>
      <span className="true-size" style={{ "--u": `${size / 100}px`, width: size, height: size } as CSSProperties}>
        <MarkIn brand={brand} width={100} part={0.62} tone="var(--on-brand)" ground="var(--brand)" />
      </span>
      <figcaption>{size}</figcaption>
    </figure>
  );
}

export function KitWall() {
  useLocale();
  const { brand, texts } = useBrand();
  const folders = kitFolders(brand, texts);
  const art = (file: string) => <ArtView art={artOf(file)} brand={brand} texts={texts} />;
  return (
    <section className="kit-wall" aria-labelledby="kit-title">
      <div className="kit-head">
        <h2 id="kit-title">Everything in one ZIP.</h2>
        <p>{plural(kitCount(folders), "{count} file, made in this browser from the mark, the colours and the words above. These are some of the pictures, and beside them is the whole list.", "{count} files, made in this browser from the mark, the colours and the words above. These are some of the pictures, and beside them is the whole list.")}</p>
      </div>
      <div className="kit-body">
        <div className="kit-list" translate="no">
          {folders.map((folder) => (
            <div key={folder.name}>
              {folder.name ? <strong>{folder.name}/</strong> : null}
              <ul>
                {folder.files.map((file) => (
                  <li key={file}>{file}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="kit-art" role="img" aria-label={t("Avatars, covers, posts and icons in the colours of the brand")}>
          <div className="wall-x">{art("x-header")}</div>
          <div className="wall-avatar">{art("avatar")}</div>
          <div className="wall-post">{art("post")}</div>
          <div className="wall-story">{art("story")}</div>
          <div className="wall-link">{art("link-preview")}</div>
          <div className="wall-icons">
            {[16, 32, 48, 96].map((size) => (
              <Icon key={size} size={size} />
            ))}
          </div>
          <pre className="wall-tokens" translate="no">
            {tokensCss(brand).split("\n").slice(0, 6).join("\n")}
          </pre>
        </div>
      </div>
    </section>
  );
}
