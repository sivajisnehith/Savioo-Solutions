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
      viewport: { width: 1200, height: 630 },
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.addStyleTag({
      content: `
 header nav,footer,section,.intro p,.intro a,#sample,.skip{display:none}
 header.wrap{border:0;height:144px}
 .brand{font-size:60px}
 .brand img{width:56px}
 .hero.wrap{display:block;padding:16px 0}
 h1{font-size:128px}
 `,
    });
    await page.waitForSelector("h1");
    await page.evaluate(() => globalThis.document.fonts.ready);
    await page.screenshot({ path: "public/social.png" });
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
