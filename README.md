![The first page of BrandOS wearing the brand of a made-up postal service: a red page with a white snail and the lines of its clear space](.github/screenshot.jpg)

# BrandOS

Turn a logo into a brand guide. [Open BrandOS](https://brandos.deadlymind.com)

You bring a logo. BrandOS reads its colours, lays out 22 pages in the manner of the standards manuals of the 1970s, and packs everything a small company needs into one ZIP. It runs in the browser, costs nothing and uploads nothing.

## What it does

- **The page wears your brand.** Pick a mark, a colour and a typeface, or drop your own logo. The header, the buttons, the headings, the icon in the browser's tab and every plate below change at once, and stay readable whatever colour you choose.
- **The guide is the workspace.** Spreads lie open on a table, the settings are the contents page beside them, and all pages lie below on a contact strip. Names, sentences and rules can be written on the page itself.
- **Clear space and misuse, drawn from the real logo.** Seven wrong examples that make sense for it: stretched, turned, recoloured, drowned, crowded, with effects or cut off. A ring is not turned, because nobody would notice.
- **The truth about your logo.** Black and white versions keep the figure on a coloured ground, pale logos turn black on white, and a photograph keeps its own colours, because nothing of it could be recognised in one. The guide says which of these is the case.
- **Colour pairs.** Every colour on every other one with its contrast ratio, and which pairs may carry text.
- **A specimen in your letters.** The typography page shows the alphabet of the language you read the site in: Ä, Ö and Ü in German, or Cyrillic, Arabic, Devanagari and kana where they are at home.
- **Voice.** Three adjectives, three sentences you would write and three you would not.
- **The brand at work.** Letterhead, envelope, cards, website, phone, shop front, hanging sign and van.
- **Brand kit.** Logos as SVG and PNG in colour, black and white, with and without the name; avatar, covers, post, story and link preview; a favicon set; colours as CSS, design tokens, JSON and Adobe swatches; the fonts with their licences; the guide as a PDF; a readme.
- **Single files.** Any spread as PNG or SVG, the PDF, the colour files, and a project file that opens on another computer.
- **Send it on.** Hand the logo or the colours to another Loadout app without saving them first.

Logos can be SVG, PNG, JPG, WebP, AVIF, GIF or BMP. Fonts can be TTF, OTF, WOFF or WOFF2. The site speaks 20 languages, and in Arabic and Urdu the guide and its files are laid out from right to left. It has a light and a dark theme, and works on phones and without a connection.

## Privacy

There is no server behind it, no account and no tracking. Logos, fonts and finished files stay in the browser. A draft is kept on your device and can be cleared on the privacy page.

## Two designs

Two designs of this app live at the same address: the classic one, which visitors see first, and this new one. The button in the header changes between them, and a cookie remembers the choice. The branch `new-design` holds the finished state of the new design, [`main`](https://github.com/Deadlymind/brandos/tree/main) the classic one. `.github/workflows/publish.yml` on `main` builds both and publishes them together, and `src/design/` explains how the change works.

A brand that the classic design has saved opens here as well, as a copy. The classic design keeps its own.

## How it is built

A static site made with Next.js, React and TypeScript. The interesting parts have no dependencies:

- **One layout for screen, thumbnail, PDF, SVG and PNG.** A page of the guide is HTML in which every measure is 1/600 of the page width (`src/manual`). `src/files/read.ts` reads the finished layout back from the browser, letter by letter, as a list of shapes, pictures and words. `pdf.ts`, `drawing.ts` and `paint.ts` turn that list into a PDF, an SVG or pixels. There is no second layout engine that could disagree with the first.
- **A PDF writer with real text.** `src/files/font.ts` reads TrueType, OpenType and WOFF, embeds only the glyphs that are used, and keeps the browser's kerning. Text can be searched and copied. Scripts that need shaping and fonts that must not be embedded are drawn instead.
- **Logos as outlines.** SVG files are cleaned of everything that could run or load, flattened by the browser itself, cut to their own edges and kept as plain paths (`src/brand/outlines.ts`). Pictures lose their white background without losing the white inside (`src/brand/paper.ts`), and get a stencil for versions in one colour (`src/brand/stencil.ts`).
- **A contrast guard.** The site takes over any colour, and `src/brand/colour.ts` finds the nearest tone in OKLCH that can still be read. The tests try hundreds of colours.
- **A list that cannot lie.** `src/bundle/list.ts` names the files of the kit. The first page shows this list, the kit is made from it, and a browser test compares the two.
- **No flash.** A small script in the head puts the stored brand on the page before anything is drawn.

## Development

Node.js 26 and npm.

```
npm ci
npm run dev      # http://localhost:3000
npm run check    # lint, types, unit tests and the static build in out/
npm run e2e      # the built site in Chrome
```

`npm run build` first fetches the typefaces for the PDF and the kit from Google Fonts into `public/type/`. In development, run `node scripts/type.mjs` once for the same effect.

Every push to a branch is checked on GitHub. A push to `main` publishes `out/`.

BrandOS is one of the free tools of [Loadout](https://deadlymind.com/en/loadout).
