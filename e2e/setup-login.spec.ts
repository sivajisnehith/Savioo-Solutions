// The Phase 1 journey against the real backend (disposable, see playwright.config.ts):
// setup link -> password -> authenticator -> recovery codes -> login -> admin shell.
import { readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { currentStep, STEP_SECONDS, totp } from './totp.ts'
import { sentMail, staffResetLinkIn } from './mail.ts'
import { STAFF_FILE } from './paths.ts'

const PASSWORD = 'a long e2e test password'

test('a new staff member sets up their account, logs in and sees the admin shell', async ({
  page,
}) => {
  test.setTimeout(180_000) // waits up to one authenticator step (30 s) between codes
  const staff = JSON.parse(readFileSync(STAFF_FILE, 'utf-8')) as {
    email: string
    setup_url: string
  }
  const fragment = new URL(staff.setup_url).hash

  // 1 Password
  await page.goto(`/admin/setup${fragment}`)
  await expect(page.getByRole('heading', { level: 1, name: 'Choose a password' })).toBeVisible()
  expect(new URL(page.url()).hash).toBe('') // the token left the address bar
  await page.getByLabel('New password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Continue' }).click()

  // 2 Authenticator: read the key as a person would, compute the code as an app would.
  await expect(page.getByRole('img', { name: 'QR code for your authenticator app' })).toBeVisible()
  const key = (await page.locator('code').first().textContent())!.replace(/\s/g, '')
  const enrolStep = currentStep()
  await page.getByLabel('Code from the app').fill(totp(key, Date.now() / 1000))
  await page.getByRole('button', { name: 'Continue' }).click()

  // 3 Recovery codes
  await expect(
    page.getByRole('heading', { level: 1, name: 'Save your recovery codes' }),
  ).toBeVisible()
  await expect(
    page.getByRole('list', { name: 'Recovery codes' }).getByRole('listitem'),
  ).toHaveCount(10)
  await page.getByRole('checkbox', { name: 'I have saved my recovery codes' }).check()
  await page.getByRole('button', { name: 'Finish' }).click()

  // Login: password, then a fresh code (the setup code's 30 s step is spent).
  await expect(page.getByText('Your account is ready. Log in.')).toBeVisible()
  await page.getByLabel('Email').fill(staff.email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Enter your code' })).toBeVisible()
  await expect.poll(currentStep, { timeout: (STEP_SECONDS + 5) * 1000 }).toBeGreaterThan(enrolStep)
  await page.getByLabel('Authenticator code').fill(totp(key, Date.now() / 1000)) // sends itself
  const loginStep = currentStep()

  // The shell opens on businesses; this journey is in the audit log.
  await expect(page.getByRole('heading', { level: 1, name: 'Businesses' })).toBeVisible()
  await expect(page).toHaveURL(/\/admin\/businesses$/)
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Audit log' })
    .click()
  await expect(page.getByRole('heading', { level: 1, name: 'Audit log' })).toBeVisible()
  const table = page.getByRole('table', { name: 'Audit log entries' })
  // Filtered: the journeys before this one fill more than the log's first page.
  for (const action of ['Logged in', 'Finished account setup', 'Created a staff user']) {
    await page.getByLabel('Action').selectOption({ label: action })
    await expect(table.getByRole('cell', { name: action, exact: true }).first()).toBeVisible()
  }
  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav.getByRole('link', { name: 'System' })).toBeVisible() // platform admin

  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
  expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])

  // Log out.
  await page.getByRole('button', { name: /E2E Admin/ }).click()
  await page.getByRole('menuitem', { name: 'Log out' }).click()
  await expect(page.getByText('You have logged out.')).toBeVisible()
  await page.goto('/admin/audit')
  await expect(page.getByRole('heading', { level: 1, name: 'Log in' })).toBeVisible()

  // Forgot the password: a link by email replaces it; the authenticator stays the same.
  await page.getByLabel('Email').fill(staff.email)
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await expect(page.getByLabel('Email')).toHaveValue(staff.email)
  const before = sentMail().length
  await page.getByRole('button', { name: 'Email me a link' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Check your email' })).toBeVisible()
  await expect.poll(() => sentMail().length).toBe(before + 1)
  const mail = sentMail().at(-1)!
  expect(mail.subject).toBe('Reset your Vaani admin password')
  await page.goto(staffResetLinkIn(mail))
  await expect(page.getByRole('heading', { level: 1, name: 'Choose a new password' })).toBeVisible()
  expect(new URL(page.url()).hash).toBe('') // the token left the address bar
  const NEW = 'a newer long e2e test password'
  await page.getByLabel('New password').fill(NEW)
  await page.getByRole('button', { name: 'Save new password' }).click()
  await expect(page.getByText(/Your password is changed/)).toBeVisible()
  const axeReset = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze()
  expect(axeReset.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])

  // The old password is refused; the new one still asks for a code from the same app.
  await page.getByLabel('Email').fill(staff.email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.getByLabel('Password', { exact: true }).fill(NEW)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Enter your code' })).toBeVisible()
  await expect.poll(currentStep, { timeout: (STEP_SECONDS + 5) * 1000 }).toBeGreaterThan(loginStep)
  await page.getByLabel('Authenticator code').fill(totp(key, Date.now() / 1000))
  await expect(page.getByRole('heading', { level: 1, name: 'Businesses' })).toBeVisible()
})
