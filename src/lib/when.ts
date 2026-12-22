/** Shows the parts of a page that belong to the visitor's choices: `data-when="os=Linux"`, chosen with <Pick group="os">. */
const picks = [...document.querySelectorAll<HTMLElement>('[data-pick]')], parts = [...document.querySelectorAll<HTMLElement>('[data-when]')]

function show(group: string, name: string): void {
  for (const p of picks) if (p.dataset.pick === group) for (const b of p.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.value === name))
  for (const e of parts) { const [g, n] = e.dataset.when!.split('='); if (g === group) e.hidden = n !== name }
}
for (const group of new Set(picks.map((p) => p.dataset.pick!))) {
  const buttons = picks.filter((p) => p.dataset.pick === group).flatMap((p) => [...p.querySelectorAll('button')])
  const names = [...new Set(buttons.map((b) => b.value))]
  let saved: string | null = null
  try { saved = localStorage.getItem(`tab:${group}`) } catch {}
  saved ??= group === 'os' && /Windows/.test(navigator.userAgent) ? 'Windows 11' : null
  show(group, saved && names.includes(saved) ? saved : names[0]!)
  for (const b of buttons) b.addEventListener('click', () => {
    const top = b.getBoundingClientRect().top
    show(group, b.value)
    try { localStorage.setItem(`tab:${group}`, b.value) } catch {}
    dispatchEvent(new CustomEvent('art-tab', { detail: { key: group, name: b.value } }))
    scrollBy({ top: b.getBoundingClientRect().top - top, behavior: 'instant' })
  })
}
