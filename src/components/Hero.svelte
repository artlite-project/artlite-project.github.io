<script lang="ts">
  import { onMount } from 'svelte'
  import { isDark, onTheme } from '../lib/theme'
  import { TASKS, ART, level, shimmer } from '../lib/tiles'
  import { type Die, mountDie } from '../lib/die'

  let { lines }: { lines: Record<string, { text: string; href: string }> } = $props()
  let current = $state(0)
  let live = $state(false)
  let canvas: HTMLCanvasElement
  let die: Die | null = null
  let timer: ReturnType<typeof setInterval> | undefined
  const task = $derived(TASKS[current]!)
  const rest = Array.from({ length: 48 }, (_, i) => ({ x: i % 8, y: Math.floor(i / 8) }))

  function pick(i: number, byHand = true) {
    current = i
    die?.show(TASKS[i]!.id, TASKS[i]!.hue)
    if (byHand) clearInterval(timer)
  }

  onMount(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    die = mountDie(canvas, { still, dark: isDark(), onfirst: () => (live = true) })
    die?.show(TASKS[0]!.id, TASKS[0]!.hue)
    const off = onTheme((d) => die?.dark(d))
    if (!still) timer = setInterval(() => !document.hidden && pick((current + 1) % TASKS.length, false), 5200)
    return () => { clearInterval(timer); off(); die?.destroy() }
  })

  const fill = (x: number, y: number) => {
    const v = y < 4 ? level(ART[task.id].frames[0]![y as 0]![x]!) : 0
    const s = shimmer(x, y)
    return v ? `oklch(calc(var(--tile-l) + ${(0.05 * s).toFixed(3)}) var(--tile-c) ${(task.hue + 26 * s).toFixed(0)})` : 'var(--tile-off)'
  }
</script>

<div class="die">
  <svg viewBox="0 0 8 6" aria-hidden="true" class={{ gone: live }}>
    {#each rest as { x, y }}
      <rect x={x + 0.09} width="0.82" rx="0.1" y={y + (y < 4 ? 0.09 : y === 4 ? 0.17 : 0.49)} height={y < 4 ? 0.82 : y === 4 ? 0.6 : 0.3} style="fill:{fill(x, y)}" />
    {/each}
  </svg>
  <canvas bind:this={canvas} class={{ live }} role="img" aria-label="The NPU as a grid of tiles: eight columns with four rows of cores, a row of memory and a row of connections. The cores draw a picture of the task."></canvas>
</div>
<div class="tasks" role="group" aria-label="What the NPU can do">
  {#each TASKS as t, i}
    <button type="button" style="--h:{t.hue}" aria-pressed={i === current} onclick={() => pick(i)} onpointerenter={(e) => e.pointerType === 'mouse' && pick(i)}>{t.label}</button>
  {/each}
</div>
<p class="line"><a href={lines[task.id]!.href}>{lines[task.id]!.text}</a></p>

<style>
  .die { position: relative; aspect-ratio: 8 / 6; }
  .die > * { position: absolute; inset: 0; width: 100%; height: 100%; }
  svg { transition: opacity 0.4s; }
  svg.gone { opacity: 0; }
  canvas { opacity: 0; }
  canvas.live { opacity: 1; }
  .tasks { display: grid; grid-template-columns: repeat(8, 1fr); margin-top: 6px; }
  button {
    position: relative; padding: 14px 0 10px; text-align: center; font-size: clamp(0.72rem, 0.5rem + 0.9vw, 1rem); line-height: 1.2; color: var(--ink-3);
    transition: color 0.2s;
  }
  button::before {
    content: ''; position: absolute; top: 0; left: 18%; right: 18%; height: 3px; border-radius: 2px;
    background: oklch(var(--tile-l) var(--tile-c) var(--h)); transform: scaleX(0); transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  button:hover, button[aria-pressed='true'] { color: var(--ink); }
  button[aria-pressed='true'] { font-weight: 680; }
  button[aria-pressed='true']::before { transform: none; }
  .line { margin-top: 8px; min-height: 3.1em; font-size: var(--t-small); color: var(--ink-2); text-align: center; }
  .line a { color: inherit; text-decoration-color: var(--line-strong); }
  .line a:hover { color: var(--ink); }
</style>
