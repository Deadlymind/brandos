// The table of contents: which page stands where.
import type { ComponentType } from "react";
import { BackCover, Cover, MarkPlate, MarkText, NeverEnd, NeverStart, SpacePlate, SpaceText } from "./pages-mark";
import { ColourBands, ColourPlate, PairMatrix, PairText } from "./pages-colour";
import { TypePlate, TypeText, VoicePlate, VoiceText } from "./pages-type";
import { Letterhead, PhoneScreen, Shopfront, Stationery, Street, Website } from "./pages-use";
import type { PageProps } from "./parts";

/** The part of the workspace that changes what is on a spread. */
export type Section = "name" | "mark" | "colour" | "type" | "voice" | "work";
export type Spread = {
  id: string;
  /** A text of the dictionary. */
  title: string;
  section: Section;
  /** One page for the covers, two for everything between them. */
  pages: readonly ComponentType<PageProps>[];
  /** Number of the first page, counted from the cover. */
  first: number;
};

const contents: readonly Omit<Spread, "first">[] = [
  { id: "cover", title: "Cover", section: "name", pages: [Cover] },
  { id: "mark", title: "The mark", section: "mark", pages: [MarkPlate, MarkText] },
  { id: "space", title: "Clear space", section: "mark", pages: [SpacePlate, SpaceText] },
  { id: "never", title: "Never", section: "mark", pages: [NeverStart, NeverEnd] },
  { id: "colour", title: "Colour", section: "colour", pages: [ColourPlate, ColourBands] },
  { id: "pairs", title: "Colour pairs", section: "colour", pages: [PairMatrix, PairText] },
  { id: "type", title: "Typography", section: "type", pages: [TypePlate, TypeText] },
  { id: "voice", title: "Voice", section: "voice", pages: [VoicePlate, VoiceText] },
  { id: "paper", title: "On paper", section: "work", pages: [Letterhead, Stationery] },
  { id: "screen", title: "On screen", section: "work", pages: [Website, PhoneScreen] },
  { id: "street", title: "On the street", section: "work", pages: [Shopfront, Street] },
  { id: "back", title: "Back cover", section: "work", pages: [BackCover] },
];

let page = 1;
export const spreads: readonly Spread[] = contents.map((spread) => {
  const first = page;
  page += spread.pages.length;
  return { ...spread, first };
});
export const pageCount = page - 1;

/** "4–5", or "1" for a page that stands alone. */
export const numbersOf = (first: number, last: number): string => (first === last ? String(first) : `${first}–${last}`);
export const pagesOf = ({ first, pages }: Spread): string => numbersOf(first, first + pages.length - 1);

/** The parts of the guide in the order of its pages, with the settings that belong to them. */
export const sections: readonly { id: Section; title: string; pages: string }[] = (
  [
    ["name", "Name"],
    ["mark", "The mark"],
    ["colour", "Colour"],
    ["type", "Typography"],
    ["voice", "Voice"],
    ["work", "At work"],
  ] as const
).map(([id, title]) => {
  const own = spreads.filter((spread) => spread.section === id);
  const last = own[own.length - 1];
  return { id, title, pages: numbersOf(own[0].first, last.first + last.pages.length - 1) };
});
export const spreadOf = (id: string): Spread => spreads.find((spread) => spread.id === id) ?? spreads[0];
