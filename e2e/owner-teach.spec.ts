// An owner teaches the agent in all four ways, in a real browser with a pretend microphone,
// against the real backend with pretend models.
import { readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { STAFF_FILE } from './paths.ts'
import { shot } from './shots.ts'

test.use({
  launchOptions: {
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  },
})

async function expectNoAxeViolations(page: Page) {
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
  expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
}

/** Checks the fact that was read, adds it, and finds it in what the agent knows. */
async function addFact(page: Page, fact: string) {
  const review = page.getByRole('region', { name: 'Check these facts' })
  await expect(review.getByLabel('Fact 1', { exact: true })).toHaveValue(fact, { timeout: 15_000 })
  await review.getByRole('button', { name: 'Add 1 fact' }).click()
  await expect(review).toBeHidden()
  await expect(
    page.getByRole('region', { name: 'What your agent knows' }).getByText(fact, { exact: true }),
  ).toBeVisible()
}

test('an owner teaches by text, photo, voice note and web page', async ({ page }) => {
  test.setTimeout(90_000)
  const staff = JSON.parse(readFileSync(STAFF_FILE, 'utf-8')) as { lister: { setup_url: string } }
  await page.goto(`/app/setup${new URL(staff.lister.setup_url).hash}`)
  await page.getByLabel('New password').fill('an owner list password')
  await page.getByRole('button', { name: 'Save and log in' }).click()
  await page.getByRole('link', { name: 'Teach' }).click()
  await expectNoAxeViolations(page)
  await shot(page, 'teach-empty')

  const downloading = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download guide (Word)' }).click()
  const guide = await downloading
  expect(guide.suggestedFilename()).toBe('savioo-agent-guide.docx')
  // A Word file is a ZIP; the app's own page would come back if the file were missing.
  expect(
    readFileSync(await guide.path())
      .subarray(0, 2)
      .toString(),
  ).toBe('PK')

  await page.getByLabel('What should your agent know?').fill('Tomatoes are Rs 40 per kg.')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByRole('region', { name: 'Check these facts' })).toBeVisible()
  await expectNoAxeViolations(page)
  await shot(page, 'teach-review')
  await addFact(page, 'Tomatoes are Rs 40 per kg.')

  await page.getByText('Photo', { exact: true }).click()
  await page
    .getByLabel('Photo', { exact: true })
    .last()
    .setInputFiles({
      name: 'prices.png',
      mimeType: 'image/png',
      buffer: await page.screenshot(),
    })
  await addFact(page, 'Brinjal is Rs 35 per kg.')

  await page.getByText('Voice note', { exact: true }).click()
  await page.getByRole('button', { name: 'Record' }).click()
  await expect(page.getByText('Recording: 2 of 60 seconds')).toBeVisible()
  await page.getByRole('button', { name: 'Stop and send' }).click()
  await addFact(page, 'We are closed on Sunday.')

  await page.getByText('Web page', { exact: true }).click()
  await page.getByLabel('Link of the page').fill('shop.e2e.example/prices')
  await page.getByRole('button', { name: 'Read this page' }).click()
  const review = page.getByRole('region', { name: 'Check these facts' })
  await expect(review.getByText('What we read')).toBeVisible({ timeout: 15_000 })
  await shot(page, 'teach-page-read')
  await review.getByRole('button', { name: 'Throw away' }).click()
  await expect(review).toBeHidden()

  await page.getByRole('button', { name: 'Remove: Brinjal is Rs 35 per kg.' }).click()
  await page.getByRole('button', { name: 'Remove', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Remove: Brinjal is Rs 35 per kg.' })).toBeHidden()
  await expectNoAxeViolations(page)
  await shot(page, 'teach-known')
})
