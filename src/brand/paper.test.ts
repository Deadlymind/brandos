import { expect, test } from "vitest";
import type { Pixels } from "@/files/sheet";
import { contentOf, paperOf, removeGround } from "./paper";
import { readPixels } from "./stencil";

type Paint = (x: number, y: number) => [number, number, number, number];
const picture = (width: number, height: number, paint: Paint): Pixels => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) data.set(paint(x, y), (y * width + x) * 4);
  return { width, height, data };
};
const alphaAt = ({ width, data }: Pixels, x: number, y: number) => data[(y * width + x) * 4 + 3];
const inside = (x: number, y: number, r: number) => Math.hypot(x - 20, y - 20) < r;

/** A red disc with a white eye on white paper, with one soft pixel at the rim. */
const sign = () => picture(40, 40, (x, y) => (inside(x, y, 4) ? [255, 255, 255, 255] : inside(x, y, 12) ? [216, 16, 31, 255] : inside(x, y, 13) ? [236, 136, 143, 255] : [254, 255, 253, 255]));

test("the paper around a logo goes, the white inside of it stays", () => {
  const logo = sign();
  expect(removeGround(logo)).toBe(true);
  expect(alphaAt(logo, 0, 0)).toBe(0);
  expect(alphaAt(logo, 20, 20)).toBe(255);
  expect(alphaAt(logo, 28, 20)).toBe(255);
  // The rim keeps its place but not the paper that was mixed into it.
  const rim = (20 * 40 + 32) * 4;
  expect(logo.data[rim + 3]).toBeGreaterThan(100);
  expect(logo.data[rim]).toBeGreaterThan(logo.data[rim + 1] + 100);
  expect(contentOf(logo)).toEqual({ x: 8, y: 8, width: 25, height: 25 });
});

test("coloured, mixed and empty edges are left alone", () => {
  const app = picture(20, 20, (x, y) => (Math.hypot(x - 10, y - 10) < 5 ? [255, 255, 255, 255] : [216, 16, 31, 255]));
  expect(paperOf(app)).toBeNull();
  expect(removeGround(app)).toBe(false);
  expect(removeGround(picture(20, 20, (x) => [x * 12, 200, 200, 255]))).toBe(false);
  expect(paperOf(picture(20, 20, () => [255, 255, 255, 0]))).toBeNull();
  // Paper is seldom quite even.
  expect(paperOf(picture(20, 20, (x, y) => [250 + ((x + y) % 5), 250, 248, 255]))).toMatchObject({ share: 1 });
});

test("an empty white sheet does not disappear", () => {
  const sheet = picture(12, 12, () => [255, 255, 255, 255]);
  expect(removeGround(sheet)).toBe(false);
  expect(alphaAt(sheet, 5, 5)).toBe(255);
});

test("a stencil cuts light details out", () => {
  const logo = sign();
  removeGround(logo);
  const stencil = readPixels(logo).stencil as Pixels;
  expect(alphaAt(stencil, 28, 20)).toBe(255);
  expect(alphaAt(stencil, 20, 20)).toBe(0);
  expect(alphaAt(stencil, 0, 0)).toBe(0);
});

test("pale and white logos still give a stencil, photographs do not", () => {
  const stencilOf = (pixels: Pixels) => readPixels(pixels).stencil;
  const yellow = stencilOf(picture(30, 30, (x) => (x < 15 ? [255, 235, 120, 255] : [0, 0, 0, 0]))) as Pixels;
  expect(alphaAt(yellow, 3, 3)).toBe(255);
  const white = stencilOf(picture(30, 30, (x) => (x < 15 ? [255, 255, 255, 255] : [0, 0, 0, 0]))) as Pixels;
  expect(alphaAt(white, 3, 3)).toBe(255);
  expect(alphaAt(white, 25, 3)).toBe(0);
  expect(stencilOf(picture(30, 30, (x, y) => [x * 6, y * 6, 140, 255]))).toBeNull();
  expect(stencilOf(picture(4, 4, () => [0, 0, 0, 0]))).toBeNull();
});

test("one colour is told from several", () => {
  const logo = sign();
  removeGround(logo);
  expect(readPixels(logo).plain).toBe(false);
  expect(readPixels(picture(20, 20, (x) => (x < 10 ? [216, 16, 31, 255] : [0, 0, 0, 0]))).plain).toBe(true);
});

test("yellow letters that take most of the edge are no paper", () => {
  const yellow: [number, number, number, number] = [255, 210, 31, 255];
  const word = picture(100, 40, (x) => (x % 25 < 18 ? yellow : [255, 255, 255, 255]));
  expect(paperOf(word)?.colour).toEqual([255, 255, 255]);
  expect(removeGround(word)).toBe(true);
  expect([alphaAt(word, 5, 20), alphaAt(word, 21, 20)]).toEqual([255, 0]);
  // All around the logo a coloured ground is paper as well.
  const note = picture(60, 60, (x, y) => (Math.hypot(x - 30, y - 30) < 15 ? [20, 20, 20, 255] : [255, 240, 150, 255]));
  expect(removeGround(note)).toBe(true);
  expect([alphaAt(note, 3, 3), alphaAt(note, 30, 30)]).toEqual([0, 255]);
});

test("a JPEG leaves no crumbs around the logo", () => {
  const crumbs = picture(200, 120, (x, y) => (Math.hypot(x - 100, y - 60) < 40 ? [11, 87, 208, 255] : (x === 20 || x === 21) && y === 20 ? [235, 238, 214, 255] : [255, 255, 255, 255]));
  expect(removeGround(crumbs)).toBe(true);
  expect([alphaAt(crumbs, 20, 20), alphaAt(crumbs, 100, 60)]).toEqual([0, 255]);
  expect(contentOf(crumbs)).toMatchObject({ x: 61, y: 21 });
});
