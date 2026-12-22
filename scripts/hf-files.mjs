// The sizes and licenses of the files the catalog names, from the Hugging Face API: src/data/models.json -> src/data/hf.json.
// It fails when a repository or a file is gone, so it also checks the site's download commands. Usage: node scripts/hf-files.mjs
// A model with "convert": true has no such file to download: its page shows how to make it.
import fs from 'node:fs'

const data = new URL('../src/data/', import.meta.url)
const models = JSON.parse(fs.readFileSync(new URL('models.json', data)))

/** repository -> the files of it that the catalog names (null: the whole directory) */
const wanted = new Map()
const want = (repo, files) => {
  if (!repo) return
  const w = wanted.get(repo) ?? { all: false, files: new Set() }
  if (files) for (const f of [files].flat()) w.files.add(f)
  else w.all = true
  wanted.set(repo, w)
}
for (const m of models)
  for (const f of m.files) {
    want(f.repo, f.convert ? null : f.files)
    for (const e of f.extra ?? []) if (e.file) want(e.repo ?? f.repo, e.file)
  }

async function get(url) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { signal: AbortSignal.timeout(20000) }).catch((e) => ({ ok: false, status: String(e) }))
    if (r.ok) return r.json()
    if (i === 3 || r.status === 404 || r.status === 401) throw new Error(`${r.status} ${url}`)
    await new Promise((ok) => setTimeout(ok, 1500 * (i + 1)))
  }
}

const out = {}, bad = []
const queue = [...wanted]
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let next; (next = queue.shift()); ) {
    const [repo, w] = next
    try {
      const [info, tree] = await Promise.all([get(`https://huggingface.co/api/models/${repo}`), get(`https://huggingface.co/api/models/${repo}/tree/main?recursive=true`)])
      const size = Object.fromEntries(tree.filter((t) => t.type === 'file').map((t) => [t.path, t.size]))
      const files = {}
      for (const f of w.files) if (f in size) files[f] = size[f]; else bad.push(`${repo}: no file ${f}`)
      const card = info.cardData ?? {}
      const license = card.license === 'other' ? card.license_name ?? 'other' : card.license ?? null
      out[repo] = {
        license: Array.isArray(license) ? license[0] : license, gated: Boolean(info.gated),
        base: [card.base_model ?? []].flat(), files,
        // what a download of the whole repository takes, without its duplicates in other formats
        ...(w.all && { total: Object.values(size).reduce((a, b) => a + b, 0), list: size }),
      }
    } catch (e) { bad.push(`${repo}: ${e.message}`) }
  }
}))
fs.writeFileSync(new URL('hf.json', data), JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b))), null, 1) + '\n')
console.log(`${Object.keys(out).length} repositories`)
if (bad.length) { console.error(bad.join('\n')); process.exit(1) }
