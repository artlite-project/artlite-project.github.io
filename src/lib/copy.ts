/** Every block of code gets a button that copies it. */
import { COPY, DONE, copyBlock } from './clipboard'

for (const pre of document.querySelectorAll<HTMLPreElement>('pre.astro-code')) {
  if (pre.dataset.copy === 'no') continue
  const box = document.createElement('div')
  box.className = 'code-box'
  pre.replaceWith(box)
  const b = document.createElement('button')
  b.type = 'button'
  b.className = 'copy'
  b.innerHTML = COPY
  b.setAttribute('aria-label', 'Copy')
  box.append(pre, b)
  b.addEventListener('click', async () => {
    if (!(await copyBlock(pre))) return
    b.innerHTML = DONE
    b.setAttribute('aria-label', 'Copied')
    setTimeout(() => { b.innerHTML = COPY; b.setAttribute('aria-label', 'Copy') }, 1600)
  })
}
