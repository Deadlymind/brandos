import { expect, test } from "vitest";
import { inkOn, ratio } from "@/brand/colour";
import { type Brand, first, palettes, textsOf } from "@/brand/model";
import { headHtml, readme, shortName, webManifest } from "./around";
import { paletteJson, swatchesOf, tokensCss, tokensJson } from "./tokens";

const brand: Brand = { ...first, name: "Kite & Co", colours: palettes[1], display: "Oswald", body: "DM Sans", weight: 600 };
const texts = textsOf(brand);

test("the style sheet names every colour, a readable ink for it, and the typefaces", () => {
  const css = tokensCss(brand);
  const values = Object.fromEntries([...css.matchAll(/^ {2}(--[\w-]+): (.+);$/gm)].map(([, name, value]) => [name, value]));
  expect(values).toMatchObject({ "--brand-primary": "#183f38", "--brand-support": "#30ae82", "--brand-font-headline": '"Oswald", sans-serif', "--brand-font-text": '"DM Sans", sans-serif', "--brand-weight-headline": "600" });
  for (const role of ["primary", "accent", "light", "ink", "support"]) expect(ratio(values[`--brand-${role}`], values[`--brand-on-${role}`])).toBeGreaterThanOrEqual(4.5);
});

test("a font name cannot end its line early", () => {
  const css = tokensCss({ ...brand, display: "Custom", upload: { name: 'Own"; } body { color: red', file: new Blob() } });
  expect(css).toContain('--brand-font-headline: "Own; } body { color: red", sans-serif;');
});

test("design tokens follow the format of the community group", () => {
  const { brand: tokens } = JSON.parse(tokensJson(brand));
  expect(tokens.color.primary).toEqual({ $type: "color", $value: { colorSpace: "srgb", components: [0.0941, 0.2471, 0.2196], hex: "#183f38" } });
  expect(tokens.color["on-primary"].$value.hex).toBe(inkOn("#183f38"));
  expect(tokens.font.headline).toEqual({ $type: "fontFamily", $value: "Oswald" });
});

test("the plain list has the shape that earlier versions saved", () => {
  const { name, colors } = JSON.parse(paletteJson(brand, texts));
  expect(name).toBe("Kite & Co");
  expect(colors).toHaveLength(5);
  expect(colors[0]).toEqual({ name: "brand-primary", label: "Primary", hex: "#183f38", rgb: [24, 63, 56] });
  expect(swatchesOf(brand, (role) => role.toUpperCase())[3]).toEqual({ name: "INK", hex: "#314842" });
});

test("the readme says what is where and which rules hold", () => {
  const text = readme(brand, texts, new Date(2026, 9, 6));
  expect(text.startsWith("Kite & Co, Brand kit\r\n")).toBe(true);
  expect(text.replaceAll("\r\n", "")).not.toContain("\n");
  for (const part of ["kite-co-guide.pdf", "kite-co.brandos.json", "logo/", "social/", "favicon/", "colours/", "fonts/", "25 %", "8 mm", "30 pixels", "#183F38  Primary", "Oswald is under the SIL Open Font License"]) expect(text).toContain(part);
  expect(text).not.toContain("undefined");
  expect(text).not.toContain("{");
});

test("the readme does not promise a white version of a photograph", () => {
  const photo: Brand = { ...brand, mark: { kind: "picture", width: 300, height: 200, image: new Blob(), stencil: null, plain: false } };
  expect(readme(photo, texts)).toContain("The logo alone and with the name.");
  expect(readme({ ...photo, named: true }, texts)).toContain("The logo in several sizes.");
  expect(readme(photo, texts)).not.toContain("in black and in white");
});

test("a brand without a name still has a manifest that browsers accept", () => {
  const manifest = JSON.parse(webManifest(brand, { ...texts, name: "" }));
  expect(manifest).toMatchObject({ name: "Your brand", short_name: "Your brand" });
});

test("the readme is honest about fonts that are not in the kit", () => {
  const text = readme({ ...brand, display: "Custom", body: "Georgia", upload: { name: "Own", file: new Blob() } }, texts);
  expect(text).toContain("Own is your own font.");
  expect(text).toContain("Georgia belongs to the device");
  expect(text).not.toContain("fonts/");
});

test("the name below an icon ends between two words", () => {
  expect(["Kite & Co", "Stadtwerke Lüneburg", "Slow Post Office", "Brown, Black & Sons", "Donaudampfschiff", "Ab Cdefghijklmnop"].map((name) => shortName(name))).toEqual(["Kite & Co", "Stadtwerke", "Slow Post", "Brown, Black", "Donaudampfsc", "Ab Cdefghijk"]);
});

test("the readme says which version belongs on white", () => {
  expect(readme(brand, texts)).not.toContain("On white take the black version");
  expect(readme({ ...brand, colours: ["#ffc800", ...brand.colours.slice(1)] }, texts)).toContain("On white take the black version");
});

test("a website finds its icons", () => {
  const manifest = JSON.parse(webManifest(brand, texts));
  expect(manifest).toMatchObject({ name: "Kite & Co", short_name: "Kite & Co", theme_color: "#183f38" });
  expect(manifest.icons.map((icon: { purpose: string }) => icon.purpose)).toEqual(["any", "any", "maskable"]);
  expect(headHtml(brand)).toContain('<link rel="icon" href="/favicon.svg" type="image/svg+xml">');
  expect(headHtml({ ...brand, mark: { kind: "picture", width: 1, height: 1, image: new Blob(), stencil: null, plain: false } })).not.toContain("favicon.svg");
});
