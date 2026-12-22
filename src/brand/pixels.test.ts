import { expect, test } from "vitest";
import type { Pixels } from "@/files/sheet";
import { palette, rgb } from "./colour";
import { contentOf, groundOf, isOneColour, removeGround, stencilOf } from "./pixels";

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
  expect(groundOf(app)).toEqual([216, 16, 31]);
  expect(removeGround(app)).toBe(false);
  expect(removeGround(picture(20, 20, (x) => [x * 12, 200, 200, 255]))).toBe(false);
  expect(groundOf(picture(20, 20, () => [255, 255, 255, 0]))).toBeNull();
});

test("an empty white sheet does not disappear", () => {
  const sheet = picture(12, 12, () => [255, 255, 255, 255]);
  expect(removeGround(sheet)).toBe(false);
  expect(alphaAt(sheet, 5, 5)).toBe(255);
});

test("a stencil cuts light details out", () => {
  const logo = sign();
  removeGround(logo);
  const stencil = stencilOf(logo) as Pixels;
  expect(alphaAt(stencil, 28, 20)).toBe(255);
  expect(alphaAt(stencil, 20, 20)).toBe(0);
  expect(alphaAt(stencil, 0, 0)).toBe(0);
});

test("pale and white logos still give a stencil, photographs do not", () => {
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
  expect(isOneColour(logo, rgb("#d8101f"))).toBe(false);
  const plain = picture(20, 20, (x) => (x < 10 ? [216, 16, 31, 255] : [0, 0, 0, 0]));
  expect(isOneColour(plain, rgb(palette(plain.data)[0]))).toBe(true);
});
