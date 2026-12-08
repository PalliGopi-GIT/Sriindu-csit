# Staff portal checkpoint verification

Branch `staff/portal-redesign`, based on `ce503d8`. The acceptance reference is the December 7 audit with the approved Contact Staff Login line. Earlier WP6/WP7 results are recorded separately in PROJECT_STATUS.md.

## AD-1 result

**PASSED** on the isolated run of 8 December 2026: 6 Playwright tests, 4.6 minutes, exit 0. Owner reviewed and approved the screenshots on 8 December. Public parity remains 45/45 visuals and 51/51 interaction assertions.

## Test setup

`tests/staff/isolated.ps1` starts a fresh loopback PostgreSQL 17 cluster at `127.0.0.1:55446`, applies the repository migrations and runs the protected production build with isolated session credentials. The fixtures assert that the database host is `127.0.0.1:55446` and the object-store bucket is the dedicated `staff-portal-ad-dev`. Every invocation uses new synthetic staff accounts. The database is stopped and its temporary cluster removed after the run. The media fixtures remain in the dedicated development bucket; retention is a separate operation.

## Commands and results

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | **PASSED**, exit 0 |
| Lint | `npm run lint` | **PASSED**, exit 0 |
| Unit and integration | `npm test` | **PASSED**, 19 files / 138 tests (shared `neondb`; residues below) |
| Isolated portal suite | `tests/staff/isolated.ps1` | **PASSED**, 6/6 tests, 4.6 minutes, exit 0, production build Next.js 16.5.0 |
| Public visual parity | `tests/staff/parity.mjs` | **PASSED**, 45/45 (15 desktop, 15 tablet, 15 mobile), 0 height deltas, maximum mean pixel delta 0.24 |
| Public interaction parity | `tests/staff/parity.mjs` | **PASSED**, 51/51, 0 differences |
| Automated accessibility | axe in `tests/staff/ad1.spec.ts` | **PASSED**, no serious or critical violations on login and dashboard |
| Screenshot review | 10 images in `docs/audit/staff-ad1/` | **PASSED**, all brand images rendered; error text visible; button idle after failure |

The final isolated run also passed the Android/desktop breakpoint checks at 360, 390, 768, 1024 and 1440 px with no horizontal overflow, keyboard menu operation, sign-out, and the public stylesheet leakage check.

## Permission and workflow evidence

| Check | Evidence |
| --- | --- |
| Editor uploads an image | Fixture passes an actual editor and `overrideAccess: false` to Payload; the resulting file is private |
| Publisher approves the image | Actual media update sets consent and visibility under the publisher's access rules |
| Editor revises a published album | Public read keeps the original title; draft read returns the changed title |
| Anonymous portal access | `/staff/account` returns 307 to the sign-in page; protected pages redirect |
| Editor role scope | Dashboard shows returned, draft and submitted work; publish waiting count absent; album creation offered |
| Faculty role scope | Dashboard shows the profile workspace; direct album creation returns 403 |
| Disabled account | Sign-in returns 403; page shows "Access is unavailable" with an idle button |
| Locked account | Five real failed logins lock the synthetic account; the API returns 401 with the lock message; the page shows "Sign-in is temporarily locked" with an idle button |
| Public leakage | Public `/contact` and its three stylesheets contain no staff stylesheet or staff image path; `/staff/login` is noindex |
| Full workflow and other-role matrix | Scheduled for AD-3/AD-6 |

## Screenshots

`docs/audit/staff-ad1/` contains login desktop/mobile, wrong-password desktop/mobile, disabled desktop/mobile, locked desktop/mobile, dashboard 1440/390 and `public-parity.json`. The error, disabled and locked views show the message, an enabled "Sign in" button and both loaded brand images.

## Defects found and fixed

1. The Next image optimizer returned 400 for `/staff/**` because the protected `next.config.ts` local-pattern allowlist excludes the staff path. The two login WebPs and the header emblem now render with `unoptimized`; no configuration file was changed.
2. `getByRole('alert')` initially matched Next.js's route announcer, so a passing test captured an error-free screen. The assertion now targets `form [role="alert"]`; screenshots were regenerated and inspected.
3. Payload returns a lockout as HTTP 401 with a lock message, which fell through to the generic wrong-password message. `SignIn` now reads the server message and shows the timed-lock message; the lockout test exercises five real failed logins.

## Test data and leftovers from the normal suite

The normal Vitest run connected to the shared development database and created no surviving content, media or user rows. Read-only inspection of the 8 December 05:50–06:20 UTC window found:

- **21 audit-log rows** from workflow probes (announcements 7, faculty 4, resources 3, events 3, gallery albums 2, placements 1, staff 1).
- **3 upload-limit counters** for the synthetic staff IDs, last window 06:08–06:09 UTC.
- **0** media, announcement, event, user or IGRIS-usage rows in the window.
- **0** new or test-named objects in `csit-media` (18 objects total, none modified in the window).
- **0** local `media/` files dated 8 December.
- One `igris_usage` row with a `test-` key is dated 5 December and predates this run.

Nothing was deleted. The isolated run uses only the loopback database and `staff-portal-ad-dev`.

## Limitations

- The 10-minute lock expiry and unlock procedure were not exercised; there is no unlock UI. The native audit's lockout baseline and the new sign-in message are the current evidence.
- Full per-role direct-URL/API matrix, 25-photo acceptance workflow and manual screen-reader review belong to AD-3/AD-6.
- Node 22.23.2 is below the declared `>=22.23.5`; typecheck, tests and builds completed under this deviation.
- Email recovery, MFA and session revocation are not implemented. The password-help screen states administrator-assisted recovery only.

## Scope

Changes since the starting commit are limited to the staff route group, staff components, two optimized files under `public/staff`, new `tests/staff` files, documentation and `PROJECT_STATUS.md`. The unrelated untracked `.commandcode/` directory predates this branch and is not committed. Obtain the exact inventory with `git status --porcelain=v1 -uall`.
