// A brand that goes from the classic design to the new one and back. Runs with both designs behind the real web server.
import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { button, listen, open, shows, stored } from "./both/steps";
import { brandColour, onPage3, part, pick, ring, saved, says } from "./brand";
import { png, type Sample } from "./samples";

/** The typeface that Next.js draws its pictures with. These tests run in the folder "both". */
const font = (): Sample => ({ name: "Geist-Regular.ttf", mimeType: "font/ttf", buffer: readFileSync("../../node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf") });
/** What the classic design has saved, letter by letter. */
const draft = async (page: Page) => {
  const all = await stored(page);
  return [all["local brandos.draft.v1"], all["local brandos.draft.v1.defaults"]];
};
const upload = async (page: Page, title: string, file: Sample) => {
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("button", { name: title }).click()]);
  await chooser.setFiles(file);
};
/** The project file of the new design. */
const project = async (page: Page) => JSON.parse((await saved(page, () => pick(page, "Save project"))).bytes.toString());
const title = (page: Page) => page.locator("h1");
const offer = (page: Page) => says(page, "You also changed this in the classic design.");
const shoot = (page: Page, name: string) => page.screenshot({ path: `../.shots/classic-${name}.jpg`, type: "jpeg", quality: 82 });

test("a brand goes on in the other design, and each design keeps its own", async ({ page }) => {
  test.setTimeout(120_000);
  const faults = listen(page);
  const name = page.getByLabel("Brand name");
  const colours = ["#183f38", "#d4f46f", "#e6ede0", "#314842", "#30ae82"];

  // Made in the classic design: a red logo, a green palette, a typeface and words. Whoever leaves at once loses nothing.
  await open(page, "/editor/", "classic");
  await upload(page, "Open logo", ring);
  await expect(page.getByRole("button", { name: "Resample logo" })).toBeVisible();
  await page.getByRole("button", { name: "Next preset" }).click();
  await page.getByRole("button", { name: "Next preset" }).click();
  await page.getByLabel("Display typeface").selectOption("Space Grotesk Variable");
  await page.getByLabel("Tagline").fill("Since Tuesday");
  await name.fill("Fern & Sons");
  await page.waitForTimeout(100);
  await open(page, "/editor/", "classic");
  await expect(page.getByText("Draft restored")).toBeVisible();
  await expect(name).toHaveValue("Fern & Sons");
  await shoot(page, "1-made");
  const first = await draft(page);
  const { logo } = JSON.parse(first[0]);
  expect(logo).toContain("data:image/png;base64,");
  expect(JSON.parse(first[0])).toMatchObject({ brand: "Fern & Sons", tagline: "Since Tuesday", colors: colours });

  // In the new design it is there at once. The logo has its own red on the green of the brand, and its paper is gone.
  await open(page, "/editor/", "new");
  await expect(title(page)).toHaveText("Fern & Sons brand guide");
  await expect.poll(() => brandColour(page)).toBe("rgb(24, 63, 56)");
  await expect(page.locator(".saved")).toHaveText("Saved on this device");
  expect(await onPage3(page, 0, [[0.5, 0.06], [0.5, 0.5]])).toEqual(["#d8101f", "#ffffff"]);
  expect(await onPage3(page, 1, [[0.5, 0.06], [0.5, 0.5]])).toEqual(["#ffffff", "#314842"]);
  await shoot(page, "2-opened");
  // Nobody has touched the notes, so those of this design stand there.
  expect(await project(page)).toMatchObject({ name: "Fern & Sons", tagline: "Since Tuesday", notes: null, colours, display: "Space Grotesk", weight: 700, logo: { kind: "png", plain: false } });
  await part(page, "Name").click();
  await page.locator(".contents").getByRole("textbox", { name: "Tagline" }).fill("Since Monday");
  await page.waitForTimeout(700);
  await expect(page.locator(".saved")).toHaveText("Saved on this device");
  expect(await draft(page), "the classic design keeps its own").toEqual(first);

  // Back in the classic design nothing has changed. Looking at it there makes no news here.
  await open(page, "/editor/", "classic");
  await expect(page.getByText("Draft restored")).toBeVisible();
  await expect(page.getByLabel("Tagline")).toHaveValue("Since Tuesday");
  await page.waitForTimeout(700);
  expect(await draft(page)).toEqual(first);
  await open(page, "/editor/", "new");
  await expect(page.locator(".strip")).toContainText("Since Monday");
  await page.waitForTimeout(900);
  await expect(offer(page)).toHaveCount(0);

  // Changed there once more: it is offered here, and the way back is one step long.
  await open(page, "/editor/", "classic");
  await expect(page.getByText("Draft restored")).toBeVisible();
  await upload(page, "Upload font", font());
  await expect(page.getByRole("button", { name: "Remove font" })).toBeVisible();
  await name.fill("Fern & Daughters");
  await expect(page.getByText("Draft saved on this device")).toBeVisible();
  const second = await draft(page);
  expect(second).not.toEqual(first);
  await open(page, "/editor/", "new");
  await expect(title(page)).toHaveText("Fern & Sons brand guide");
  await expect(offer(page)).toBeVisible();
  await shoot(page, "3-offered");
  await offer(page).getByRole("button", { name: "Open that version" }).click();
  await expect(title(page)).toHaveText("Fern & Daughters brand guide");
  await expect(page.locator(".strip")).toContainText("Since Tuesday");
  await says(page, "Opened Fern & Daughters").getByRole("button", { name: "Undo" }).click();
  await expect(title(page)).toHaveText("Fern & Sons brand guide");
  await page.keyboard.press("Control+Shift+z");
  await expect(title(page)).toHaveText("Fern & Daughters brand guide");
  expect(await project(page)).toMatchObject({ name: "Fern & Daughters", display: "Custom", font: { name: "Geist-Regular.ttf" } });
  await page.keyboard.press("Control+z");
  await expect(title(page)).toHaveText("Fern & Sons brand guide");

  // It was offered once.
  await page.waitForTimeout(700);
  await page.reload();
  await expect(title(page)).toHaveText("Fern & Sons brand guide");
  await expect(page.locator(".strip")).toContainText("Since Monday");
  await page.waitForTimeout(900);
  await expect(offer(page)).toHaveCount(0);
  expect(await draft(page)).toEqual(second);
  expect(faults).toEqual([]);
});

test("only the button that clears everything takes the brand of the classic design away", async ({ page }) => {
  const faults = listen(page);
  await open(page, "/editor/", "classic");
  await page.getByLabel("Brand name").fill("Fern & Sons");
  await expect(page.getByText("Draft saved on this device")).toBeVisible();
  const before = await draft(page);

  // Whoever puts the sample back in the new design loses nothing in the classic one.
  await open(page, "/editor/", "new");
  await expect(title(page)).toHaveText("Fern & Sons brand guide");
  await part(page, "Name").click();
  await page.getByRole("button", { name: "Restore sample" }).click();
  await expect(title(page)).toHaveText("Slow Post brand guide");
  await page.waitForTimeout(700);
  expect(await draft(page)).toEqual(before);

  await open(page, "/privacy/", "new");
  const rows = page.locator(".rows");
  await expect(rows).toContainText("The classic design has saved a brand of its own on this device.");
  await page.getByRole("button", { name: "Clear saved work" }).click();
  await expect(page.getByText("There is no saved work on this device.")).toBeVisible();
  expect(await draft(page)).toEqual([undefined, undefined]);
  await says(page, "Saved work cleared").getByRole("button", { name: "Undo" }).click();
  await expect(rows).toContainText("The classic design has saved a brand of its own on this device.");
  expect(await draft(page)).toEqual(before);
  await page.getByRole("button", { name: "Clear saved work" }).click();
  await expect(page.getByText("There is no saved work on this device.")).toBeVisible();
  await open(page, "/editor/", "classic");
  await expect(page.getByLabel("Brand name")).toHaveValue("Solera");
  expect(faults).toEqual([]);
});

test("a logo that is too large for the storage of the classic design stays open when the design changes", async ({ page, context }) => {
  await open(page, "/editor/", "classic");
  await page.getByLabel("Brand name").fill("Fern & Sons");
  await expect(page.getByText("Draft saved on this device")).toBeVisible();
  // Nothing in it repeats, so it hardly shrinks: more than five million letters as text.
  let seed = 7;
  const noise = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed % 256;
  };
  await upload(page, "Open logo", png(1200, 1200, () => [noise(), noise(), noise(), 255], "noise.png"));
  const warning = page.getByText("Draft unavailable. Save a project file.");
  await expect(warning).toBeVisible({ timeout: 20_000 });
  // The classic design does not keep everything by itself, so the new one opens beside it.
  const [beside] = await Promise.all([context.waitForEvent("page"), button(page, "classic").filter({ visible: true }).first().click()]);
  await shows(beside, "new");
  await shows(page, "classic");
  await expect(warning).toBeVisible();
  await expect(page.getByRole("button", { name: "Resample logo" })).toBeVisible();
});
