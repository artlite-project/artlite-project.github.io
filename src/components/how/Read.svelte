<script lang="ts">
  /** One chunk of a prompt read in real time: its tokens light up all over the field, since they go through the model together. */
  import { onMount } from 'svelte'
  import { onTheme } from '../../lib/theme'
  let { tokens, seconds }: { tokens: number; seconds: number } = $props()
  const COLS = 64, HOLD = 2.2, FADE = 0.5
  const rows = $derived(tokens / COLS)
  let canvas: HTMLCanvasElement
  let clock = $state(0)
  const shown = $derived(clock === 0 ? seconds : Math.min(clock, seconds))

  onMount(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let seed = 11
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const when = Array.from({ length: tokens }, () => 0.04 + 0.86 * random()), shade = Array.from({ length: tokens }, (_, i) => { const x = i % COLS, y = Math.floor(i / COLS); return Math.sin(x * 0.13 - y * 0.21) * 0.7 + Math.sin(x * 0.31 + y * 0.17) * 0.3 })
    const g = canvas.getContext('2d')!
    let look = { l: 0.68, c: 0.15, h: 215, off: '#ddd' }, from = 0, raf = 0, seen = false
    const paints = new Map<number, string>()
    const read = () => {
      const s = getComputedStyle(canvas), n = (k: string) => parseFloat(s.getPropertyValue(k))
      look = { l: n('--tile-l'), c: n('--tile-c'), h: n('--h'), off: s.color }
      paints.clear()
    }
    const draw = (t: number) => {
      const w = canvas.width / COLS, r = w * 0.2, gap = w * 0.11, gone = Math.max(0, (t - seconds - HOLD) / FADE)
      g.clearRect(0, 0, canvas.width, canvas.height)
      for (let i = 0; i < tokens; i++) {
        const x = (i % COLS) * w + gap, y = Math.floor(i / COLS) * w + gap, size = w - 2 * gap
        const v = Math.max(0, Math.min(1, (t / seconds - when[i]!) / 0.1)) * (1 - Math.min(1, gone))
        if (v < 1) { g.globalAlpha = 1; g.fillStyle = look.off; g.beginPath(); g.roundRect(x, y, size, size, r); g.fill() }
        if (v > 0) {
          const k = Math.round(shade[i]! * 12)
          let p = paints.get(k)
          if (!p) paints.set(k, (p = `oklch(${(look.l + 0.05 * (k / 12)).toFixed(3)} ${look.c} ${(look.h + 26 * (k / 12)).toFixed(0)})`))
          g.globalAlpha = v; g.fillStyle = p; g.beginPath(); g.roundRect(x, y, size, size, r); g.fill()
        }
      }
      g.globalAlpha = 1
    }
    const frame = (now: number) => {
      from ||= now
      let t = (now - from) / 1000
      if (t > seconds + HOLD + FADE + 0.3) { from = now; t = 0 }
      clock = t
      draw(t)
      raf = seen ? requestAnimationFrame(frame) : 0
    }
    const size = new ResizeObserver(() => {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2)
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr)
      read(); draw(still ? seconds : clock || seconds)
    })
    size.observe(canvas)
    const see = new IntersectionObserver(([e]) => { seen = e!.isIntersecting && !still; if (seen && !raf) { from = 0; raf = requestAnimationFrame(frame) } }, { threshold: 0.4 })
    see.observe(canvas)
    const off = onTheme(() => { read(); draw(clock || seconds) })
    return () => { cancelAnimationFrame(raf); size.disconnect(); see.disconnect(); off() }
  })
</script>

<div class="read">
  <canvas bind:this={canvas} style="aspect-ratio:{COLS} / {rows}" role="img" aria-label="{tokens.toLocaleString('en-US')} tokens light up together in {seconds} seconds"></canvas>
  <p class="now"><b>{shown.toFixed(1)}</b> seconds for {tokens.toLocaleString('en-US')} tokens</p>
</div>

<style>
  .read { display: grid; gap: 20px; }
  canvas { width: 100%; color: var(--tile-off); }
  .now { font-size: 1.1875rem; color: var(--ink-2); font-variant-numeric: tabular-nums; }
  .now b { font-size: 2.5rem; line-height: 1; font-weight: 800; letter-spacing: -0.045em; color: var(--ink); margin-right: 2px; }
</style>
