// Screenshots for looking at the screens by eye (admin-console-ui review), only when
// E2E_SHOTS names a folder: `E2E_SHOTS=/some/dir npm run e2e`. Otherwise nothing happens.
import { join } from 'node:path'
import type { Page } from '@playwright/test'

export async function shot(page: Page, name: string): Promise<void> {
  const dir = process.env.E2E_SHOTS
  if (dir) await page.screenshot({ path: join(dir, `${name}.png`), fullPage: true })
}
