import { expect, test } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { specimenOf } from "./letters";

const languages = readdirSync("public/locales").map((file) => file.replace(".json", ""));
const lettersOf = (language: string) => specimenOf(language).lines.join("").replace(/[\s|]/g, "");

test("every language of this site finds its own letters in the specimen", () => {
  expect(languages.length).toBe(19);
  for (const language of languages.filter((one) => !["ja", "ko", "zh"].includes(one))) {
    const shown = new Set(lettersOf(language));
    const used = new Map<string, number>();
    // The words of the interface show which letters are in daily use. Marks and rare loan letters may be missing.
    for (const text of Object.values(JSON.parse(readFileSync(`public/locales/${language}.json`, "utf8")) as Record<string, string>)) {
      for (const letter of text.normalize("NFC").toLocaleLowerCase(language)) if (/\p{L}/u.test(letter)) used.set(letter, (used.get(letter) ?? 0) + 1);
    }
    const all = [...used.values()].reduce((sum, count) => sum + count, 0);
    const missing = [...used].filter(([letter]) => !shown.has(letter)).reduce((sum, [, count]) => sum + count, 0);
    // Vietnamese puts its tones on top of these letters, which makes over a hundred more.
    expect(missing / all, `${language} misses ${[...used.keys()].filter((letter) => !shown.has(letter)).join(" ")}`).toBeLessThan(language === "vi" ? 0.2 : 0.005);
  }
});

test("no letter is shown twice, and capitals come with their small letters", () => {
  for (const language of ["en", ...languages]) {
    const letters = [...lettersOf(language)];
    expect(letters.filter((letter, at) => letters.indexOf(letter) !== at), language).toEqual([]);
    for (const letter of letters.filter((one) => /\p{Lu}/u.test(one))) expect(letters, `${language} ${letter}`).toContain(letter.toLocaleLowerCase(language));
  }
  expect(specimenOf("en")).toEqual({ pair: "Aa", lines: ["ABCDEFGHIJKLM|NOPQRSTUVWXYZ", "abcdefghijklm|nopqrstuvwxyz", "0123456789 &?!%@"] });
  expect(specimenOf("ru").pair).toBe("Бб");
});
