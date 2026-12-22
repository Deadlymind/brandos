import { expect, test } from "vitest";
import { currentName, faceOf, faces, fitType, roughWidth, uploaded } from "./faces";

test("families of earlier versions keep working", () => {
  expect(currentName("DM Sans Variable")).toBe("DM Sans");
  expect(currentName("Space Grotesk Variable")).toBe("Space Grotesk");
  for (const id of ["DM Sans", "Space Grotesk", "Georgia", "Arial", "Verdana", "Times New Roman", "Courier New"]) expect(faceOf(id).id).toBe(id);
  expect(faceOf("Comic Sans").id).toBe("Schibsted Grotesk");
  expect(faceOf(uploaded).css).toContain("Brand upload");
});

test("the partner of every typeface exists", () => {
  for (const face of faces) expect(faceOf(face.partner).id).toBe(face.partner);
});

test("large type is made smaller until the longest word fits", () => {
  for (const face of faces) {
    for (const text of ["Slow Post", "Donaudampfschifffahrtsgesellschaft", "By rail, the long way round.", "M"]) {
      const size = fitType(text, 540, 92, 3, face);
      expect(size).toBeLessThanOrEqual(92);
      const longest = Math.max(...text.split(" ").map((word) => roughWidth(word, face)));
      expect(longest * size).toBeLessThanOrEqual(545);
    }
  }
  expect(fitType("Slow Post", 540, 92, 3)).toBe(92);
  // Fewer lines need smaller letters.
  expect(fitType("By rail, the long way round.", 540, 92, 1)).toBeLessThan(fitType("By rail, the long way round.", 540, 92, 3));
});

test("scripts without spaces may break after every sign", () => {
  expect(fitType("ゆっくり届く手紙の会社です", 540, 92, 3)).toBeGreaterThan(60);
});

test("nothing to set is no reason to fail", () => {
  expect(fitType("", 540, 92, 3)).toBe(92);
});
