# BrandOS

[Open BrandOS](https://brandos.deadlymind.com) · [More free tools](https://deadlymind.com/en/loadout)

Build a visual identity guide from a logo. Drop a logo to extract its palette. Edit colours, type and usage notes, then save your brand book as a PDF.

## Running locally

Use Node.js 26.15.1 and npm 12. Run `npm ci` and `npm run dev`, then open http://localhost:3000.

## Quality checks

Run `npm run check` for Biome lint, strict TypeScript, Vitest and a production static build. The tool and its tests live in `src/tool`. The shell, metadata and theme live in `src/app`.

## Privacy and deployment

All processing happens in the browser. There is no application server, account, analytics SDK or file upload. Fonts ship with the site. Shared or downloaded files may contain your content.

Serve the contents of `out/` at the website root. On a push to main, GitHub Actions checks the project and publishes the static site archive and SHA-256 checksum to the live release. No deployment secrets are needed.
