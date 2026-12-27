import { check } from 'linkinator'

const base = process.env.LINK_CHECK_BASE_URL || 'http://localhost:3000'
const baseUrl = new URL(base)

const result = await check({
  path: base,
  recurse: true,
  timeout: 30_000,
  linksToSkip: (link) => {
    let url
    try {
      url = new URL(link)
    } catch {
      return false
    }
    if (url.origin !== baseUrl.origin) return true
    return url.pathname.startsWith('/admin') || url.pathname.startsWith('/api')
  },
})

const broken = result.links.filter((link) => link.state === 'BROKEN')

for (const link of broken) {
  console.error(`BROKEN ${link.status ?? '???'} ${link.url} (parent: ${link.parent ?? 'root'})`)
}

console.log(`checked ${result.links.length} links, ${broken.length} broken`)
process.exit(result.passed ? 0 : 1)
