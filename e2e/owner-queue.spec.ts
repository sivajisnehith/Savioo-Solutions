// Two businesses, one line, and the call queue on: the second call waits and then rings by
// itself. The pretend phone network (backend tests/e2e_phone.py) ends a call after 12 s.
import { readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { STAFF_FILE } from './paths.ts'
import { shot } from './shots.ts'

async function expectNoAxeViolations(page: Page) {
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
  expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
}

async function setUp(page: Page, setupUrl: string) {
  await page.goto(`/app/setup${new URL(setupUrl).hash}`)
  await page.getByLabel('New password').fill('an owner queue password')
  await page.getByRole('button', { name: 'Save and log in' }).click()
}

async function call(page: Page, name: string, phone: string) {
  await page.getByLabel("Customer's name").fill(name)
  await page.getByLabel('Mobile number').fill(phone)
  await page.getByRole('checkbox', { name: /The customer agreed/ }).check()
  await page.getByRole('button', { name: 'Call now' }).click()
}

test('a call waits for the line, can be cancelled, and rings by itself', async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000)
  const staff = JSON.parse(readFileSync(STAFF_FILE, 'utf-8')) as {
    owner: { setup_url: string }
    rival: { setup_url: string }
  }
  const other = await browser.newContext({ viewport: { width: 375, height: 740 } })
  const rival = await other.newPage()
  await setUp(page, staff.owner.setup_url)
  await setUp(rival, staff.rival.setup_url)

  // A's call gets the free line within moments.
  await call(page, 'Asha', '98765 43210')
  await expect(page.getByRole('region', { name: 'Calling Asha' })).toBeVisible({ timeout: 10_000 })

  // B is not refused: the call waits, and B may ask for another.
  await call(rival, 'Bilal', '91234 56780')
  const waiting = rival.getByRole('region', { name: 'Waiting to call Bilal' })
  await expect(waiting).toContainText('Next in line, about 2 min.')
  await expectNoAxeViolations(rival)
  await shot(rival, 'queue-waiting-card')
  await waiting.getByRole('button', { name: 'Call someone else too' }).click()
  await call(rival, 'Chitra', '91234 56781')
  await rival.getByRole('button', { name: 'Call someone else too' }).click()

  const list = rival.getByRole('region', { name: 'Waiting calls' })
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await expectNoAxeViolations(rival)
  await shot(rival, 'queue-waiting-list')
  await list.getByRole('button', { name: 'Cancel the call to Chitra' }).click()
  await expect(list.getByRole('listitem')).toHaveCount(1)

  // Asking for the same customer again shows the waiting call, which then becomes live.
  await call(rival, 'Bilal', '91234 56780')
  await expect(waiting).toBeVisible()
  await expect(rival.getByRole('region', { name: 'Calling Bilal' })).toBeVisible({
    timeout: 30_000,
  })
  await expect(page.getByRole('region', { name: 'Call with Asha ended' })).toBeVisible()
  await expect(rival.getByRole('region', { name: 'Call with Bilal ended' })).toBeVisible({
    timeout: 30_000,
  })
  await other.close()
})
