/**
 * Minimal static server for the legacy reference during parity testing.
 * Supports byte ranges so the legacy <video> elements can seek like they do
 * on the deployed site.
 *
 *   node scripts/parity/serve-legacy.mjs [port]
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'legacy')
const port = Number(process.argv[2] || 3100)

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
}

http
  .createServer((request, response) => {
    const url = new URL(request.url || '/', `http://localhost:${port}`)
    const pathname = decodeURIComponent(url.pathname)
    const file = path.join(root, pathname === '/' ? 'index.html' : pathname)
    if (!file.startsWith(root)) {
      response.writeHead(403).end('Forbidden')
      return
    }

    fs.stat(file, (error, stats) => {
      if (error || !stats.isFile()) {
        response.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found')
        return
      }

      const type = types[path.extname(file).toLowerCase()] || 'application/octet-stream'
      const range = request.headers.range
      if (range) {
        const match = /bytes=(\d*)-(\d*)/.exec(range)
        const start = match?.[1] ? Number(match[1]) : 0
        const end = match?.[2] ? Number(match[2]) : stats.size - 1
        if (start >= stats.size || end >= stats.size || start > end) {
          response.writeHead(416, { 'Content-Range': `bytes */${stats.size}` }).end()
          return
        }
        response.writeHead(206, {
          'Content-Type': type,
          'Content-Length': end - start + 1,
          'Content-Range': `bytes ${start}-${end}/${stats.size}`,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=3600',
        })
        fs.createReadStream(file, { start, end }).pipe(response)
        return
      }

      response.writeHead(200, {
        'Content-Type': type,
        'Content-Length': stats.size,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=3600',
      })
      fs.createReadStream(file).pipe(response)
    })
  })
  .listen(port, 'localhost', () => {
    console.log(`Legacy reference: http://localhost:${port}/`)
  })
