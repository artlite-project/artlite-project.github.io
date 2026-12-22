<script lang="ts">
  /** The NPU with its three kinds of tiles named. */
  import { onMount } from 'svelte'
  import { type Die, mountDie } from '../../lib/die'
  import { isDark, onTheme } from '../../lib/theme'
  import { shimmer } from '../../lib/tiles'
  let { parts }: { parts: { name: string; text: string; rows: number }[] } = $props()

  let canvas: HTMLCanvasElement
  let live = $state(false)
  const cells = Array.from({ length: 48 }, (_, i) => ({ x: i % 8, y: Math.floor(i / 8) }))
  onMount(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const die: Die | null = mountDie(canvas, { still, dark: isDark(), onfirst: () => (live = true) })
    die?.show('flow', 255)
    const off = onTheme((d) => die?.dark(d))
    return () => { off(); die?.destroy() }
  })
  const fill = (x: number, y: number) => { const s = shimmer(x, y); return y < 4 ? `oklch(calc(var(--tile-l) + ${(0.05 * s).toFixed(3)}) var(--tile-c) ${(255 + 26 * s).toFixed(0)})` : 'var(--tile-off)' }
</script>

<figure>
  <div class="die">
    <svg viewBox="0 0 8 6" aria-hidden="true" class={{ gone: live }}>
      {#each cells as { x, y }}<rect x={x + 0.09} width="0.82" rx="0.1" y={y + (y < 4 ? 0.09 : y === 4 ? 0.17 : 0.49)} height={y < 4 ? 0.82 : y === 4 ? 0.6 : 0.3} style="fill:{fill(x, y)}" />{/each}
    </svg>
    <canvas bind:this={canvas} class={{ live }} role="img" aria-label="The NPU as a grid: eight columns, each with four cores, a memory tile and a connection"></canvas>
  </div>
  <ul class="parts">
    {#each parts as p}<li style="--rows:{p.rows}"><b>{p.name}</b><span>{p.text}</span></li>{/each}
  </ul>
</figure>

<style>
  figure { display: grid; grid-template-columns: minmax(0, 1fr) 11.5rem; gap: 22px; }
  .die { position: relative; aspect-ratio: 8 / 6; }
  .die > * { position: absolute; inset: 0; width: 100%; height: 100%; }
  svg { transition: opacity 0.4s; }
  svg.gone, canvas { opacity: 0; }
  canvas.live { opacity: 1; }
  .parts { display: grid; grid-template-rows: 4fr 1fr 1fr; }
  li { display: grid; align-content: center; gap: 2px; padding-left: 16px; position: relative; font-size: var(--t-small); line-height: 1.35; color: var(--ink-2); }
  li::before { content: ''; position: absolute; left: 0; inset-block: 6px; width: 2px; border-radius: 2px; background: var(--line-strong); }
  li:last-child { align-content: end; }
  li:last-child::before { top: auto; height: 30px; bottom: 2px; }
  li b { font-size: 1.1875rem; font-weight: 760; letter-spacing: -0.015em; color: var(--ink); line-height: 1.2; }
  li:first-child b { font-size: 2rem; letter-spacing: -0.035em; font-weight: 800; }
  @media (max-width: 1080px) and (min-width: 901px), (max-width: 620px) {
    figure { grid-template-columns: minmax(0, 1fr); }
    .parts { grid-template-rows: none; gap: 12px; }
    li::before, li:last-child::before { inset-block: 3px; height: auto; }
    li:first-child b { font-size: 1.1875rem; letter-spacing: -0.015em; font-weight: 760; }
  }
</style>
