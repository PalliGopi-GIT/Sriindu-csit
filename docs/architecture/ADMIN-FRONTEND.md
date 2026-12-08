# Staff portal architecture

A separate App Router root layout under `src/app/(staff)` owns the HTML document, stylesheet and noindex metadata. Staff pages are dynamically rendered. Department pages do not import the staff layout, components or stylesheet. The campus image and emblem in `public/staff` are optimized copies of existing institution assets. Because `/staff/**` is outside the image optimizer's configured local-pattern allowlist, those two WebPs and the header emblem render with `unoptimized`; `next.config.ts` remains unchanged. Font files are shared with the existing site.

| URL | Function |
| --- | --- |
| `/staff/login` | Payload session sign-in; a signed-in user goes to the dashboard |
| `/staff/login/help` | Administrator-assisted recovery instructions |
| `/staff` | Role-scoped activity and media counts with links to native editing actions |
| `/staff/account` | Current account details and access to native profile/password editing |
| `/admin` | Existing CMS and fallback throughout the transition |

The login form sends credentials to Payload's same-origin login endpoint. The browser uses the resulting session cookie. The portal does not save tokens, passwords or media in browser storage. Protected server components resolve the session with request headers, then read the current account through the Local API with access checks enabled. The dashboard uses that account in every query. It reads recent work per collection, combines it by update time, and displays the sum of the corresponding scoped totals. The timestamp here is last update; it is not a submission timestamp from the audit log.

New files currently go through Payload's native upload workflow, including the account limiter, signature checks, image processing and private object storage. Visibility and consent remain publisher-controlled. Draft and published reads use their respective Payload projections. Signing out uses Payload's existing logout endpoint.

The public contact link, preview redirects, native CMS access, dependencies and security headers remain under their existing ownership. Owner acceptance is required before changing portal entry points.
