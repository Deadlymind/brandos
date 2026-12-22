// A page as a list of things to draw, in the order they are painted. The
// guide is read into this form once and then written as a PDF or as pixels.
import type { Matrix, Segment } from "./path";

export type Tint = { hex: string; alpha: number };
export type Pixels = { width: number; height: number; data: Uint8ClampedArray };

export type Op =
  /** Opens a group: everything up to its end is moved by the matrix and cut at the outline. */
  | { kind: "begin"; matrix?: Matrix; clip?: Segment[] }
  | { kind: "end" }
  | { kind: "path"; path: Segment[]; rule?: "evenodd"; fill?: Tint; stroke?: Tint; line?: number; dash?: number[]; cap?: "butt" | "round" | "square"; join?: "miter" | "round" | "bevel" }
  /** A picture. The matrix takes the unit square, y pointing down, to its place. */
  | { kind: "image"; pixels: Pixels; matrix: Matrix }
  /** The same, but only its opacity counts and everything is painted in one colour. */
  | { kind: "stencil"; pixels: Pixels; matrix: Matrix; tint: Tint }
  | Word;

/** Letters that stand next to each other on one line. */
export type Word = {
  kind: "text";
  text: string;
  /** Start of the first letter on the baseline. */
  x: number;
  y: number;
  /** How far the text reaches, and the room above and below the baseline. */
  width: number;
  above: number;
  below: number;
  size: number;
  /** Width of every letter as the browser set it, with kerning and letter spacing. */
  steps: number[];
  family: string;
  weight: number;
  tint: Tint;
  /** The whole font setting in the notation of CSS, with the size in units of the page. */
  font: (size: number) => string;
  spacing: number;
};

export type Sheet = { title: string; width: number; height: number; ops: Op[] };
