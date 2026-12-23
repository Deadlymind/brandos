"use client";
// The tab of the browser wears the brand as well: the mark becomes its icon,
// and on a phone the bar around the page takes on the colour.
import { useEffect } from "react";
import { iconCanvas, iconSvg } from "./drawn";
import type { Mark } from "./model";
import { useBrand } from "./state";

const usual = "/icon.svg";
/** As much of the square as in the small icons of the kit. */
const small = { size: 64, part: 0.62, most: 0.88, free: 0 };

async function iconOf(mark: Mark, main: string): Promise<string> {
  const svg = iconSvg(mark, main, small);
  // A very detailed drawing is quicker as pixels, and nobody can see the difference at this size.
  if (svg && svg.length < 60_000) return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  return (await iconCanvas(mark, main, small)).toDataURL("image/png");
}

function put(icon: string, colour: string): void {
  let bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!bar) {
    bar = document.createElement("meta");
    bar.name = "theme-color";
    document.head.append(bar);
  }
  if (bar.content !== colour) bar.content = colour;
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]')) {
    if (link.getAttribute("href") === icon) continue;
    link.type = icon.startsWith("data:image/png") ? "image/png" : "image/svg+xml";
    link.href = icon;
  }
}

export function Tab() {
  const { brand, own, ready } = useBrand();
  const { mark, colours } = brand;
  const [main] = colours;
  useEffect(() => {
    if (!ready) return;
    let watch: MutationObserver | undefined;
    let active = true;
    // Not at every step of a colour that is still being dragged.
    const timer = setTimeout(async () => {
      const icon = own ? await iconOf(mark, main).catch(() => usual) : usual;
      if (!active) return;
      put(icon, main);
      // Going to another page of this site brings the usual icon back into the head.
      watch = new MutationObserver(() => put(icon, main));
      watch.observe(document.head, { childList: true });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
      watch?.disconnect();
    };
  }, [mark, main, own, ready]);
  return null;
}
