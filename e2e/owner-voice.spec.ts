// An owner listens to the voices and picks one, in a real browser against the real backend.
import { readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { STAFF_FILE } from './paths.ts'
import { shot } from './shots.ts'

async function expectNoAxeViolations(page: Page) {
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
  expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
}

const card = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name })

test('an owner hears every voice and chooses one', async ({ page }) => {
  const staff = JSON.parse(readFileSync(STAFF_FILE, 'utf-8')) as { voice: { setup_url: string } }
  await page.goto(`/app/setup${new URL(staff.voice.setup_url).hash}`)
  await page.getByLabel('New password').fill('an owner voice password')
  await page.getByRole('button', { name: 'Save and log in' }).click()
  await page.getByRole('link', { name: 'Voice' }).click()
  await expect(card(page, 'Bhavani').getByText('Used on your calls')).toBeVisible()
  await expectNoAxeViolations(page)
  await shot(page, 'voice')

  // Every voice on offer has its sample, and the browser can play it.
  const plays = page.getByRole('button', { name: /^Play / })
  await expect(plays).toHaveCount(6)
  for (const name of ['Bhavani', 'Sindhu', 'Ramya', 'Divya', 'Pavan', 'Charan']) {
    await page.getByRole('button', { name: `Play ${name}` }).click()
    await expect(page.getByRole('button', { name: `Stop ${name}` })).toBeVisible()
    await page.waitForTimeout(200) // a file that cannot be played fails by now
    await expect(page.getByRole('alert')).toHaveCount(0)
  }
  await page.getByRole('button', { name: 'Stop Charan' }).click()

  await page.getByRole('button', { name: "Use Pavan's voice" }).click()
  await expect(page.getByRole('checkbox', { name: /from Bhavani to Pavan/ })).toBeChecked()
  await expectNoAxeViolations(page)
  await shot(page, 'voice-dialog')
  await page.getByRole('button', { name: 'Use this voice', exact: true }).click()
  await expect(card(page, 'Pavan').getByText('Used on your calls')).toBeVisible()
  await shot(page, 'voice-chosen')

  await page.setViewportSize({ width: 320, height: 700 })
  await page.reload()
  await expect(card(page, 'Pavan').getByText('Used on your calls')).toBeVisible()
  const overflow = await page.evaluate<number>(
    'document.documentElement.scrollWidth - document.documentElement.clientWidth',
  )
  expect(overflow).toBe(0)
  await expectNoAxeViolations(page)
  if (process.env.E2E_SHOTS)
    await page.screenshot({ path: `${process.env.E2E_SHOTS}/voice-320.png` })
})
