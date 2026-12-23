import { expect, test } from "vitest";
import { type Brand, cut, displayFace, first, fitMark, isPlain, isSolid, type Mark, makePrimary, mostOf, nameFrom, palettes, slug, textsOf, toneOnWhite, withFace, withSample } from "./model";
import { samples } from "./samples";

const picture: Brand["mark"] = { kind: "picture", width: 400, height: 100, image: new Blob(), stencil: null, plain: false };

test("the sample speaks until somebody writes something else", () => {
  const texts = textsOf(first);
  expect(texts).toMatchObject({ name: "Slow Post", tagline: "Letters that take their time.", web: "slowpost.example" });
  expect([texts.words, texts.write, texts.avoid].map((group) => group.length)).toEqual([3, 3, 3]);
  expect(textsOf({ ...first, name: "Müller & Söhne" }).web).toBe("mullersohne.example");
  // An empty line is a decision, a missing one is not.
  expect(textsOf({ ...first, tagline: "" }).tagline).toBe("");
});

test("a logo of one's own does not keep the words of the sample company", () => {
  const texts = textsOf({ ...first, mark: picture });
  expect(texts.name).toBe("Your brand");
  expect(texts.tagline).toBe("");
});

test("another sample brings its name, unless the name was written by hand", () => {
  const next = { ...first, ...withSample(first, "owl") };
  expect(textsOf(next).name).toBe("Night Shift");
  const named = { ...first, name: "Kite" };
  expect(textsOf({ ...named, ...withSample(named, "owl") }).name).toBe("Kite");
  // A name that was only guessed from a file goes with the file.
  const guessed = { ...first, mark: picture, name: "Acme", guessed: true };
  expect(textsOf({ ...guessed, ...withSample(guessed, "nut") }).name).toBe("Small Repairs");
});

test("a typeface brings its partner and never a weight it does not have", () => {
  expect(withFace({ ...first, weight: 800 }, "Oswald")).toEqual({ display: "Oswald", body: "DM Sans", weight: 700 });
  expect(withFace({ ...first, weight: 500 }, "Bitter")).toEqual({ display: "Bitter", body: "Bitter", weight: 500 });
});

test("headings in a font of one's own are as wide as those of the first family", () => {
  const upload = { name: "Own", file: new Blob() };
  for (const wide of [0.6, 1, 1.4, 2]) {
    const face = displayFace({ display: "Custom", upload: { ...upload, wide } });
    expect(face.wide).toBe(wide);
    expect(face.wide * face.scale).toBeLessThanOrEqual(1.06);
  }
  // Work from before fonts were measured, and all other families.
  expect(displayFace({ display: "Custom", upload }).wide).toBeGreaterThan(1);
  expect(displayFace({ display: "Custom", upload: { ...upload, wide: 1, low: 0.12 } }).low).toBe(0.12);
  expect(displayFace({ display: "Bitter", upload: { ...upload, wide: 2 } }).id).toBe("Bitter");
});

test("making a colour the primary one swaps two places and leaves the original alone", () => {
  const before = [...palettes[0]];
  const after = makePrimary(palettes[0], 3);
  expect(after).toEqual([before[3], before[1], before[2], before[0], before[4]]);
  expect(palettes[0]).toEqual(before);
});

test("wide, square and tall logos cover the same area of a box", () => {
  for (const ratio of [0.4, 0.7, 1, 1.23, 2]) {
    const { width, height } = fitMark(ratio, 300, 300, 0.36);
    expect(width / height).toBeCloseTo(ratio, 6);
    expect(width * height).toBeCloseTo(300 * 300 * 0.36, 4);
  }
  // Very long ones end at the edges of the box.
  const { width, height } = fitMark(12, 300, 300, 0.62);
  expect(width).toBeCloseTo(300, 6);
  expect(height).toBeCloseTo(25, 6);
});

test("on a ground of its own a mark keeps its clear space, whatever its shape", () => {
  for (const ratio of [0.2, 0.61, 1, 3, 12]) {
    for (const free of [0.1, 0.25, 1]) {
      const { width, height } = fitMark(ratio, 264, 171, 0.4, { free, most: 0.84 });
      expect(width / height).toBeCloseTo(ratio, 6);
      expect(264 - width + 1e-9).toBeGreaterThanOrEqual(2 * free * height);
      expect(171 - height + 1e-9).toBeGreaterThanOrEqual(2 * free * height);
      expect(Math.max(width / 264, height / 171)).toBeLessThanOrEqual(0.84 + 1e-9);
    }
  }
});

test("a made-up website has a name of a length that somebody would choose", () => {
  const siteOf = (name: string) => textsOf({ ...first, name }).web;
  expect(siteOf("Slow Post")).toBe("slowpost.example");
  expect(siteOf("Café Müller")).toBe("cafemuller.example");
  expect(siteOf("Stadtwerke Lüdenscheid-Altena Nord GmbH & Co. KG")).toBe("stadtwerkeludenscheid.example");
  expect(siteOf("!?")).toBe("brand.example");
});

test("names of companies come from names of files", () => {
  expect(nameFrom("acme_logo-final2.svg")).toBe("Acme");
  expect(nameFrom("SlowPost-logo-white-1024x512.png")).toBe("Slow Post");
  expect(nameFrom("logo (3).png")).toBe("");
  expect(nameFrom("2026-kite-v3.svg")).toBe("Kite");
  expect(nameFrom("cafe\u0301-mu\u0308ller-logo.svg")).toBe("Caf\u00e9 M\u00fcller");
});

test("a text that is too long ends with a whole sign", () => {
  expect(cut("Slow Post", 4)).toBe("Slow");
  expect(cut("abc🐌", 5)).toBe("abc🐌");
  expect(cut("abc🐌", 4)).toBe("abc");
});

test("file names hold no signs that a system refuses", () => {
  expect(slug("Müller & Söhne")).toBe("muller-sohne");
  expect(slug("  Slow / Post: 9:00  ")).toBe("slow-post-9-00");
  expect(slug("彩り")).toBe("彩り".normalize("NFKD"));
  expect(slug("!?")).toBe("");
});

test("a mark that is too weak for white is black there", () => {
  const on = (primary: string, mark: Mark = first.mark) => toneOnWhite({ mark, colours: [primary, ...first.colours.slice(1)] });
  expect(["#d8101f", "#ff6a13", "#0b57d0", "#000000"].map((colour) => on(colour))).toEqual(["own", "own", "own", "own"]);
  // Yellow reaches 1.5 to 1 on white, neon green 1.3 and pale pink 2.1.
  expect(["#ffc800", "#39ff14", "#ffffff", "#f59ac0"].map((colour) => on(colour))).toEqual(["#000000", "#000000", "#000000", "own"]);
  // The colours of a logo with several of them do not change with the palette.
  const sign: Mark = { kind: "shapes", width: 10, height: 10, shapes: [], look: { most: "#0b57d0" } };
  expect(on("#ffff00", sign)).toBe("own");
  expect(on("#000000", { ...sign, look: { most: "#ffffff", pale: true } })).toBe("#000000");
  // A photograph has no black version.
  expect(on("#ffff00", picture)).toBe("own");
});

test("what most of a mark looks like, and whether it can follow the palette", () => {
  const colours = palettes[2];
  const outlines: Mark = { kind: "shapes", width: 10, height: 10, shapes: [], main: "#d8101f", look: { most: "#d8101f" } };
  const { main: _, ...several } = outlines;
  expect([isPlain(first.mark), isPlain(outlines), isPlain(several)]).toEqual([true, true, false]);
  expect([first.mark, outlines, several].map((mark) => mostOf({ mark, colours }))).toEqual([colours[0], colours[0], "#d8101f"]);
  expect([first.mark, outlines, picture].map(isSolid)).toEqual([false, false, true]);
  expect(isSolid({ ...several, look: { most: "#d8101f", blank: true } })).toBe(true);
});

test("samples differ and are drawn from known commands", () => {
  expect(new Set(samples.map((sample) => sample.id)).size).toBe(samples.length);
  for (const { d, width, height } of samples) {
    expect(d).toMatch(/^[MLAZC\d\s.,-]+$/);
    expect(width * height).toBeGreaterThan(0);
  }
});
