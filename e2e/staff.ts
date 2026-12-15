// Sets up a staff account through the real screens and logs in (see setup-login.spec.ts
// for the same journey with every step checked).
import { expect, type Page } from '@playwright/test'
import { currentStep, STEP_SECONDS, totp } from './totp.ts'

export const PASSWORD = 'a long e2e test password'

export type Staff = { email: string; setup_url: string }

export async function setUpAndLogIn(page: Page, staff: Staff): Promise<void> {
  await page.goto(`/admin/setup${new URL(staff.setup_url).hash}`)
  await page.getByLabel('New password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('img', { name: 'QR code for your authenticator app' })).toBeVisible()
  const key = (await page.locator('code').first().textContent())!.replace(/\s/g, '')
  const enrolStep = currentStep()
  await page.getByLabel('Code from the app').fill(totp(key, Date.now() / 1000))
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('checkbox', { name: 'I have saved my recovery codes' }).check()
  await page.getByRole('button', { name: 'Finish' }).click()
  await page.getByLabel('Email').fill(staff.email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Continue' }).click()
  // A fresh code: the one used at setup is spent.
  await expect.poll(currentStep, { timeout: (STEP_SECONDS + 5) * 1000 }).toBeGreaterThan(enrolStep)
  await page.getByLabel('Authenticator code').fill(totp(key, Date.now() / 1000))
  await expect(page.getByRole('heading', { level: 1, name: 'Businesses' })).toBeVisible()
}
