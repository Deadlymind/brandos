// Which files a brand kit holds. The page shows this list before the kit is
// made, and the kit is made from it, so the two cannot disagree.
import { faceOf } from "@/brand/faces";
import { type Brand, type Mark, shapesOf, slug, type Texts } from "@/brand/model";

/** Pictures for social networks, in the sizes that they ask for. */
export const social = [
  { file: "avatar", width: 1024, height: 1024 },
  { file: "x-header", width: 1500, height: 500 },
  { file: "linkedin-cover", width: 1128, height: 191 },
  { file: "facebook-cover", width: 1640, height: 624 },
  { file: "youtube-banner", width: 2560, height: 1440 },
  { file: "post", width: 1080, height: 1080 },
  { file: "story", width: 1080, height: 1920 },
  { file: "link-preview", width: 1200, height: 630 },
] as const;
export type SocialFile = (typeof social)[number]["file"];

/** `part` is the share of the square that the mark covers: more where there are few pixels, less where a circle is cut out. */
export const icons = [
  { file: "favicon-16.png", size: 16, part: 0.72 },
  { file: "favicon-32.png", size: 32, part: 0.62 },
  { file: "favicon-48.png", size: 48, part: 0.56 },
  { file: "apple-touch-icon.png", size: 180, part: 0.42 },
  { file: "icon-192.png", size: 192, part: 0.42 },
  { file: "icon-512.png", size: 512, part: 0.42 },
  { file: "icon-maskable-512.png", size: 512, part: 0.28 },
] as const;

const logoSizes = [256, 512, 1024, 2048];
/** Pixels are never blown up: a logo of 700 pixels comes in 256, 512 and 700. */
export function logoSizesOf(mark: Mark): number[] {
  if (mark.kind !== "picture") return logoSizes;
  const own = Math.max(mark.width, mark.height);
  return own > 2048 ? logoSizes : [...logoSizes.filter((size) => size < own), own];
}

/** What comes after the name of a logo file. A photograph has no versions in one colour. */
export const tonesOf = (mark: Mark): { ending: string; tone: string }[] => [
  { ending: "", tone: "own" },
  ...(mark.kind !== "picture" || mark.stencil
    ? [
        { ending: "-black", tone: "#141414" },
        { ending: "-white", tone: "#ffffff" },
      ]
    : []),
];

/** The font files that the brand uses and that may be passed on. */
export function fontFilesOf({ display, body, weight }: Pick<Brand, "display" | "body" | "weight">): string[] {
  const large = faceOf(display);
  const small = faceOf(body);
  const text = small.textFile ?? small.file;
  return [
    ...new Set([
      ...(large.file ? [`${large.file}-${weight}.ttf`] : []),
      ...(text ? [`${text}-400.ttf`, `${text}-700.ttf`] : []),
      ...[large, small].flatMap(({ file }) => (file ? [`${file}-licence.txt`] : [])),
    ]),
  ].sort();
}

/** Start of the file names. */
export const baseOf = (texts: Pick<Texts, "name">): string => slug(texts.name) || "brand";
export const hasLockup = (brand: Brand, texts: Texts): boolean => !brand.named && texts.name.trim() !== "";

export type Folder = { name: string; files: string[] };
export function kitFolders(brand: Brand, texts: Texts): Folder[] {
  const base = baseOf(texts);
  const drawn = shapesOf(brand.mark) !== null;
  const tones = tonesOf(brand.mark);
  const fonts = fontFilesOf(brand);
  return [
    { name: "", files: ["readme.txt", `${base}-guide.pdf`, `${base}.brandos.json`] },
    {
      name: "logo",
      files: tones.flatMap(({ ending }) => [
        ...(drawn ? [`${base}-logo${ending}.svg`] : []),
        ...logoSizesOf(brand.mark).map((size) => `${base}-logo${ending}-${size}.png`),
        ...(hasLockup(brand, texts) ? [`${base}-logo-with-name${ending}.svg`, `${base}-logo-with-name${ending}.png`] : []),
      ]),
    },
    { name: "social", files: social.map(({ file, width, height }) => `${base}-${file}-${width}x${height}.png`) },
    { name: "favicon", files: ["favicon.ico", ...(drawn ? ["favicon.svg"] : []), ...icons.map((icon) => icon.file), "site.webmanifest", "head.html"] },
    { name: "colours", files: ["tokens.css", "tokens.json", "palette.json", `${base}.ase`] },
    ...(fonts.length ? [{ name: "fonts", files: fonts }] : []),
  ];
}
export const kitCount = (folders: readonly Folder[]): number => folders.reduce((sum, folder) => sum + folder.files.length, 0);
