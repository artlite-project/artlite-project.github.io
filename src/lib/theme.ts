/** The page's theme: the visitor's choice (kept in localStorage), else the system's. */
export const isDark = (): boolean => {
  const set = document.documentElement.dataset.theme
  return set ? set === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
}

/** Calls `fn` on every change of the theme; returns how to stop. */
export function onTheme(fn: (dark: boolean) => void): () => void {
  const run = () => fn(isDark())
  const mq = matchMedia('(prefers-color-scheme: dark)'), mo = new MutationObserver(run)
  mq.addEventListener('change', run)
  mo.observe(document.documentElement, { attributeFilter: ['data-theme'] })
  return () => { mq.removeEventListener('change', run); mo.disconnect() }
}
