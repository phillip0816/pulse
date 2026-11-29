// Renders the app icons (PNG) from HTML with Playwright. Run: node scripts/make-icons.mjs
// Motif: a race bib — hi-vis yellow, two pin holes, a condensed "P".
import { chromium } from 'playwright'

const icon = (size, maskable) => {
  const pad = maskable ? size * 0.1 : 0 // maskable icons keep content in the central 80%
  const r = maskable ? 0 : size * 0.22
  const hole = size * 0.055
  return `<!doctype html><html><head>
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@800&display=block" rel="stylesheet">
  <style>html,body{margin:0;background:transparent}
  .i{width:${size}px;height:${size}px;background:#d9f23b;border-radius:${r}px;position:relative;overflow:hidden;
     display:grid;place-items:center;font:800 ${size * 0.74}px/1 'Barlow Condensed';color:#14213d}
  .i span{transform:translateY(${size * 0.04}px)}
  .h{position:absolute;top:${pad + size * 0.1}px;width:${hole}px;height:${hole}px;border-radius:50%;border:${size * 0.018}px solid #14213d}
  </style></head><body><div class="i"><div class="h" style="left:${pad + size * 0.12}px"></div>
  <div class="h" style="right:${pad + size * 0.12}px"></div><span>P</span></div></body></html>`
}

const out = [
  ['public/pwa-192.png', 192, false],
  ['public/pwa-512.png', 512, false],
  ['public/pwa-maskable-512.png', 512, true],
  ['public/apple-touch-icon.png', 180, true], // iOS rounds the corners itself
  ['public/favicon.png', 64, false],
]
const browser = await chromium.launch()
const page = await browser.newPage()
for (const [file, size, maskable] of out) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(icon(size, maskable), { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.locator('.i').screenshot({ path: file, omitBackground: true })
  console.log('wrote', file)
}
await browser.close()
