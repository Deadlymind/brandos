"use client";
// What the download holds: the real pictures, the real list of files, and the
// download itself.
import { Download } from "lucide-react";
import type { CSSProperties } from "react";
import { ArtView, artOf } from "@/bundle/art";
import { kitCount, kitFolders, type SocialFile } from "@/bundle/list";
import { tokensCss } from "@/bundle/tokens";
import { useFiles } from "@/bundle/useFiles";
import { useBrand } from "@/brand/state";
import { plural, t } from "@/i18n";
import { MarkIn } from "@/manual/parts";
import { useLocale } from "@/use-locale";

/** The favicon at its true sizes, one pixel for one pixel. */
function Icon({ size, part }: { size: number; part: number }) {
  const { brand } = useBrand();
  return (
    <figure>
      <span className="true-size" style={{ "--u": `${size / 100}px`, width: size, height: size } as CSSProperties}>
        <MarkIn brand={brand} width={100} part={part} tone="var(--on-brand)" ground="var(--brand)" />
      </span>
      <figcaption>{size}</figcaption>
    </figure>
  );
}

export function KitWall() {
  useLocale();
  const { brand, texts } = useBrand();
  const { kit, progress } = useFiles();
  const folders = kitFolders(brand, texts);
  const art = (file: SocialFile) => <ArtView art={artOf(file)} brand={brand} texts={texts} />;
  return (
    <section className="kit-wall" aria-labelledby="kit-title">
      <div className="kit-head">
        <h2 id="kit-title">Everything in one ZIP.</h2>
        <div>
          <p>{plural(kitCount(folders), "{count} file, made in this browser from the mark, the colours and the words above. Here are some of the pictures and the whole list.", "{count} files, made in this browser from the mark, the colours and the words above. Here are some of the pictures and the whole list.")}</p>
          <button type="button" className="button quiet" onClick={() => void kit()} aria-disabled={progress !== null} aria-busy={progress !== null}>
            <Download size={18} aria-hidden="true" />
            {progress ? progress.what : t("Download brand kit")}
          </button>
        </div>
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
          <div className="wall-top">
            {art("x-header")}
            <div className="round">{art("avatar")}</div>
          </div>
          <div className="wall-low">
            {art("story")}
            <div>
              {art("post")}
              <div className="wall-icons">
                <Icon size={16} part={0.72} />
                <Icon size={32} part={0.62} />
                <Icon size={48} part={0.56} />
              </div>
            </div>
            <div>
              {art("link-preview")}
              <pre translate="no">{tokensCss(brand).split("\n").slice(0, 7).join("\n")}</pre>
            </div>
          </div>
          <div className="wall-last">
            {art("youtube-banner")}
            <div>
              {art("facebook-cover")}
              {art("linkedin-cover")}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
