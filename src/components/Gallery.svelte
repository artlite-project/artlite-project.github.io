<script lang="ts">
  /** Pictures MOSS-Image painted on the NPU. A picked one appears out of noise in ever finer tiles, as the model paints it. */
  import { onMount } from 'svelte'
  interface Shot { id: string; prompt: string; alt: string; src: string; thumb: string; note?: string }
  let { shots }: { shots: Shot[] } = $props()
  let at = $state(0)
  let canvas: HTMLCanvasElement
  let painting = $state(false)
  let raf = 0
  const shot = $derived(shots[at]!)
  const STEPS = [8, 12, 16, 24, 32, 48, 64, 96, 128, 192]

  function paint(img: HTMLImageElement) {
    cancelAnimationFrame(raf)
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const g = canvas.getContext('2d')
    if (still || !g) { painting = false; return }
    const N = 768, small = document.createElement('canvas'), s = small.getContext('2d')!
    canvas.width = canvas.height = N
    painting = true
    const from = performance.now()
    const step = (now: number) => {
      const p = (now - from) / 1500
      if (p >= 1) { painting = false; return }
      const k = STEPS[Math.min(STEPS.length - 1, Math.floor(p * STEPS.length))]!, noise = (1 - p) ** 1.6
      small.width = small.height = k
      s.drawImage(img, 0, 0, k, k)
      const d = s.getImageData(0, 0, k, k), a = d.data
      for (let i = 0; i < a.length; i += 4)
        for (let c = 0; c < 3; c++) a[i + c] = a[i + c]! * (1 - noise * 0.75) + (128 + (Math.random() - 0.5) * 255) * noise * 0.75
      s.putImageData(d, 0, 0)
      g.imageSmoothingEnabled = false
      g.clearRect(0, 0, N, N)
      if (k <= 48) {
        const t = N / k
        for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) {
          const i = 4 * (y * k + x)
          g.fillStyle = `rgb(${a[i]},${a[i + 1]},${a[i + 2]})`
          g.beginPath(); g.roundRect(x * t + t * 0.05, y * t + t * 0.05, t * 0.9, t * 0.9, t * 0.18); g.fill()
        }
      } else g.drawImage(small, 0, 0, N, N)
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
  }
  function pick(i: number) {
    if (i === at && !painting) return
    at = i
    const img = new Image()
    img.onload = () => paint(img)
    img.src = shots[i]!.src
  }
  onMount(() => () => cancelAnimationFrame(raf))
</script>

<div class="gallery">
  <figure>
    <div class="frame">
      <img src={shot.src} alt={shot.alt} width="1024" height="1024" />
      <canvas bind:this={canvas} class={{ painting }} aria-hidden="true"></canvas>
    </div>
    <figcaption>
      <p class="prompt">{shot.prompt}</p>
      {#if shot.note}<p class="note">{shot.note}</p>{/if}
      <div class="picks" role="group" aria-label="Pictures">
        {#each shots as s, i (s.id)}
          <button type="button" aria-pressed={i === at} onclick={() => pick(i)} aria-label={s.alt}><img src={s.thumb} alt="" width="160" height="160" loading="lazy" /></button>
        {/each}
      </div>
    </figcaption>
  </figure>
</div>

<style>
  figure { display: grid; gap: clamp(24px, 4vw, 64px); grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); align-items: end; }
  .frame { position: relative; aspect-ratio: 1; border-radius: var(--r-l); overflow: hidden; background: var(--bg-deep); }
  .frame > * { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  canvas { opacity: 0; background: var(--bg); }
  canvas.painting { opacity: 1; }
  figcaption { display: grid; gap: 20px; align-content: end; }
  .prompt { font-size: clamp(1.35rem, 1rem + 1.65vw, 2.15rem); line-height: 1.22; font-weight: 180; letter-spacing: -0.022em; text-wrap: pretty; }
  .note { color: var(--ink-3); font-size: var(--t-small); }
  .picks { display: grid; grid-template-columns: repeat(5, minmax(0, 96px)); gap: 10px; }
  .picks button { border-radius: 12px; overflow: hidden; aspect-ratio: 1; opacity: 0.72; transition: opacity 0.15s, box-shadow 0.15s; }
  .picks button:hover { opacity: 1; }
  .picks button[aria-pressed='true'] { opacity: 1; box-shadow: 0 0 0 3px var(--bg), 0 0 0 5.5px oklch(var(--tile-l) var(--tile-c) var(--h-paint)); }
  .picks img { width: 100%; height: 100%; object-fit: cover; }
  @media (max-width: 860px) { figure { grid-template-columns: minmax(0, 1fr); } }
</style>
