import axe from 'axe-core'
import { expect } from 'vitest'

/** Fails on any axe violation in `root`. Colour contrast is skipped here (jsdom has no
 * layout or styles); the Playwright audit checks it in a real browser. */
export async function expectNoA11yViolations(root: Element): Promise<void> {
  const result = await axe.run(root, { rules: { 'color-contrast': { enabled: false } } })
  const problems = result.violations.map(
    (v) => `${v.id}: ${v.help} -> ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  )
  expect(problems).toEqual([])
}
