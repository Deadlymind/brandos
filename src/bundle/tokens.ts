// The colours and typefaces of a brand in the notations that other programs read.
import { inkOn, rgb } from "@/brand/colour";
import { faceOf, uploaded } from "@/brand/faces";
import { type Brand, roles, type Texts } from "@/brand/model";

const nameOf = (at: number): string => roles[at].toLowerCase();
/** The real name of a family, also for an uploaded one. */
export const familyOf = (brand: Pick<Brand, "upload">, id: string): string => (id === uploaded ? (brand.upload?.name ?? faceOf(id).partner) : id);
const quoted = (family: string): string => `"${family.replace(/["\\\n]/g, "")}"`;
const kind = (id: string): string => faceOf(id).css.split(", ").at(-1) as string;

/** Names and values for a palette in another program. */
export const swatchesOf = (brand: Brand, label: (role: string) => string): { name: string; hex: string }[] => brand.colours.map((hex, at) => ({ name: label(roles[at]), hex }));

/** CSS custom properties: every colour, the ink that is readable on it, and the typefaces. */
export function tokensCss(brand: Brand): string {
  const lines = [
    ...brand.colours.map((colour, at) => `--brand-${nameOf(at)}: ${colour};`),
    "",
    ...brand.colours.map((colour, at) => `--brand-on-${nameOf(at)}: ${inkOn(colour)};`),
    "",
    `--brand-font-headline: ${quoted(familyOf(brand, brand.display))}, ${kind(brand.display)};`,
    `--brand-font-text: ${quoted(familyOf(brand, brand.body))}, ${kind(brand.body)};`,
    `--brand-weight-headline: ${brand.weight};`,
  ];
  return `:root {\n${lines.map((line) => (line ? `  ${line}` : "")).join("\n")}\n}\n`;
}

/** Design tokens in the format of the Design Tokens Community Group. */
export function tokensJson(brand: Brand): string {
  const colour = (hex: string) => ({ $type: "color", $value: { colorSpace: "srgb", components: rgb(hex).map((value) => +(value / 255).toFixed(4)), hex } });
  return `${JSON.stringify(
    {
      brand: {
        color: Object.fromEntries(brand.colours.flatMap((hex, at) => [[nameOf(at), colour(hex)], [`on-${nameOf(at)}`, colour(inkOn(hex))]])),
        font: {
          headline: { $type: "fontFamily", $value: familyOf(brand, brand.display) },
          text: { $type: "fontFamily", $value: familyOf(brand, brand.body) },
          "headline-weight": { $type: "fontWeight", $value: brand.weight },
        },
      },
    },
    null,
    2,
  )}\n`;
}

/** The plain list of colours that earlier versions of BrandOS saved. */
export function paletteJson(brand: Brand, texts: Texts, label: (role: string) => string = (role) => role): string {
  return `${JSON.stringify({ name: texts.name, colors: brand.colours.map((hex, at) => ({ name: `brand-${nameOf(at)}`, label: label(roles[at]), hex, rgb: rgb(hex) })) }, null, 2)}\n`;
}
