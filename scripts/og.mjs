/**
 * Draws the pictures that chats and feeds show for a link (public/og/<path>.png, 1200 x 630) from the built pages: each page's own
 * headline, tile picture and hue. Run after `npm run build`, when a page is new or its headline changed, and commit the result:
 *
 *   npm i --no-save playwright-core && node scripts/og.mjs [path ...]
 *
 * It needs Chrome; `path` (such as guides/chat) draws only these pages.
 */
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const ROOT = path.dirname(import.meta.dirname), DIST = path.join(ROOT, 'dist'), OUT = path.join(ROOT, 'public/og')
const only = process.argv.slice(2)
const pages = fs.globSync('**/index.html', { cwd: DIST }).map((f) => path.dirname(f)).filter((p) => !only.length || only.includes(p === '.' ? 'home' : p))
const css = ['src/styles/tokens.css', 'src/styles/base.css'].map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n')
const font = fs.readFileSync(path.join(ROOT, 'node_modules/@fontsource-variable/commissioner/files/commissioner-latin-flar-normal.woff2')).toString('base64')
const logo = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8').match(/<a class="home"[^>]*>(<svg[\s\S]*?<\/svg>)/)[1]
/** A chat bubble, for pages without a picture of their own. */
const plain = fs.readFileSync(path.join(DIST, 'guides/chat/index.html'), 'utf8').match(/<svg[^>]*class="tiles[\s\S]*?<\/svg>/)[0]

const html = (page) => {
  const s = fs.readFileSync(path.join(DIST, page, 'index.html'), 'utf8'), main = s.slice(s.indexOf('<main'))
  const h1 = main.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/ data-astro-cid-\w+/g, ''), head = main.slice(0, main.indexOf('</h1>') + 6000)
  const tiles = head.match(/<svg[^>]*class="tiles[\s\S]*?<\/svg>/)?.[0] ?? plain, hue = main.match(/--h:\s*([\d.]+)/)?.[1] ?? 255
  const long = h1.replace(/<[^>]+>/g, '').length
  return `<!doctype html><html data-theme="light"><meta charset="utf-8"><style>${css}
    @font-face { font-family: 'Commissioner Variable'; src: url(data:font/woff2;base64,${font}); font-weight: 100 900; }
    body { width: 1200px; height: 630px; min-height: 0; overflow: hidden; display: block; background: oklch(0.965 0.02 ${hue}); --tile-off: oklch(0.915 0.026 ${hue}); --h: ${hue}; position: relative; }
    .tiles { position: absolute; right: 64px; top: 64px; width: 470px; height: auto; }
    h1 { position: absolute; left: 64px; bottom: 122px; width: 1040px; font-size: ${long < 22 ? 124 : long < 34 ? 104 : 84}px; line-height: 0.96; }
    .mark { position: absolute; left: 66px; top: 64px; color: var(--ink); } .mark svg { height: 62px; width: 236px; max-width: none; } .mark path { fill: currentColor; } .mark rect { fill: var(--c-artlite); } .mark .off { fill: oklch(0.86 0.07 ${hue}); }
    p { position: absolute; left: 66px; bottom: 52px; font-size: 29px; color: var(--ink-2); }
  </style><body><div class="mark">${logo}</div>${tiles}<h1>${h1}</h1><p>AI models on the NPU of your Ryzen AI PC</p></body></html>`
}

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=swiftshader'] })
const context = await browser.newContext({ viewport: { width: 1200, height: 630 } })
const draw = async (page) => {
  const tab = await context.newPage(), file = path.join(OUT, `${page === '.' ? 'home' : page}.png`)
  await tab.setContent(html(page))
  await tab.evaluate(() => document.fonts.ready)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  await sharp(await tab.screenshot()).png({ palette: true, colours: 128, effort: 8 }).toFile(file)
  await tab.close()
}
while (pages.length) await Promise.all(pages.splice(0, 4).map(draw))
await browser.close()
