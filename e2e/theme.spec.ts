// The saved theme survives a reload. public/theme.js applies it before React starts, so
// this fails if index.html points at the wrong path for that script (it did: the dev
// server doubled the /admin/ base and the page always came back light).
import { expect, test } from '@playwright/test'

for (const scheme of ['light', 'dark'] as const) {
  test(`a saved theme is applied on reload (system prefers ${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    const html = page.locator('html')

    await page.goto('/admin/login')
    const opposite = scheme === 'light' ? 'dark' : 'light'
    await page.evaluate((t) => localStorage.setItem('vaani.theme', t), opposite)
    await page.reload()
    await expect(html).toHaveAttribute('data-theme', opposite)

    // No saved choice: follow the system setting.
    await page.evaluate(() => localStorage.removeItem('vaani.theme'))
    await page.reload()
    await expect(html).toHaveAttribute('data-theme', scheme)
  })
}
