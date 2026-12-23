import { expect, test } from "vitest";
import { type Brand, first, fitMark, type Mark, textsOf } from "@/brand/model";
import { baseOf, fontFilesOf, icons, kitCount, kitFolders, logoSizesOf, social } from "./list";

const photo: Mark = { kind: "picture", width: 700, height: 300, image: new Blob(), stencil: null, plain: false };
const drawing: Mark = { kind: "shapes", width: 100, height: 40, shapes: [{ d: "M0 0H100V40H0Z", fill: "brand" }] };
const kit = (more: Partial<Brand> = {}) => {
  const brand = { ...first, ...more };
  return kitFolders(brand, textsOf(brand));
};
const names = (more?: Partial<Brand>) => kit(more).flatMap(({ name, files }) => files.map((file) => (name ? `${name}/${file}` : file)));

test("the kit holds what it promises", () => {
  const all = names();
  for (const file of ["readme.txt", "slow-post-guide.pdf", "slow-post.brandos.json", "logo/slow-post-logo.svg", "logo/slow-post-logo-white-1024.png", "logo/slow-post-logo-with-name-black.svg", "social/slow-post-avatar-1024x1024.png", "favicon/favicon.ico", "favicon/favicon.svg", "colours/tokens.css", "colours/tokens.json", "colours/slow-post.ase", "fonts/schibsted-grotesk-700.ttf", "fonts/schibsted-grotesk-licence.txt"]) expect(all).toContain(file);
  expect(all).toHaveLength(kitCount(kit()));
});

test("no name comes twice, whatever the brand is made of", () => {
  for (const more of [{}, { mark: photo }, { mark: { ...photo, stencil: new Blob() } }, { mark: drawing, named: true }, { name: "" }, { name: "彩り" }, { name: "!?" }, { display: "Georgia", body: "Georgia" }, { display: "Bodoni Moda", body: "Bodoni Moda" }] as Partial<Brand>[]) {
    const all = names(more).map((name) => name.toLowerCase());
    expect(new Set(all).size).toBe(all.length);
    for (const name of all) expect(name).toMatch(/^([a-z]+\/)?[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}.-]*$/u);
  }
});

test("a photograph has no outlines and no version in one colour", () => {
  const all = names({ mark: photo });
  expect(all.filter((name) => /logo(-\d+)?\.svg|favicon\.svg|black|white/.test(name))).toEqual([]);
  expect(all).toContain("logo/your-brand-logo-700.png");
  expect(all).not.toContain("logo/your-brand-logo-1024.png");
});

test("pixels are never blown up", () => {
  expect(logoSizesOf(photo)).toEqual([256, 512, 700]);
  expect(logoSizesOf({ ...photo, width: 90, height: 90 })).toEqual([90]);
  expect(logoSizesOf({ ...photo, width: 5000 })).toEqual([256, 512, 1024, 2048]);
  expect(logoSizesOf(drawing)).toEqual([256, 512, 1024, 2048]);
});

test("a logo that shows the name comes without a second version with the name", () => {
  expect(names({ mark: drawing, named: true }).some((name) => name.includes("with-name"))).toBe(false);
  expect(names({ name: "" }).some((name) => name.includes("with-name"))).toBe(false);
});

test("only fonts that may be passed on are in the kit", () => {
  expect(fontFilesOf({ display: "Georgia", body: "Arial", weight: 700 })).toEqual([]);
  expect(fontFilesOf({ display: "Oswald", body: "DM Sans", weight: 500 })).toEqual(["dm-sans-400.ttf", "dm-sans-700.ttf", "dm-sans-licence.txt", "oswald-500.ttf", "oswald-licence.txt"]);
  // Bodoni Moda has a drawing of its own for small text.
  expect(fontFilesOf({ display: "Bodoni Moda", body: "Bodoni Moda", weight: 800 })).toEqual(["bodoni-moda-800.ttf", "bodoni-moda-licence.txt", "bodoni-moda-text-400.ttf", "bodoni-moda-text-700.ttf"]);
  expect(kit({ display: "Custom", body: "Verdana" }).some((folder) => folder.name === "fonts")).toBe(false);
});

test("sizes that the networks ask for", () => {
  const sizeOf = Object.fromEntries(social.map(({ file, width, height }) => [file, `${width}x${height}`]));
  expect(sizeOf).toMatchObject({ "x-header": "1500x500", "linkedin-cover": "1128x191", "youtube-banner": "2560x1440", story: "1080x1920", "link-preview": "1200x630" });
  expect(icons.map((icon) => icon.size)).toEqual([16, 32, 48, 180, 192, 512, 512]);
});

test("icons keep marks of every shape away from the edge", () => {
  for (const { file, size, part, ...air } of icons) {
    for (const shape of [0.1, 0.4, 0.61, 1, 1.23, 1.7, 3, 12]) {
      const { width, height } = fitMark(shape, size, size, part, air);
      // At least one pixel on every side, also of the smallest.
      expect(size - Math.max(width, height), `${file} ${shape}`).toBeGreaterThan(1.9);
      // A phone may cut a circle out of this one that is 80 % as wide as the picture.
      if (file.includes("maskable")) expect(Math.hypot(width, height) / size).toBeLessThanOrEqual(0.8);
    }
  }
});

test("a name of nothing but signs still makes a file name", () => {
  expect(baseOf({ name: "!?" })).toBe("brand");
});
