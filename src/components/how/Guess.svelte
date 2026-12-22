<script lang="ts">
  /** A helper guesses four tokens, the model checks them in one pass. A picture of the idea: the text is a real answer, the guesses are made up. */
  import { onMount } from 'svelte'
  interface Round { guess: string[]; ok: number; own: string }
  const START = ['Sunlight', ' entering', ' Earth’s']
  const ROUNDS: Round[] = [
    { guess: [' atmosphere', ' collides', ' with', ' molecules'], ok: 3, own: ' gas' },
    { guess: [' molecules', ' like', ' oxygen', ' and'], ok: 2, own: ' nitrogen' },
    { guess: [' and', ' oxygen', ',', ' which'], ok: 4, own: ' scatter' },
    { guess: [' the', ' blue', ' light', ' more'], ok: 1, own: ' shorter' },
    { guess: [',', ' blue', ' wavelengths', ' of'], ok: 4, own: ' light' },
    { guess: [' much', ' more', ' than', ' red'], ok: 0, own: ' far' },
    { guess: [' more', ' effectively', ' than', ' longer'], ok: 4, own: ' wavelengths' },
  ]
  /** The ticks of a round: a guess each, a pause, the check, the text as it stands. */
  const CHECK = 5, KEEP = 8, TICKS = 10
  let round = $state(1), tick = $state(6)
  const now = $derived(ROUNDS[round]!)
  const before = $derived(ROUNDS.slice(0, round).flatMap((r) => [...r.guess.slice(0, r.ok), r.own]))
  const kept = $derived([...now.guess.slice(0, now.ok), now.own])
  const written = $derived(before.length + (tick >= KEEP ? kept.length : 0))
  const passes = $derived(round + (tick >= CHECK ? 1 : 0))
  const all = ROUNDS.reduce((n, r) => n + r.ok + 1, 0)

  const gap = (t: string) => (t.startsWith(' ') ? ' ' : '')
  let playing = $state(false)
  let box: HTMLElement
  const step = () => { if (++tick >= TICKS + (round === ROUNDS.length - 1 ? 7 : 0)) { tick = 0; round = (round + 1) % ROUNDS.length } }
  onMount(() => {
    let seen = false
    playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
    if (playing) { round = 0; tick = 0 }
    const see = new IntersectionObserver(([e]) => { seen = e!.isIntersecting }, { threshold: 0.4 })
    see.observe(box)
    const timer = setInterval(() => { if (seen && playing && !document.hidden) step() }, 330)
    return () => { clearInterval(timer); see.disconnect() }
  })
</script>

<div class="guess" bind:this={box}>
  <p class="text" aria-hidden="true">{START.join('')}{before.join('')}{#if tick >= KEEP}{gap(kept[0]!)}<mark>{kept.join('').trimStart()}</mark>{:else}{#each now.guess.slice(0, Math.min(tick, 4)) as g, i}{const right = $derived(i < now.ok)}{gap(g)}<span class={['g', { right: tick >= CHECK && right, wrong: tick >= CHECK && !right }]}>{g.trimStart()}</span>{/each}{#if tick >= CHECK + 1}{gap(now.own)}<b class="own">{now.own.trimStart()}</b>{/if}{/if}</p>
  <p class="vh">A helper guesses four tokens at a time. The model keeps the right ones and corrects the first wrong one, so {all} tokens take {ROUNDS.length} passes and not {all}.</p>
  <div class="count" aria-hidden="true">
    <div><span>Passes with a helper</span><b>{passes}</b><p class="row">{#each { length: passes } as _}<i></i>{/each}</p></div>
    <div><span>Passes without</span><b>{written}</b><p class="row off">{#each { length: written } as _}<i></i>{/each}</p></div>
  </div>
  <button type="button" class="play" onclick={() => (playing = !playing)} aria-label={playing ? 'Pause' : 'Play'}>
    <svg viewBox="0 0 16 16" width="16" aria-hidden="true">{#if playing}<path d="M3.5 2h3.2v12H3.5zM9.3 2h3.2v12H9.3z" />{:else}<path d="M4 1.8 13.5 8 4 14.2z" />{/if}</svg>
  </button>
</div>

<style>
  .guess { position: relative; display: grid; gap: 26px; }
  .text { font-size: 1.5rem; line-height: 1.62; min-height: 8.1em; letter-spacing: -0.005em; }
  mark { background: oklch(var(--tile-l) var(--tile-c) 255 / 0.3); color: inherit; border-radius: 4px; }
  .g { white-space: pre-wrap; border-radius: 4px; box-shadow: inset 0 -3px 0 oklch(var(--tile-l) var(--tile-c) var(--h) / 0.7); color: var(--ink-3); transition: color 0.2s, background-color 0.2s; }
  .g.right { color: var(--ink); background: oklch(var(--tile-l) var(--tile-c) 255 / 0.3); box-shadow: none; }
  .g.wrong { text-decoration: line-through; text-decoration-thickness: 2px; text-decoration-color: var(--bad); box-shadow: none; color: var(--ink-3); }
  .own { font-weight: 720; background: oklch(var(--tile-l) var(--tile-c) 255 / 0.3); border-radius: 4px; }
  .count { display: grid; gap: 14px; padding-right: 54px; }
  .count div { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 5px 10px; align-items: baseline; font-size: var(--t-small); color: var(--ink-2); }
  .count b { font-size: 1.25rem; font-weight: 780; color: var(--ink); font-variant-numeric: tabular-nums; line-height: 1; }
  .row { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(25, minmax(0, 1fr)); gap: 3px; min-height: 12px; }
  .row i { aspect-ratio: 1; max-height: 18px; border-radius: 22%; background: oklch(var(--tile-l) var(--tile-c) 255); }
  .row.off i { background: color-mix(in oklab, var(--ink-3) 45%, transparent); }
  .play { position: absolute; right: 0; bottom: 0; width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; box-shadow: inset 0 0 0 1.5px var(--line-strong); color: var(--ink-2); }
  .play:hover { box-shadow: inset 0 0 0 1.5px var(--ink); color: var(--ink); }
  .play path { fill: currentColor; }
</style>
