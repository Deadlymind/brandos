// Runs before the build: fetches the typefaces as TrueType files, one for each
// weight, into public/type/. The pages use the smaller web fonts that Next.js
// serves; these files are for the PDF, which can only hold TrueType or
// OpenType, and for the brand kit. They are not kept in the repository.
import { mkdir, readdir, writeFile } from "node:fs/promises";

const folder = "public/type";
const all = [400, 500, 600, 700, 800];
const upTo700 = all.slice(0, 4);
const families = [
  { file: "schibsted-grotesk", query: "Schibsted Grotesk", weights: all, home: "schibstedgrotesk" },
  // Two drawings of the same family: fine lines for headlines, sturdy ones for text.
  { file: "bodoni-moda", query: "Bodoni Moda", axis: "opsz", at: 96, weights: all, home: "bodonimoda" },
  { file: "bodoni-moda-text", query: "Bodoni Moda", axis: "opsz", at: 11, weights: [400, 700] },
  { file: "bitter", query: "Bitter", weights: all, home: "bitter" },
  { file: "oswald", query: "Oswald", weights: upTo700, home: "oswald" },
  { file: "nunito", query: "Nunito", weights: all, home: "nunito" },
  { file: "jetbrains-mono", query: "JetBrains Mono", weights: all, home: "jetbrainsmono" },
  { file: "dm-sans", query: "DM Sans", weights: all, home: "dmsans" },
  { file: "space-grotesk", query: "Space Grotesk", weights: upTo700, home: "spacegrotesk" },
];

/** A few tries with growing pauses, because one slow answer should not stop a release. */
async function get(address) {
  for (let turn = 1; ; turn += 1) {
    try {
      const response = await fetch(address, { signal: AbortSignal.timeout(30_000) });
      if (response.ok) return response;
      throw new Error(`${response.status}`);
    } catch (error) {
      if (turn === 5) throw new Error(`${address}: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, turn * 1500));
    }
  }
}

const kept = await readdir(folder).catch(() => []);
const wanted = families.flatMap(({ file, weights, home }) => [...weights.map((weight) => `${file}-${weight}.ttf`), ...(home ? [`${file}-licence.txt`] : [])]);
if (wanted.every((name) => kept.includes(name))) {
  console.log(`type: ${wanted.length} files are there already`);
} else {
  await mkdir(folder, { recursive: true });
  let size = 0;
  await Promise.all(
    families.map(async ({ file, query, axis, at, weights, home }) => {
      const list = weights.map((weight) => (axis ? `${at},${weight}` : weight)).join(";");
      const style = await get(`https://fonts.googleapis.com/css2?family=${query.replaceAll(" ", "+")}:${axis ? `${axis},` : ""}wght@${list}`).then((response) => response.text());
      const faces = [...style.matchAll(/font-weight:\s*(\d+);\s*src:\s*url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf)\)/g)];
      if (faces.length !== weights.length) throw new Error(`${query}: ${faces.length} TrueType files instead of ${weights.length}`);
      for (const [, weight, address] of faces) {
        const bytes = new Uint8Array(await get(address).then((response) => response.arrayBuffer()));
        if (bytes[0] !== 0 || bytes[1] !== 1) throw new Error(`${query} ${weight} is not a TrueType file`);
        size += bytes.length;
        await writeFile(`${folder}/${file}-${weight}.ttf`, bytes);
      }
      if (home) await writeFile(`${folder}/${file}-licence.txt`, await get(`https://raw.githubusercontent.com/google/fonts/main/ofl/${home}/OFL.txt`).then((response) => response.text()));
    }),
  );
  console.log(`type: fetched ${wanted.length} files, ${(size / 1e6).toFixed(1)} MB`);
}
