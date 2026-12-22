// Which letters of a text stand side by side. Between two spaces that is
// usually a whole word. But a word can go on in the next line, and on a page
// that is read from the right the full stop of an English sentence stands at
// the other end of its last word.
import { coloured, joined } from "./sheet";

export type Letter = { sign: string; left: number; right: number; top: number; bottom: number };
/** `back`: from right to left. `goesOn`: the next run belongs to the same word. */
export type Run = { letters: Letter[]; back: boolean; goesOn: boolean };

/** Signs that turn around where they are read from the right. */
const turned: Record<string, string> = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<", "«": "»", "»": "«", "‹": "›", "›": "‹" };

const inLine = (one: Letter, next: Letter): boolean => Math.abs(one.top - next.top) <= 1;
const touch = (one: Letter, next: Letter): boolean => inLine(one, next) && next.left <= one.right + 1 && next.right >= one.left - 1;
/** Whether reading goes to the left from one letter to the next. */
const goesLeft = (one?: Letter, next?: Letter): boolean => Boolean(one && next && inLine(one, next) && next.left + next.right < one.left + one.right);

/** Takes the letters in the order they are read, with null for every space. */
export function runsOf(signs: readonly (Letter | null)[]): Run[] {
  const runs: Run[] = [];
  let last: Letter | null = null;
  for (const sign of signs) {
    const run = runs.at(-1);
    if (sign && last && run) {
      if (touch(last, sign)) run.letters.push(sign);
      else {
        run.goesOn = true;
        runs.push({ letters: [sign], back: false, goesOn: false });
      }
    } else if (sign) runs.push({ letters: [sign], back: false, goesOn: false });
    last = sign;
  }
  return runs.map(({ letters, goesOn }, at) => {
    const [first] = letters;
    // A sign on its own takes the direction of its neighbours.
    const back = letters.length > 1 ? goesLeft(first, letters.at(-1)) : goesLeft(runs[at - 1]?.letters.at(-1), first) || goesLeft(first, runs[at + 1]?.letters[0]);
    // Scripts with joined letters and emoji are drawn as whole words. Everything else is put into the order of the page.
    const text = letters.map(({ sign }) => sign).join("");
    if (!back || joined.test(text) || coloured.test(text)) return { letters, back, goesOn };
    return { letters: letters.map((one) => ({ ...one, sign: turned[one.sign] ?? one.sign })).reverse(), back, goesOn };
  });
}
