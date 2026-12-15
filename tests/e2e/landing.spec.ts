import { expect, test } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { join } from "node:path";

function compareBaseline(width: number, png: Buffer) {
  const directory = process.env.VISUAL_BASELINE_DIR;
  if (!directory) return;
  const expected = readFileSync(join(directory, width + ".png"));
  expect(
    png.equals(expected),
    "Full-page PNG changed at " + width + "px. Review the Playwright artifact.",
  ).toBe(true);
}
for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
  test("static page at " + width + "px", async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
    await expect(page.locator("form,script,audio")).toHaveCount(0);
    const png = await page.screenshot({
      path: testInfo.outputPath("landing.png"),
      fullPage: true,
    });
    compareBaseline(width, png);
    const audit = await new AxeBuilder({ page }).analyze();
    expect(audit.violations).toEqual([]);
    for (const href of ["#main", "#top", "#how", "#pilot", "#faq", "#sample"]) {
      await page.keyboard.press("Tab");
      await expect(page.locator(":focus")).toHaveAttribute("href", href);
      await expect(page.locator(":focus")).toHaveCSS("outline-style", "solid");
    }
    await page.keyboard.press("Enter");
    await expect(page.getByRole("article")).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await expect(page.locator("details[open]")).toHaveCount(1);
    await page.keyboard.press("Space");
    await expect(page.locator("details[open]")).toHaveCount(0);
    await page
      .getByRole("link", { name: "See the sample call" })
      .last()
      .click();
    await expect(page.getByRole("article")).toBeFocused();
    for (const link of await page.locator("nav a").all()) {
      await link.click();
      await expect(page.locator(":target")).toHaveCount(1);
      expect(new URL(page.url()).hash).toBe(await link.getAttribute("href"));
    }
    await page.getByRole("link", { name: "Back to top" }).click();
    await expect(page).toHaveURL(/#top$/);
    expect(errors).toEqual([]);
  });
}
