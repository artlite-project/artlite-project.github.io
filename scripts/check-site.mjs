// Checks the built pages (dist/): every Artlite command uses options that exist and model files that can be downloaded,
// every JSON and curl body parses, every link inside the site leads somewhere, every setting of a model's configurator gives commands that
// work. Usage: node scripts/check-site.mjs [dir] [path prefix]
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { MEMORY, ROOM } from '../src/lib/memory.ts'
import { commands as start, downloads, optional, rolesFor } from '../src/lib/setup.ts'

const [dir = 'dist', prefix = ''] = process.argv.slice(2)
const data = (f) => JSON.parse(fs.readFileSync(new URL(`../src/data/${f}.json`, import.meta.url)))
const options = data('options'), hf = data('hf'), models = data('models')

const FLAGS = Object.fromEntries(options.tools.map((t) => [t.tool, new Map(t.groups.flatMap((g) => g.options).flatMap((o) => o.flags.map((f) => [f, o])))]))
for (const f of ['-h', '--help']) for (const t of Object.values(FLAGS)) t.set(f, { value: null })
const ANY = new Set(Object.values(FLAGS).flatMap((m) => [...m.keys()]))
const ROUTES = new Set(options.routes.flatMap((r) => [r.route, ...r.aliases]))
const FILES = new Set()
for (const [repo, r] of Object.entries(hf)) {
  FILES.add(repo)
  for (const f of [...Object.keys(r.files), ...Object.keys(r.list ?? {})]) FILES.add(`${repo}/${f}`)
}
for (const m of models) for (const f of m.files) if (f.convert) FILES.add(`${f.repo}/${f.files[0]}`)
const PATHS = new Set(['-m', '--model', '--mmproj', '-md', '--spec-draft-model', '--text-encoder'])

const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&nbsp;', ' ').replaceAll('&amp;', '&')

/** A shell line's commands as lists of words. */
function commands(line) {
  const out = [[]]
  let word = '', open = false, quote = null
  const end = () => { if (open) out.at(-1).push(word); word = ''; open = false }
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (quote) { if (c === quote) quote = null; else if (c === '\\' && quote === '"') word += line[++i] ?? ''; else word += c }
    else if (c === '"' || c === "'") { quote = c; open = true }
    else if (c === '\\') { word += line[++i] ?? ''; open = true }
    else if (/\s/.test(c)) end()
    else if (c === '#' && !open) break
    else if ('|;&'.includes(c)) { end(); if (out.at(-1).length) out.push([]) }
    else { word += c; open = true }
  }
  end()
  return { list: out.filter((x) => x.length), unclosed: quote !== null }
}

const problems = []
const isFile = (v) => FILES.has(v.replace(/\/$/, '')) || /^([~/$.]|[A-Z]:)/.test(v)
function shell(code, say) {
  const { list, unclosed } = commands(code.replace(/^\$ /gm, '').replace(/\\\n\s*/g, ' ').replace(/\n(?![^']*'[^']*$)/g, ' ; '))
  if (unclosed) say('a quote is not closed')
  for (let words of list) {
    while (/^\w+=/.test(words[0] ?? '')) words = words.slice(1)
    if (words[0] === 'sudo') words = words.slice(1)
    const tool = (words[0] ?? '').replace(/^.*\//, '').replace(/\)$/, '')
    if (tool in FLAGS) {
      for (let i = 1; i < words.length; i++) {
        const [flag, inline] = words[i].startsWith('--') ? words[i].split(/=(.*)/s) : [words[i]]
        if (!/^-{1,2}[A-Za-z]/.test(flag)) continue
        const o = FLAGS[tool].get(flag)
        if (!o) { say(`${tool} has no option ${flag}`); continue }
        const v = inline ?? words[i + 1]
        if (PATHS.has(flag) && v && !isFile(v)) say(`${tool} ${flag}: no model file ${v}`)
        if (flag === '--lora') for (const f of (v ?? '').split(',').map((x) => x.replace(/:[\d.]+$/, ''))) if (f.includes('/') && !isFile(f)) say(`${tool} --lora: no model file ${f}`)
      }
    }
    const dl = words.indexOf('download')
    if (dl > 0 && words.includes('hf')) {
      const repo = words[dl + 1]
      if (!hf[repo]) { say(`download: unknown repository ${repo}`); continue }
      for (const f of words.slice(dl + 2)) { if (f.startsWith('--')) break; if (!FILES.has(`${repo}/${f}`)) say(`download: ${repo} has no file ${f}`) }
    }
    if (tool === 'curl') {
      const url = words.find((w) => /^https?:\/\/(127\.0\.0\.1|localhost)/.test(w))
      const route = url && new URL(url).pathname.replace(/\/$/, '')
      if (route && !ROUTES.has(route) && ![...ROUTES].some((r) => new RegExp(`^${r.replace(/\{[^}]+\}/g, '[^/]+')}$`).test(route))) say(`curl: no route ${route}`)
      const d = words.findIndex((w) => w === '-d' || w === '--data' || w === '--json')
      if (d > 0 && !words[d + 1].startsWith('@')) { try { JSON.parse(words[d + 1]) } catch (e) { say(`curl: the body is not JSON (${e.message})`) } }
    }
  }
}

/** The value of an island's prop, as Astro writes it: [type, value], nested. */
const revive = ([type, v]) => (type === 1 ? v.map(revive) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, revive(x)])) : v)
/** Every file, length of conversation, extra and number of experts that a visitor can set (Configure.svelte). */
function configurator(html, say) {
  const props = html.match(/<astro-island[^>]*component-url="[^"]*Configure[^"]*"[^>]*>/)?.[0].match(/\sprops="([^"]*)"/)?.[1]
  if (!props) return 0
  const kit = revive([0, JSON.parse(text(props))]).kit, m = MEMORY[kit.slug]
  let n = 0
  for (const f of kit.files) {
    const extras = optional(kit, f).map((e) => e.role)
    for (let bits = 0; bits < 2 ** extras.length; bits++) {
      const roles = rolesFor(kit, f, Object.fromEntries(extras.map((r, i) => [r, !!(bits & (1 << i))])))
      for (const tokens of m.context ? [8192, ROOM, 131072, m.context].filter((t) => t <= m.context) : [ROOM]) {
        for (const slots of m.files[f.id].experts ? [null, 64, 128, 248] : [null]) {
          for (const c of [...downloads(f, roles), ...start(kit, { file: f.id, roles, tokens, slots }).map((x) => x.code)]) { shell(c, (x) => say(`configurator, ${f.id}: ${x}`)); n++ }
        }
      }
    }
  }
  return n
}

const python = spawnSync('python3', ['-I', '-c', ''], { stdio: 'ignore' }).status === 0
const pages = fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.html')).map((f) => f.replaceAll('\\', '/'))
const ids = new Map()
const read = (f) => {
  if (!ids.has(f)) { const html = fs.readFileSync(path.join(dir, f), 'utf8'); ids.set(f, { html, ids: new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => text(m[1]))) }) }
  return ids.get(f)
}
let blocks = 0, links = 0, settings = 0
for (const page of pages) {
  if (!`/${page}`.startsWith(prefix)) continue
  const { html } = read(page), say = (m) => problems.push(`/${page.replace(/index\.html$/, '')}: ${m}`)
  for (const [, attrs, inner] of html.matchAll(/<pre([^>]*)>([\s\S]*?)<\/pre>/g)) {
    const lang = attrs.match(/data-language="([^"]+)"/)?.[1] ?? '', code = text(inner)
    blocks++
    if (/^(bash|sh|shell|powershell|console)$/.test(lang)) shell(code, say)
    if (lang === 'bash' && /\\$/m.test(code)) say(`a line that ends with a backslash does not work in PowerShell: ${code.split('\n')[0]}`)
    if (lang === 'json') { try { JSON.parse(code) } catch (e) { say(`JSON does not parse: ${e.message}`) } }
    if (lang === 'ini') for (const [, k, v] of code.matchAll(/^(model|mmproj|spec-draft-model|text-encoder|m|md)\s*=\s*(.+)$/gm)) if (!isFile(v.trim())) say(`preset ${k}: no model file ${v.trim()}`)
    if (lang === 'python' && python) { const r = spawnSync('python3', ['-I', '-c', 'import ast,sys; ast.parse(sys.stdin.read())'], { input: code }); if (r.status) say(`Python does not parse: ${String(r.stderr).trim().split('\n').at(-1)}`) }
  }
  for (const [, inner] of html.replace(/<pre[\s\S]*?<\/pre>/g, '').matchAll(/<code[^>]*>([\s\S]*?)<\/code>/g)) {
    const code = text(inner).trim(), flag = code.match(/^(-{1,2}[A-Za-z][\w-]*)(?=$|[\s=])/)?.[1]
    if (flag && !ANY.has(flag)) say(`note: \`${code}\` is not an option of Artlite`)
    if (/^artlite-\w+ /.test(code)) shell(code, say)
  }
  settings += configurator(html, say)
  for (const [, href] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/g)) {
    if (!/^[/#]/.test(href) || href.startsWith('//')) continue
    links++
    const [p, hash] = text(href).split('#'), at = p === '' ? page : p.endsWith('/') ? `${p.slice(1)}index.html` : p.slice(1)
    if (!fs.existsSync(path.join(dir, at))) say(`link to a missing page: ${href}`)
    else if (hash && at.endsWith('.html') && !read(at).ids.has(decodeURIComponent(hash))) say(`link to a missing heading: ${href}`)
  }
}
const unique = [...new Set(problems)], notes = unique.filter((p) => p.includes(': note: ')), bad = unique.filter((p) => !p.includes(': note: '))
if (notes.length) console.log(notes.join('\n'))
if (bad.length) console.error(bad.join('\n'))
console.log(`${pages.length} pages, ${blocks} blocks of code, ${settings} commands of the configurators, ${links} links inside the site: ${bad.length} problems`)
process.exit(bad.length ? 1 : 0)
