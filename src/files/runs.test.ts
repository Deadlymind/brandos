import { expect, test } from "vitest";
import { type Letter, runsOf } from "./runs";

/** Letters of ten units each, from this place on to the right or to the left. */
const put = (text: string, from: number, way: 1 | -1 = 1, top = 0): Letter[] => [...text].map((sign, at) => ({ sign, left: from + at * 10 * way, right: from + at * 10 * way + 10, top, bottom: top + 20 }));
const shown = (signs: (Letter | null)[]) => runsOf(signs).map(({ letters, back, goesOn }) => [letters.map(({ sign }) => sign).join(""), letters[0].left, back, goesOn]);

test("words are what stands between two spaces", () => {
  expect(shown([...put("We", 0), null, null, ...put("open.", 30)])).toEqual([
    ["We", 0, false, false],
    ["open.", 30, false, false],
  ]);
  expect(runsOf([null])).toEqual([]);
});

test("the full stop of an English sentence is written where it stands on a page that is read from the right", () => {
  expect(shown([...put("time", 10), ...put(".", 0)])).toEqual([
    ["time", 10, false, true],
    [".", 0, true, false],
  ]);
  // The number sign of a colour does the same.
  expect(shown([...put("#", 60), ...put("D8101F", 0)])).toEqual([
    ["#", 60, true, true],
    ["D8101F", 0, false, false],
  ]);
});

test("brackets turn around with the direction, and only then", () => {
  // "(Slow Post)" on a page that is read from the right.
  expect(shown([...put("(", 100), ...put("Slow", 10), null, ...put("Post", 60), ...put(")", 0)]).map(([text]) => text)).toEqual([")", "Slow", "Post", "("]);
  expect(shown([...put("(Slow", 0), null, ...put("Post)", 60)]).map(([text]) => text)).toEqual(["(Slow", "Post)"]);
  // A list that is numbered with a bracket: "5)" becomes "(5", and stays one run.
  expect(shown([...put("5)", 40, -1)])).toEqual([["(5", 30, true, false]]);
});

test("an emoji of several signs is never taken apart", () => {
  const signs = [..."👩🏽‍🚀"].map((sign, at) => ({ sign, left: 10, right: at ? 10 : 40, top: 0, bottom: 20 }));
  expect(runsOf(signs)).toHaveLength(1);
  expect(runsOf(signs)[0].letters.map(({ sign }) => sign).join("")).toBe("👩🏽‍🚀");
});

test("a script with joined letters stays one word in the order it is read", () => {
  expect(shown([...put("(مرحبا).", 90, -1)])).toEqual([["(مرحبا).", 90, true, false]]);
  // Signs without a width of their own do not break a word.
  const [k, i] = put("कि", 0);
  expect(runsOf([k, { ...i, left: 10, right: 10 }])).toHaveLength(1);
});

test("a word goes on in the next line without a space", () => {
  expect(shown([...put("well-", 0), ...put("known", 0, 1, 24)])).toEqual([
    ["well-", 0, false, true],
    ["known", 0, false, false],
  ]);
});
