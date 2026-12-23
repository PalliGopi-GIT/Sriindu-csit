/**
 * Builds the evidence index and a side-by-side visual contact sheet from
 * docs/audit/parity/capture.json. Read-only.
 */
import fs from 'node:fs/promises'
import path from 'node:path'

const OUT = path.resolve('docs/audit/parity')
const capture = JSON.parse(await fs.readFile(path.join(OUT, 'capture.json'), 'utf8'))

const pairs = [
  ['Home', 'home', '/#/', ''],
  ['Objectives / Vision', 'objectives', '/#/objectives', 'about'],
  ['Academic calendar', 'academic-calendar', '/#/academic-calendar', 'academics'],
  ['Laboratories', 'laboratories', '/#/laboratories', 'infrastructure'],
  ['Classrooms', 'classrooms', '/#/classrooms', 'infrastructure'],
  ['Library', 'library', '/#/library', 'infrastructure'],
  ['Seminar hall', 'seminar-hall', '/#/seminar-hall', 'infrastructure'],
  ['Teaching faculty', 'faculty', '/#/faculty', 'faculty'],
  ['Technical staff', 'technical-staff', '/#/technical-staff', 'faculty'],
  ['Gallery', 'gallery', '/#/gallery', 'gallery'],
  ['Placements', 'placements', '/#/placements', 'placements'],
  ['Notes & resources', 'notes', '/#/notes', 'resources'],
  ['IGRIS', 'igris', '/#/igris', 'igris'],
  ['Placement guide', 'placement-guide', '/#/placement-guide', 'placements'],
  ['Contact', 'contact', '/#/contact', 'contact'],
]

const extraUpgraded = [
  ['Events', 'events'],
  ['Announcements', 'announcements'],
  ['Achievements', 'achievements'],
  ['Search', 'search'],
  ['Privacy', 'privacy'],
  ['Accessibility', 'accessibility'],
]

const viewports = ['desktop', 'tablet', 'mobile']
const by = (site, route, viewport) =>
  capture[site].find((r) => r.route === route && r.viewport === viewport)

const compact = (row) => {
  if (!row || row.error) return { error: row?.error ?? 'missing' }
  return {
    viewport: row.viewport,
    screenshot: row.screenshot,
    height: row.metrics.scrollHeight,
    width: row.metrics.scrollWidth,
    overflow: row.metrics.horizontalOverflow,
    sections: row.counts.sections,
    images: row.counts.images,
    brokenImages: row.counts.brokenImages,
    videos: row.counts.videos,
    links: row.counts.links,
    buttons: row.counts.buttons,
    forms: row.counts.forms,
    h1Count: row.h1.length,
    h2Count: row.h2.length,
    font: row.metrics.fontBody,
    navCount: row.nav?.length ?? 0,
    present: row.present,
    consoleErrors: row.consoleErrors ?? [],
    failedRequests: row.failedRequests ?? [],
  }
}

const summary = {
  capturedAt: capture.capturedAt,
  pages: pairs.map(([label, legacyName, legacyRoute, upgradedRoute]) => ({
    label,
    legacyName,
    legacyRoute,
    upgradedRoute,
    legacy: Object.fromEntries(viewports.map((v) => [v, compact(by('legacy', legacyRoute, v))])),
    upgraded: Object.fromEntries(
      viewports.map((v) => [v, compact(by('upgraded', `/${upgradedRoute}`, v))]),
    ),
  })),
  extraUpgraded: extraUpgraded.map(([label, route]) => ({
    label,
    route,
    upgraded: Object.fromEntries(
      viewports.map((v) => [v, compact(by('upgraded', `/${route}`, v))]),
    ),
  })),
}

await fs.writeFile(path.join(OUT, 'summary.json'), JSON.stringify(summary, null, 2))

const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const img = (row, alt) =>
  row?.screenshot
    ? `<figure><a href="${esc(row.screenshot)}" target="_blank"><img loading="lazy" src="${esc(
        path.basename(row.screenshot),
      )}" alt="${esc(alt)}"></a><figcaption>${esc(alt)}<br><span>${row.height}px · ${
        row.brokenImages
      } broken image(s)</span></figcaption></figure>`
    : `<p class="missing">Missing capture: ${esc(alt)}</p>`

const rows = summary.pages
  .map((page) => {
    const vpRows = viewports
      .map((v) => {
        const legacy = page.legacy[v]
        const upgraded = page.upgraded[v]
        return `<tr><th>${v}</th><td>${img(legacy, `${page.label} — legacy — ${v}`)}</td><td>${img(
          upgraded,
          `${page.label} — upgraded — ${v}`,
        )}</td></tr>`
      })
      .join('\n')
    return `<section>
      <h2>${esc(page.label)} <small>legacy <code>${esc(page.legacyRoute)}</code> vs upgraded <code>/${esc(
        page.upgradedRoute,
      )}</code></small></h2>
      <table><thead><tr><th>Viewport</th><th>Legacy (reference)</th><th>Upgraded (current)</th></tr></thead>
      <tbody>${vpRows}</tbody></table>
    </section>`
  })
  .join('\n')

const extra = summary.extraUpgraded
  .map(
    (page) =>
      `<section><h2>${esc(page.label)} <small>new route <code>/${esc(
        page.route,
      )}</code> — no direct legacy view</small></h2><div class="trio">${viewports
        .map((v) => img(page.upgraded[v], `${page.label} — upgraded — ${v}`))
        .join('')}</div></section>`,
  )
  .join('\n')

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CSIT legacy vs upgraded — visual evidence</title>
<style>
  :root { color-scheme: light; --ink:#0f172a; --muted:#475569; --line:#e2e8f0; --brand:#1d4ed8; }
  * { box-sizing: border-box; }
  body { margin:0; font:14px/1.5 ui-sans-serif, system-ui, "Segoe UI", sans-serif; color:var(--ink); background:#f8fafc; }
  header { background:#0f2b82; color:#fff; padding:32px 24px; }
  header h1 { margin:0 0 6px; font-size:26px; }
  header p { margin:0; color:#dbeafe; max-width:900px; }
  main { max-width:1600px; margin:0 auto; padding:24px; }
  section { background:#fff; border:1px solid var(--line); border-radius:14px; padding:18px; margin:0 0 22px; }
  h2 { font-size:18px; margin:0 0 12px; }
  h2 small { color:var(--muted); font-weight:400; font-size:12px; margin-left:8px; }
  table { width:100%; border-collapse:collapse; table-layout:fixed; }
  th, td { border-top:1px solid var(--line); padding:8px; vertical-align:top; }
  thead th { text-align:left; color:var(--muted); font-size:12px; text-transform:uppercase; letter-spacing:.04em; }
  tbody th { width:80px; text-align:left; font-size:12px; color:var(--muted); }
  figure { margin:0; }
  img { width:100%; height:auto; border:1px solid var(--line); border-radius:8px; display:block; }
  figcaption { font-size:12px; color:var(--muted); padding-top:4px; }
  figcaption span { color:#64748b; }
  .trio { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
  .missing { color:#b91c1c; }
  code { font-size:11px; }
  @media (max-width:900px) { table,tbody,tr,th,td { display:block; width:100%; } tbody th { padding-top:14px; } .trio { grid-template-columns:1fr; } }
</style>
</head>
<body>
<header>
  <h1>CSIT legacy vs upgraded — visual evidence</h1>
  <p>Captured ${esc(capture.capturedAt)} with Playwright Chromium at 1440×900 (desktop), 834×1112 (tablet) and 390×844 (mobile). Every image is a full-page capture after scrolling to load lazy media. The legacy reference is the live site; the upgraded captures are the local production build serving <code>upgrade/v2</code>.</p>
</header>
<main>
${rows}
<h1 style="font-size:22px;margin:32px 0 12px">New routes with no direct legacy equivalent</h1>
${extra}
</main>
</body>
</html>`

await fs.writeFile(path.join(OUT, 'index.html'), html)
console.log(`summary.json + index.html written (${summary.pages.length} paired views).`)
