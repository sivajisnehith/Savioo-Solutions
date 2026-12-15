// The owner app against the real backend (disposable, see playwright.config.ts), Phase 3
// F-1 to F-7. Setup links work once, so the tests run in order and later ones log in
// with the password the first one ended on (serial: one failing skips the rest).
import { readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { linkIn, sentMail } from './mail.ts'
import { STAFF_FILE } from './paths.ts'
import { shot } from './shots.ts'

const FIRST = 'an owner e2e password'
const SECOND = 'a second owner e2e password'
const THIRD = 'a third owner e2e password'

test.describe.configure({ mode: 'serial' })

async function expectNoAxeViolations(page: Page) {
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
  expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
}

async function logOut(page: Page) {
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Account' })
    .click()
  await page.getByRole('button', { name: 'Log out' }).click()
  await expect(page.getByText('You have logged out.')).toBeVisible()
}

async function logIn(page: Page, email: string, password: string) {
  await page.goto('/app/login')
  await page.getByLabel('Email', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()
}

test('an owner sets a password, logs in, resets it by email and changes it on Account', async ({
  page,
}) => {
  const { owner } = JSON.parse(readFileSync(STAFF_FILE, 'utf-8')) as {
    owner: { email: string; setup_url: string }
  }
  const home = page.getByRole('heading', { level: 1, name: 'Call a customer' })

  // 1 The link staff sent on WhatsApp.
  await page.goto(`/app/setup${new URL(owner.setup_url).hash}`)
  await expect(page.getByRole('heading', { level: 1, name: 'Choose your password' })).toBeVisible()
  await expect(page).toHaveURL(/\/app\/setup$/) // the token left the address bar
  await expect(page).toHaveTitle('Choose your password · Vaani')
  await expectNoAxeViolations(page)
  await page.getByLabel('New password').fill(FIRST)
  await page.getByRole('button', { name: 'Save and log in' }).click()
  await expect(home).toBeVisible()
  await expect(page).toHaveURL(/\/app\/?$/)
  await expect(page.getByRole('banner')).toContainText('Test Biz')

  // A refresh keeps the session (the cookie, not memory).
  await page.reload()
  await expect(home).toBeVisible()

  // 2 Log out, then in with the password.
  await logOut(page)
  await expectNoAxeViolations(page)
  await logIn(page, owner.email, FIRST)
  await expect(home).toBeVisible()
  await logOut(page)

  // 3 Forgot it: the email typed on the login page comes along.
  await page.getByLabel('Email', { exact: true }).fill(owner.email)
  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue(owner.email)
  await expectNoAxeViolations(page)
  const before = sentMail().length
  await page.getByRole('button', { name: 'Email me a link' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Check your email' })).toBeVisible()
  await expect.poll(() => sentMail().length).toBe(before + 1)
  const mail = sentMail().at(-1)!
  expect(mail.to).toBe(owner.email)

  // 4 The link in the email sets a new password and logs the owner in.
  await page.goto(linkIn(mail))
  await expect(page.getByRole('heading', { level: 1, name: 'Choose a new password' })).toBeVisible()
  await page.getByLabel('New password').fill(SECOND)
  await page.getByRole('button', { name: 'Save and log in' }).click()
  await expect(home).toBeVisible()

  // The old password stopped working; the link works once.
  await logOut(page)
  await logIn(page, owner.email, FIRST)
  await expect(page.getByRole('alert')).toContainText('Email or password is wrong')
  await page.goto(linkIn(mail))
  await expect(
    page.getByRole('heading', { level: 1, name: 'This link does not work' }),
  ).toBeVisible()
  await logIn(page, owner.email, SECOND)
  await expect(home).toBeVisible()

  // 5 Account: the business and the owner, and a password change while logged in.
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Account' })
    .click()
  await expect(page.getByRole('heading', { level: 1, name: 'Account' })).toBeVisible()
  await expect(page).toHaveTitle('Account · Vaani')
  await expect(page.getByRole('region', { name: 'Your details' })).toContainText(owner.email)
  await expectNoAxeViolations(page)
  await page.getByLabel('Current password').fill(SECOND)
  await page.getByLabel('New password').fill(THIRD)
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('Password changed', { exact: true })).toBeVisible()
  await logOut(page)
  await logIn(page, owner.email, THIRD)
  await expect(home).toBeVisible()
})

test('an owner calls a customer and reads how it went; the line is shared; calls stay private', async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000)
  const staff = JSON.parse(readFileSync(STAFF_FILE, 'utf-8')) as {
    owner: { email: string; setup_url: string }
    rival: { email: string; setup_url: string }
  }
  // Owner A (Test Biz) logs in with the password the journey above ended on.
  await logIn(page, staff.owner.email, THIRD)
  await expect(page.getByRole('heading', { level: 1, name: 'Call a customer' })).toBeVisible()

  // 1 A starts a call. The pretend phone network (backend tests/e2e_phone.py) rings,
  // answers at 3 s, says a line every 2 s and hangs up at 12 s.
  await page.getByLabel("Customer's name").fill('Asha')
  await page.getByLabel('Mobile number').fill('98765 43210')
  await page.getByRole('checkbox', { name: /The customer agreed/ }).check()
  await expectNoAxeViolations(page)
  await page.getByRole('button', { name: 'Call now' }).click()
  const live = page.getByRole('region', { name: 'Calling Asha' })
  await expect(live).toBeVisible()
  await expect(live).toContainText('Mobile ending 3210')

  // A refresh brings the live call back, not an empty form.
  await page.reload()
  await expect(live).toBeVisible()
  await shot(page, 'owner-call-live')

  // 2 Meanwhile owner B (Rival Biz) is told the line is busy, with the wait.
  const other = await browser.newContext()
  const rival = await other.newPage()
  await rival.goto(`/app/setup${new URL(staff.rival.setup_url).hash}`)
  await rival.getByLabel('New password').fill('the rival owner password')
  await rival.getByRole('button', { name: 'Save and log in' }).click()
  await rival.getByLabel("Customer's name").fill('Bilal')
  await rival.getByLabel('Mobile number').fill('91234 56780')
  await rival.getByRole('checkbox', { name: /The customer agreed/ }).check()
  await rival.getByRole('button', { name: 'Call now' }).click()
  await expect(rival.getByText('The line is busy', { exact: true })).toBeVisible()
  await expect(rival.getByText(/You can try again in \d/)).toBeVisible()
  await shot(rival, 'owner-line-busy')
  await expectNoAxeViolations(rival)

  // 3 A watches the call talk and end, with what was said.
  await expect(live.getByText('Talking')).toBeVisible({ timeout: 10_000 })
  const ended = page.getByRole('region', { name: 'Call with Asha ended' })
  await expect(ended).toBeVisible({ timeout: 20_000 })
  await expect(ended).toContainText('Answered')
  const said = ended.getByRole('log', { name: 'Transcript' })
  await expect(said).toContainText('Namaste Asha, this is Test Assistant from Test Biz.')
  await expect(said).toContainText('Not today, thank you.')
  await shot(page, 'owner-call-ended')
  await expectNoAxeViolations(page)

  // 4 The call is in A's history, with its transcript on its own page.
  await ended.getByRole('link', { name: 'See all calls' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Call history' })).toBeVisible()
  await page.getByRole('list', { name: 'Calls' }).getByRole('link', { name: /Asha/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Call with Asha' })).toBeVisible()
  await expect(page.getByRole('log', { name: 'Transcript' })).toContainText('Haan, boliye.')
  await shot(page, 'owner-call-detail')
  await expectNoAxeViolations(page)
  const callPath = new URL(page.url()).pathname

  // Usage (Phase 4): the credits and the month. Test Biz has no rate plan, so its calls
  // are not charged, and this server takes no online payments.
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Usage' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Usage and credits' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Credits left' })).toBeVisible()
  await expect(page.getByText('No calls were charged this month.', { exact: false })).toBeVisible()
  await expectNoAxeViolations(page)
  await shot(page, 'owner-usage')

  // 5 B cannot open A's call, and B's history has none of A's calls.
  await rival.goto(callPath)
  await expect(rival.getByText('This call was not found.')).toBeVisible()
  await rival.goto('/app/history')
  await expect(rival.getByText('No calls yet.')).toBeVisible()
  await shot(rival, 'owner-history-empty')
  // And now the line is free for B.
  await rival.goto('/app/')
  await rival.getByLabel("Customer's name").fill('Bilal')
  await rival.getByLabel('Mobile number').fill('91234 56780')
  await rival.getByRole('checkbox', { name: /The customer agreed/ }).check()
  await rival.getByRole('button', { name: 'Call now' }).click()
  await expect(rival.getByRole('region', { name: 'Calling Bilal' })).toBeVisible()
  await expect(rival.getByRole('region', { name: 'Call with Bilal ended' })).toBeVisible({
    timeout: 20_000,
  })
  await other.close()
})

test('an owner of two businesses switches between them on Account', async ({ page }) => {
  const staff = JSON.parse(readFileSync(STAFF_FILE, 'utf-8')) as { rival: { email: string } }
  // Owner B (set up above) holds Rival Biz and Rival Two; login starts on the first.
  await logIn(page, staff.rival.email, 'the rival owner password')
  await expect(page.getByRole('heading', { level: 1, name: 'Call a customer' })).toBeVisible()
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Account' })
    .click()
  // The Name row (the switcher's options also list every business).
  const name = page.getByRole('region', { name: 'Business' }).getByRole('definition').first()
  await expect(name).toHaveText('Rival Biz')

  // Live 2026-12-13 the switch never reached the server: prove the whole round trip.
  const put = page.waitForResponse(
    (r) => r.url().endsWith('/api/v1/me/business') && r.request().method() === 'PUT',
  )
  await page.getByLabel('Work on').selectOption({ label: 'Rival Two' })
  await page.getByRole('button', { name: 'Switch business' }).click()
  expect((await put).status()).toBe(200)
  await expect(page.getByText('Now working on Rival Two', { exact: true })).toBeVisible()
  await shot(page, 'owner-switched-business')

  // The server keeps it: after a reload the session still works on Rival Two, and its
  // history is its own (Rival Biz's call above is not in it).
  await page.reload()
  await expect(name).toHaveText('Rival Two')
  await expect(page.getByRole('button', { name: 'Switch business' })).toBeDisabled()
  await page.goto('/app/history')
  await expect(page.getByText('No calls yet.')).toBeVisible()
  await expectNoAxeViolations(page)
})

test('a visitor who is not logged in is sent to the owner login', async ({ page }) => {
  await page.goto('/app/')
  await expect(page.getByRole('heading', { level: 1, name: 'Log in' })).toBeVisible()
  await expect(page).toHaveURL(/\/app\/login$/)
  await expect(page.getByRole('link', { name: 'Continue with Google' })).toBeVisible()
})
