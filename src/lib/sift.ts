/**
 * Filters a long page as one types: <input data-sift="#list"> keeps the elements marked `data-item` that have every word, opens
 * those that fold when few are left, and hides the groups marked `data-group` that have none. Where none has every word, as
 * with a pasted error, the few that share its rarest words stay.
 */
const input = document.querySelector<HTMLInputElement>('input[data-sift]')
if (input) {
  const root = document.querySelector<HTMLElement>(input.dataset.sift!)!, count = document.querySelector<HTMLElement>('[data-sift-count]'), none = document.querySelector<HTMLElement>('[data-sift-none]')
  const items = [...root.querySelectorAll<HTMLElement>('[data-item]')].map((e) => ({ e, text: `${e.dataset.item} ${e.textContent}`.toLowerCase() }))
  const groups = [...root.querySelectorAll<HTMLElement>('[data-group]')]
  const sift = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean)
    let keep = items.filter((x) => words.every((w) => x.text.includes(w)))
    if (!keep.length && words.length > 1) {
      const rare = words.flatMap((w) => { const has = items.filter((x) => w.length > 2 && x.text.includes(w)).length; return has ? [[w, Math.log((items.length + 1) / has)] as const] : [] })
      const best = items.map((x) => ({ x, s: rare.reduce((sum, [w, r]) => sum + (x.text.includes(w) ? r : 0), 0) })).sort((a, b) => b.s - a.s), top = best[0]!.s
      keep = top > 2 ? best.filter((b) => b.s > 0.6 * top).slice(0, 5).map((b) => b.x) : []
    }
    const n = keep.length
    for (const x of items) x.e.hidden = !keep.includes(x)
    for (const { e } of items) if (e instanceof HTMLDetailsElement) e.open = words.length > 0 && !e.hidden && n <= 3
    for (const g of groups) g.hidden = !g.querySelector('[data-item]:not([hidden])')
    if (count) count.textContent = words.length ? `${n} of ${items.length}` : ''
    if (none) none.hidden = n > 0
  }
  input.addEventListener('input', sift)
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { input.value = ''; sift() } })
  if (input.value) sift()
}
/** A link to an answer opens it. */
const unfold = () => {
  const e = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null, fold = e?.closest('details')
  if (fold) { fold.open = true; e!.scrollIntoView({ block: 'start' }) }
}
addEventListener('hashchange', unfold)
unfold()
export {}
