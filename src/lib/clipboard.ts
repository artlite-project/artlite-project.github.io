/** Copying a block of code, and the two pictures of its button. */
export const COPY = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.4"/><path d="M15.5 5.5V5A1.8 1.8 0 0 0 13.7 3.2H5A1.8 1.8 0 0 0 3.2 5v8.7a1.8 1.8 0 0 0 1.8 1.8h.5"/></svg>'
export const DONE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>'

/** Copies the block's text without the "$ " before its lines; where the browser refuses, selects it. */
export async function copyBlock(pre: HTMLElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText((pre.textContent ?? '').replace(/^\$ /gm, '').trimEnd())
    return true
  } catch {
    const r = document.createRange(), s = getSelection()
    r.selectNodeContents(pre)
    s?.removeAllRanges(); s?.addRange(r)
    return false
  }
}
