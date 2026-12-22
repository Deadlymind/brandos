import { expect, test } from "vitest";
import { setDictionary } from "@/i18n";
import { borrows, currentName, faceOf, faces, fitType, hang, lineOf, lowOf, roughWidth, tightOf, uploaded } from "./faces";

test("families of earlier versions keep working", () => {
  expect(currentName("DM Sans Variable")).toBe("DM Sans");
  expect(currentName("Space Grotesk Variable")).toBe("Space Grotesk");
  for (const id of ["DM Sans", "Space Grotesk", "Georgia", "Arial", "Verdana", "Times New Roman", "Courier New"]) expect(faceOf(id).id).toBe(id);
  expect(faceOf("Comic Sans").id).toBe("Schibsted Grotesk");
  expect(faceOf(uploaded).css).toContain("Brand upload");
});

test("it is known which families have to borrow letters", () => {
  const lenders = (words: string) => faces.filter((face) => borrows(face, words)).map((face) => face.id);
  expect(lenders("Żółw & Söhne, façade, 09:00!")).toEqual([]);
  expect(lenders("Медленная почта")).toEqual(["Schibsted Grotesk", "Bodoni Moda", "DM Sans", "Space Grotesk"]);
  expect(lenders("Thư chậm")).toEqual(["Schibsted Grotesk", "Bodoni Moda", "DM Sans"]);
  expect(lenders("Kite® & Co ✓ 100 %")).toEqual([]);
  expect(lenders("Slow 🐌")).toEqual(faces.filter((face) => face.file).map((face) => face.id));
  // The families of the device are not known well enough to say anything about them.
  expect(lenders("بريد بطيء")).toEqual(faces.filter((face) => face.file).map((face) => face.id));
  expect(borrows(faceOf(uploaded), "ゆっくり")).toBe(false);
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
      expect(longest * size).toBeLessThanOrEqual(540);
    }
  }
  expect(fitType("Slow Post", 540, 92, 3)).toBe(92);
  // Fewer lines need smaller letters.
  expect(fitType("By rail, the long way round.", 540, 92, 1)).toBeLessThan(fitType("By rail, the long way round.", 540, 92, 3));
});

test("the width of a line is known before the browser has drawn it", () => {
  // Measured in Chrome, in the bold of the first family with its tight spacing. Too wide is safe, too narrow is not.
  for (const [text, width] of [["Never", 2.73], ["Typography", 5.45], ["Clear space", 5.32], ["Colour pairs", 5.44], ["On the street", 5.72]] as const) {
    expect(roughWidth(text) / width, text).toBeGreaterThan(0.99);
    expect(roughWidth(text) / width, text).toBeLessThan(1.04);
  }
  // The two widest letters of Hindi and Bengali, from the measures of their fonts in bold.
  expect(roughWidth("अआ")).toBeGreaterThan(1.9);
  expect(roughWidth("🐌")).toBeGreaterThan(1.2);
  expect(roughWidth("অআ")).toBeGreaterThan(2.15);
  // Cyrillic letters that come from the device may be wide ones.
  expect(roughWidth("Типографика")).toBeGreaterThan(roughWidth("Типографика", faceOf("Nunito")) * 1.15);
  // Signs above a letter take no room of their own.
  expect(roughWidth("Äpfel")).toBeCloseTo(roughWidth("Apfel"));
  // Every letter of a monospaced family is as wide as the next.
  expect(roughWidth("iii", faceOf("JetBrains Mono"))).toBeCloseTo(roughWidth("MMM", faceOf("JetBrains Mono")));
});

test("letters that hold hands are not pushed together", () => {
  expect(tightOf("Voice", faces[0])).toBe(-0.045);
  for (const text of ["الصوت", "आवाज़", "কণ্ঠ"]) expect(tightOf(text, faces[0]), text).toBe(0);
  for (const text of ["品牌", "タイポ", "서체"]) expect(tightOf(text, faces[0]), text).toBe(-0.02);
  // One word of such a script decides for its whole line.
  expect(fitType("Slow الصوت Post", 400, 200, 1)).toBeLessThan(fitType("Slow Sound Post", 400, 200, 1) * 1.05);
});

test("very large type begins on the line of the small text", () => {
  const by = (text: string, id = "Schibsted Grotesk") => hang(text, faceOf(id));
  const [upright, curved, other] = faceOf("Schibsted Grotesk").edge ?? [];
  for (const text of ["Never", "How it works", "Il marchio", "незабудка"]) expect(by(text), text).toBe(upright);
  for (const text of ["Clear space", "Slow Post", "Особый знак"]) expect(by(text), text).toBe(curved);
  for (const text of ["The mark", "Voice", "Жук"]) expect(by(text), text).toBe(other);
  // Accents and spaces change nothing, in one piece or in two.
  for (const text of ["Écran", "E\u0301cran", " Ecran"]) expect(by(text), text).toBe(upright);
  // Every family has its own measures.
  for (const face of faces) expect(face.edge?.length, face.id).toBe(3);
  expect(by("Never", "Verdana")).toBeGreaterThan(by("Never", "Bodoni Moda") * 3);
  // Letters that nobody has measured stay where they are, and so do fonts from before they were measured.
  for (const text of ["", "9:00", "الصوت", "品牌", "आवाज़", "🐌"]) expect(by(text), text).toBe(0);
  expect(by("Never", uploaded)).toBe(0);
  // On pages that are read from the right this is where the line ends.
  setDictionary("ar", {});
  expect(by("Never")).toBe(0);
  setDictionary("en", {});
});

test("letters that reach deep get more room below their line", () => {
  // Line and depth of three families as Chrome measures them.
  expect(lowOf(0.98, 0.26, 0.2)).toBeCloseTo(faceOf("Schibsted Grotesk").low ?? 0);
  expect(lowOf(1.19, 0.29, 0.2)).toBeCloseTo(faceOf("Oswald").low ?? 0);
  expect(lowOf(1.13, 0.4, 0.26)).toBeCloseTo(faceOf("Bodoni Moda").low ?? 0, 1);
  // Broken numbers in a font file cannot tear a page apart.
  expect(lowOf(5, 0, 3)).toBe(0.4);
  expect(lowOf(0, 4, 0)).toBe(0);
});

test("lines stand as close as their letters allow", () => {
  expect(lineOf("Calm Warm Exact")).toBe(0.94);
  // A "p" above the dot of an "i".
  expect(lineOf("Happy and kind")).toBe(1);
  expect(lineOf("Happy and kind", faceOf("Oswald"))).toBeCloseTo(1.09);
  // Accents on capitals are the tallest of all, whichever way they are written.
  expect(lineOf("Müde Über")).toBeGreaterThan(lineOf("Müde Ober"));
  expect(lineOf("\u00dcber")).toBe(lineOf("U\u0308ber"));
  expect(lineOf("Tạo cẩm nang")).toBeGreaterThan(1.1);
  expect(lineOf("هادئ دافئ دقيق")).toBe(1.3);
  for (const text of ["使い方", "사용 방법", "使用方法"]) expect(lineOf(text), text).toBe(1.12);
});

test("very large type stays inside its height", () => {
  for (const face of faces) {
    const size = fitType(["Patient", "Happy", "Exact"], 540, 150 * face.scale, 3, face, 478);
    expect(3 * lineOf("Patient Happy Exact", face) * size, face.id).toBeLessThanOrEqual(478);
    expect(size, face.id).toBeGreaterThan(90);
  }
  // Every entry of a list has a line of its own, an empty one as well.
  expect(fitType(["a", "", "b"], 540, 150, 3)).toBe(150);
  expect(fitType(["a", "b", "c"], 540, 150, 2)).toBeLessThan(20);
});

test("scripts without spaces may break after every sign", () => {
  expect(fitType("ゆっくり届く手紙の会社です", 540, 92, 3)).toBeGreaterThan(60);
});

test("nothing to set is no reason to fail", () => {
  expect(fitType("", 540, 92, 3)).toBe(92);
});
