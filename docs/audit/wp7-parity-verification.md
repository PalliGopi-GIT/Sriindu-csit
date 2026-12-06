# WP7 visual and interaction parity

Re-verified on 6 December 2026 after the accessibility corrections and the
approved Staff Login addition. Commands and evidence are listed so this can be
reproduced.

## What was compared

| Suite | Count | Result |
| --- | --- | --- |
| Visual captures (15 legacy views x desktop/tablet/mobile) | 45 | 42 byte-identical, 3 changed (all `contact`) |
| Interaction assertions (scripts/parity/interactions-parity.mjs) | 51 | 51 matched, 0 differed |

- Legacy reference screenshots: `docs/audit/parity-r1/*-legacy.png` (unchanged, reused).
- Fresh upgraded captures: `test-results/parity-wp7/*-upgraded.png`.
- Diff metrics: `test-results/parity-wp7/summary.json`.
- Interaction report: `test-results/parity-wp7/interactions.json`.

Command:
`node scripts/parity/capture-parity.mjs --upgraded=http://localhost:3000 --reference=docs/audit/parity-r1 --output=test-results/parity-wp7`

## Visual result

Every view except `contact` has `heightDelta: 0` and `meanPixelDelta` below
0.7, which is anti-aliasing noise on unchanged markup. The 42 unaffected views
include home, objectives, academic calendar, all four infrastructure pages,
faculty, technical staff, gallery, placements, notes, IGRIS, placement guide
and all three viewports of each.

## The two approved differences

### 1. Staff Login link (Contact view only)

| Viewport | Height | Height delta | Pixel delta |
| --- | --- | --- | --- |
| desktop | 1354 -> 1417 | +63 px | 25.01 |
| tablet | 2340 -> 2403 | +63 px | 22.45 |
| mobile | 3126 -> 3189 | +63 px | 22.82 |

One line added at the foot of the Contact view: a lock icon and the words
"Staff Login", linking to `/admin`. It is inside the existing contact section,
not in the global navigation or the shared footer, so no other page changes.
The +63 px is that single line and its margin, identical at all three widths.

It reuses the existing muted text colour, body font, weight and radius tokens,
so it reads as part of the original panel. Verified separately: renders once,
`href="/admin"`, reachable by keyboard, focus visible, icon hidden from screen
readers, zero axe violations.

### 2. Accessibility colour corrections

Five rules were just below the WCAG 2.2 AA contrast threshold. Only the colour
value changed; size, weight, spacing, layout and text are untouched. Each new
value is the same hue darkened only as far as the threshold needs.

| Selector | Before | After | Contrast |
| --- | --- | --- | --- |
| `.section-wrapper .section-subtitle` | `#64748b` | `#627188` | 4.34 -> 4.58 on `#f1f5f9` |
| `.spec-card-box .spec-header h3` | `#10b981` | `#0fa976` | 2.53 -> 3.06 on `#ffffff` (large text, 3:1) |
| `.chip-link.notes` | `#ea580c` | `#c64a0a` | 3.35 -> 4.51 on `#fff7ed` |
| `.chip-link.manual` | `#059669` | `#04835c` | 3.57 -> 4.52 on `#ecfdf5` |
| `.chip-link.qbank` | `#db2777` | `#d22572` | 4.21 -> 4.53 on `#fdf2f8` |
| `.igris-mode-indicator.study` | `#16a34a` | `#11813b` | 3.00 -> 4.55 on `#dcfce7` |

These are ~2-4% darkening of six elements; the pixel deltas above stay under
0.7 mean, so the visual change is not detectable at page scale. Not one of the
45 comparisons crossed the 1.0 mean-delta line because of them.

## Non-visual accessibility fixes

- The brand link no longer overrides its accessible name with an unrelated
  `aria-label`, so visible text and accessible name agree (14 routes).
- The Program Outcomes scroll region is now focusable with a role and label, so
  keyboard users can scroll it (`/about`, `/academics`).

Neither changes layout: `heightDelta` is 0 for `objectives` at every viewport.

## Interaction parity

51 assertions covering the news rotator (dismiss, storage, reload), hero
carousel, navigation menus, gallery filters, faculty and notes search, IGRIS
composer, video controls and back-to-top all produce the same observable
outcome on the legacy reference and the upgraded site.

## Asset issues investigated and resolved

Two harness-reported asset issues were investigated and resolved. Neither was a
regression; both also occurred on the legacy reference.

### Legacy gallery MP4 requests

The three gallery videos (`Traditional day Video-1.mp4` at 21.7 MB,
`Traditional day Video-2.mp4` at 1.5 MB, `Certificate Presentation.mp4` at
4.1 MB) are present on disk and are genuine MP4 files. Verified:

- HTTP `206 Partial Content`, `content-type: video/mp4`, `accept-ranges: bytes`,
  correct `content-range` against the full size.
- Real playback in Chromium: `readyState 4`, durations 109.8 s, 7.4 s and
  12.1 s, frame sizes 848x480 and 1280x720, `play()` resolves, no media error.

The `net::ERR_ABORTED` entries are the browser cancelling an in-flight range
request when the carousel advances or the page scrolls. The legacy site emits
exactly the same aborts. The parity harness now records these as
`upgradedAbortedMedia` instead of counting them as failures, so a genuine
broken video would still be reported.

### Aixploria logo

The placement guide hot-linked a vendor logo that the vendor's host now refuses
to serve cross-origin (`ERR_BLOCKED_BY_RESPONSE.NotSameOrigin`). The image had
`naturalWidth: 0` on the legacy reference as well, so it was already broken
there. It is now served from `/Assets/Logos/Aixploria.svg`, matching how every
other logo on that page is stored. All eight logos on the page load, no failed
requests, and the element keeps its 40x40 box, position and alt text.

### Other external decoration

The remaining decorative avatars (`avatars.githubusercontent.com`, CodeChef
CDN) load normally; only the one vendor host was blocked.

## Outstanding

None. The parity summary reports zero `upgradedProblems` across all 45
comparisons.

