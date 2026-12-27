import fs from 'node:fs'
import path from 'node:path'

const html = fs.readFileSync('legacy/index.html', 'utf8')
const ids = [
  'home',
  'objectives',
  'calendar',
  'laboratories',
  'classrooms',
  'library',
  'seminar',
  'teaching',
  'non-teaching',
  'gallery',
  'placements',
  'notes',
  'igris',
  'placement-guide',
  'contact',
]
const starts = ids.map((id) => html.indexOf(`<div id="${id}-page"`))
const bodyEnd = html.indexOf('<footer class="footer">')
const outDir = path.join('docs', 'audit', 'legacy-views')
fs.mkdirSync(outDir, { recursive: true })

for (let index = 0; index < ids.length; index += 1) {
  const start = starts[index]
  const end = index + 1 < ids.length ? starts[index + 1] : bodyEnd
  const slice = html.slice(start, end)
  fs.writeFileSync(path.join(outDir, `${ids[index]}.html`), slice)
  console.log(`${ids[index]}.html ${slice.length} bytes`)
}
