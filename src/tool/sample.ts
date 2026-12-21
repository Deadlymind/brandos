import { starter, type Project } from "./model";

const logoNotes =
  "Keep the original proportions and leave clear space around the logo.";
const fields = ["brand", "tagline", "notes"] as const;
type SampleField = (typeof fields)[number];

// Only the editor's own defaults follow the language. Imported projects and
// edits are literal, even when a user types the exact text of a sample.
export type Editable = {
  project: Project;
  defaults?: readonly SampleField[];
};
export const sample = { project: starter, defaults: fields };

export function displayedProject(
  { project, defaults }: Editable,
  translate: (key: string) => string,
): Project {
  if (!defaults?.length) return project;
  return {
    ...project,
    tagline: defaults.includes("tagline")
      ? translate(starter.tagline)
      : project.tagline,
    notes: defaults.includes("notes")
      ? translate(project.notes === logoNotes ? logoNotes : starter.notes)
      : project.notes,
  };
}

export function edited<T extends Editable>(session: T, patch: Partial<Project>) {
  return {
    ...session,
    project: { ...session.project, ...patch },
    defaults: session.defaults?.filter((key) => !Object.hasOwn(patch, key)),
  };
}

export function withLogo(
  { project, defaults }: Editable,
  filename: string,
  logo: string,
  colors: string[],
): Editable {
  return {
    project: {
      ...project,
      colors,
      logo,
      brand: defaults?.includes("brand")
        ? filename.replace(/\.[^.]*$/, "").slice(0, 36)
        : project.brand,
      tagline: defaults?.includes("tagline") ? "" : project.tagline,
      notes: defaults?.includes("notes") ? logoNotes : project.notes,
    },
    defaults: defaults?.filter((key) => key === "notes"),
  };
}

// A separate local marker keeps draft provenance out of project files.
export function draftDefaults(project: Project, marker: string | null) {
  const active = marker?.split(",");
  return fields.filter(
    (key) =>
      active?.includes(key) &&
      (project[key] === starter[key] ||
        (key === "notes" && project.notes === logoNotes)),
  );
}
