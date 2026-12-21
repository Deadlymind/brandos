import { hex, rgb } from "./colour";
import { ToolError } from "./errors";

export const sets = [
  ["#ad3d2b", "#f49a65", "#f5e8ce", "#313832", "#aaba96"],
  ["#183f38", "#d4f46f", "#e6ede0", "#314842", "#30ae82"],
  ["#3b32a1", "#d5c6f8", "#f8d151", "#1b1d36", "#ec749f"],
];
export const fonts = [
  "Georgia",
  "Space Grotesk Variable",
  "DM Sans Variable",
  "Arial",
  "Courier New",
  "Verdana",
  "Times New Roman",
];
export const roles = ["Primary", "Accent", "Light", "Ink", "Support"];
export const sheets = [
  "Identity",
  "Usage & type",
  "Colour pairs",
  "Applications",
];
export const custom = "Custom";
export type Project = {
  brand: string;
  tagline: string;
  notes: string;
  colors: string[];
  font: string;
  body: string;
  weight: number;
  logo: string | null;
  face: { name: string; data: string } | null;
};
export const starter: Project = {
  brand: "Solera",
  tagline: "Objects for slow mornings.",
  notes:
    "Give the symbol one full petal of space. Use the full wordmark on light backgrounds. Keep the original proportions and avoid outlines.",
  font: "Georgia",
  body: "DM Sans Variable",
  weight: 700,
  colors: sets[0],
  logo: null,
  face: null,
};
export function projectText(s: Project) {
  return JSON.stringify({ format: "brandos", version: 1, ...s });
}
export function parseProject(text: string): Project {
  const invalid = new ToolError("Choose a valid BrandOS project file.");
  if (text.length > 16e6) throw invalid;
  let obj: Project & { format: unknown; version: unknown };
  try {
    obj = JSON.parse(text);
  } catch {
    throw invalid;
  }
  if (!obj || obj.format !== "brandos" || obj.version !== 1) throw invalid;
  const { brand, tagline, notes, colors, font, body, weight, logo, face } = obj;
  const allowed = face ? [...fonts, custom] : fonts;
  if (
    typeof brand !== "string" ||
    brand.length > 36 ||
    typeof tagline !== "string" ||
    tagline.length > 66 ||
    typeof notes !== "string" ||
    notes.length > 200 ||
    !Array.isArray(colors) ||
    colors.length !== 5 ||
    !colors.every(
      (c) => typeof c === "string" && c.length === 7 && hex(c) === c,
    ) ||
    !allowed.includes(font) ||
    !allowed.includes(body) ||
    ![400, 500, 600, 700, 800].includes(weight) ||
    (logo !== null &&
      (typeof logo !== "string" ||
        logo.length > 9e6 ||
        !/^data:image\/png;base64,iVBORw0KGgo[\w+/]+=*$/.test(logo))) ||
    (face !== null &&
      (!face ||
        typeof face.name !== "string" ||
        face.name.length > 70 ||
        typeof face.data !== "string" ||
        face.data.length > 6e6 ||
        !/^[\w+/]+={0,2}$/.test(face.data)))
  )
    throw invalid;
  return {
    brand,
    tagline,
    notes,
    colors,
    font,
    body,
    weight,
    logo,
    face: face ? { name: face.name, data: face.data } : null,
  };
}
export function paletteExport(
  s: Project,
  css: boolean,
  label: (role: string) => string = (role) => role,
) {
  const colors = s.colors.map((c, i) => ({
    name: "brand-" + roles[i].toLowerCase(),
    label: label(roles[i]),
    hex: c,
    rgb: rgb(c),
  }));
  if (css)
    return (
      ":root {\n" +
      colors.map((c) => "  --" + c.name + ": " + c.hex + ";").join("\n") +
      "\n}\n"
    );
  return JSON.stringify({ name: s.brand, colors }, null, 2);
}
export function swapPrimary(colors: string[], i: number) {
  const copy = colors.slice();
  [copy[0], copy[i]] = [copy[i], copy[0]];
  return copy;
}
