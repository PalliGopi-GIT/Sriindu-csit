/**
 * Indexing stays off until the owner approves the final domain and content.
 * Both `robots.txt` and per-page metadata read this single flag so they can
 * never disagree: a page that robots.txt allows must not still send noindex.
 */
export const indexingAllowed = process.env.ALLOW_INDEXING === 'true'

export const robotsMetadata = indexingAllowed
  ? { index: true, follow: true }
  : { index: false, follow: false }
