import { expect, test } from "vitest";
import type { Pixels } from "@/files/sheet";
import { palette } from "./colour";
import { removeGround } from "./paper";
import { readPixels } from "./stencil";

type Colour = readonly [number, number, number, number];
const nothing: Colour = [0, 0, 0, 0];
const white: Colour = [255, 255, 255, 255];
const black: Colour = [0, 0, 0, 255];
const red: Colour = [216, 16, 31, 255];
const blue: Colour = [11, 87, 208, 255];
const yellow: Colour = [255, 200, 0, 255];
const picture = (width: number, height: number, paint: (x: number, y: number) => Colour): Pixels => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) data.set(paint(x, y), (y * width + x) * 4);
  return { width, height, data };
};
/** How much of a place is painted when there is only one colour, from 0 to 255. */
const paint = ({ stencil }: ReturnType<typeof readPixels>, x: number, y: number): number | undefined => stencil?.data[(y * stencil.width + x) * 4 + 3];
const inside = (x: number, y: number, left: number, top: number, width: number, height: number) => x >= left && x < left + width && y >= top && y < top + height;
const disc = (x: number, y: number, r: number) => Math.hypot(x - 40, y - 40) < r;

test("a figure on a coloured sign stays visible in one colour, whatever its own colour is", () => {
  for (const figure of [yellow, white, black, blue]) {
    const badge = readPixels(picture(80, 80, (x, y) => (disc(x, y, 18) ? figure : red)));
    expect([paint(badge, 5, 5), paint(badge, 40, 40)]).toEqual([255, 0]);
    expect(badge.plain).toBe(false);
    expect(badge.look.most).toBe("#d8101f");
  }
});

test("a yellow face keeps its eyes, and what lies in the eyes comes back", () => {
  const face = readPixels(picture(80, 80, (x, y) => (inside(x, y, 26, 26, 4, 4) ? white : inside(x, y, 20, 20, 16, 16) ? black : disc(x, y, 38) ? yellow : nothing)));
  expect([paint(face, 60, 40), paint(face, 22, 22), paint(face, 28, 28), paint(face, 1, 1)]).toEqual([255, 0, 255, 0]);
});

test("white words beside a sign belong to the logo, and white words on it are cut out", () => {
  const words = (x: number, y: number, left: number) => inside(x, y, left, 30, 24, 20) && x % 8 < 4;
  const reversed = readPixels(picture(140, 80, (x, y) => (words(x, y, 28) ? white : x < 76 ? blue : words(x, y, 100) ? white : nothing)));
  expect([paint(reversed, 5, 5), paint(reversed, 34, 40), paint(reversed, 105, 40), paint(reversed, 90, 40)]).toEqual([255, 0, 255, 0]);
  // Such a logo is made for dark grounds: on white the words would be lost.
  expect(reversed.look.pale).toBe(true);
});

test("a small second colour is a colour", () => {
  const word = (dot: Colour) => readPixels(picture(200, 40, (x, y) => (inside(x, y, 190, 30, 6, 6) ? dot : x < 184 && x % 20 < 12 ? black : nothing)));
  expect(word(red).plain).toBe(false);
  expect(paint(word(red), 193, 33)).toBe(255);
  expect(word(black).plain).toBe(true);
});

test("a white logo stays white and is not taken for one that follows the primary colour", () => {
  const logo = readPixels(picture(60, 40, (x) => (x % 20 < 10 ? white : nothing)));
  expect(logo.plain).toBe(false);
  expect(logo.look).toMatchObject({ most: "#ffffff", pale: true });
  expect([paint(logo, 4, 20), paint(logo, 14, 20)]).toEqual([255, 0]);
});

test("yellow and grey logos follow the primary colour, and only the weak ones are called pale", () => {
  const letters = (colour: Colour) => readPixels(picture(60, 40, (x) => (x % 20 < 10 ? colour : nothing)));
  expect(letters([255, 235, 120, 255])).toMatchObject({ plain: true, look: { pale: true } });
  expect(letters([90, 90, 90, 255]).look.pale).toBeUndefined();
});

test("a photograph has no version in one colour, not even with a pale sky", () => {
  // Hills with a grain under a sky that gets lighter: hardly two neighbours are the same.
  const grain = (x: number, y: number) => ((x * 7919 + y * 104_729) % 23) - 11;
  const view = picture(90, 60, (x, y) => (y < 20 ? [225 + (x % 7), 236 + (y % 5), 250 - (x % 4), 255] : [90 + grain(x, y) * 3, 110 + grain(y, x) * 3, 60 + grain(x, y), 255]));
  expect(removeGround(view)).toBe(false);
  expect(readPixels(view).stencil).toBeNull();
});

test("a colourful logo is no photograph, also when it runs through many colours or is full of noise", () => {
  const mix = (a: Colour, b: Colour, part: number): Colour => [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part, a[2] + (b[2] - a[2]) * part, 255];
  const violet: Colour = [98, 47, 191, 255];
  // An app icon from yellow through red to violet up to its edges, with a white ring on it.
  const icon = readPixels(picture(120, 120, (x, y) => (Math.abs(Math.hypot(x - 60, y - 60) - 30) < 6 ? white : x + y < 120 ? mix(yellow, red, (x + y) / 120) : mix(red, violet, (x + y - 120) / 120))));
  expect([paint(icon, 5, 5), paint(icon, 90, 60), paint(icon, 60, 60)]).toEqual([255, 0, 255]);
  // A wheel of six colours, with the crumbs of a small JPEG.
  const six: Colour[] = [red, yellow, [0, 122, 77, 255], blue, violet, [255, 106, 19, 255]];
  const noisy = (x: number, y: number) => ((x * 7919 + y * 104_729) % 13) - 6;
  const wheel = readPixels(
    picture(120, 120, (x, y) => {
      const part = Math.floor(((Math.atan2(y - 60, x - 60) + Math.PI) / (2 * Math.PI)) * 5.999);
      const [r, g, b] = six[part];
      return Math.hypot(x - 60, y - 60) < 58 ? [r + noisy(x, y), g + noisy(y, x), b + noisy(x + 5, y), 255] : nothing;
    }),
  );
  expect(wheel.stencil).not.toBeNull();
});

test("a picture that fills its frame with one colour has nothing to cut out", () => {
  expect(readPixels(picture(40, 40, () => red)).stencil).toBeNull();
  expect(readPixels(picture(4, 4, () => nothing)).stencil).toBeNull();
});

test("a white figure on a gradient is cut out, also when a part of its edge is blurred", () => {
  const ground = (y: number): [number, number, number] => [240 - y * 0.5, 110 - y, 20 + y];
  const sign = readPixels(
    picture(120, 80, (x, y) => {
      const [r, g, b] = ground(y);
      // From the box a tip two pixels high fades into the ground: nowhere along it is there a step.
      const cover = inside(x, y, 20, 15, 50, 50) ? 1 : inside(x, y, 70, 40, 40, 2) ? 1 - (x - 69) / 41 : 0;
      return [r + (255 - r) * cover, g + (255 - g) * cover, b + (255 - b) * cover, 255];
    }),
  );
  expect([paint(sign, 45, 40), paint(sign, 10, 10), paint(sign, 100, 70)]).toEqual([0, 255, 255]);
});

test("two colours that touch are kept apart by a line", () => {
  const both = readPixels(picture(100, 60, (x) => (x < 50 ? red : blue)));
  expect([paint(both, 20, 30), paint(both, 80, 30)]).toEqual([255, 255]);
  const least = Math.min(...Array.from({ length: 8 }, (_, at) => paint(both, 46 + at, 30) ?? 255));
  expect(least).toBeLessThan(40);
});

test("a ring looks the same when it is turned, a letter does not", () => {
  expect(readPixels(picture(80, 80, (x, y) => (disc(x, y, 38) && !disc(x, y, 20) ? red : nothing))).look.round).toBe(true);
  expect(readPixels(picture(80, 80, (x, y) => (inside(x, y, 10, 0, 20, 80) || inside(x, y, 30, 60, 40, 20) ? red : nothing))).look.round).toBeUndefined();
});

test("paper goes from a logo that was cropped to its edges", () => {
  // The letters H and I, black on white, with no margin at all.
  const letters = (x: number, y: number) => x < 12 || inside(x, y, 12, 24, 20, 10) || inside(x, y, 32, 0, 12, 60) || x >= 56;
  const tight = picture(68, 60, (x, y) => (letters(x, y) ? black : white));
  expect(removeGround(tight)).toBe(true);
  const read = readPixels(tight);
  expect([paint(read, 5, 5), paint(read, 20, 5), paint(read, 20, 28), paint(read, 50, 30)]).toEqual([255, 0, 255, 0]);
  expect(palette(tight.data)[0]).toBe("#000000");
});

test("the white half of a flag is no paper", () => {
  const flag = picture(80, 50, (_, y) => (y < 25 ? white : red));
  expect(removeGround(flag)).toBe(false);
  expect(flag.data[3]).toBe(255);
  // White squares at the edge are no loss: on paper they look the same.
  const board = picture(80, 80, (x, y) => ((Math.floor(x / 20) + Math.floor(y / 20)) % 2 ? red : white));
  expect(removeGround(board)).toBe(true);
  expect(board.data[(10 * 80 + 30) * 4 + 3]).toBe(255);
});
