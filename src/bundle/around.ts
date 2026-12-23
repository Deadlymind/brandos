// The small text files of the kit: a readme, and what a website needs to show
// the icons.
import { faceOf, uploaded } from "@/brand/faces";
import { type Brand, cut, familyOf, isSolid, roles, type Texts, toneOnWhite } from "@/brand/model";
import { locale, t } from "@/i18n";
import { bestPairs, onScreen, readableRatio } from "@/manual/measures";
import { baseOf, fontFilesOf, hasLockup } from "./list";

const line = "-".repeat(60);
const logos = (brand: Brand, texts: Texts): string => {
  if (isSolid(brand.mark)) return hasLockup(brand, texts) ? t("The logo alone and with the name.") : t("The logo in several sizes.");
  return hasLockup(brand, texts) ? t("The mark alone and with the name, in its colours, in black and in white.") : t("The logo in its colours, in black and in white.");
};

export function readme(brand: Brand, texts: Texts, time = new Date()): string {
  const base = baseOf(texts);
  const typefaces = [...new Set([brand.display, brand.body])];
  const parts: [string, string[]][] = [
    [
      t("What is where"),
      [
        `${base}-guide.pdf  ${t("The guide, 210 by 210 millimetres.")}`,
        `${base}.brandos.json  ${t("The project. Open it in BrandOS to go on working.")}`,
        `logo/  ${logos(brand, texts)}`,
        `social/  ${t("Profile picture, covers, a post, a story and the preview for shared links.")}`,
        `favicon/  ${t("Icons for browser tabs and home screens. Copy them to the top folder of the website and the lines of head.html into its head.")}`,
        `colours/  ${t("CSS variables, design tokens, a plain list, and swatches for Adobe programs.")}`,
        ...(fontFilesOf(brand).length ? [`fonts/  ${t("The typefaces with their licences.")}`] : []),
      ],
    ],
    [
      t("Rules for the mark"),
      [
        t("Keep {part} of its height free on every side.", { part: `${Math.round(brand.space * 100)} %` }),
        t("Never show it lower than {size} mm in print or {pixels} pixels on screen.", { size: brand.smallest, pixels: onScreen(brand.smallest) }),
        ...(toneOnWhite(brand) === "own" ? [] : [t("On white take the black version. The colours of the mark are too weak there.")]),
        texts.notes,
      ],
    ],
    [t("Colours"), brand.colours.map((colour, at) => `${colour.toUpperCase()}  ${t(roles[at])}`)],
    [t("Colours that can carry text"), bestPairs(brand.colours, 5).map((pair) => t("{ink} on {ground}, {ratio} to 1", { ink: pair.ink.toUpperCase(), ground: pair.ground.toUpperCase(), ratio: readableRatio(pair.ratio) }))],
    [
      t("Typefaces"),
      typefaces.map((id) => {
        const name = familyOf(brand, id);
        if (id === uploaded) return t("{name} is your own font. It is not in this kit, because its licence is not known here.", { name });
        return faceOf(id).file ? t("{name} is under the SIL Open Font License. You may use it for commercial work.", { name }) : t("{name} belongs to the device it is used on and is not in this kit.", { name });
      }),
    ],
  ];
  const title = [texts.name, t("Brand kit")].filter(Boolean).join(", ");
  return `${title}\n${time.toLocaleDateString(locale(), { dateStyle: "long" })}\n\n${parts.map(([head, lines]) => `${head}\n${line}\n${lines.filter(Boolean).join("\n")}\n`).join("\n")}\n${t("Made in a browser with BrandOS. No file was uploaded.")}\nhttps://brandos.deadlymind.com/?look=new\n`.replace(/\n/g, "\r\n");
}

/** A name for the place below an icon, where about twelve letters fit. It ends between two words where it can. */
export function shortName(name: string, most = 12): string {
  if (name.length <= most) return name;
  const words = name.slice(0, most + 1).split(" ").slice(0, -1).join(" ").replace(/[\s,&+–-]+$/u, "");
  return words.length > 2 ? words : cut(name, most).trim();
}

export function webManifest(brand: Brand, texts: Texts): string {
  const icon = (file: string, size: number, purpose = "any") => ({ src: `/${file}`, sizes: `${size}x${size}`, type: "image/png", purpose });
  const [main] = brand.colours;
  const name = texts.name || t("Your brand");
  return `${JSON.stringify({ name, short_name: shortName(name), icons: [icon("icon-192.png", 192), icon("icon-512.png", 512), icon("icon-maskable-512.png", 512, "maskable")], theme_color: main, background_color: "#ffffff", display: "browser" }, null, 2)}\n`;
}

export const headHtml = (brand: Brand): string =>
  [
    '<link rel="icon" href="/favicon.ico" sizes="32x32">',
    ...(brand.mark.kind === "picture" ? [] : ['<link rel="icon" href="/favicon.svg" type="image/svg+xml">']),
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    '<link rel="manifest" href="/site.webmanifest">',
    `<meta name="theme-color" content="${brand.colours[0]}">`,
    "",
  ].join("\n");
