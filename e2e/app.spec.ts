// The journeys of this app: restyling the first page, making a guide out of a
// logo, changing it where it stands, and taking the files along.
import { readdirSync, readFileSync } from "node:fs";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { decodePDFRawStream, PDFDocument, PDFRawStream } from "pdf-lib";
import { brandColour, crowded, give, keep, kite, onPage3, open, part, pick, ring, saved, says, serious, sizeOf, unzip } from "./brand";
import { png, samples } from "./samples";
import { overflow, settle, shoot, sizes, watch } from "./site";

/** What the tab of the browser shows: start of its icon, and the colour for the bar around the page. */
const tab = (page: Page) => page.evaluate(() => [document.querySelector('link[rel="icon"]')?.getAttribute("href")?.slice(0, 18), document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content]);
/** Titles whose first letter does not stand on the line of the small text below, by the measures of the font itself. */
const adrift = (page: Page): Promise<string[]> =>
  page.locator('.strip :is(h2.large:not(:has(*)), .large > *), .contents [data-open="true"] .part-name').evaluateAll((titles) => {
    const pen = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
    pen.textAlign = "left";
    return titles.flatMap((title) => {
      const style = getComputedStyle(title);
      const letter = (title.textContent ?? "").trim().charAt(0);
      pen.font = `${style.fontWeight} 200px ${style.fontFamily}`;
      const off = Number.parseFloat(style.marginInlineStart) / Number.parseFloat(style.fontSize) - pen.measureText(letter).actualBoundingBoxLeft / 200;
      // The tail of a J may hang out.
      return Math.abs(off) < 0.025 || letter === "J" ? [] : [`${title.textContent} is off by ${off.toFixed(3)} em`];
    });
  });

/** Controls in the bar of the first page that lie on each other or stick out of it. */
const piled = (page: Page): Promise<string[]> =>
  page.locator(".picker").evaluate((bar) => {
    const room = bar.getBoundingClientRect();
    const all = [...bar.querySelectorAll<HTMLElement>(".picker-tabs button, legend, .choice, .own-logo, .pick > .pick-name, .picker-reset, .picker-go")].map((one) => ({ name: one.title || one.textContent?.trim(), box: one.getBoundingClientRect(), full: one.scrollHeight > one.clientHeight + 2 && one.tagName !== "LEGEND" })).filter(({ box }) => box.width > 1);
    return all.flatMap(({ name, box, full }, at) => {
      const under = all.slice(at + 1).filter((other) => Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left) > 1 && Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top) > 1);
      const outside = box.left < room.left - 0.5 || box.right > room.right + 0.5 || box.bottom > room.bottom + 0.5;
      return [...(outside ? [`${name} sticks out`] : []), ...(full ? [`${name} is too full`] : []), ...under.map((other) => `${name} lies on ${other.name}`)];
    });
  });

test("the first page puts on the visitor's brand and hands it to the editor", async ({ page }) => {
  const problems = watch(page);
  await open(page, "/");
  expect(await brandColour(page)).toBe("rgb(216, 16, 31)");
  await page.getByRole("radio", { name: "Night Shift" }).check({ force: true });
  await page.getByRole("radio", { name: "Blue" }).check({ force: true });
  await page.getByRole("radio", { name: "Bodoni Moda" }).check({ force: true });
  await expect.poll(() => brandColour(page)).toBe("rgb(11, 87, 208)");
  await expect(page.locator(".book")).toContainText("An observatory for light sleepers.");
  expect(await page.locator("h1").evaluate((title) => getComputedStyle(title).fontFamily)).toMatch(/bodoni/i);
  await settle(page, 500);
  await shoot(page, "brandos-of-another-brand");
  await expect.poll(() => tab(page)).toEqual(["data:image/svg+xml", "#0b57d0"]);
  await page.getByRole("link", { name: "Open editor" }).first().click();
  await expect(page.locator("h1")).toHaveText("Night Shift brand guide");
  expect(await brandColour(page)).toBe("rgb(11, 87, 208)");
  await expect.poll(() => tab(page)).toEqual(["data:image/svg+xml", "#0b57d0"]);
  // Tomorrow it is still there, and it is there before anything else is drawn.
  await page.waitForTimeout(700);
  await page.goto("/", { waitUntil: "commit" });
  await page.waitForSelector("header");
  expect(await brandColour(page)).toBe("rgb(11, 87, 208)");
  await expect(page.getByRole("radio", { name: "Night Shift" })).toBeChecked();
  expect(problems).toEqual([]);
});

test("the first page works with the keyboard alone", async ({ page }) => {
  await open(page, "/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.getByRole("radio", { name: "Slow Post" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Late Riser" })).toBeChecked();
  await expect(page.locator(".book")).toContainText("Objects for slow mornings.");
  // Choosing with the arrow keys does not turn the pages.
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio", { name: "Red" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => brandColour(page)).toBe("rgb(255, 106, 19)");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("radio", { name: "Schibsted Grotesk" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Bodoni Moda" })).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(page.locator(".picker").getByRole("button", { name: "Restore sample" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator(".picker").getByRole("link", { name: "Open editor" })).toBeFocused();
  // Outside of a group the same keys turn the pages of the guide.
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => page.locator(".book .spread").first().evaluate((spread) => Math.abs(spread.getBoundingClientRect().top - (document.querySelector("header")?.offsetHeight ?? 0)))).toBeLessThan(1);
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test("a logo becomes a guide, and undo gives the sample back", async ({ page }) => {
  const problems = watch(page);
  await open(page, "/editor/");
  await expect(page.locator("h1")).toHaveText("Slow Post brand guide");
  await give(page, kite);
  await expect(page.locator("h1")).toHaveText("Kite brand guide");
  await expect.poll(() => brandColour(page)).toBe("rgb(11, 87, 208)");
  // The logo stays a drawing: its two outlines are on the page.
  await expect(page.locator(".table .mark-in svg path").first()).toBeAttached();
  await settle(page, 400);
  await shoot(page, "brandos-of-a-logo");
  await page.locator(".k-toast").getByRole("button", { name: "Undo" }).click();
  await expect(page.locator("h1")).toHaveText("Slow Post brand guide");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(page.locator("h1")).toHaveText("Kite brand guide");
  await give(page, ring);
  await expect(page.locator(".k-toast").filter({ hasText: "Its white background was removed." })).toBeVisible();
  await expect(page.locator("h1")).toHaveText("Ring brand guide");
  await expect.poll(() => brandColour(page)).toBe("rgb(216, 16, 31)");
  await page.locator(".strip").getByRole("button", { name: "Never" }).click();
  await settle(page, 500);
  await shoot(page, "brandos-of-a-picture");
  // A photograph has no white version, and the guide says so instead of showing one.
  await give(page, samples.image());
  await expect(page.locator(".strip")).toContainText("In one colour nothing of it could be recognised.");
  await page.locator(".k-toast").getByRole("button", { name: "Close" }).click();
  await settle(page, 400);
  await shoot(page, "brandos-of-a-photograph");
  expect(problems).toEqual([]);
});

test("of two files given in quick succession the last one counts, and a logo may bring its font", async ({ page }) => {
  await open(page, "/editor/");
  await give(page, png(2400, 2400, (x, y) => [x % 256, y % 256, 120, 255], "large.png"));
  await give(page, kite);
  await expect(page.locator("h1")).toHaveText("Kite brand guide");
  // The large picture takes longer to read, and must not come in afterwards.
  await expect(page.locator(".contents").getByRole("button", { name: "Open logo" })).toBeEnabled();
  await settle(page, 1500);
  await expect(page.locator("h1")).toHaveText("Kite brand guide");

  await part(page, "Typography").click();
  await page.locator('input[type="file"]').setInputFiles([samples.font(), ring]);
  await expect(page.locator("h1")).toHaveText("Ring brand guide");
  await expect(page.locator(".table")).toContainText("Geist-Regular");
  // A font of the visitor's is measured, so its titles stand where all others do.
  await settle(page);
  expect(await adrift(page)).toEqual([]);
});

test("everything can be changed on the page and in the column, and taken back", async ({ page }) => {
  const problems = watch(page);
  await open(page, "/editor/");
  await part(page, "Voice").click();
  const word = page.locator(".table").getByRole("textbox", { name: "Adjective 1" });
  await word.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Patient");
  await expect(page.locator(".contents").getByRole("textbox", { name: "Adjective 1" })).toHaveValue("Patient");
  // The page around the column does not start to scroll.
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  await page.keyboard.press("Enter");
  await settle(page, 300);
  await shoot(page, "brandos-of-the-voice");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(word).toHaveText("Calm");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(word).toHaveText("Patient");

  await part(page, "Colour").click();
  const primary = page.locator(".contents").getByRole("textbox", { name: "Primary", exact: true });
  await primary.fill("#0b57");
  await expect(page.getByText("Use #RGB or #RRGGBB")).toBeVisible();
  await primary.fill("#007a4d");
  await expect.poll(() => brandColour(page)).toBe("rgb(0, 122, 77)");
  await page.getByRole("button", { name: "Match the other four to the primary colour" }).click();
  await settle(page, 400);
  await shoot(page, "brandos-of-the-colours");
  await page.getByRole("radio", { name: "Palette 2" }).check({ force: true });
  await expect.poll(() => brandColour(page)).toBe("rgb(24, 63, 56)");
  await page.getByRole("button", { name: "Make Accent the primary colour" }).click();
  await expect.poll(() => brandColour(page)).toBe("rgb(212, 244, 111)");

  await part(page, "The mark").click();
  await page.getByRole("spinbutton", { name: "Clear space" }).fill("50");
  await expect(page.getByRole("slider", { name: "Clear space" })).toHaveValue("50");
  await expect(page.locator(".strip")).toContainText("50 % of the height of the mark");
  // Numbers that make no sense end at the limit.
  await page.getByRole("spinbutton", { name: "Smallest height" }).fill("999");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("spinbutton", { name: "Smallest height" })).toHaveValue("40");

  await part(page, "Typography").click();
  await page.getByRole("radio", { name: "Oswald" }).check({ force: true });
  await expect(page.locator(".table")).toContainText("Oswald 700");
  // The alphabet below the name is set in the typeface it speaks of.
  for (const [at, family] of [/oswald/i, /dm.?sans/i].entries()) expect(await page.locator(".table .alphabet").nth(at).evaluate((letters) => getComputedStyle(letters).fontFamily.split(",")[0])).toMatch(family);
  await settle(page, 400);
  await shoot(page, "brandos-of-the-type");
  await give(page, samples.font());
  await expect(page.locator(".table")).toContainText("Geist-Regular");
  await expect(page.locator(".k-toast").filter({ hasText: "Headlines are now set in Geist-Regular" })).toBeVisible();
  await page.getByRole("button", { name: "Remove font" }).click();
  await expect(page.locator(".table")).not.toContainText("Geist-Regular");
  // Its Undo would now bring the font back instead of taking it away.
  await expect(page.locator(".k-toast")).toHaveCount(0);

  await part(page, "Name").click();
  await page.locator(".contents").getByRole("textbox", { name: "Brand name" }).fill("");
  await expect(page.locator("h1")).toHaveText("Your brand guide");
  await page.locator(".contents").getByRole("textbox", { name: "Brand name" }).fill("A brand with a name that has sixty letters and not a single one more");
  await expect(page.locator(".contents").getByRole("textbox", { name: "Brand name" })).toHaveValue("A brand with a name that has sixty letters and not a single ");
  await settle(page, 300);
  await shoot(page, "brandos-of-the-name");
  await page.getByRole("button", { name: "Restore sample" }).click();
  await expect(page.locator("h1")).toHaveText("Slow Post brand guide");
  await expect.poll(() => tab(page)).toEqual(["/icon.svg", "#d8101f"]);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(page.locator("h1")).toHaveText("A brand with a name that has sixty letters and not a single brand guide");
  expect(problems).toEqual([]);
});

test("the brand kit holds every file that the first page lists", async ({ page }) => {
  test.setTimeout(150_000);
  const problems = watch(page);
  await open(page, "/");
  const promised = await page.locator(".kit-list > div").evaluateAll((folders) =>
    folders.flatMap((folder) => [...folder.querySelectorAll("li")].map((file) => `${folder.querySelector("strong")?.textContent ?? ""}${file.textContent}`)),
  );
  expect(promised.length).toBeGreaterThan(40);
  await open(page, "/editor/");
  await expect(page.locator(".kit-button")).toContainText(`${promised.length} files in one ZIP`);
  const { name, bytes } = await saved(page, async () => {
    await page.getByRole("button", { name: "Download brand kit" }).click();
    await expect(page.locator(".kit-button progress")).toBeVisible();
    await shoot(page, "brandos-of-a-download");
  });
  expect(name).toBe("slow-post-brand-kit.zip");
  await expect(page.locator(".k-toast").filter({ hasText: "Saved slow-post-brand-kit.zip" })).toBeVisible();
  const files = unzip(bytes);
  expect([...files.keys()].sort()).toEqual([...promised].sort());
  const file = (path: string) => files.get(path) ?? Buffer.alloc(0);
  // Pictures have the size that their name says.
  for (const [path, picture] of files) {
    const [, size] = path.match(/-(\d+x\d+)\.png$/) ?? [];
    if (size) expect(sizeOf(picture), path).toBe(size);
    if (path.endsWith(".png")) expect(picture.subarray(0, 8).toString("latin1"), path).toBe("\x89PNG\r\n\x1a\n");
    if (path.endsWith(".svg")) expect(picture.toString(), path).toMatch(/^<svg xmlns[^>]+viewBox/);
    if (path.endsWith(".ttf")) expect(picture.readUInt32BE(0), path).toBe(0x00010000);
    expect(picture.length, path).toBeGreaterThan(20);
  }
  expect(sizeOf(file("favicon/icon-192.png"))).toBe("192x192");
  expect(sizeOf(file("logo/slow-post-logo-1024.png"))).toBe("1024x831");
  expect(file("favicon/favicon.ico").readUInt16LE(4)).toBe(3);
  expect(file("colours/tokens.css").toString()).toContain("--brand-primary: #d8101f;");
  expect(JSON.parse(file("colours/tokens.json").toString()).brand.color.primary.$value.hex).toBe("#d8101f");
  expect(file("readme.txt").toString()).toContain("Slow Post, Brand kit");
  expect(file("fonts/schibsted-grotesk-licence.txt").toString()).toContain("SIL OPEN FONT LICENSE");
  for (const path of ["logo/slow-post-logo-with-name.png", "logo/slow-post-logo-with-name-black.svg", "logo/slow-post-logo.svg", "social/slow-post-story-1080x1920.png", "social/slow-post-linkedin-cover-1128x191.png", "social/slow-post-post-1080x1080.png", "social/slow-post-link-preview-1200x630.png", "favicon/favicon-16.png"]) keep(`kit-${path.split("/")[1]}`, file(path));

  // The guide is a document: 22 square pages, words that can be searched, and its typeface inside.
  const guide = file("slow-post-guide.pdf");
  keep("kit-guide.pdf", guide);
  const pdf = await PDFDocument.load(guide, { updateMetadata: false });
  expect(pdf.getPageCount()).toBe(22);
  expect(pdf.getPage(3).getWidth()).toBeCloseTo(595.28, 1);
  expect(pdf.getTitle()).toContain("Slow Post");
  const parts = pdf.context.enumerateIndirectObjects().map(([, object]) => object);
  const streams = parts.filter((object) => object instanceof PDFRawStream);
  const pages = streams.filter((stream) => !stream.dict.toString().includes("/Type") && !stream.dict.toString().includes("/Length1")).map((stream) => Buffer.from(decodePDFRawStream(stream).decode()).toString("latin1"));
  expect(pages.filter((content) => content.includes("BT /F")).length).toBeGreaterThan(17);
  expect(parts.filter((object) => object.toString().includes("/FontFile2")).length).toBeGreaterThan(1);
  // The sample logo and all letters are outlines, so there is no picture in the file at all.
  expect(streams.filter((stream) => stream.dict.toString().includes("/Subtype /Image")).length).toBe(0);
  expect(problems).toEqual([]);
});

test("single files: pages as pictures, colours for other programs, and the project", async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watch(page);
  await open(page, "/editor/");
  await give(page, kite);
  await expect(page.locator("h1")).toHaveText("Kite brand guide");
  await page.getByRole("button", { name: "Other files" }).click();
  await expect(page.locator(".file-menu")).toBeVisible();
  await shoot(page, "brandos-of-the-other-files");
  expect(await serious(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.locator(".file-menu")).toBeHidden();

  await page.locator(".strip").getByRole("button", { name: "Clear space" }).click();
  const picture = await saved(page, () => pick(page, "Save pages 4–5 as PNG"));
  expect(picture.name).toBe("kite-pages-4-5.png");
  expect(sizeOf(picture.bytes)).toBe("2400x1200");
  keep("pages-4-5.png", picture.bytes);
  const drawing = await saved(page, () => pick(page, "Save pages 4–5 as SVG"));
  expect(drawing.bytes.toString()).toMatch(/^<svg xmlns="[^"]+" width="1200" height="600"/);
  expect(drawing.bytes.toString()).not.toContain("<text");
  keep("pages-4-5.svg", drawing.bytes);
  const css = await saved(page, () => pick(page, "Export CSS"));
  expect(css.name).toBe("kite-tokens.css");
  expect(css.bytes.toString()).toContain("--brand-primary: #0b57d0;");
  const swatches = await saved(page, () => pick(page, "Swatches"));
  expect(swatches.bytes.toString("latin1", 0, 4)).toBe("ASEF");
  const list = await saved(page, () => pick(page, "Palette JSON"));
  expect(JSON.parse(list.bytes.toString()).colors[0].hex).toBe("#0b57d0");

  const project = await saved(page, () => pick(page, "Save project"));
  expect(project.name).toBe("kite.brandos.json");
  await part(page, "Name").click();
  await page.getByRole("button", { name: "Restore sample" }).click();
  await expect(page.locator("h1")).toHaveText("Slow Post brand guide");
  await give(page, { name: project.name, mimeType: "application/json", buffer: project.bytes });
  await expect(page.locator("h1")).toHaveText("Kite brand guide");
  await expect.poll(() => brandColour(page)).toBe("rgb(11, 87, 208)");

  // In text from a Mac an accent may be a sign of its own. The files look the same.
  const cover = async (name: string, begin: string) => {
    await page.locator(".contents").getByRole("textbox", { name: "Brand name" }).fill(name);
    await expect(page.locator("h1")).toHaveText(`${name} brand guide`);
    const file = await saved(page, () => pick(page, "Save page 1 as SVG"));
    expect(file.name).toBe(`${begin}-page-1.svg`);
    return file.bytes.toString().normalize("NFC");
  };
  const joined = await cover("\u00c9cole Z\u00fcrich", "ecole-zurich");
  expect(joined).not.toContain("<image");
  expect(await cover("E\u0301cole Zu\u0308rich", "ecole-zurich")).toBe(joined);
  // An emoji keeps its colours, also one that is made of several signs.
  const cheerful = await cover("Slow 🐌 👩🏽‍🚀", "slow");
  keep("emoji.svg", Buffer.from(cheerful));
  const pictures = [...cheerful.matchAll(/<image[^>]+href="([^"]+)"/g)].map(([, address]) => address);
  expect(pictures).toHaveLength(2);
  for (const address of pictures) {
    const tones = await page.evaluate(async (source) => {
      const picture = new Image();
      picture.src = source;
      await picture.decode();
      const context = new OffscreenCanvas(picture.width, picture.height).getContext("2d") as OffscreenCanvasRenderingContext2D;
      context.drawImage(picture, 0, 0);
      const { data } = context.getImageData(0, 0, picture.width, picture.height);
      const seen = new Set<string>();
      for (let at = 0; at < data.length; at += 4) if (data[at + 3] > 250) seen.add([data[at], data[at + 1], data[at + 2]].map((part) => part >> 5).join());
      return seen.size;
    }, address);
    expect(tones).toBeGreaterThan(5);
  }
  expect(problems).toEqual([]);
});

test("work survives closing the page, and can be forgotten", async ({ page }) => {
  await open(page, "/editor/");
  await give(page, ring);
  await expect(page.locator("h1")).toHaveText("Ring brand guide");
  await part(page, "Name").click();
  await page.locator(".contents").getByRole("textbox", { name: "Tagline" }).fill("Round, mostly.");
  await expect(page.getByText("Saved on this device")).toBeVisible();
  await page.waitForTimeout(700);
  await page.reload();
  await expect(page.locator("h1")).toHaveText("Ring brand guide");
  await part(page, "Name").click();
  await expect(page.locator(".contents").getByRole("textbox", { name: "Tagline" })).toHaveValue("Round, mostly.");
  await open(page, "/privacy/");
  await expect(page.locator(".rows")).toContainText("On this device: Ring, saved");
  const clear = page.getByRole("button", { name: "Clear saved work" });
  await clear.click();
  await expect(page.getByText("There is no saved work on this device.")).toBeVisible();
  await expect.poll(() => brandColour(page)).toBe("rgb(216, 16, 31)");
  // Pressed too soon: everything comes back.
  await says(page, "Saved work cleared").getByRole("button", { name: "Undo" }).click();
  await expect(page.locator(".rows")).toContainText("On this device: Ring, saved");
  await page.waitForTimeout(700);
  await open(page, "/editor/");
  await expect(page.locator("h1")).toHaveText("Ring brand guide");
  await open(page, "/privacy/");
  await clear.click();
  await expect(page.getByText("There is no saved work on this device.")).toBeVisible();
  await page.waitForTimeout(700);
  await open(page, "/editor/");
  await expect(page.locator("h1")).toHaveText("Slow Post brand guide");
});

test("of different work in two tabs the later one counts, and the other one can be had back", async ({ page, context }) => {
  const rename = async (tab: Page, name: string) => {
    await part(tab, "Name").click();
    await tab.locator(".contents").getByRole("textbox", { name: "Brand name" }).fill(name);
    await expect(tab.locator(".saved")).toHaveText("Saved on this device");
  };
  await open(page, "/editor/");
  const second = await context.newPage();
  await open(second, "/editor/");
  // What changes in the first second comes from the page itself and not from a person.
  await second.waitForTimeout(1200);
  await rename(page, "First Tab");
  await rename(second, "Second Tab");
  await second.close();
  await open(page, "/editor/");
  await expect(page.locator("h1")).toHaveText("Second Tab brand guide");
  await page.locator(".k-toast").getByRole("button", { name: "Show the other one" }).click();
  await expect(page.locator("h1")).toHaveText("First Tab brand guide");
  await page.locator(".k-toast").getByRole("button", { name: "Switch back" }).click();
  await expect(page.locator("h1")).toHaveText("Second Tab brand guide");
});

test("the brand of the classic design opens here, and stays there as it is", async ({ page }) => {
  await page.goto("/privacy/");
  const classic = () => page.evaluate(() => [localStorage.getItem("brandos.draft.v1"), localStorage.getItem("brandos.draft.v1.defaults")]);
  const put = (brand: string, logo: string | null = null) =>
    page.evaluate(([name, logo]) => {
      const draft = { format: "brandos", version: 1, brand: name, tagline: "Since Tuesday", notes: "Keep it upright.", colors: ["#183f38", "#d4f46f", "#e6ede0", "#314842", "#30ae82"], logo, face: null, font: "Space Grotesk Variable", body: "Georgia", weight: 700 };
      localStorage.setItem("brandos.draft.v1", JSON.stringify(draft));
      localStorage.setItem("brandos.draft.v1.defaults", "notes");
    }, [brand, logo] as const);
  // A red logo in a brand whose primary colour is a dark green.
  await put("Fern & Sons", `data:image/png;base64,${ring.buffer.toString("base64")}`);
  const before = await classic();
  // The connection breaks after the page itself has arrived: what is needed to read the old work is missing.
  const known = await (await page.request.get("/editor/")).text();
  const missing = ({ pathname }: URL) => pathname.endsWith(".js") && !known.includes(pathname.split("/").at(-1) ?? "");
  await page.route(missing, (route) => route.abort());
  await open(page, "/editor/");
  const failure = says(page, "Your brand from the classic design could not be opened.");
  await expect(failure).toContainText("It is still on this device. Reload the page to try again.");
  await page.unroute(missing);

  await open(page, "/editor/");
  await expect(page.locator("h1")).toHaveText("Fern & Sons brand guide");
  await expect.poll(() => brandColour(page)).toBe("rgb(24, 63, 56)");
  await expect(page.locator(".saved")).toHaveText("Saved on this device");
  // The classic design never touches the colour of a logo. It stays red here as well, also in a project file.
  const red: [number, number][] = [[0.5, 0.06], [0.5, 0.5]];
  expect(await onPage3(page, 0, red)).toEqual(["#d8101f", "#ffffff"]);
  const project = await saved(page, () => pick(page, "Save project"));
  await give(page, { name: project.name, mimeType: "application/json", buffer: project.bytes });
  await expect(says(page, "Opened")).toBeVisible();
  await expect(page.locator("h1")).toHaveText("Fern & Sons brand guide");
  expect(await onPage3(page, 0, red)).toEqual(["#d8101f", "#ffffff"]);
  // What changes here does not change there, and nothing is offered a second time.
  await part(page, "Name").click();
  await page.locator(".contents").getByRole("textbox", { name: "Tagline" }).fill("Since Monday");
  await page.waitForTimeout(700);
  await open(page, "/editor/");
  await expect(page.locator(".strip")).toContainText("Since Monday");
  const offer = says(page, "You also changed this in the classic design.");
  await page.waitForTimeout(700);
  await expect(offer).toHaveCount(0);
  expect(await classic()).toEqual(before);

  // Somebody went on in the classic design. That is offered, and the work here is one step away.
  await put("Fern & Daughters", `data:image/png;base64,${png(600, 120, (x) => (x % 60 < 40 ? [24, 63, 56, 255] : [255, 255, 255, 255])).buffer.toString("base64")}`);
  const after = await classic();
  await open(page, "/editor/");
  await expect(page.locator("h1")).toHaveText("Fern & Sons brand guide");
  await offer.getByRole("button", { name: "Open that version" }).click();
  await expect(page.locator("h1")).toHaveText("Fern & Daughters brand guide");
  // A logo as long as this one spells the name, so nothing says it twice.
  await expect(page.getByLabel("The logo already shows the name")).toBeChecked();
  await says(page, "Opened Fern & Daughters").getByRole("button", { name: "Undo" }).click();
  await expect(page.locator("h1")).toHaveText("Fern & Sons brand guide");
  await page.waitForTimeout(700);
  await open(page, "/editor/");
  await expect(page.locator("h1")).toHaveText("Fern & Sons brand guide");
  await page.waitForTimeout(700);
  await expect(offer).toHaveCount(0);
  expect(await classic()).toEqual(after);

  // Only the button that clears everything takes it away, and gives it back.
  await open(page, "/privacy/");
  await expect(page.locator(".rows")).toContainText("The classic design has saved a brand of its own on this device.");
  await page.getByRole("button", { name: "Clear saved work" }).click();
  await expect(page.getByText("There is no saved work on this device.")).toBeVisible();
  expect(await classic()).toEqual([null, null]);
  await says(page, "Saved work cleared").getByRole("button", { name: "Undo" }).click();
  await expect(page.locator(".rows")).toContainText("The classic design has saved a brand of its own on this device.");
  expect(await classic()).toEqual(after);
  await page.getByRole("button", { name: "Clear saved work" }).click();
  await expect(page.getByText("There is no saved work on this device.")).toBeVisible();

  // Something that nobody can read any more is said once. It stays, because it is not ours.
  await page.evaluate(() => localStorage.setItem("brandos.draft.v1", '{"format":"brandos","version":1'));
  await open(page, "/editor/");
  await expect(failure).toBeVisible();
  await open(page, "/editor/");
  await page.waitForTimeout(700);
  await expect(failure).toHaveCount(0);
  expect((await classic())[0]).toContain("brandos");
});

test("files that cannot be used are refused in plain words, and nothing is lost", async ({ page }) => {
  await open(page, "/editor/");
  const refused = (text: string): Locator => page.locator(".k-toast").filter({ hasText: text });
  await give(page, { name: "broken.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg><path") });
  await expect(refused("This SVG file is damaged.")).toBeVisible();
  await give(page, { name: "broken.png", mimeType: "image/png", buffer: Buffer.from("not a picture") });
  await expect(refused("This picture cannot be read.")).toBeVisible();
  await give(page, { name: "blank.png", mimeType: "image/png", buffer: png(20, 20, () => [0, 0, 0, 0]).buffer });
  await expect(refused("No visible colours.")).toBeVisible();
  await give(page, { name: "font.ttf", mimeType: "font/ttf", buffer: Buffer.from("not a font at all") });
  await expect(refused("Use a TTF, OTF, WOFF or WOFF2 file up to 4 MB.")).toBeVisible();
  await give(page, { name: "other.json", mimeType: "application/json", buffer: Buffer.from('{"format":"something else"}') });
  await expect(refused("Choose a valid BrandOS project file.")).toBeVisible();
  await expect(page.locator("h1")).toHaveText("Slow Post brand guide");
  // Nothing in an SVG can run, move or load anything.
  await give(page, { name: "sly.svg", mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" onload="document.title=1"><script>document.title=2</script><image href="https://example.com/x.png" width="10" height="10"/><path d="M0 0H10V10H0z" fill="#007a4d"/></svg>') });
  await expect(page.locator("h1")).toHaveText("Sly brand guide");
  expect(await page.title()).not.toMatch(/^[12]$/);
});

test("without its typeface the guide is not saved half done", async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, "/editor/");
  await page.route("**/type/**", (route) => route.abort());
  await pick(page, "Download PDF");
  const toast = page.locator(".k-toast").filter({ hasText: "The typeface for this file could not be loaded." });
  await expect(toast).toBeVisible({ timeout: 40_000 });
  await page.unroute("**/type/**");
  const { name, bytes } = await saved(page, () => toast.getByRole("button", { name: "Try again" }).click());
  expect(name).toBe("slow-post-guide.pdf");
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
});

test("turning pages and changing them by keyboard", async ({ page }) => {
  await open(page, "/editor/");
  const pages = page.locator(".pager").getByRole("status");
  await expect(pages).toHaveText("2–3 of 22");
  await page.locator("body").press("ArrowRight");
  await expect(pages).toHaveText("4–5 of 22");
  await page.locator("body").press("ArrowRight");
  await page.locator("body").press("ArrowRight");
  await expect(pages).toHaveText("8–9 of 22");
  // The settings follow the pages.
  await expect(part(page, "Colour")).toHaveAttribute("aria-expanded", "true");
  await part(page, "The mark").focus();
  await page.keyboard.press("Enter");
  await expect(pages).toHaveText("2–3 of 22");
  await page.getByRole("slider", { name: "Clear space" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("slider", { name: "Clear space" })).toHaveValue("30");
  await expect(pages).toHaveText("2–3 of 22");
  await page.getByRole("button", { name: "Zoom in" }).press("Enter");
  await page.keyboard.press("Enter");
  await settle(page, 300);
  await shoot(page, "brandos-of-a-closer-look");
  const zipped = await saved(page, () => page.keyboard.press("ControlOrMeta+s"));
  expect(zipped.name).toBe("slow-post-brand-kit.zip");
});

test("every part of the settings is accessible and has something to say", async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/editor/");
  for (const [name, dark] of [["Name", false], ["Colour", true], ["Typography", false], ["Voice", true], ["At work", false]] as const) {
    await page.emulateMedia({ colorScheme: dark ? "dark" : "light", reducedMotion: "reduce" });
    await part(page, name).click();
    await settle(page, 200);
    await expect(part(page, name)).toBeInViewport({ ratio: 1 });
    expect(await serious(page), name).toEqual([]);
  }
  await shoot(page, "brandos-of-the-work");
  await page.emulateMedia({ colorScheme: "dark" });
  await part(page, "Typography").click();
  await settle(page, 300);
  await shoot(page, "brandos-of-the-dark");
});

test("a phone does the same job", async ({ browser, baseURL }) => {
  test.setTimeout(150_000);
  const context = await browser.newContext({ baseURL, viewport: sizes.phone, hasTouch: true, isMobile: true, acceptDownloads: true, locale: "en-US", serviceWorkers: "block" });
  const page = await context.newPage();
  const problems = watch(page);
  await open(page, "/");
  await page.getByRole("button", { name: "Colour" }).tap();
  await page.getByRole("radio", { name: "Yellow" }).check({ force: true });
  await expect.poll(() => brandColour(page)).toBe("rgb(255, 200, 0)");
  await settle(page, 400);
  await shoot(page, "brandos-of-a-phone-in-yellow");
  // The bar keeps its height, whichever of the three is open.
  const height = () => page.locator(".picker").evaluate((bar) => bar.getBoundingClientRect().height);
  const before = await height();
  await page.getByRole("button", { name: "Typeface" }).tap();
  expect(await height()).toBe(before);
  await page.getByRole("button", { name: "Menu" }).tap();
  await expect(page.locator(".drawer").getByRole("link", { name: "How it works" })).toBeVisible();
  await settle(page, 200);
  await shoot(page, "brandos-of-a-phone-menu");
  await page.locator(".drawer").getByRole("button", { name: "Close" }).tap();
  await page.locator(".picker").getByRole("link", { name: "Open editor" }).tap();
  await expect(page.locator("h1")).toHaveText("Slow Post brand guide");
  await give(page, kite);
  await expect(page.locator("h1")).toHaveText("Kite brand guide");
  await settle(page, 400);
  await shoot(page, "brandos-of-a-phone");
  await part(page, "Name").tap();
  const tagline = page.locator(".contents").getByRole("textbox", { name: "Tagline" });
  await tagline.fill("Up, mostly.");
  await expect(page.locator(".table")).toContainText("Up, mostly.");
  await expect(page.locator(".table")).toBeInViewport({ ratio: 0.9 });
  await expect(page.getByRole("button", { name: "Download brand kit" })).toBeInViewport({ ratio: 1 });
  await settle(page, 300);
  await shoot(page, "brandos-of-a-phone-at-the-name");
  await page.getByRole("button", { name: "Undo" }).first().tap();
  await expect(page.locator(".table")).not.toContainText("Up, mostly.");
  await part(page, "Colour").tap();
  await settle(page, 300);
  // The part above has closed. The heading is not left behind the pages that stay in view.
  expect(await part(page, "Colour").evaluate((heading) => heading.getBoundingClientRect().top - (document.querySelector(".table")?.getBoundingClientRect().bottom ?? 0))).toBeGreaterThanOrEqual(0);
  await shoot(page, "brandos-of-a-phone-at-the-colours");
  expect(await overflow(page)).toEqual([]);
  await page.getByRole("button", { name: "Other files" }).tap();
  await settle(page, 200);
  await shoot(page, "brandos-of-a-phone-with-other-files");
  await page.keyboard.press("Escape");
  const { name, bytes } = await saved(page, () => page.getByRole("button", { name: "Download brand kit" }).tap());
  expect(name).toBe("kite-brand-kit.zip");
  expect(unzip(bytes).size).toBeGreaterThan(40);
  expect(problems).toEqual([]);
  await context.close();
});

test("everything is large enough for a finger", async ({ page }) => {
  test.setTimeout(90_000);
  const tiny = () =>
    page.locator("button, a, summary, select, textarea, input, .choice, .tile").evaluateAll((all) =>
      (all as HTMLElement[]).flatMap((one) => {
        const { width, height } = one.getBoundingClientRect();
        // Links in a sentence are as high as their line, and a small box may have a large label.
        if (!width || !one.checkVisibility({ visibilityProperty: true }) || one.closest(".skip, .spread, p") || one.matches("label input")) return [];
        return width < 43.9 || height < 43.9 ? [`${one.title || one.getAttribute("aria-label") || one.textContent?.trim()}: ${Math.round(width)} by ${Math.round(height)}`] : [];
      }),
    );
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 780 });
    await open(page, "/");
    for (const name of ["Mark", "Colour", "Typeface"]) {
      if (name !== "Mark") await page.locator(".picker-tabs").getByRole("button", { name }).click();
      expect.soft(await tiny(), `${name}, ${width}`).toEqual([]);
    }
    for (const address of ["/guide/", "/faq/", "/privacy/", "/editor/"]) {
      await open(page, address);
      expect.soft(await tiny(), `${address}, ${width}`).toEqual([]);
    }
    for (const name of ["Name", "Colour", "Typography", "Voice", "At work"]) {
      await part(page, name).click();
      expect.soft(await tiny(), `${name}, ${width}`).toEqual([]);
    }
  }
});

test("words and buttons keep clear of a phone's camera and of the line at its bottom", async ({ page }) => {
  test.setTimeout(90_000);
  const client = await page.context().newCDPSession(page);
  /** What a phone keeps of its screen for itself. */
  const inset = async (side: number, bottom: number) => {
    await client.send("Emulation.setSafeAreaInsetsOverride", { insets: { top: 0, left: side, right: side, bottom } });
    const given = () =>
      page.evaluate(() => {
        const probe = document.body.appendChild(document.createElement("i"));
        probe.style.padding = "0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
        const { padding } = getComputedStyle(probe);
        probe.remove();
        return padding;
      });
    await expect.poll(given).toBe(`0px ${side}px ${bottom}px`);
    await settle(page);
  };
  /** Texts beside the camera, without those that only scroll past it. */
  const beside = (side: number) =>
    page.evaluate((room) => {
      const found: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        if (!node.textContent?.trim() || !parent?.checkVisibility({ visibilityProperty: true }) || parent.closest(".strip, [popover]")) continue;
        let cut = false;
        for (let one: Element | null = parent; one; one = one.parentElement) cut ||= getComputedStyle(one).clipPath !== "none";
        const range = document.createRange();
        range.selectNodeContents(node);
        const { left, right } = range.getBoundingClientRect();
        // Very large type is moved by the free space in front of its first letter. Its ink begins that much later than its box.
        const free = parent.matches(".display, .part-name") ? Number.parseFloat(getComputedStyle(parent).marginInlineStart) : 0;
        if (!cut && right > left && (left - free < room - 1 || right > innerWidth - room + 1)) found.push(`${node.textContent.trim().slice(0, 30)}: ${Math.round(left)} to ${Math.round(right)}`);
      }
      return found;
    }, side);

  await page.setViewportSize({ width: 844, height: 390 });
  for (const [name, address] of [["home", "/"], ["editor", "/editor/"], ["guide", "/guide/"]] as const) {
    await open(page, address);
    await inset(47, 21);
    expect.soft(await beside(47), name).toEqual([]);
    expect.soft(await overflow(page), name).toEqual([]);
    await shoot(page, `brandos-of-${name}-on-its-side`);
  }
  // The first screen shows what this is about without scrolling, also on a smaller phone.
  for (const [name, width, height] of [["small", 667, 375], ["wide", 932, 430]] as const) {
    await page.setViewportSize({ width, height });
    await open(page, "/");
    for (const what of ["h1", ".hero-mark"]) await expect.soft(page.locator(what), `${what}, ${name}`).toBeInViewport({ ratio: 0.98 });
    await page.locator(".picker").scrollIntoViewIfNeeded();
    expect.soft(await piled(page), name).toEqual([]);
    expect.soft(await overflow(page), name).toEqual([]);
    await shoot(page, `brandos-of-the-bar-on-its-side-${name}`);
  }

  // Upright, messages stand above the bar, however high the phone makes it.
  await page.setViewportSize(sizes.phone);
  for (const [name, address, bar] of [["home", "/", ".picker"], ["editor", "/editor/", ".output"]] as const) {
    await open(page, address);
    await inset(0, 34);
    await give(page, kite);
    const message = page.locator(".k-toast").filter({ hasText: "Your logo is in place" });
    await expect(message).toBeVisible();
    await settle(page, 400);
    const top = (await page.locator(bar).boundingBox())?.y ?? 0;
    const box = await message.boundingBox();
    expect.soft((box?.y ?? 0) + (box?.height ?? 0), name).toBeLessThanOrEqual(top);
    await shoot(page, `brandos-of-a-message-on-the-${name}`);
  }
});

test("headings keep their words whole and stay on the page, in every typeface", async ({ page }) => {
  test.setTimeout(120_000);
  await open(page, "/editor/");
  // Words that reach far above and below their lines.
  await part(page, "Voice").click();
  for (const [at, word] of ["Happy", "Überlegt", "Joyful"].entries()) await page.locator(".contents").getByRole("textbox", { name: `Adjective ${at + 1}` }).fill(word);
  await part(page, "Typography").click();
  const tiles = page.locator(".contents .family input");
  const wrong: string[] = [];
  for (let at = 0; at < (await tiles.count()); at += 1) {
    await tiles.nth(at).check({ force: true });
    await settle(page, 250);
    wrong.push(...(await crowded(page)).map((one) => `${at}: ${one}`));
    // Those of the device are other ones on every machine.
    if (at < 8) wrong.push(...(await adrift(page)).map((one) => `${at}: ${one}`));
  }
  expect(wrong).toEqual([]);
});

test("the pages of the guide look the same in the editor and beside the explanation", async ({ page }) => {
  /** Measures of every block, in units of the page it stands on. */
  const looks = async (place: string) =>
    new Map(
      await page.locator(`${place} .page`).evaluateAll((pages) =>
        pages.map((one): [string, string[]] => {
          const unit = Number.parseFloat(getComputedStyle(one).width) / 600;
          const blocks = [...one.querySelectorAll("p, h2, strong, th, td, dt, dd, div, svg")].map((block) => {
            const style = getComputedStyle(block);
            const measures = [style.marginTop, style.marginLeft, style.maxWidth, style.fontSize, style.paddingTop].map((value) => (value.endsWith("px") ? (Number.parseFloat(value) / unit).toFixed(1) : value));
            return [block.tagName, block.getAttribute("class"), ...measures, style.fontWeight, style.color, style.display].join(" ");
          });
          return [one.getAttribute("data-page") ?? "", blocks];
        }),
      ),
    );
  await open(page, "/guide/");
  const beside = await looks(".steps");
  await open(page, "/editor/");
  const inside = await looks(".strip");
  expect([...beside.keys()]).toEqual(["4", "5", "10", "11", "12", "13", "14", "15"]);
  for (const [number, blocks] of beside) expect(blocks, `page ${number}`).toEqual(inside.get(number));
});

test("every language finds its letters in the guide, and room for its titles", async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const letters = page.locator(".strip button").nth(6);
  const wrong: string[] = [];
  for (const lang of readdirSync("public/locales").map((file) => file.replace(".json", ""))) {
    await page.goto(`/editor/?lang=${lang}`);
    await page.waitForFunction((wanted) => document.documentElement.lang === wanted, lang);
    await settle(page, 250);
    wrong.push(...(await crowded(page)).map((one) => `${lang}: ${one}`));
    if (!["ar", "hi", "ja", "ru"].includes(lang)) continue;
    await letters.click();
    await settle(page, 300);
    await shoot(page, `brandos-of-letters-${lang}`);
  }
  expect(wrong).toEqual([]);
  // Read from the right, and in letters that none of the typefaces has.
  await page.goto("/editor/?lang=ar");
  await page.waitForFunction(() => document.documentElement.lang === "ar");
  await settle(page);
  const { bytes } = await saved(page, async () => {
    await page.locator(".others button").first().click();
    await page.locator(".file-menu button").first().click();
  });
  keep("guide-ar.pdf", bytes);
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
  expect(pdf.getPageCount()).toBe(22);
  // The letters of a word stand side by side, and a full stop that belongs at the other end does not pull them apart.
  const texts = pdf.context.enumerateIndirectObjects().flatMap(([, object]) => (object instanceof PDFRawStream && !/\/(Type|Length1)/.test(object.dict.toString()) ? [Buffer.from(decodePDFRawStream(object).decode()).toString("latin1")] : []));
  const shifts = texts.flatMap((text) => [...text.matchAll(/> (-?[\d.]+) </g)].map(([, by]) => Math.abs(Number(by))));
  expect(shifts.length).toBeGreaterThan(100);
  expect(Math.max(...shifts)).toBeLessThan(400);
  // Colour values are not turned around.
  const turned = await page.locator(".strip .values bdi").evaluateAll((values) =>
    values.filter((value) => {
      const [first, last] = [0, (value.textContent?.length ?? 1) - 1].map((at) => {
        const range = document.createRange();
        range.setStart(value.firstChild as Text, at);
        range.setEnd(value.firstChild as Text, at + 1);
        return range.getBoundingClientRect().left;
      });
      return first >= last;
    }).map((value) => value.textContent),
  );
  expect(turned).toEqual([]);
  await page.goto("/?lang=ar");
  await page.waitForFunction(() => document.documentElement.lang === "ar");
  await page.locator(".kit-room").evaluate((wall) => wall.scrollIntoView({ block: "start" }));
  await settle(page, 400);
  await shoot(page, "brandos-of-the-kit-ar");
});

test("the bar of the first page and the menu have room, in every language", async ({ page }) => {
  test.setTimeout(120_000);
  await open(page, "/");
  await page.getByRole("radio", { name: "Blue" }).check({ force: true });
  await page.waitForTimeout(700);
  const wrong: string[] = [];
  for (const lang of ["en", ...readdirSync("public/locales").map((name) => name.replace(".json", ""))]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/?lang=${lang}`);
    await page.waitForFunction((wanted) => document.documentElement.lang === wanted, lang);
    for (const [width, height] of [[1440, 900], [1360, 800], [1280, 720], [1024, 768], [820, 1180], [741, 900], [390, 844], [320, 640]] as const) {
      await page.setViewportSize({ width, height });
      await settle(page, 120);
      wrong.push(...[...(await piled(page)), ...(await overflow(page))].map((one) => `${lang} ${width}: ${one}`));
      if (["en", "de", "uk", "ar"].includes(lang) && [1440, 1024, 390, 320].includes(width)) await shoot(page, `brandos-of-the-bar-${lang}-${width}`);
      if (width > 390) continue;
      // The names in the menu are as large as headings. None of them may break in the middle of a word.
      await page.locator(".band-menu").click();
      await settle(page, 60);
      wrong.push(...(await crowded(page, ".drawer nav a:not(.drawer-design)")).map((one) => `${lang} ${width}, menu: ${one}`));
      if (["de", "uk"].includes(lang) && width === 320) await shoot(page, `brandos-of-the-menu-${lang}`);
      await page.locator(".drawer > .band-button").click();
    }
  }
  expect(wrong).toEqual([]);
});

/** A stand-in dictionary in which every text of this app is 40 % longer, because many languages need that much. */
function longer(): Record<string, string> {
  const sources = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((file) => /\.tsx?$/.test(file) && !file.endsWith(".test.ts"));
  const texts = sources.flatMap((file) => [...readFileSync(`src/${file}`, "utf8").matchAll(/"((?:[^"\\\n]|\\.){2,})"|>([^<>{}"]{3,})</g)].map(([, quoted, plain]) => (quoted ?? plain ?? "").replace(/\s+/g, " ").trim()));
  return Object.fromEntries(texts.map((text) => [text, text.replace(/\{\w+\}|\p{L}{4,}/gu, (word) => (word.startsWith("{") ? word : word + "enerlichener".slice(0, Math.ceil(word.length * 0.4))))]));
}

test("there is room for words that are 40 % longer", async ({ page }) => {
  test.setTimeout(90_000);
  const words = longer();
  expect(words["Clear space"]).toBe("Clearen spaceen");
  await page.route("**/locales/de.json*", (route) => route.fulfill({ json: words }));
  for (const [name, address, width, height] of [
    ["home", "/", 1440, 900],
    ["home-1024", "/", 1024, 768],
    ["home-phone", "/", 390, 844],
    ["editor", "/editor/", 1440, 900],
    ["editor-1024", "/editor/", 1024, 768],
    ["editor-phone", "/editor/", 390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(`${address}?lang=de`);
    await page.waitForFunction(() => document.documentElement.lang === "de");
    await settle(page, 400);
    expect.soft(await overflow(page), name).toEqual([]);
    expect.soft(await crowded(page), name).toEqual([]);
    if (address === "/") expect.soft(await piled(page), name).toEqual([]);
    await shoot(page, `brandos-of-longer-${name}`);
  }
});

test("looks right in other sizes and languages", async ({ page }) => {
  test.setTimeout(150_000);
  for (const [name, address, width, height] of [
    ["home-1280", "/", 1280, 720],
    ["home-1024", "/", 1024, 768],
    ["home-1920", "/", 1920, 1080],
    ["home-360", "/", 360, 740],
    ["editor-1024", "/editor/", 1024, 768],
    ["editor-1920", "/editor/", 1920, 1080],
    ["editor-360", "/editor/", 360, 740],
    ["home-de", "/?lang=de", 1440, 900],
    ["editor-de", "/editor/?lang=de", 1440, 900],
    ["editor-ar", "/editor/?lang=ar", 1440, 900],
    ["editor-ja", "/editor/?lang=ja", 1440, 900],
    ["editor-tablet-de", "/editor/?lang=de", 820, 1180],
    ["home-tablet-ar", "/?lang=ar", 820, 1180],
    ["home-phone-de", "/?lang=de", 390, 844],
    ["home-phone-ar", "/?lang=ar", 390, 844],
    ["editor-phone-de", "/editor/?lang=de", 390, 844],
    ["editor-phone-ar", "/editor/?lang=ar", 390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto(address);
    const [, lang] = address.split("lang=");
    if (lang) await page.waitForFunction((wanted) => document.documentElement.lang === wanted, lang);
    await settle(page, 500);
    expect(await overflow(page), name).toEqual([]);
    if (name.startsWith("home")) expect(await piled(page), name).toEqual([]);
    await shoot(page, `brandos-of-${name}`);
  }
  // The visitor's own words in a script with signs above and below the letters.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/editor/?lang=ar");
  await page.waitForFunction(() => document.documentElement.lang === "ar");
  await page.locator(".strip button").nth(7).click();
  const adjectives = page.locator(".table .large .words");
  for (const [at, word] of ["هادئ", "دافئ", "دقيق"].entries()) await adjectives.nth(at).fill(word);
  await settle(page, 400);
  await shoot(page, "brandos-of-arabic-words");
});
