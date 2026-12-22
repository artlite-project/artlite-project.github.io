<script lang="ts">
  /** Writing, ten times slower than real: all of the model goes by once, then one more token stands there. */
  import { onMount } from 'svelte'
  let { gb, tps, words, slow = 10 }: { gb: number; tps: number; words: string[]; slow?: number } = $props()
  const tiles = $derived(Array.from({ length: Math.ceil(gb) }, (_, i) => Math.min(1, gb - i)))
  let at = $state(0.62), done = $state(9)
  let box: HTMLElement
  onMount(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let last = 0, raf = 0, seen = false, sum = 0
    const pass = slow / tps
    const frame = (now: number) => {
      sum += last ? Math.min(0.1, (now - last) / 1000) : 0
      last = now
      const n = sum / pass
      at = n % 1
      done = Math.floor(n) % (words.length + 3)
      raf = seen ? requestAnimationFrame(frame) : 0
    }
    const see = new IntersectionObserver(([e]) => { seen = e!.isIntersecting; last = 0; if (seen && !raf) raf = requestAnimationFrame(frame) }, { threshold: 0.4 })
    see.observe(box)
    return () => { cancelAnimationFrame(raf); see.disconnect() }
  })
</script>

<div class="write" bind:this={box}>
  <div class="model" role="img" aria-label="The model in memory, {gb} gigabytes. All of it is read for each token.">
    {#each tiles as part, i}
      {const on = $derived(Math.max(0, Math.min(1, (at * gb - i) / part)))}
      <i style="--part:{part};--on:{(on * 100).toFixed(1)}%"></i>
    {/each}
  </div>
  <p class="vh">{words.join('')}</p>
  <p class="text" aria-hidden="true">{#each words.slice(0, done) as w, i}{#if i === done - 1}<mark>{w}</mark>{:else}{w}{/if}{/each}<span class="ghost">{words.slice(done).join('')}</span></p>
</div>

<style>
  .write { display: grid; gap: 26px; }
  .model { display: flex; gap: 8px; }
  .model i {
    flex: var(--part) 1 0; height: clamp(52px, 8vw, 92px); border-radius: 10px;
    background: linear-gradient(90deg, oklch(var(--tile-l) var(--tile-c) var(--h)) var(--on), var(--tile-off) var(--on));
  }
  .text { font-size: 1.375rem; line-height: 1.5; min-height: 4.5em; }
  .ghost { color: var(--ink-3); }
  mark { background: oklch(var(--tile-l) var(--tile-c) var(--h) / 0.34); color: inherit; border-radius: 3px; }
</style>
