// The site wears the brand: these variables go on the root element of every page.
import { inkOn, ratio, readable, soft, white } from "./colour";
import { faceOf } from "./faces";
import { type Brand, displayFace } from "./model";

export const paper = { light: "#ffffff", dark: "#161616" } as const;
const storage = "brandos.wear";

/** Like `inkOn`, with the softer black of this site where that is strong enough. */
const wordsOn = (ground: string): string => (inkOn(ground) !== white && ratio(ground, soft) >= 4.5 ? soft : inkOn(ground));

/** The contrast guard at work: a pale brand gets a darker tone for text on white, and a dark one a lighter tone on black. */
export function dress({ colours: [main], display, body, weight, upload }: Pick<Brand, "colours" | "display" | "body" | "weight" | "upload">): Record<string, string> {
  const face = displayFace({ display, upload });
  return {
    "--brand": main,
    "--on-brand": wordsOn(main),
    // The right page of the app's sign: black, unless the band is too dark for it.
    "--second-page": inkOn(main) === white && ratio(main, soft) >= 1.9 ? soft : "color-mix(in srgb, var(--on-brand) 45%, var(--brand))",
    "--brand-text-light": readable(main, paper.light),
    "--brand-text-dark": readable(main, paper.dark),
    "--brand-edge-light": readable(main, paper.light, 3),
    "--brand-edge-dark": readable(main, paper.dark, 3),
    "--display": face.css,
    "--display-weight": String(weight),
    "--display-scale": String(+face.scale.toFixed(3)),
    "--display-tight": `${face.tight}em`,
    "--display-low": `${+(face.low ?? 0).toFixed(3)}em`,
    "--display-axes": face.axes ?? "normal",
    "--body": faceOf(body).css,
  };
}

/** The same for the pages of the guide, which use all five colours. */
export function dressPages(brand: Brand): Record<string, string> {
  const face = displayFace(brand);
  const ink = brand.colours[3];
  return {
    ...Object.fromEntries(brand.colours.flatMap((colour, at) => [[`--c${at}`, colour], [`--o${at}`, inkOn(colour)]])),
    "--ink-on-white": readable(ink, "#ffffff", 7),
    "--line-on-white": readable(brand.colours[0], "#ffffff", 3),
    "--p-display": face.css,
    "--p-weight": String(brand.weight),
    "--p-axes": face.axes ?? "normal",
    "--p-body": faceOf(brand.body).css,
  };
}

/** Puts the brand on the page and remembers it for the next one. `null` forgets it. */
export function wear(brand: Brand | null, shown: Brand): void {
  const variables = dress(shown);
  for (const [name, value] of Object.entries(variables)) document.documentElement.style.setProperty(name, value);
  try {
    if (brand) localStorage.setItem(storage, JSON.stringify(variables));
    else localStorage.removeItem(storage);
  } catch {
    // Without storage the brand arrives a moment later, with the draft.
  }
}

/** Runs in the head of every page, before anything is painted. */
export const wearScript = `try{var w=JSON.parse(localStorage.getItem(${JSON.stringify(storage)})||"null"),d=document.documentElement;if(w){for(var k in w)d.style.setProperty(k,w[k]);d.setAttribute("data-restoring","")}}catch(e){}`;
