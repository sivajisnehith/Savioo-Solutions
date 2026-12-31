// Phase 2 journey against the real backend (disposable, see playwright.config.ts): a
// platform admin onboards a business, cannot submit it until it is ready, then submits
// and approves it (plan F-6); then gives its owner a setup link and pauses and resumes
// all calling (Phase 3 F-6).
import { readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { STAFF_FILE } from './paths.ts'
import { shot } from './shots.ts'
import { setUpAndLogIn, type Staff } from './staff.ts'

const NAME = 'E2E Kirana'

async function expectSection(page: Page, name: string) {
  await expect(page.getByRole('heading', { level: 2, name })).toBeVisible()
}

async function expectAccessible(page: Page) {
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
  expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
}

/** The business's own price, then what providers charge us and the month's estimate. */
async function priceJourney(page: Page) {
  await page
    .getByRole('navigation', { name: 'Business sections' })
    .getByRole('link', { name: /^Rate plan/ })
    .click()
  await expect(page.getByText('₹10 per minute', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Change price' }).click()
  const dialog = page.getByRole('dialog', { name: `Change the call price for ${NAME}` })
  await dialog.getByLabel('Price per minute (₹)').fill('8.50')
  await expect(dialog.getByText(/No answered calls in the last 90 days/)).toBeVisible()
  await dialog.getByLabel('Reason').fill('Agreed for the first year')
  await shot(page, 'admin-price-dialog')
  await expectAccessible(page)
  await dialog.getByRole('button', { name: 'Save price' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('₹8.50 per minute', { exact: true })).toBeVisible()
  await expect(page.getByRole('cell', { name: 'Agreed for the first year' })).toBeVisible()
  await shot(page, 'admin-price-tab')
  await expectAccessible(page)

  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Billing' })
    .click()
  await expect(page.getByRole('heading', { name: 'What is left (estimate)' })).toBeVisible()
  await page.getByRole('button', { name: 'Add a cost' }).click()
  const cost = page.getByRole('dialog', { name: 'Add a provider cost' })
  await cost.getByLabel('Cost').selectOption({ label: 'Voice, per 1,000 characters' })
  await cost.getByLabel('Model').fill('e2e-voice')
  await cost.getByLabel('Amount (₹)').fill('3.50')
  await cost.getByLabel('Source').fill('E2E price list')
  await shot(page, 'admin-cost-dialog')
  await cost.getByRole('button', { name: 'Add cost' }).click()
  await expect(cost).toBeHidden()
  await expect(page.getByRole('cell', { name: 'e2e-voice' })).toBeVisible()
  await shot(page, 'admin-billing')
  await expectAccessible(page)
}

test('a business is onboarded, blocked until ready, then submitted and approved', async ({
  page,
}) => {
  test.setTimeout(180_000) // includes waiting up to one authenticator step at login
  const { onboarder } = JSON.parse(readFileSync(STAFF_FILE, 'utf-8')) as { onboarder: Staff }
  await setUpAndLogIn(page, onboarder)

  // 1 The business.
  await page.getByRole('link', { name: 'New business' }).click()
  await page.getByLabel('Business name').fill(NAME)
  await page.getByLabel(/Category/).fill('Grocery')
  await page.getByRole('button', { name: 'Create and continue' }).click()

  // 2 The agent: a first draft, published.
  await expectSection(page, 'Agent')
  await expect(page.getByRole('heading', { level: 1, name: NAME })).toBeVisible()
  await page.getByLabel('Agent name').fill('Priya')
  await page.getByLabel('Greeting').fill('Namaste , this is Priya from {business_name}.')
  // Put the cursor after "Namaste " with the keyboard, as a person would.
  await page.getByLabel('Greeting').press('Control+Home')
  for (let i = 0; i < 'Namaste '.length; i++) await page.getByLabel('Greeting').press('ArrowRight')
  await page.getByRole('button', { name: 'Insert {customer_name}' }).click()
  await expect(page.getByText('Namaste Asha, this is Priya from E2E Kirana.')).toBeVisible()
  await page.getByLabel('Closing line').fill('Thank you. Goodbye.')
  await page.getByLabel('Instructions').fill('Be brief and polite. Never promise discounts.')
  await page.getByRole('button', { name: 'Create draft' }).click()
  await expect(page.getByRole('link', { name: 'Version 1' })).toBeVisible()

  // Submitting before everything is ready is refused, with what is missing.
  await page
    .getByRole('navigation', { name: 'Business sections' })
    .getByRole('link', { name: 'Overview' })
    .click()
  await page.getByRole('button', { name: 'Submit for review' }).click()
  const early = page.getByRole('alertdialog', { name: `Submit ${NAME} for review?` })
  await early.getByRole('button', { name: 'Submit for review' }).click()
  await expect(early.getByText(/not ready yet/)).toBeVisible()
  await early.getByRole('button', { name: 'Cancel' }).click()

  await page.getByRole('link', { name: 'Go to agent' }).click()
  await page.getByRole('button', { name: 'Publish' }).click()
  await page
    .getByRole('dialog', { name: 'Publish version 1 of the agent?' })
    .getByRole('button', { name: 'Publish' })
    .click()

  // 3 Knowledge, read from the business's website (Phase 5): the e2e backend serves a
  // pretend site and a pretend model that leaves two sections NOT FOUND.
  await expectSection(page, 'Knowledge')
  await page.getByRole('button', { name: 'Import from website' }).click()
  const importer = page.getByRole('dialog', { name: 'Import from website' })
  await importer.getByLabel('Website').fill('shop.e2e.example')
  await shot(page, 'admin-import-start')
  await importer.getByRole('button', { name: 'Start import' }).click()
  await expect(importer.getByText('The draft is ready.')).toBeVisible()
  await shot(page, 'admin-import-ready')
  await importer.getByRole('button', { name: 'Open the draft' }).click()
  await expect(page.getByText('2 sections need your input')).toBeVisible()
  await expect(page.getByLabel('Brief')).toHaveValue(/Fresh vegetables and fruit delivered daily/)
  await shot(page, 'admin-import-draft')
  await page.getByRole('button', { name: 'Publish' }).click()
  await page
    .getByRole('dialog', { name: 'Publish version 1 of the brief?' })
    .getByRole('button', { name: 'Publish' })
    .click()
  await expectSection(page, 'Telephony and limits')

  // Test the agent before the business goes live: the published versions, fake model.
  const sections = page.getByRole('navigation', { name: 'Business sections' })
  await sections.getByRole('link', { name: 'Test the agent' }).click()
  await expectSection(page, 'Test the agent')
  await page.getByRole('button', { name: 'Start the test' }).click()
  const log = page.getByRole('log', { name: 'Test conversation' })
  await expect(log.getByText(/this is Priya from E2E Kirana/)).toBeVisible()
  await page.getByLabel('The customer says').fill('How much are tomatoes?')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(log.getByText('Tomatoes are 40 rupees a kilo.', { exact: true })).toBeVisible()
  await expect(log.getByText('0.4 s · 1,200 tokens read, 14 written')).toBeVisible()
  const testAxe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze()
  expect(testAxe.violations).toEqual([])
  await shot(page, 'admin-test-agent')
  await sections.getByRole('link', { name: 'Telephony and limits' }).click()

  // 4 Telephony and limits, 5 rate plan, 6 owner.
  await expectSection(page, 'Telephony and limits')
  await page.getByLabel('Caller ID').selectOption({ label: 'E2E caller ID (+918000000001)' })
  await page.getByLabel('Calls from').fill('10:00')
  await page.getByRole('button', { name: 'Save and continue' }).click()
  await expectSection(page, 'Rate plan')
  await page.getByRole('radio', { name: 'Standard' }).check()
  await page.getByRole('button', { name: 'Save and continue' }).click()
  await expectSection(page, 'Owner')
  await page.getByLabel('Name').fill('Ravi Kumar')
  await page.getByLabel('Mobile number').fill('98765 43210')
  await page.getByRole('button', { name: 'Save and continue' }).click()

  // 7 Ready: submit, then approve.
  await expectSection(page, 'Readiness')
  const tabs = page.getByRole('navigation', { name: 'Business sections' })
  await expect(tabs.getByRole('link', { name: 'Owner (done)' })).toBeVisible()
  await page.getByRole('button', { name: 'Submit for review' }).click()
  await page
    .getByRole('alertdialog', { name: `Submit ${NAME} for review?` })
    .getByRole('button', { name: 'Submit for review' })
    .click()
  await expect(page.getByText(`${NAME} submitted for review`, { exact: true })).toBeVisible()
  await expect(page.getByText('In review', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Approve' }).click()
  await page
    .getByRole('alertdialog', { name: `Approve ${NAME}?` })
    .getByRole('button', { name: 'Approve' })
    .click()
  await expect(page.getByText(`${NAME} approved`, { exact: true })).toBeVisible()
  await expect(page.getByText('Active', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Suspend' })).toBeVisible()

  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze()
  expect(axe.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])

  // The list shows it active, with its owner; its audit tab has the journey.
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Businesses' })
    .click()
  const row = page.getByRole('row', { name: new RegExp(NAME) })
  await expect(row.getByText('Active')).toBeVisible()
  await expect(row.getByText('Ravi Kumar')).toBeVisible()
  await row.getByRole('link', { name: NAME }).click()
  await tabs.getByRole('link', { name: 'Audit' }).click()
  const audit = page.getByRole('table', { name: `Audit entries for ${NAME}` })
  for (const action of [
    'Approved a business',
    'Submitted a business for review',
    'Set the business owner',
  ]) {
    await expect(audit.getByRole('cell', { name: action, exact: true })).toBeVisible()
  }

  // 8 The owner's way into the owner app (Phase 3 F-6): an email, then a setup link.
  await tabs.getByRole('link', { name: /^Owner/ }).click()
  const access = page.getByRole('region', { name: 'Owner app access' })
  await expect(access).toContainText("Add the owner's email first")
  await page.getByLabel('Email').fill('ravi.kumar@example.test')
  await page.getByRole('button', { name: 'Save owner' }).click()
  await expect(page.getByText('Owner saved', { exact: true })).toBeVisible()
  await expect(access.getByText('Not set up')).toBeVisible()
  await access.getByRole('button', { name: 'Create setup link' }).click()
  const link = access.getByLabel('Setup link for Ravi Kumar')
  await expect(link).toHaveValue(/\/app\/setup#token=/)
  await expect(access.getByText('Link sent')).toBeVisible()
  await expect(access.getByRole('button', { name: 'Create a new setup link' })).toBeVisible()
  await shot(page, 'admin-owner-tab')

  await priceJourney(page)

  // 9 System: pause calling for every business, then resume it, each with a reason.
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'System' }).click()
  const calling = page.getByRole('region', { name: 'Calling' })
  await expect(calling.getByText('On', { exact: true })).toBeVisible()
  await calling.getByRole('button', { name: 'Pause all calling' }).click()
  const pause = page.getByRole('alertdialog', { name: 'Pause calling for every business?' })
  await pause.getByLabel('Reason').fill('E2E check of the switch')
  await shot(page, 'admin-system-dialog')
  await pause.getByRole('button', { name: 'Pause calling' }).click()
  await expect(calling.getByText('Paused', { exact: true })).toBeVisible()
  const axeSystem = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze()
  expect(axeSystem.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
  await shot(page, 'admin-system-paused')
  await calling.getByRole('button', { name: 'Resume calling' }).click()
  const resume = page.getByRole('alertdialog', { name: 'Resume calling for every business?' })
  await resume.getByLabel('Reason').fill('E2E check done')
  await resume.getByRole('button', { name: 'Resume calling' }).click()
  await expect(calling.getByText('On', { exact: true })).toBeVisible()

  // The call queue for owners' calls: on, then off again for the journeys that follow.
  const queue = page.getByRole('region', { name: 'Call queue' })
  await expect(queue.getByText('Off', { exact: true })).toBeVisible()
  await queue.getByRole('button', { name: 'Switch on the queue' }).click()
  const queueOn = page.getByRole('alertdialog', { name: /Switch on the call queue/ })
  await queueOn.getByLabel('Reason').fill('E2E check of the queue')
  await shot(page, 'admin-queue-dialog')
  await queueOn.getByRole('button', { name: 'Switch on' }).click()
  await expect(queue.getByText('On', { exact: true })).toBeVisible()
  await shot(page, 'admin-system-queue-on')
  await queue.getByRole('button', { name: 'Switch off the queue' }).click()
  const queueOff = page.getByRole('alertdialog', { name: /Switch off the call queue/ })
  await queueOff.getByLabel('Reason').fill('E2E check done')
  await queueOff.getByRole('button', { name: 'Switch off' }).click()
  await expect(queue.getByText('Off', { exact: true })).toBeVisible()

  // Test hours: our own numbers may be called at night; then off again.
  const testHours = page.getByRole('region', { name: 'Test hours' })
  await testHours.getByRole('button', { name: 'Edit test hours' }).click()
  const edit = page.getByRole('dialog', { name: 'Edit test hours' })
  await edit.getByRole('checkbox').check()
  await edit.getByLabel('From').fill('21:00')
  await edit.getByLabel('To', { exact: true }).fill('02:00')
  await edit.getByLabel('Test numbers', { exact: true }).fill('98480 22338')
  await edit.getByLabel('Reason').fill('E2E check of test hours')
  await shot(page, 'admin-test-hours-dialog')
  await edit.getByRole('button', { name: 'Save test hours' }).click()
  await expect(testHours.getByText('21:00 to 02:00 the next day, India time')).toBeVisible()
  await expect(testHours.getByText('+919848022338')).toBeVisible()
  await shot(page, 'admin-test-hours-on')
  await testHours.getByRole('button', { name: 'Edit test hours' }).click()
  await edit.getByRole('checkbox').uncheck()
  await edit.getByLabel('Reason').fill('E2E check done')
  await edit.getByRole('button', { name: 'Save test hours' }).click()
  await expect(testHours.getByText('Off', { exact: true })).toBeVisible()

  // 10 Billing (Phase 4): every business this month, then one business's ledger, where
  // staff add a credit the owner sees.
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Billing' })
    .click()
  await expect(page.getByRole('heading', { level: 1, name: 'Billing' })).toBeVisible()
  const month = page.getByRole('table', { name: 'Billing for each business' })
  await expect(month.getByRole('link', { name: NAME })).toBeVisible()
  await expect(page.getByRole('table', { name: 'Rate plans on offer' })).toContainText('Standard')
  const axeBilling = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze()
  expect(axeBilling.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
  await shot(page, 'admin-billing')
  await month.getByRole('link', { name: NAME }).click()
  await page.getByRole('button', { name: 'Correct balance' }).click()
  const correct = page.getByRole('dialog', { name: `Correct ${NAME}'s balance` })
  await correct.getByLabel('Amount (₹)').fill('500')
  await correct.getByLabel('Note for the owner').fill('Welcome credit for the first calls')
  await shot(page, 'admin-billing-correction')
  await correct.getByRole('button', { name: 'Add ₹500 credit' }).click()
  await expect(page.getByText(`₹500 credited to ${NAME}`, { exact: true })).toBeVisible()
  const ledger = page.getByRole('table', { name: 'Ledger entries, newest first' })
  await expect(ledger).toContainText('Welcome credit for the first calls')
  await expect(page.getByText('Credits left now').locator('..')).toContainText('₹500')
  const axeLedger = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
    .analyze()
  expect(axeLedger.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
  await shot(page, 'admin-business-billing')
})
