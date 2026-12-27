import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
const page = await ctx.newPage()
await page.goto('http://localhost:3000/contact', { waitUntil: 'networkidle' })

const link = page.getByRole('link', { name: 'Staff Login' })
console.log('count:', await link.count())
console.log('href:', await link.getAttribute('href'))
console.log('visible:', await link.isVisible())

const icon = page.locator('.contact-staff-login i')
console.log('icon class:', await icon.getAttribute('class'))
console.log('icon hidden from a11y:', await icon.getAttribute('aria-hidden'))

// Confirm it is inside the contact section, not the global nav/footer.
console.log('inside nav:', await page.locator('nav .contact-staff-login').count())
console.log('inside footer:', await page.locator('footer .contact-staff-login').count())
console.log(
  'inside contact section:',
  await page.locator('.contact-section .contact-staff-login').count(),
)

const box = await link.boundingBox()
console.log('bbox:', JSON.stringify(box))

// Focus ring must be visible for keyboard users.
await page.keyboard.press('Tab')
let focused = ''
for (let i = 0; i < 60; i++) {
  focused = await page.evaluate(() => {
    const el = document.activeElement
    return el ? (el.textContent || '').trim().slice(0, 40) : ''
  })
  if (focused === 'Staff Login') break
  await page.keyboard.press('Tab')
}
console.log('reached by keyboard:', focused === 'Staff Login')

const results = await new AxeBuilder({ page })
  .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
  .analyze()
console.log(
  'violations:',
  results.violations.length === 0
    ? 'none'
    : results.violations.map((v) => `${v.id}(${v.impact})`).join(' '),
)

await page.screenshot({ path: 'test-results/contact-staff-login.png', fullPage: false })
await browser.close()
