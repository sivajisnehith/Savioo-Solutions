import { expect, chromium } from "@playwright/test";
import { env } from "node:process";
import { URL } from "node:url";
import { preview } from "vite";

const origin = "http://127.0.0.1:4287";
const api = "https://api.savioo.in";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4287, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch({ channel: env.PLAYWRIGHT_CHANNEL });
  const page = await browser.newPage({ baseURL: origin });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    if (url.href !== api + "/api/v1/me") return route.abort();
    return route.fulfill({
      status: 401,
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Credentials": "true",
      },
      json: { error: { code: "UNAUTHENTICATED", message: "Log in" } },
    });
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Log in / Sign up" }),
  ).toHaveAttribute("href", "https://voice.savioo.in/app");
  await page
    .locator(".topics")
    .getByRole("link", { name: "Voices", exact: true })
    .click();
  await expect(page.locator("#voices")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Play / })).toHaveCount(5);
  await page.locator(".brand").click();
  await expect(
    page.locator("#book-a-pilot").getByRole("link", { name: /Book a Pilot/ }),
  ).toHaveAttribute("href", /^mailto:/);
  await page.goto("/admin/login");
  await expect(page.getByLabel("Email")).toBeVisible();
  await page.goto("/app/login");
  await expect(
    page.getByRole("link", { name: "Continue with Google" }),
  ).toHaveAttribute("href", api + "/api/v1/auth/google/start");
} finally {
  await browser?.close();
  await server.close();
}
