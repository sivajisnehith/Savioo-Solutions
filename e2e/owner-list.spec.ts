// An owner uploads a CSV file and calls everybody on it, in a real browser against the real
// backend with a pretend phone network, which ends a call after 12 s.
import { readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { STAFF_FILE } from './paths.ts'
import { shot } from './shots.ts'

async function expectNoAxeViolations(page: Page) {
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
  expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
}

const CSV = 'Name,City,Mobile\nLakshmi,Guntur,98480 11111\nVenkat,Tenali,98480 22222\nWrong,X,12\n'

test('an owner uploads a list, calls it, pauses it and sees who was reached', async ({
  browser,
}) => {
  test.setTimeout(120_000)
  const staff = JSON.parse(readFileSync(STAFF_FILE, 'utf-8')) as { lister: { setup_url: string } }
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(`/app/setup${new URL(staff.lister.setup_url).hash}`)
  await page.getByLabel('New password').fill('an owner list password')
  await page.getByRole('button', { name: 'Save and log in' }).click()
  await page.getByRole('link', { name: 'Lists' }).click()
  await page.getByRole('link', { name: 'Upload a list' }).click()

  await page
    .getByLabel('CSV file')
    .setInputFiles({ name: 'Diwali.csv', mimeType: 'text/csv', buffer: Buffer.from(CSV) })
  await expect(page.getByText('2 customers can be called.')).toBeVisible()
  await expectNoAxeViolations(page)
  await shot(page, 'list-upload')
  await page.getByRole('button', { name: 'Save 2 customers' }).click()

  await expect(page.getByRole('heading', { name: 'Diwali', level: 1 })).toBeVisible()
  await expect(page.getByText('Row 4: not an Indian mobile number')).toBeVisible()
  await expectNoAxeViolations(page)
  await shot(page, 'list-before-calling')
  await page.getByRole('checkbox', { name: /agreed to get a call/ }).check()
  await page.getByRole('button', { name: 'Call 2 customers' }).click()

  // The first call starts by itself; paused, it finishes and the second waits.
  const customers = page.getByRole('region', { name: 'Customers' })
  await expect(customers.getByText('Calling now')).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(page.getByText('1 of 2 customers done')).toBeVisible({ timeout: 40_000 })
  await expect(customers.getByText('Waiting')).toBeVisible()
  await expectNoAxeViolations(page)
  await shot(page, 'list-calling')

  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.getByText('Finished')).toBeVisible({ timeout: 50_000 })
  await expect(page.getByText('2 of 2 customers done')).toBeVisible()
  await customers.getByRole('link', { name: 'Open the call with Venkat' }).click()
  await expect(page.getByText('From a list you uploaded')).toBeVisible()
  await context.close()
})
