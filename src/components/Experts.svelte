<script lang="ts">
  /**
   * A mixture of experts at work: 256 tiles, the 8 that each word asks for, and the ones that stay on the disk in a PC with
   * little memory. The PC is the figure's own choice, at first one that the model does not fit. A picture of the idea: which
   * experts a word asks for is drawn by lot, a few often and most seldom.
   */
  import { onMount } from 'svelte'
  import { MEMORY, fit, gbs } from '../lib/memory'
  let { slug, start, names, words, speeds }: { slug: string; start: string; names: Record<string, string>; words: string[]; speeds: { what: string; tps: number }[] } = $props()

  const m = MEMORY[slug]!, N = m.experts!, ASK = 8
  let gb = $state(24)
  const f = $derived(fit(m, start, gb))
  const slots = $derived(f.how === 'none' ? 0 : (f.slots ?? N))

  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const rank = Array.from({ length: N }, (_, i) => i)
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [rank[i], rank[j]] = [rank[j]!, rank[i]!] }
  const weight = rank.map((r) => (1 + r) ** -0.9), sum = weight.reduce((a, b) => a + b)

  /** When each expert was last asked: the most recent ones hold the memory. */
  let last = $state.raw(rank.map((r) => -r))
  const held = $derived.by(() => { const cut = [...last].sort((a, b) => b - a)[slots - 1] ?? Infinity; return last.map((t) => t >= cut) })
  let asked = $state.raw<Map<number, boolean>>(new Map())
  let word = $state(0)

  function step() {
    const now = Math.max(...last), next = new Map<number, boolean>(), t = [...last]
    while (next.size < ASK) {
      let x = random() * sum, i = 0
      while ((x -= weight[i]!) > 0 && i < N - 1) i++
      if (!next.has(i)) { next.set(i, held[i]!); t[i] = now + next.size }
    }
    last = t; asked = next
    word = word + 1 >= words.length + 5 ? 0 : word + 1
  }

  let box: HTMLElement
  let playing = $state(false)
  onMount(() => {
    let inView = false, timer = 0
    const wants = { on: !matchMedia('(prefers-reduced-motion: reduce)').matches }
    const see = new IntersectionObserver(([e]) => { inView = e!.isIntersecting }, { threshold: 0.35 })
    see.observe(box)
    playing = wants.on
    timer = window.setInterval(() => { if (inView && playing && slots && !document.hidden) step() }, 330)
    return () => { see.disconnect(); clearInterval(timer) }
  })
  const missed = $derived([...asked.values()].filter((h) => !h).length)
  const top = Math.max(...speeds.map((s) => s.tps))
</script>

<div class="box" bind:this={box}><div class="experts">
  <div class="chips" role="group" aria-label="Memory in the PC">
    <span>A PC with</span>
    {#each [16, 24, 32] as v}<button type="button" class="chip" aria-pressed={gb === v} onclick={() => (gb = v)}>{v}{v === 32 ? '+' : ''}<small>GB</small></button>{/each}
  </div>

  <div class="stage">
    <div class="tiles" role="img" aria-label="{slots} of the model’s {N} experts are in memory, {N - slots} on the disk">
      {#each held as h, i}<i class={{ in: h, ask: asked.has(i), read: asked.get(i) === false }}></i>{/each}
    </div>
    <ul class="key">
      <li><i class="ask"></i>at work on this word</li><li><i class="in"></i>in memory</li><li><i></i>on the disk</li><li><i class="read"></i>just read from the disk</li>
    </ul>
    <p class="vh">{words.join('')}</p>
    <p class="text" aria-hidden="true">{#each words.slice(0, word + 1) as w, i}{#if i === word}<mark class={{ read: missed > 0 }}>{w}</mark>{:else}{w}{/if}{/each}<span class="ghost">{words.slice(word + 1).join('')}</span></p>
    <button type="button" class="play" onclick={() => (playing = !playing)} aria-label={playing ? 'Pause the picture' : 'Play the picture'}>
      <svg viewBox="0 0 16 16" width="16" aria-hidden="true">{#if playing}<path d="M3.5 2h3.2v12H3.5zM9.3 2h3.2v12H9.3z" />{:else}<path d="M4 1.8 13.5 8 4 14.2z" />{/if}</svg>
    </button>
  </div>

  <div class="facts">
    {#if f.how === 'none'}<p class="big">Needs a PC with {f.needs} GB</p>
    {:else}
      <p class="big"><b>{slots}</b> of {N}<small>experts of each layer in memory</small></p>
      <p class="big"><b>{gbs(f.ram)}</b><small>of memory{f.disk ? `, and ${f.disk.toFixed(1)} GB stay on the disk` : ', and nothing stays on the disk'}</small></p>
      <p class="file">{f.smaller ? 'With its smallest file' : 'With the usual file'}, <code>{names[f.file]}</code></p>
    {/if}
    <div class="speed">
      <h3>How fast it writes</h3>
      {#each speeds as s}<div><span>{s.what}</span><b>{s.tps.toFixed(1)}</b><i style="width:{(100 * s.tps) / top}%"></i></div>{/each}
      <small>tokens a second</small>
    </div>
  </div>
</div></div>

<style>
  .box { container-type: inline-size; }
  .experts { --h: 255; --on: oklch(var(--tile-l) var(--tile-c) var(--h)); --rest: oklch(var(--rest-l) var(--rest-c) var(--h)); --new: oklch(var(--tile-l) var(--tile-c) 45); display: grid; grid-template-columns: minmax(0, 1fr) 17.5rem; gap: 26px clamp(28px, 4vw, 64px); align-items: start; }
  .chips { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .chips > span { font-weight: 760; font-size: 1.25rem; letter-spacing: -0.02em; margin-right: 10px; }

  .stage { position: relative; display: grid; gap: 18px; min-width: 0; }
  .tiles { display: grid; grid-template-columns: repeat(32, minmax(0, 1fr)); gap: clamp(1.5px, 0.35vw, 4px); }
  .tiles i, .key i { aspect-ratio: 1; border-radius: 18%; box-shadow: inset 0 0 0 1.5px color-mix(in oklab, var(--on) 38%, transparent); transition: background-color 0.25s, box-shadow 0.25s, scale 0.2s; }
  .tiles .in, .key .in { background: var(--rest); box-shadow: none; }
  .tiles .ask, .key .ask { background: var(--on); box-shadow: none; }
  .tiles .ask { scale: 1.12; transition-duration: 0.08s; }
  .tiles .read, .key .read { background: var(--new); }
  .key { display: flex; flex-wrap: wrap; gap: 6px 20px; font-size: var(--t-small); color: var(--ink-2); }
  .key li { display: inline-flex; align-items: center; gap: 8px; }
  .key i { width: 15px; border-radius: 3px; }
  .key .read { box-shadow: none; }
  .text { font-size: 1.1875rem; line-height: 1.55; max-width: 46em; padding-right: 52px; }
  .ghost { color: var(--ink-3); }
  mark { background: color-mix(in oklab, var(--on) 32%, transparent); color: inherit; border-radius: 3px; box-shadow: 0 0 0 2px color-mix(in oklab, var(--on) 32%, transparent); }
  mark.read { background: color-mix(in oklab, var(--new) 36%, transparent); box-shadow: 0 0 0 2px color-mix(in oklab, var(--new) 36%, transparent); }
  .play { position: absolute; right: 0; bottom: 0; width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; box-shadow: inset 0 0 0 1.5px var(--line-strong); color: var(--ink-2); }
  .play:hover { box-shadow: inset 0 0 0 1.5px var(--ink); color: var(--ink); }
  .play path { fill: currentColor; }

  .facts { display: grid; gap: 16px; }
  .big { font-size: 1.5rem; line-height: 1.1; letter-spacing: -0.02em; color: var(--ink-2); font-variant-numeric: tabular-nums; }
  .big b { font-size: 2.5rem; font-weight: 800; letter-spacing: -0.045em; color: var(--ink); }
  .big small { display: block; font-size: var(--t-small); letter-spacing: 0; line-height: 1.4; margin-top: 3px; }
  .file { font-size: var(--t-small); color: var(--ink-2); }
  .speed { display: grid; gap: 10px; padding-top: 18px; border-top: 1px solid var(--line); font-size: var(--t-small); }
  h3 { font-size: 1.0625rem; letter-spacing: -0.01em; font-variation-settings: 'FLAR' 0; }
  .speed div { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 10px; line-height: 1.3; }
  .speed b { font-variant-numeric: tabular-nums; font-weight: 700; }
  .speed i { grid-column: 1 / -1; height: 14px; border-radius: 0 4px 4px 0; background: var(--on); }
  .speed small { color: var(--ink-3); font-size: var(--t-tiny); }
  @container (max-width: 860px) { .experts { grid-template-columns: minmax(0, 1fr); } .facts { grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; } .speed, .file { grid-column: 1 / -1; } }
  @container (max-width: 700px) { .text { font-size: var(--t-body); } }
</style>
