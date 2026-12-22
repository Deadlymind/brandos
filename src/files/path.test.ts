import { expect, test } from "vitest";
import { boundsOf, boxPath, chain, type Matrix, move, parsePath, scaleOf } from "./path";

const ends = (path: string) => parsePath(path).map((one) => (one.kind === "Z" ? "Z" : `${one.kind}${+one.x.toFixed(3)},${+one.y.toFixed(3)}`)).join(" ");

test("short and relative notations become absolute lines", () => {
  expect(ends("m10 10 5 0v5h-5z")).toBe("M10,10 L15,10 L15,15 L10,15 Z");
  expect(ends("M0,0L10-5.5.5")).toBe("M0,0 L10,-5.5");
  // After a "z" the pen stands where the outline began.
  expect(ends("M5 5h10v10zl1 1")).toBe("M5,5 L15,5 L15,15 Z L6,6");
});

test("curves of every kind end where they should", () => {
  expect(ends("M0 0C0 10 10 10 10 0S20-10 20 0")).toBe("M0,0 C10,0 C20,0");
  expect(ends("M0 0Q5 10 10 0T20 0")).toBe("M0,0 C10,0 C20,0");
  const [, , mirrored] = parsePath("M0 0Q5 10 10 0T20 0");
  expect(mirrored.kind === "C" && mirrored.y1 < 0).toBe(true);
});

test("arcs are round, also with flags that stand without spaces", () => {
  const circle = boundsOf(parsePath("M0 50A50 50 0 0 1 100 50A50 50 0 0 1 0 50Z"));
  expect(circle.x).toBeCloseTo(0, 1);
  expect(circle.y).toBeCloseTo(0, 1);
  expect(circle.width).toBeCloseTo(100, 1);
  expect(circle.height).toBeCloseTo(100, 1);
  expect(ends("M0 0a5 5 0 0110 0")).toBe(ends("M0 0a5 5 0 0 1 10 0"));
  expect(ends("M0 0A0 5 0 0 1 10 10")).toBe("M0,0 L10,10");
});

test("a damaged end does not spoil the beginning", () => {
  expect(ends("M0 0L10 10L5")).toBe("M0,0 L10,10");
  expect(ends("nonsense")).toBe("");
});

test("bounds follow the curve and not its handles", () => {
  const box = boundsOf(parsePath("M0 0C0 40 40 40 40 0"));
  expect(box).toMatchObject({ x: 0, y: 0, width: 40 });
  expect(box.height).toBeCloseTo(30, 6);
  expect(boundsOf([])).toEqual({ x: 0, y: 0, width: 0, height: 0 });
});

test("the inner change comes first", () => {
  const right: Matrix = [1, 0, 0, 1, 10, 0];
  const double: Matrix = [2, 0, 0, 2, 0, 0];
  const [first] = move(parsePath("M1 1"), chain(double, right));
  const [second] = move(parsePath("M1 1"), chain(right, double));
  expect(first).toEqual({ kind: "M", x: 22, y: 2 });
  expect(second).toEqual({ kind: "M", x: 12, y: 2 });
  expect(scaleOf([3, 0, 0, 12, 5, 5])).toBe(6);
});

test("boxes, sharp and round", () => {
  expect(boundsOf(parsePath(boxPath(5, 6, 20, 10)))).toEqual({ x: 5, y: 6, width: 20, height: 10 });
  const round = boundsOf(parsePath(boxPath(5, 6, 20, 10, 99)));
  expect(round.width).toBeCloseTo(20, 6);
  expect(round.height).toBeCloseTo(10, 6);
});
