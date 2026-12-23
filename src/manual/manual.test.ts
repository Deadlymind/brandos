import { expect, test } from "vitest";
import { pageCount, pagesOf, sections, spreadOf, spreads } from "./manual";
import { halves, tied } from "./parts";

test("the pages of the guide are counted like those of a book", () => {
  expect(pageCount).toBe(22);
  expect(spreads[0]).toMatchObject({ id: "cover", first: 1 });
  let next = 1;
  for (const spread of spreads) {
    expect(spread.first).toBe(next);
    next += spread.pages.length;
    // Left pages have even numbers.
    if (spread.pages.length === 2) expect(spread.first % 2).toBe(0);
  }
  expect(pagesOf(spreadOf("mark"))).toBe("2–3");
  expect(pagesOf(spreadOf("cover"))).toBe("1");
  expect(spreadOf("unknown")).toBe(spreads[0]);
});

test("the parts follow each other without a gap", () => {
  expect(sections.map(({ id, pages }) => `${id} ${pages}`)).toEqual(["name 1", "mark 2–7", "colour 8–11", "type 12–13", "voice 14–15", "work 16–22"]);
});

test("a long name is broken where both lines are about equally wide", () => {
  const letters = (text: string) => text.length;
  expect(halves("Stadtwerke Lüneburg Netzgesellschaft mbH", letters)).toEqual(["Stadtwerke Lüneburg", "Netzgesellschaft mbH"]);
  expect(halves("Kite & Co", letters)).toEqual(["Kite", "& Co"]);
  expect(halves("Donaudampfschifffahrtsgesellschaft", letters)).toBeNull();
});

test("numbers and their units stay on one line", () => {
  expect(tied("Never lower than 8 mm, or 25 % of it. Page 3, 4 or 5.")).toBe("Never lower than 8\u00a0mm, or 25\u00a0% of it. Page 3, 4\u00a0or 5.");
});
