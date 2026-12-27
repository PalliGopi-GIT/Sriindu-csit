import { defineConfig } from '@neon/config/v1'

export default defineConfig({
  // Payload owns staff authentication; Neon Auth is not used.
  auth: false,
  // One private bucket. Public delivery goes through the Payload media route,
  // never directly from the bucket.
  buckets: {
    'csit-media': {},
  },
  // New preview branches expire automatically; the default branch persists.
  branch: (branch) => {
    if (!branch.exists) return { ttl: '7d' }
    return {}
  },
})
