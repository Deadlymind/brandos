import { expect, test } from "vitest";
import { paletteExport, parseProject, projectText, starter } from "./model";
import {
  displayedProject,
  draftDefaults,
  edited,
  sample,
  withLogo,
} from "./sample";

test("language changes follow only untouched sample fields", () => {
  const session = edited(sample, { tagline: starter.tagline, brand: "Ink" });
  const shown = displayedProject(session, (key) => {
    expect(key).toBe(starter.notes);
    return "Laissez de l’espace autour du symbole.";
  });
  expect(shown.brand).toBe("Ink");
  expect(shown.tagline).toBe(starter.tagline);
  expect(shown.notes).not.toBe(starter.notes);
  expect(session.project.notes).toBe(starter.notes);
  const imported = { project: parseProject(projectText(shown)) };
  expect(displayedProject(imported, () => "Encre")).toEqual(shown);
});

test("a local draft retains the logo instruction without changing its schema", () => {
  const pixel =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  const session = withLogo(sample, "Light.png", pixel, starter.colors);
  const text = projectText(session.project);
  expect(JSON.parse(text)).not.toHaveProperty("defaults");
  const project = parseProject(text);
  const defaults = draftDefaults(project, session.defaults?.join(",") ?? null);
  expect(defaults).toEqual(["notes"]);
  const restored = displayedProject(
    { project, defaults },
    () => "Conservez les proportions.",
  );
  expect(restored.brand).toBe("Light");
  expect(restored.tagline).toBe("");
  expect(restored.notes).toBe("Conservez les proportions.");
  expect(draftDefaults(project, null)).toEqual([]);
  const changed = edited(session, { notes: "Ink" });
  expect(displayedProject(changed, () => "Encre").notes).toBe("Ink");
});

test("localized palette labels preserve CSS identifiers and color data", () => {
  const original = JSON.parse(paletteExport(starter, false));
  const translate = (key: string) => (key === "Ink" ? "Encre" : key);
  const palette = JSON.parse(paletteExport(starter, false, translate));
  expect(palette.colors[3]).toEqual({ ...original.colors[3], label: "Encre" });
  expect(paletteExport(starter, true, translate)).toBe(
    paletteExport(starter, true),
  );
});
