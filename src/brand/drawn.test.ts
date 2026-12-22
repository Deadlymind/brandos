import { expect, test } from "vitest";
import { iconSvg, logoSvg } from "./drawn";
import type { Mark } from "./model";

const face: Mark = { kind: "shapes", width: 40, height: 20, main: "#0b57d0", shapes: [{ d: "M0 0H40V20H0Z", fill: "brand" }, { d: "M10 5H20V15H10Z", fill: "#ffffff" }, { d: "M25 5L35 15", fill: null, stroke: "#ffc800", line: 2, cap: "round" }] };
const photo: Mark = { kind: "picture", width: 10, height: 10, image: new Blob(), stencil: null, plain: false };

test("the logo keeps its colours, and follows the main colour where it had that", () => {
  const svg = logoSvg(face, "own", "#d8101f") ?? "";
  expect(svg).toContain('viewBox="0 0 40 20"');
  expect(svg).toContain('fill="#d8101f"');
  expect(svg).toContain('fill="#ffffff"');
  expect(svg).toContain('stroke="#ffc800" stroke-width="2" stroke-linecap="round"');
  expect(svg).not.toContain("brand");
});

test("in one colour the white parts are holes", () => {
  const svg = logoSvg(face, "#141414", "#d8101f") ?? "";
  expect(svg).toContain('<mask id="holes"');
  expect(svg).toContain('fill="#141414" mask="url(#holes)"');
  expect(svg).not.toContain("#d8101f");
  expect(svg).not.toContain("#ffc800");
});

test("logos in one colour need no mask", () => {
  const svg = logoSvg({ kind: "sample", id: "nut" }, "#ffffff", "#d8101f") ?? "";
  expect(svg).not.toContain("mask");
  expect(svg.match(/fill="#ffffff"/g)).toHaveLength(1);
});

test("an icon is a square of the main colour with readable ink", () => {
  expect(iconSvg({ kind: "sample", id: "snail" }, "#ffc800", 0.6)).toMatch(/^<svg[^>]+viewBox="0 0 100 100"><path d="M0 0H100V100H0Z" fill="#ffc800"\/>.*fill="#141414"/);
});

test("pictures have no outlines", () => {
  expect(logoSvg(photo, "own", "#d8101f")).toBeNull();
  expect(iconSvg(photo, "#d8101f", 0.6)).toBeNull();
});
