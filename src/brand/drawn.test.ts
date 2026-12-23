import { expect, test } from "vitest";
import { iconSvg, logoSvg } from "./drawn";
import type { Mark } from "./model";

const face: Mark = { kind: "shapes", width: 40, height: 20, main: "#0b57d0", shapes: [{ d: "M0 0H40V20H0Z", fill: "brand" }, { d: "M10 5H20V15H10Z", fill: "#ffffff", out: true }, { d: "M25 5L35 15", fill: null, stroke: "#ffc800", line: 2, cap: "round", lineOut: true }] };
const icon = { part: 0.6, most: 1, free: 0 };
const photo: Mark = { kind: "picture", width: 10, height: 10, image: new Blob(), stencil: null, plain: false };

test("the logo keeps its colours, and follows the main colour where it had that", () => {
  const svg = logoSvg(face, "own", "#d8101f") ?? "";
  expect(svg).toContain('viewBox="0 0 40 20"');
  expect(svg).toContain('fill="#d8101f"');
  expect(svg).toContain('fill="#ffffff"');
  expect(svg).toContain('stroke="#ffc800" stroke-width="2" stroke-linecap="round"');
  expect(svg).not.toContain("brand");
});

test("in one colour, parts that lie on others are holes", () => {
  const svg = logoSvg(face, "#141414", "#d8101f") ?? "";
  expect(svg).toContain('<mask id="holes"');
  expect(svg).toContain('fill="#141414" mask="url(#holes)"');
  expect(svg).not.toContain("#d8101f");
  expect(svg).not.toContain("#ffc800");
  // White is painted in the mask, and black is what lets the ground through.
  expect(svg.match(/fill="#000000"/g)).toHaveLength(1);
  expect(svg.match(/stroke="#000000"/g)).toHaveLength(1);
});

test("a line keeps two parts of the same colour apart", () => {
  const two: Mark = { ...face, shapes: [{ d: "M0 0H20V20H0Z", fill: "#0b57d0" }, { d: "M20 0H40V20H20Z", fill: "#d8101f", apart: 0.5 }] };
  expect(logoSvg(two, "#000000", "#0b57d0")).toContain('<path d="M20 0H40V20H20Z" fill="none" stroke="#000000" stroke-width="1" stroke-linejoin="round"/><path d="M20 0H40V20H20Z" fill="#ffffff"/>');
  expect(logoSvg(two, "own", "#0b57d0")).not.toContain("stroke");
});

test("a logo that would be a blank square in one colour keeps its colours", () => {
  const full: Mark = { ...face, look: { most: "#0b57d0", blank: true } };
  for (const svg of [logoSvg(full, "#000000", "#d8101f"), iconSvg(full, "#d8101f", icon)]) {
    expect(svg).toContain('stroke="#ffc800"');
    expect(svg).not.toContain("mask");
  }
});

test("logos in one colour need no mask", () => {
  const svg = logoSvg({ kind: "sample", id: "nut" }, "#ffffff", "#d8101f") ?? "";
  expect(svg).not.toContain("mask");
  expect(svg.match(/fill="#ffffff"/g)).toHaveLength(1);
});

test("an icon is a square of the main colour with readable ink", () => {
  expect(iconSvg({ kind: "sample", id: "snail" }, "#ffc800", icon)).toMatch(/^<svg[^>]+viewBox="0 0 100 100"><path d="M0 0H100V100H0Z" fill="#ffc800"\/>.*fill="#000000"/);
});

test("pictures have no outlines", () => {
  expect(logoSvg(photo, "own", "#d8101f")).toBeNull();
  expect(iconSvg(photo, "#d8101f", icon)).toBeNull();
});
