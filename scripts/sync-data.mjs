/**
 * Takes the measurements of a checkout of Artlite (docs/data/*.json) over into src/data/bench/ and reports what else to look at:
 * the texts of this site that quote a number that changed, and the options that only one side has.
 *
 *   node scripts/sync-data.mjs ../artlite [--dry-run]
 */
import fs from 'node:fs'
import path from 'node:path'

const [from, ...flags] = process.argv.slice(2)
if (!from) { console.error('usage: node scripts/sync-data.mjs PATH_TO_ARTLITE [--dry-run]'); process.exit(2) }
const ROOT = path.dirname(import.meta.dirname), BENCH = path.join(ROOT, 'src/data/bench'), dry = flags.includes('--dry-run')
const rel = (f) => path.relative(ROOT, f)

/** The numbers of a file by their place; a row is named by its work, model and quant, so that a new row shifts no others. */
function numbers(o, at = '', out = new Map()) {
  if (typeof o === 'number') out.set(at, o)
  else if (Array.isArray(o)) o.forEach((x, i) => numbers(x, `${at} ${x?.model ? [x.work, x.model, x.quant].filter(Boolean).join(' ') : x?.drafter ?? x?.name ?? i}`, out))
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) numbers(v, `${at} ${k}`, out)
  return out
}

const changed = []
for (const name of fs.readdirSync(path.join(from, 'docs/data')).filter((f) => f.endsWith('.json'))) {
  const there = fs.readFileSync(path.join(from, 'docs/data', name), 'utf8'), mine = path.join(BENCH, name), here = fs.existsSync(mine) ? fs.readFileSync(mine, 'utf8') : '{}'
  if (there === here) { console.log(`${name}: up to date`); continue }
  const a = numbers(JSON.parse(here)), b = numbers(JSON.parse(there))
  console.log(`${name}:${dry ? '' : ' copied,'} changed`)
  for (const [k, v] of b) if (a.get(k) !== v) { console.log(`  ${k.trim()}: ${a.get(k) ?? 'new'} -> ${v}`); if (a.has(k)) changed.push({ what: k.trim(), old: a.get(k), now: v }) }
  for (const k of a.keys()) if (!b.has(k)) console.log(`  ${k.trim()}: gone`)
  if (!dry) fs.writeFileSync(mine, there)
}

const texts = fs.globSync(['src/content/**/*.mdx', 'src/pages/**/*.astro', 'src/components/**/*.{astro,svelte}', 'src/data/{pages,blurbs,shorts}.json', 'src/data/*.ts'], { cwd: ROOT })
const hits = new Map()
/** A component's rounded numbers are mostly sizes, so only its exact ones count, and none in its styles. */
const prose = (f) => !/\.(astro|svelte)$/.test(f), body = (s) => s.replace(/<style[^]*?<\/style>/g, (m) => m.replace(/[^\n]/g, ''))
for (const f of texts) body(fs.readFileSync(path.join(ROOT, f), 'utf8')).split('\n').forEach((line, i) => {
  for (const c of changed) {
    const forms = new Set([String(c.old), c.old.toFixed(1), ...(c.old >= 10 && prose(f) ? [String(Math.round(c.old))] : [])].filter((x) => x.length > 2 || c.old >= 10))
    if ([...forms].some((x) => new RegExp(`(?<![\\d.,])${x.replace('.', '\\.')}(?![\\d,]|\\.\\d)`).test(line))) hits.set(`${f}:${i + 1}`, [...(hits.get(`${f}:${i + 1}`) ?? []), `${c.old} -> ${c.now} (${c.what})`])
  }
})
if (hits.size) { console.log('\nTexts with a number that changed (some only by chance):'); for (const [k, v] of hits) console.log(`  ${k}: ${v.slice(0, 3).join('; ')}`) }

const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/options.json'), 'utf8')), mine = new Set(site.tools.flatMap((t) => t.groups.flatMap((g) => g.options.flatMap((o) => o.flags))))
const theirs = new Map()
for (const doc of ['cli', 'server', 'bench', 'probe', 'install']) {
  const file = path.join(from, `docs/${doc}.md`)
  if (fs.existsSync(file)) for (const [, cell] of fs.readFileSync(file, 'utf8').matchAll(/^\|\s*((?:`[^`]*`[^|`]*)+)\|/gm)) for (const [, f] of cell.matchAll(/`(--?[A-Za-z][\w-]*)/g)) theirs.set(f, doc)
}
const missing = [...theirs].filter(([f]) => !mine.has(f)), extra = [...mine].filter((f) => f.startsWith('--') && !theirs.has(f))
if (missing.length) console.log(`\nOptions in Artlite's docs that ${rel(path.join(ROOT, 'src/data/options.json'))} lacks: ${missing.map(([f, d]) => `${f} (${d}.md)`).join(', ')}`)
if (extra.length) console.log(`\nOptions of the site that Artlite's tables do not list: ${extra.join(', ')}`)
