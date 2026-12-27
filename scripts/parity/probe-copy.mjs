import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const LEGACY = `${pathToFileURL(path.resolve('legacy/index.html')).href}#/igris`
const UPGRADED = 'http://localhost:3001/igris'
const candidates = [
  'Every answer includes references to your actual course materials - notes, lab manuals, and more.',
  'Answers draw on general model knowledge - always check with your notes, lab manuals, and more.',
  'Answers use general model knowledge - always check your notes, lab manuals, and more.',
  'Answers use general model knowledge - check with your notes, lab manuals, and more.',
  'Answers draw on general knowledge - always check your notes, lab manuals, and more.',
  'Answers use general model knowledge - check your notes and official material.',
  'Answers come from general model knowledge - check your notes and lab manuals.',
  'Answers use general model knowledge - verify with your notes and lab manuals.',
  'Answers use general model knowledge - always check your notes and lab manuals.',
]

const browser = await chromium.launch()
for (const [name, viewport] of [
  ['desktop', { width: 1440, height: 900 }],
  ['tablet', { width: 834, height: 1112 }],
  ['mobile', { width: 390, height: 844 }],
]) {
  const context = await browser.newContext({ viewport })
  const page = await context.newPage()
  await page.goto(LEGACY, { waitUntil: 'load' })
  await page.waitForTimeout(800)
  const legacyHeight = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.igris-info-card')]
    return cards[2]?.querySelector('p')?.getBoundingClientRect().height ?? null
  })

  await page.goto(UPGRADED, { waitUntil: 'load' })
  await page.waitForTimeout(800)
  const results = await page.evaluate((texts) => {
    const p = [...document.querySelectorAll('.igris-info-card')][2]?.querySelector('p')
    if (!p) return null
    const width = p.getBoundingClientRect().width
    return texts.map((text) => {
      p.textContent = text
      return {
        text,
        lines: Math.round(p.getBoundingClientRect().height / 20.4),
        height: Math.round(p.getBoundingClientRect().height * 10) / 10,
      }
    }).map((entry) => ({ ...entry, width: Math.round(width) }))
  }, candidates)
  console.log(`\n${name}: legacy ${legacyHeight}px (${Math.round(legacyHeight / 20.4)} lines)`)
  for (const entry of results) {
    console.log(`  ${entry.lines} lines ${entry.height}px  ${entry.text}`)
  }
  await context.close()
}
await browser.close()
