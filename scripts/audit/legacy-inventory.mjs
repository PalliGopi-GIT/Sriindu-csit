import fs from 'node:fs'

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
const out = []
for (let index = 0; index < ids.length; index += 1) {
  const start = starts[index]
  const end = index + 1 < ids.length ? starts[index + 1] : bodyEnd
  const slice = html.slice(start, end)
  const count = (pattern) => (slice.match(pattern) ?? []).length
  out.push({
    id: ids[index],
    bytes: end - start,
    images: count(/<img\b/g),
    videos: count(/<video\b/g),
    h1: count(/<h1\b/g),
    h2: count(/<h2\b/g),
    h3: count(/<h3\b/g),
    facultyCards: count(/class="faculty-card"/g),
    gallerySlides: count(/class="gal-slide/g),
    albumCards: count(/class="drive-album-card"/g),
    semesters: count(/class="semester-accordion-card"/g),
    subjects: count(/class="subject-row-entry"/g),
    labCards: count(/class="lab-card"/g),
    links: count(/<a\b/g),
    classes: [
      ...new Set([...slice.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(/\s+/))),
    ].filter((name) =>
      /card|pillar|slide|album|lab|stat|leader|semester|subject|news|hero/.test(name),
    ),
  })
}
console.log(JSON.stringify(out, null, 2))
