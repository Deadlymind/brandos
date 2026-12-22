// Which files a brand kit holds. The page shows this list before the kit is
// made, and the kit is made from it, so the two cannot disagree.
import { type Brand, shapesOf, slug, type Texts } from "@/brand/model";
import { faceOf } from "@/brand/faces";

export const logoSizes = [256, 512, 1024, 2048] as const;
export const icons = [
  { file: "favicon-16.png", size: 16 },
  { file: "favicon-32.png", size: 32 },
  { file: "favicon-48.png", size: 48 },
  { file: "apple-touch-icon.png", size: 180 },
  { file: "icon-192.png", size: 192 },
  { file: "icon-512.png", size: 512 },
  { file: "icon-maskable-512.png", size: 512 },
] as const;
const social = ["avatar-1024x1024", "x-header-1500x500", "linkedin-cover-1128x191", "facebook-cover-1640x624", "youtube-banner-2560x1440", "post-1080x1080", "story-1080x1920", "link-preview-1200x630"];

/** The families whose files may travel with the kit. */
export const packedFaces = (brand: Brand) => [...new Set([brand.display, brand.body])].map(faceOf).filter((face) => face.file);
/** Weights that are used of a family. */
export function weightsOf(brand: Brand, id: string): number[] {
  const wanted = new Set<number>();
  if (brand.display === id) wanted.add(brand.weight);
  if (brand.body === id) wanted.add(400).add(700);
  return [...wanted].sort((a, b) => a - b);
}

export type Folder = { name: string; files: string[] };
export function kitFolders(brand: Brand, texts: Texts): Folder[] {
  const base = slug(texts.name) || "brand";
  const drawn = shapesOf(brand.mark) !== null;
  // A photograph has no version in one colour.
  const flat = drawn || (brand.mark.kind === "picture" && brand.mark.stencil !== null);
  const tones = ["", ...(flat ? ["-black", "-white"] : [])];
  return [
    { name: "", files: ["readme.txt", `${base}-guide.pdf`, `${base}.brandos.json`] },
    {
      name: "logo",
      files: [
        ...tones.flatMap((tone) => [...(drawn ? [`${base}-logo${tone}.svg`] : []), ...logoSizes.map((size) => `${base}-logo${tone}-${size}.png`)]),
        ...(brand.named || !texts.name ? [] : tones.map((tone) => `${base}-logo-with-name${tone}.png`)),
      ],
    },
    { name: "social", files: social.map((file) => `${base}-${file}.png`) },
    { name: "favicon", files: ["favicon.ico", ...(drawn ? ["favicon.svg"] : []), ...icons.map((icon) => icon.file), "site.webmanifest", "head.html"] },
    { name: "colours", files: ["tokens.css", "tokens.json", "palette.json", `${base}.ase`] },
    ...(packedFaces(brand).length ? [{ name: "fonts", files: packedFaces(brand).flatMap((face) => [...weightsOf(brand, face.id).map((weight) => `${face.file}-${weight}.ttf`), `${face.file}-licence.txt`]) }] : []),
  ];
}
export const kitCount = (folders: readonly Folder[]): number => folders.reduce((sum, folder) => sum + folder.files.length, 0);
