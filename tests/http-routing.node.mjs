import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

// Exercise the production nginx configuration, rather than Vite's SPA fallback.
// Build first: npm run build && node --test tests/http-routing.node.mjs
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const container = `thinkplay-http-test-${process.pid}`
const image = process.env.THINKPLAY_NGINX_TEST_IMAGE || 'nginx:1.29-alpine'
let origin
let started = false

function docker(...args) {
  return execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
}

before(async () => {
  docker('run', '--detach', '--rm', '--name', container,
    '--publish', '127.0.0.1::80',
    '--mount', `type=bind,src=${path.join(root, 'nginx.conf')},dst=/etc/nginx/conf.d/default.conf,readonly`,
    '--mount', `type=bind,src=${path.join(root, 'dist')},dst=/usr/share/nginx/html,readonly`, image)
  started = true
  const address = docker('port', container, '80/tcp')
  origin = `http://${address}`
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(origin)
      if (response.ok) return
    } catch { /* nginx is still starting */ }
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error('The isolated nginx test server did not become ready')
})

after(() => {
  if (started) docker('rm', '--force', container)
})

function securityHeaders(response) {
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
  assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin')
}

test('root and index serve the application with uncached HTML', async () => {
  for (const url of ['/', '/index.html']) {
    const response = await fetch(`${origin}${url}`)
    assert.equal(response.status, 200, url)
    assert.match(response.headers.get('content-type'), /^text\/html/)
    assert.equal(response.headers.get('cache-control'), 'no-cache')
    assert.match(await response.text(), /id="root"/)
    securityHeaders(response)
  }
})

test('favicon files keep their image content types', async () => {
  for (const [url, type] of [['/favicon.svg', 'image/svg+xml'], ['/favicon-32.png', 'image/png'], ['/favicon.ico', 'image/x-icon'], ['/apple-touch-icon.png', 'image/png']]) {
    const response = await fetch(`${origin}${url}`)
    assert.equal(response.status, 200, url)
    assert.match(response.headers.get('content-type'), new RegExp(`^${type.replace(/[+]/g, '\\+')}`))
    assert.ok((await response.arrayBuffer()).byteLength > 0)
    securityHeaders(response)
  }
})

test('built assets retain immutable caching and security headers', async () => {
  const asset = readdirSync(path.join(root, 'dist/assets')).find(file => file.endsWith('.js'))
  assert.ok(asset, 'npm run build must create JavaScript assets')
  const response = await fetch(`${origin}/assets/${asset}`)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'public, max-age=31536000, immutable')
  securityHeaders(response)
})

for (const url of ['/not-a-real-page', '/nested/missing/', '/manifest.webmanifest', '/missing.png', '/assets/missing.js']) {
  test(`${url} returns 404 instead of the application shell`, async () => {
    const response = await fetch(`${origin}${url}`)
    assert.equal(response.status, 404)
    assert.match(response.headers.get('content-type'), /^text\/html/)
    const body = await response.text()
    assert.match(body, /찾을 수 없어요/)
    assert.doesNotMatch(body, /id="root"/)
    assert.equal(response.headers.get('cache-control'), 'no-cache')
    securityHeaders(response)
  })
}

test('robots.txt is a real plain-text file', async () => {
  const response = await fetch(`${origin}/robots.txt`)
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type'), /^text\/plain/)
  assert.match(await response.text(), /^User-agent: \*\s+Allow: \/\s*$/)
  securityHeaders(response)
})

test('the private error-page target cannot be requested as a successful page', async () => {
  const response = await fetch(`${origin}/404.html`)
  assert.equal(response.status, 404)
  assert.match(await response.text(), /찾을 수 없어요/)
})
