<script lang="ts">
  /** The experts of one layer: a few answer for each token, the others rest. A picture of the idea: which ones is drawn by lot. */
  import { onMount } from 'svelte'
  import { shimmer } from '../../lib/tiles'
  let { experts, ask, words }: { experts: number; ask: number; words: string[] } = $props()
  let seed = 5
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const draw = () => { const s = new Set<number>(); while (s.size < ask) s.add(Math.floor(random() * experts)); return s }
  let on = $state.raw(draw()), word = $state(6)
  let box: HTMLElement
  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let seen = false
    word = 0
    const see = new IntersectionObserver(([e]) => { seen = e!.isIntersecting }, { threshold: 0.4 })
    see.observe(box)
    const timer = setInterval(() => { if (seen && !document.hidden) { on = draw(); word = (word + 1) % words.length } }, 620)
    return () => { clearInterval(timer); see.disconnect() }
  })
</script>

<div class="ask" bind:this={box}>
  <div class="tiles" role="img" aria-label="{ask} of {experts} experts work on each token">
    {#each { length: experts } as _, i}<i class={{ on: on.has(i) }} style="--s:{shimmer(i % 16, Math.floor(i / 16)).toFixed(2)}"></i>{/each}
  </div>
  <p class="word"><span>{ask} of {experts} for</span> <b>{words[word]!.trim()}</b></p>
</div>

<style>
  .ask { display: grid; gap: 20px; justify-items: center; }
  .tiles { display: grid; grid-template-columns: repeat(16, minmax(0, 1fr)); gap: clamp(3px, 0.45vw, 5px); width: min(100%, 25rem); }
  .tiles i { aspect-ratio: 1; border-radius: 20%; background: var(--tile-off); transition: background-color 0.3s, scale 0.3s; }
  .tiles .on { background: oklch(calc(var(--tile-l) + 0.05 * var(--s)) var(--tile-c) calc(var(--h) + 24 * var(--s))); scale: 1.12; transition-duration: 0.08s; }
  .word { width: min(100%, 25rem); font-size: 1.1875rem; color: var(--ink-2); }
  .word b { font-size: 1.5rem; font-weight: 780; letter-spacing: -0.02em; color: var(--ink); margin-left: 2px; }
</style>
