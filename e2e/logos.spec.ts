// Logos that cause trouble, and colours that do. The worst that this app can
// do is to show a logo that was changed, or to say something about it that is
// not so.
import { expect, type Page, test } from "@playwright/test";
import { badge, brandColour, crowded, dotted, give, keep, kite, landscape, look, onPage3, open, part, pick, reversed, ring, saved, says, serious, sizeOf, svg, unzip, white } from "./brand";
import { png, type Sample, samples } from "./samples";
import { overflow, settle, shoot, watch } from "./site";

const become = async (page: Page, file: Sample, name: string) => {
  await give(page, file);
  await expect(page.locator("h1")).toHaveText(`${name} brand guide`);
  await settle(page, 300);
};

/** Takes the brand kit along. What holds for every kit is checked here: no file is empty, and none speaks of another one that is not there. */
async function kitOf(page: Page): Promise<Map<string, Buffer>> {
  const { name, bytes } = await saved(page, () => page.getByRole("button", { name: "Download brand kit" }).click());
  const files = unzip(bytes);
  const names = [...files.keys()];
  const text = (path: string) => files.get(path)?.toString() ?? "";
  for (const [path, content] of files) expect(content.length, path).toBeGreaterThan(20);
  const icons = [...text("favicon/head.html").matchAll(/href="\/([^"]+)"/g)].map(([, file]) => file);
  const listed = (JSON.parse(text("favicon/site.webmanifest")) as { icons: { src: string }[] }).icons.map(({ src }) => src.slice(1));
  expect(icons.length).toBeGreaterThan(2);
  for (const file of [...icons, ...listed]) expect(names, name).toContain(`favicon/${file}`);
  const [, places] = text("readme.txt").split(/-{60}\r\n/);
  const told = [...places.matchAll(/^(\S+) {2}/gm)].map(([, start]) => start);
  expect(told.length).toBeGreaterThan(5);
  for (const start of told) expect(names.some((one) => one.startsWith(start)), start).toBe(true);
  return files;
}
const file = (files: Map<string, Buffer>, path: string): Buffer => {
  expect([...files.keys()]).toContain(path);
  return files.get(path) as Buffer;
};

test("a figure on a coloured ground can be seen in one colour as well", async ({ page }) => {
  test.setTimeout(90_000);
  const problems = watch(page);
  await open(page, "/editor/");
  await become(page, badge, "Badge");
  const files = await kitOf(page);
  const middle: [number, number][] = [[0.5, 0.5], [0.5, 0.84], [0.02, 0.02]];
  // The bar in the middle, the disc below it, and nothing in the corner.
  expect(await look(page, file(files, "logo/badge-logo-256.png"), middle)).toEqual(["#ffd200", "#c8101f", "clear"]);
  expect(await look(page, file(files, "logo/badge-logo-black-256.png"), middle)).toEqual(["clear", "#000000", "clear"]);
  expect(await look(page, file(files, "logo/badge-logo-white-256.png"), middle)).toEqual(["clear", "#ffffff", "clear"]);
  expect(await look(page, file(files, "favicon/icon-512.png"), [[0.5, 0.5], [0.5, 0.66], [0.02, 0.02]])).toEqual(["#c8101f", "#ffffff", "#c8101f"]);
  expect(await look(page, file(files, "social/badge-avatar-1024x1024.png"), [[0.5, 0.5], [0.5, 0.7], [0.02, 0.02]])).toEqual(["#c8101f", "#ffffff", "#c8101f"]);
  // A picture is never blown up, and there is no drawing of it that could be saved.
  expect(sizeOf(file(files, "logo/badge-logo-391.png"))).toBe("391x391");
  expect([...files.keys()].filter((path) => /logo[^/]*\.svg$/.test(path) && !path.includes("with-name"))).toEqual([]);
  keep("badge-black.png", file(files, "logo/badge-logo-with-name-black.png"));
  // The same as a drawing.
  await become(page, { ...samples.svg(), name: "roof.svg" }, "Roof");
  const drawn = await kitOf(page);
  for (const [ending, ground] of [["-black", "#000000"], ["-white", "#ffffff"]]) {
    expect(await look(page, file(drawn, `logo/roof-logo${ending}-256.png`), middle)).toEqual(["clear", ground, "clear"]);
    expect(await look(page, file(drawn, `logo/roof-logo${ending}.svg`), middle, "image/svg+xml")).toEqual(["clear", ground, "clear"]);
  }
  expect(await look(page, file(drawn, "favicon/favicon.svg"), [[0.5, 0.5], [0.5, 0.72], [0.02, 0.02]], "image/svg+xml")).toEqual(["#1f6f5c", "#ffffff", "#1f6f5c"]);
  expect(problems).toEqual([]);
});

test("a small JPEG full of noise is read as well", async ({ page }) => {
  await open(page, "/editor/");
  for (const [name, source, wanted] of [["Badge", badge, ["#000000", "#ffffff"]], ["Ring", ring, ["#000000", "#ffffff"]]] as const) {
    const noisy = await page.evaluate(async (address) => {
      const image = new Image();
      image.src = address;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 220;
      const context = canvas.getContext("2d") as CanvasRenderingContext2D;
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, 220, 220);
      context.drawImage(image, 10, 10, 200, 200);
      return canvas.toDataURL("image/jpeg", 0.7).split(",")[1];
    }, `data:image/png;base64,${source.buffer.toString("base64")}`);
    await give(page, { name: `${name.toLowerCase()}.jpg`, mimeType: "image/jpeg", buffer: Buffer.from(noisy, "base64") });
    await expect(says(page, "Its white background was removed.")).toBeVisible();
    await expect(page.locator("h1")).toHaveText(`${name} brand guide`);
    await settle(page, 300);
    // On the accent colour it is black or white, and its middle shows the ground.
    const [centre, body] = await onPage3(page, 2, [[0.5, 0.5], [0.5, 0.9]]);
    expect(wanted).toContain(body);
    expect(centre).not.toBe(body);
    await page.locator(".k-toast").getByRole("button", { name: "Close" }).first().click();
  }
});

test("white words beside a sign belong to the logo", async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, "/editor/");
  await give(page, reversed);
  await expect(says(page, "Its colours are too weak for white, so on white the guide shows it in black.")).toBeVisible();
  await expect(page.locator("h1")).toHaveText("Reversed brand guide");
  await settle(page, 300);
  await expect(page.locator(".table")).toContainText("Its own colours are too weak for white, so there it is black. On Ink it has its own colours");
  const places: [number, number][] = [[0.167, 0.5], [0.667, 0.36], [0.5, 0.92]];
  expect(await onPage3(page, 0, places)).toEqual(["#000000", "#000000", "#ffffff"]);
  expect((await onPage3(page, 1, places)).slice(0, 2)).toEqual(["#0b57d0", "#ffffff"]);
  const [sign, words, ground] = await onPage3(page, 2, places);
  expect(sign).toBe(words);
  expect(sign).not.toBe(ground);
  await shoot(page, "brandos-of-a-reversed-logo");
  const files = await kitOf(page);
  expect(await look(page, file(files, "logo/reversed-logo-black-512.png"), places)).toEqual(["#000000", "#000000", "clear"]);
  expect(await look(page, file(files, "logo/reversed-logo-white-512.png"), places)).toEqual(["#ffffff", "#ffffff", "clear"]);
  expect(await look(page, file(files, "logo/reversed-logo-512.png"), places)).toEqual(["#0b57d0", "#ffffff", "clear"]);
  expect(file(files, "readme.txt").toString()).toContain("On white take the black version.");
  keep("reversed-guide.pdf", file(files, "reversed-guide.pdf"));
});

test("a small second colour stays, a logo in one colour follows the brand", async ({ page }) => {
  await open(page, "/editor/");
  await become(page, dotted, "Dotted");
  const places: [number, number][] = [[0.4, 0.5], [0.94, 0.76]];
  expect(await onPage3(page, 0, places)).toEqual(["#000000", "#d8101f"]);
  await part(page, "Colour").click();
  const primary = page.locator(".contents").getByRole("textbox", { name: "Primary", exact: true });
  await primary.fill("#007a4d");
  await expect.poll(() => brandColour(page)).toBe("rgb(0, 122, 77)");
  const follows = page.getByText("Your logo has one colour. It follows the primary colour.");
  await expect(follows).toHaveCount(0);
  await part(page, "The mark").click();
  await settle(page, 300);
  expect(await onPage3(page, 0, places)).toEqual(["#000000", "#d8101f"]);
  const files = await kitOf(page);
  expect(await look(page, file(files, "logo/dotted-logo-1024.png"), places)).toEqual(["#000000", "#d8101f"]);
  expect(await look(page, file(files, "logo/dotted-logo-black-1024.png"), places)).toEqual(["#000000", "#000000"]);

  await become(page, kite, "Kite");
  await part(page, "Colour").click();
  await expect(follows).toBeVisible();
  await primary.fill("#007a4d");
  await part(page, "The mark").click();
  await settle(page, 300);
  expect(await onPage3(page, 0, [[0.5, 0.4]])).toEqual(["#007a4d"]);
});

test("a white logo leaves the colours alone and is black on white", async ({ page }) => {
  await open(page, "/editor/");
  await give(page, white);
  await expect(says(page, "It is white, so your palette stays as it is. On white the guide shows it in black.")).toBeVisible();
  await expect(page.locator("h1")).toHaveText("Snow brand guide");
  expect(await brandColour(page)).toBe("rgb(216, 16, 31)");
  await settle(page, 300);
  expect(await onPage3(page, 0, [[0.5, 0.8]])).toEqual(["#000000"]);
  await shoot(page, "brandos-of-a-white-logo");
  const drawing = await saved(page, () => pick(page, "Save pages 2–3 as SVG"));
  expect(drawing.bytes.toString()).toContain("#ffffff");
  await open(page, "/");
  await expect(page.locator(".own-logo")).toHaveAttribute("data-chosen", "true");
  expect(await serious(page)).toEqual([]);
});

test("a photograph has no version in one colour, and the guide says so", async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, "/editor/");
  await become(page, landscape, "Landscape");
  // Its sky is no paper.
  await expect(says(page, "Its white background was removed.")).toHaveCount(0);
  await expect(page.locator(".table")).toContainText("This logo keeps its own colours on every ground. In one colour nothing of it could be recognised.");
  await expect(page.locator(".contents")).toContainText("there is no black or white version of it");
  await page.locator(".strip").getByRole("button", { name: "Never" }).click();
  await expect(page.locator(".table")).toContainText("Do not put it on a restless ground.");
  await expect(page.locator(".table")).not.toContainText("Do not put it on a ground it drowns in.");
  await settle(page, 400);
  await shoot(page, "brandos-of-a-landscape");
  const files = await kitOf(page);
  expect([...files.keys()].filter((path) => /-(black|white)/.test(path))).toEqual([]);
  expect(file(files, "readme.txt").toString()).toContain("The logo alone and with the name.");
  keep("landscape-avatar.png", file(files, "social/landscape-avatar-1024x1024.png"));
});

const block = (name: string, width: number, height: number) => svg(name, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${Array.from({ length: Math.round(Math.max(width, height) / 40) }, (_, at) => (width > height ? `<path d="M${at * 40} 0h26v${height}h-26z" fill="${at % 3 ? "#14213d" : "#e4572e"}"/>` : `<path d="M0 ${at * 40}h${width}v26h-${width}z" fill="${at % 3 ? "#14213d" : "#e4572e"}"/>`)).join("")}</svg>`);

test("clear space and wrong uses can be recognised with logos of every shape", async ({ page }) => {
  test.setTimeout(120_000);
  await open(page, "/editor/");
  for (const [name, logo] of [["Kite", kite], ["Wide", block("wide.svg", 960, 80)], ["Tall", block("tall.svg", 80, 800)], ["Ring", ring], ["Badge", badge]] as const) {
    await become(page, logo, name);
    await page.locator(".strip").getByRole("button", { name: "Clear space" }).click();
    await settle(page, 200);
    // The text speaks of a space marked x, so there have to be some.
    const letters = page.locator(".table .space-plate .letter");
    await expect(letters).toHaveCount(2);
    for (const letter of await letters.all()) await expect(letter).toBeInViewport({ ratio: 0.9 });
    // Every size of the row stays on the page.
    const row = await page.locator(".table .scale-row [data-wears]").evaluateAll((marks) => marks.map((mark) => mark.getBoundingClientRect().right - (mark.closest(".page")?.getBoundingClientRect().right ?? 0)));
    expect(Math.max(...row), name).toBeLessThanOrEqual(0);
    // Wherever a ground ends beside the mark, as on a card, a sign or an icon, it keeps that space as well.
    const close = await page.locator(".strip .page:is([data-page='2'], [data-page='3'], [data-page='17'], [data-page='19'], [data-page='21']) .mark-in").evaluateAll((boxes) =>
      boxes.flatMap((box) => {
        const sheet = box.closest(".page") as HTMLElement;
        const mark = (box.querySelector("[data-wears]") as HTMLElement).getBoundingClientRect();
        const ground = (box.parentElement as HTMLElement).getBoundingClientRect();
        const room = Math.min(mark.left - ground.left, ground.right - mark.right, mark.top - ground.top, ground.bottom - mark.bottom);
        const unit = sheet.getBoundingClientRect().width / 600;
        return room > 0.25 * mark.height - unit ? [] : [`page ${sheet.dataset.page}: ${(room / unit).toFixed(1)} beside a mark that is ${(mark.height / unit).toFixed(1)} high`];
      }),
    );
    expect(close, name).toEqual([]);
    const space = await saved(page, () => pick(page, "Save pages 4–5 as PNG"));
    keep(`space-${name.toLowerCase()}.png`, space.bytes);
    await page.locator(".strip").getByRole("button", { name: "Never" }).click();
    await settle(page, 200);
    await expect(page.locator(".table .mistake")).toHaveCount(7);
    const never = await saved(page, () => pick(page, "Save pages 6–7 as PNG"));
    keep(`never-${name.toLowerCase()}.png`, never.bytes);
    if (name !== "Wide" && name !== "Tall") continue;
    // In the icons, nothing touches the edge or leaves the circle that some phones cut out.
    const files = await kitOf(page);
    for (const [path, near] of [["favicon/favicon-32.png", 0.02], ["favicon/icon-512.png", 0.07], ["favicon/icon-maskable-512.png", 0.13]] as const) {
      const icon = file(files, path);
      const [corner, ...edges] = await look(page, icon, [[0.01, 0.01], [near, 0.5], [1 - near, 0.5], [0.5, near], [0.5, 1 - near]]);
      expect(new Set(edges), `${name} ${path}`).toEqual(new Set([corner]));
      keep(`icon-${name.toLowerCase()}-${path.split("-").at(-1)}`, icon);
    }
  }
});

test("drawings from all kinds of programs arrive whole", async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ colorScheme: "dark" });
  await open(page, "/editor/");
  const flag = '<path d="M0 0H300V150H0z" fill="#007a4d"/><path d="M250 100h50v50h-50z" fill="#ffc800"/>';
  const places: [number, number][] = [[0.1, 0.1], [0.92, 0.84]];
  const green = ["#007a4d", "#ffc800"];
  // Millimetres without a drawing area, nothing at all, and a piece of code that somebody copied out of a website.
  for (const [name, content] of [
    ["Metric", `<svg xmlns="http://www.w3.org/2000/svg" width="79.375mm" height="39.6875mm">${flag}</svg>`],
    ["Sizeless", `<svg xmlns="http://www.w3.org/2000/svg">${flag}</svg>`],
    ["Copied", `<svg viewBox="0 0 300 150" class="logo">${flag}</svg>`],
  ]) {
    await become(page, svg(`${name.toLowerCase()}.svg`, content), name);
    expect(await onPage3(page, 0, places), name).toEqual(green);
  }
  // A file that turns white on a dark device. The guide is paper, by day and by night.
  await become(page, svg("turncoat.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 150"><style>path{fill:#007a4d}.b{fill:#ffc800}@media (prefers-color-scheme: dark){path{fill:#fff}}</style><path d="M0 0H300V150H0z"/><path class="b" d="M250 100h50v50h-50z"/></svg>`), "Turncoat");
  expect(await onPage3(page, 0, places)).toEqual(green);

  // Letters in a typeface that is not here look different, and that is said.
  const word = (family: string, style = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 80">${style}<text x="6" y="60" font-size="56" font-family="${family}" fill="#007a4d">Rag wave</text></svg>`;
  await become(page, svg("lettered.svg", word("Avenir Next Rounded")), "Lettered");
  await expect(says(page, "The typeface Avenir Next Rounded is not on this device, so the letters look different.")).toBeVisible();
  const [first, second] = [[] as string[], [] as string[]];
  const points = Array.from({ length: 60 }, (_, at): [number, number] => [(at + 0.5) / 60, 0.55]);
  first.push(...(await onPage3(page, 0, points)));
  // One that comes along inside of the file is used.
  const font = samples.font().buffer.toString("base64");
  await become(page, svg("packed.svg", word("Brought Along", `<style>@font-face{font-family:"Brought Along";src:url(data:font/ttf;base64,${font})}</style>`)), "Packed");
  await expect(says(page, "It uses gradients, masks or live text, so it is kept as a picture.")).toBeVisible();
  second.push(...(await onPage3(page, 0, points)));
  expect(second).not.toEqual(first);
});

test("a large picture full of details can be saved as a project and opened again", async ({ page }) => {
  test.setTimeout(120_000);
  await open(page, "/editor/");
  let seed = 11;
  const next = () => {
    seed = (seed * 48271) % 2147483647;
    return seed % 256;
  };
  await give(page, png(1600, 1600, () => [next(), next(), next(), 255], "crowd.png"));
  await expect(page.locator("h1")).toHaveText("Crowd brand guide", { timeout: 40_000 });
  const project = await saved(page, () => pick(page, "Save project"));
  expect(project.bytes.length).toBeGreaterThan(9e6);
  await part(page, "Name").click();
  await page.getByRole("button", { name: "Restore sample" }).click();
  await expect(page.locator("h1")).toHaveText("Slow Post brand guide");
  await give(page, { name: project.name, mimeType: "application/json", buffer: project.bytes });
  await expect(page.locator("h1")).toHaveText("Crowd brand guide", { timeout: 40_000 });
  await expect(says(page, "Opened crowd.brandos.json")).toBeVisible();
});

test("every colour leaves the pages readable, by day and by night", async ({ page }) => {
  test.setTimeout(180_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const wrong: string[] = [];
  for (const [name, colour] of [["yellow", "#ffc800"], ["white", "#ffffff"], ["black", "#000000"], ["neon", "#39ff14"], ["grey", "#767676"]]) {
    await open(page, "/");
    await page.locator("#pick-colour").getByLabel("Own colour").fill(colour);
    await expect.poll(() => page.locator("header").evaluate((band) => getComputedStyle(band).backgroundColor)).toBe(`rgb(${[1, 3, 5].map((at) => Number.parseInt(colour.slice(at, at + 2), 16)).join(", ")})`);
    // It is stored a moment later, and the other pages wear it as well.
    await page.waitForTimeout(700);
    for (const address of ["/", "/editor/", "/faq/", "/guide/"]) {
      for (const scheme of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
        if (scheme === "light" && address !== "/") await open(page, address);
        await settle(page, 200);
        wrong.push(...(await serious(page)).map((one) => `${name} ${scheme} ${address}: ${one}`));
        if (address === "/" || address === "/editor/") await shoot(page, `brandos-of-${name}-${scheme}${address === "/" ? "" : "-editor"}`);
      }
    }
  }
  expect(wrong).toEqual([]);
});

test("the first page gives everything back", async ({ page }) => {
  await open(page, "/");
  const own = page.locator(".own-logo");
  const reset = page.locator(".picker").getByRole("button", { name: "Restore sample" });
  await expect(reset).toHaveCount(0);
  await give(page, kite);
  await expect(own).toHaveAttribute("data-chosen", "true");
  await expect.poll(() => brandColour(page)).toBe("rgb(11, 87, 208)");
  // A sample beside it is quickly pressed. The logo is not gone.
  await page.getByRole("radio", { name: "Night Shift" }).check({ force: true });
  await page.getByRole("radio", { name: "Late Riser" }).check({ force: true });
  await expect(own).toHaveAttribute("data-chosen", "false");
  await says(page, "A sample has taken the place of your logo").getByRole("button", { name: "Undo" }).click();
  await expect(own).toHaveAttribute("data-chosen", "true");
  await reset.click();
  await expect.poll(() => brandColour(page)).toBe("rgb(216, 16, 31)");
  await expect(own).toHaveAttribute("data-chosen", "false");
  await expect(reset).toHaveCount(0);
  await says(page, "The sample is back").getByRole("button", { name: "Undo" }).click();
  await expect(own).toHaveAttribute("data-chosen", "true");
  await expect.poll(() => brandColour(page)).toBe("rgb(11, 87, 208)");
});

test("of several logos the first one is taken, and that is said", async ({ page }) => {
  await open(page, "/editor/");
  await give(page, kite, ring, badge);
  await expect(page.locator("h1")).toHaveText("Kite brand guide");
  await expect(says(page, "2 files were left out. A guide takes one logo and one font, or one project.")).toBeVisible();
});

test("a long name stands in two lines and stays on its page", async ({ page }) => {
  await open(page, "/editor/");
  await become(page, kite, "Kite");
  await part(page, "Name").click();
  const field = page.locator(".contents").getByRole("textbox", { name: "Brand name" });
  for (const name of ["Stadtwerke Lüdenscheid-Altena Nord GmbH & Co. KG", "The Royal Society for the Encouragement of Slow Post, London"]) {
    await field.fill(name);
    await expect(page.locator("h1")).toHaveText(`${name} brand guide`);
    await settle(page, 400);
    expect(await crowded(page)).toEqual([]);
    const outside = await page.locator(".strip .lockup").evaluateAll((all) =>
      all.flatMap((one) => {
        const [room, box] = [one.closest(".page")?.getBoundingClientRect(), one.getBoundingClientRect()];
        return room && (box.right > room.right + 0.5 || box.left < room.left - 0.5) ? [`page ${one.closest(".page")?.getAttribute("data-page")}: ${box.left - room.left} to ${box.right - room.left} of ${room.width}`] : [];
      }),
    );
    expect(outside).toEqual([]);
    expect(await page.locator(".strip .lockup-name > span").count()).toBeGreaterThan(5);
  }
  // On the letter there is room for the name and for the address beside it, also when that is long.
  await part(page, "At work").click();
  const website = page.locator(".contents").getByRole("textbox", { name: "Website" });
  for (const address of [await website.inputValue(), "stadtwerke-luedenscheid-altena.example"]) {
    await website.fill(address);
    await settle(page, 400);
    const [mark, words, sheet] = await page.locator(".strip .letter-head").evaluate((head) => [...head.children, head.parentElement as HTMLElement].map((one) => one.getBoundingClientRect()).map(({ left, right }) => ({ left, right })));
    expect(words.left, address).toBeGreaterThan(mark.right);
    expect(words.right, address).toBeLessThan(sheet.right);
  }
  const files = await kitOf(page);
  const [first] = [...files.keys()].filter((path) => /with-name\.png$/.test(path));
  keep("long-name.png", file(files, first));
  keep("long-name.pdf", file(files, [...files.keys()].find((path) => path.endsWith("-guide.pdf")) ?? ""));
  expect(await overflow(page)).toEqual([]);
});
