import { expect, test } from "vitest";
import { first, palettes } from "./model";
import { fromBase64, oldDraft, parseProject, type Project, projectText, toBase64, toProject } from "./project";

const dot = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const outline = { kind: "svg" as const, width: 24, height: 12, main: "#0b57d0", shapes: [{ d: "M0 0H24V12H0Z", fill: "brand" }, { d: "M4 4L8 8", fill: null, stroke: "#ffffff", line: 2, cap: "round" as const }] };
/** A project file of the first version, as it was saved in 2026. */
const old = { format: "brandos", version: 1, brand: "彩り", tagline: "A\nB", notes: "Keep it.", colors: palettes[0], logo: null, face: null, font: "Space Grotesk Variable", body: "Georgia", weight: 800, pages: ["cover"] };

const whole = async (): Promise<Project> => ({ ...(await toProject(first)), name: "Kite & Co", tagline: "", notes: "One\nTwo", voice: ["Slow", ...Array.from({ length: 8 }, () => null)], web: "kite.example", address: "1 High Street", named: true, colours: palettes[2], display: "Bodoni Moda", body: "DM Sans", weight: 600, space: 0.4, smallest: 12, logo: outline });

test("everything comes back from a saved project", async () => {
  const project = await whole();
  expect(parseProject(projectText(project))).toEqual(project);
  const withFont: Project = { ...project, display: "Custom", font: { name: "Own", data: "AAEAAA==" }, logo: { kind: "png", data: dot } };
  expect(parseProject(projectText(withFont))).toEqual(withFont);
});

test("the sample stays open for the language of the next visitor", async () => {
  const project = parseProject(projectText(await toProject(first)));
  expect(project).toMatchObject({ name: null, tagline: null, notes: null, logo: { kind: "sample", id: "snail" } });
});

test("projects of the first version open", () => {
  const project = parseProject(JSON.stringify(old));
  expect(project).toMatchObject({ name: "彩り", tagline: "A\nB", notes: "Keep it.", display: "Space Grotesk", body: "Georgia", weight: 700, colours: palettes[0], logo: { kind: "sample", id: "flower" }, font: null });
  expect(project.voice).toHaveLength(9);
  expect(parseProject(JSON.stringify({ ...old, logo: dot, face: { name: "Test.ttf", data: "AA==" }, font: "Custom" }))).toMatchObject({ display: "Custom", logo: { kind: "png", data: dot }, font: { name: "Test.ttf", data: "AA==" } });
});

test("files that are not a project, or are one with something wrong in it, are refused", async () => {
  const good = JSON.parse(projectText(await whole()));
  const wrong: Record<string, unknown>[] = [
    { format: "other" },
    { name: 1 },
    { name: "x".repeat(37) },
    { notes: "x".repeat(201) },
    { voice: ["one"] },
    { colours: ["#123456"] },
    { colours: ["red", ...palettes[0].slice(1)] },
    { display: "Comic Sans" },
    { display: "Custom" },
    { weight: 10_000 },
    { space: 9 },
    { smallest: "8" },
    { logo: "https://invalid.test/logo.svg" },
    { logo: { kind: "png", data: "data:image/svg+xml;base64,AAAA" } },
    { logo: { kind: "sample", id: "dragon" } },
    { logo: { ...outline, shapes: [{ d: 'M0 0"/><script>', fill: null }] } },
    { logo: { ...outline, shapes: [{ d: "M0 0", fill: "url(#a)" }] } },
    { font: { name: "New", data: "data:font/ttf,..." } },
  ];
  expect(() => parseProject(JSON.stringify(good))).not.toThrow();
  for (const patch of wrong) expect(() => parseProject(JSON.stringify({ ...good, ...patch }))).toThrow("valid BrandOS project");
  for (const text of ["", "[]", "null", "nothing", "{}"]) expect(() => parseProject(text)).toThrow("valid BrandOS project");
  expect(() => parseProject(JSON.stringify({ ...good, version: 3 }))).toThrow("newer BrandOS");
});

test("a draft of the first version is only kept when somebody had worked on it", () => {
  const untouched = JSON.stringify({ ...old, brand: "Northfold" });
  expect(oldDraft(untouched, "brand,tagline,notes")).toBeNull();
  expect(() => oldDraft("{", null)).toThrow("Choose a valid");
  expect(oldDraft(JSON.stringify(old), "tagline,notes")).toMatchObject({ name: "彩り", tagline: null, notes: null });
  expect(oldDraft(JSON.stringify({ ...old, colors: palettes[1] }), "brand,tagline,notes")).toMatchObject({ name: null, colours: palettes[1] });
});

test("files survive the way through text, whatever their size", async () => {
  const bytes = Uint8Array.from({ length: 70_001 }, (_, at) => (at * 7) % 256);
  const back = fromBase64(await toBase64(new Blob([bytes])), "font/sfnt");
  expect(new Uint8Array(await back.arrayBuffer())).toEqual(bytes);
  expect(back.type).toBe("font/sfnt");
});
