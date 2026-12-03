# WP0 evidence — how these files were produced

Audit date: **2026-12-03** (IST). Target: `https://sriindu-csit.vercel.app/`.
Repository: `C:\Users\palli\OneDrive\Desktop\SRINDU-CSIT`, branch `upgrade/v2`, commit `d5898de`.

## Environment

| Item | Value |
|---|---|
| OS | Windows, `Windows NT 10.0; Win64; x64` |
| Chrome | `158.0.8127.37` (headless) |
| Lighthouse | `12.8.2` |
| Playwright Core | `1.65.2` |
| Node / npm | `22.23.2` / `10.9.8` |
| axe-core | `4.14.1` |
| html-validate | `9.7.2` |
| Python / Pillow / BeautifulSoup | `3.13.17` / `13.0.0` / `4.15.0` |
| Git / Git LFS | `2.52.0.windows.1` / `3.7.1` |
| ffmpeg (via imageio-ffmpeg) | `9.0.2` |

## Lighthouse

Six runs, route `/` (Home view), fresh headless Chrome profile per run (browser cache cold). The Vercel CDN was warm (`X-Vercel-Cache: HIT`), so these are **not origin-cold** measurements.

- Mobile: 3 runs, Lighthouse mobile emulation `412x823`, DPR `1.75`, simulated Slow 4G (`1.474 Mbps` down / `675 kbps` up, `150 ms` RTT), `4x` CPU slowdown.
- Desktop: 3 runs, `1350x940`, DPR `1`, simulated desktop (`10.24 Mbps`, `40 ms` RTT), no CPU slowdown.

Full reports are gzipped in `lighthouse/`. Key metrics and failing audits are extracted in `lighthouse-summary.json`.

Reproduction (from the repository root):

```powershell
$env:CHROME_PATH='C:\Program Files\Google\Chrome\Application\chrome.exe'
node <lighthouse-cli> https://sriindu-csit.vercel.app/ `
  --output=json --output-path=lh-mobile.json `
  --chrome-flags="--headless=new --no-sandbox --disable-gpu" `
  --only-categories=performance,accessibility,best-practices,seo --quiet
```

Add `--preset=desktop` for the desktop profile.

## HAR and response headers

Two Playwright runs with `Network.setCacheDisabled(true)` and a fresh context:

- Mobile: iPhone 13 context (`390x844`, DPR 3), CDP network emulation `4 Mbps` down / `1 Mbps` up, `150 ms` latency.
- Desktop: `1440x900`, no throttling.

HAR bodies were removed before storing (`content: 'omit'` equivalent) so the committed files are small and contain no response payloads. `*-headers.json` contains the status, MIME type, response headers and timings for every request in each run. Raw HARs with embedded bodies remain outside the repository in the temporary audit workspace and are not committed.

## axe

All 15 real views were loaded in a `390x844` mobile context and scanned with axe-core rules tagged `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`. The 16th route (`#/faculty-publications`) has no markup and falls back to Home; it was scanned too and is marked separately in `axe-results.json`.

axe is an automated check only. No manual keyboard or screen-reader pass was performed in WP0.

## External link check

`external-links.json` contains the 33 unique external URLs found in the app, checked on 2026-12-03 with a desktop browser user-agent and redirects followed. Each entry records the final status, final URL, and error. Result: 19 × 200, 13 × 404, 1 × 403 (LeetCode bot protection).

## Video prefetch

`video-prefetch.json` records a throttled `390x844` load with browser cache disabled, using CDP `Network.dataReceived` to count bytes for the three `<video>` requests. The requests are aborted by the browser after buffering, so Resource Timing (and therefore the HAR) under-reports them. Measured: `229,500 + 229,500 + 164,957 = 623,957 B` for 0.68–1.16 s of buffered video before any click.

## Live asset check

`live-assets-head.json` contains a HEAD request for each of the 70 tracked media files. Every request returned `200` and a `Content-Length` equal to the local file's byte count. Local SHA-256 values match the Git LFS object IDs in `media-inventory.csv` (70/70), and `git lfs fsck` reported `OK` (recorded in `git-lfs-fsck.txt`).

`live-identity.json` records a second fetch of `index.html`, `style.css`, and `script.js`, with raw and CRLF-normalized SHA-256 values for both local and live copies. All three normalized live hashes equal the local hashes. It also records the live response headers; `Last-Modified` changed during the audit while the ETag and content stayed constant, so it is not a reliable build identifier.

## Secret scan

`secret-scan.json` records a regex scan of all 4 commits and the working tree for common key/token/password shapes. It found 0 matches; `.env.example` contains only `TOKENROUTER_API_KEY=your_tokenrouter_api_key_here` and non-secret defaults. Match text is deliberately not written to the file. This is not a full entropy scanner (gitleaks/trufflehog were not available).

## LFS integrity

`git-lfs-fsck.txt` records `git lfs fsck` → `Git LFS fsck OK`, 72 LFS index entries (70 application media + 2 audit screenshots), and `git count-objects -vH`. The 84.46 KiB object-DB figure was captured before the docs commit; the docs add roughly 2.5 MiB of ordinary Git objects (mostly compressed Lighthouse/HAR evidence). Media bytes live in `.git/lfs`, not in the repository object database.

## Route checks

`route-checks.json` loads all 16 registered hash routes in a `390x844` context and records the active `.page-view`, document title, and console warnings. The 15 routes with markup render their expected view; `#/faculty-publications` falls back to `home-page` and logs the router warning.

## Other probes

- `http-checks.json`: 19 live HTTP probes covering the home page, missing paths (`/faculty`, `/robots.txt`, `/sitemap.xml`, `/favicon.ico`, `/admin`, unknown), and AI endpoint method/validation behavior.
- `local-reference-check.json`: every local `src`/`href` in `index.html` and `style.css` resolved; 67 references exist, 5 media files are orphaned, and no referenced file is missing.

## Limitations

- Lab data only. No CrUX/field data was available (PageSpeed Insights API returned HTTP 429; no API key was used).
- Only the Home route was performance-measured. All 15 views were content-inventoried and axe-scanned, but not Lighthouse-tested individually.
- No valid AI completion was requested (to avoid spend/abuse). Only method, malformed-body and size-limit probes were sent.
- No load or abuse testing was performed.
- Vercel and GitHub account-level settings could not be read without credentials (see `baseline.md`, BLOCKED items).
