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
      reducedMotion: "reduce",
      viewport: { width: 1200, height: 630 },
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForSelector("html.enhanced .chat-phone");
    await page.addStyleTag({
      content: `
        * { transition: none !important }
        .topics, .login, .bar, .hero-actions, .chat-controls { display: none }
        .nav { top: 55px; background: transparent }
        .nav .wrap { width: 88vw }
        .brand img { height: 56px; filter: brightness(0) invert(1) }
        .hero { min-height: 100vh; padding: 0 }
        .hero-copy p { margin-bottom: 0 }
        .chat-phone { zoom: 0.9 }
      `,
    });
    await page.evaluate(() => globalThis.document.fonts.ready);
    await page.screenshot({ path: "public/social.png" });
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
