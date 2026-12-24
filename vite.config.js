import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The built page may only talk to the Fake Store API, load its pictures and send
// Cloudflare's visitor count.
// It is added only to the build, because the dev server needs inline scripts.
const CSP =
  "default-src 'self'; connect-src https://fakestoreapi.com https://cloudflareinsights.com; " +
  "img-src 'self' https://fakestoreapi.com; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; " +
  "form-action 'none'; base-uri 'none'"

const securityPolicy = {
  name: 'security-policy',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
}

// GitHub Pages answers an unknown path such as /shop with 404.html. A copy of
// index.html there lets the router draw the right page on a direct visit or a
// reload. HashRouter would also work, but it puts # in every address.
const pagesFallback = {
  name: 'pages-fallback',
  apply: 'build',
  closeBundle() {
    const dist = resolve(import.meta.dirname, 'dist')
    copyFileSync(resolve(dist, 'index.html'), resolve(dist, '404.html'))
  },
}

export default defineConfig({
  // Served from GitHub Pages under the repo's name.
  base: '/odin-shopping-cart/',
  plugins: [react(), securityPolicy, pagesFallback],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.js'],
  },
})
