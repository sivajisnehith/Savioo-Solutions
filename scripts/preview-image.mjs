// Regenerate after editing the brand or headline. Uses local Chrome.
import { chromium } from "playwright";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5199 },
});
await server.listen();
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      reducedMotion: "reduce",
      viewport: { width: 1200, height: 630 },
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForSelector(".hero-copy.in");
    await page.addStyleTag({
      content:
        ".nav,.begin{display:none}.hero{height:100vh}.hero-copy p{font-size:1.45rem}",
    });
    await page.evaluate(() => globalThis.document.fonts.ready);
    await page.screenshot({ path: "public/social.png" });
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
