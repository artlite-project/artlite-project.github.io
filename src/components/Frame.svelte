<script lang="ts">
  /**
   * The memory of the visitor's PC over rows of tiles (Track.svelte): buttons for common sizes, a handle to drag, and a line
   * through the rows. A tile is a gigabyte; the last four stay free for other programs. `span`: the gigabytes across the plot.
   * It may not follow the PC's memory: the handle would move away from the pointer.
   */
  import { type Snippet, onMount } from 'svelte'
  import { PC_LEAST, PC_MOST, pc, recall } from '../lib/pc.svelte'
  let { children, slide = false, side = false, disk = true, span = PC_MOST }: { children: Snippet<[number]>; slide?: boolean; side?: boolean; disk?: boolean; span?: number } = $props()

  const N = PC_MOST
  let moving = $state<number | null>(null)
  let drag = $state(false)
  const gb = $derived(moving ?? pc.gb), shown = $derived(Math.round(gb))
  let frame: HTMLElement, plot: HTMLElement
  const choose = (v: number) => { stop(); pc.gb = v }

  // once, when it first comes into view: the memory slides, so that one sees what the handle does
  let raf = 0
  const stop = () => { cancelAnimationFrame(raf); moving = null }
  onMount(() => {
    recall()
    try { if (!slide || matchMedia('(prefers-reduced-motion: reduce)').matches || sessionStorage.getItem('slid')) return } catch { return }
    const see = new IntersectionObserver(([e]) => {
      if (!e!.isIntersecting) return
      see.disconnect()
      try { sessionStorage.setItem('slid', '1') } catch {}
      const to = pc.gb, path: [number, number][] = to > 24 ? [[to, 0], [16, 1500], [to, 1500]] : [[to, 0], [N, 900], [to, 1100]]
      let i = 1, from = performance.now() + 500
      const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
      const step = (now: number) => {
        const [b, ms] = path[i]!, t = Math.max(0, (now - from) / ms)
        moving = path[i - 1]![0] + (b - path[i - 1]![0]) * ease(Math.min(1, t))
        if (t >= 1) { i++; from = now + 350 }
        if (i < path.length) raf = requestAnimationFrame(step)
        else moving = null
      }
      raf = requestAnimationFrame(step)
    }, { rootMargin: '-25% 0px -35% 0px' })
    see.observe(frame)
    return () => { see.disconnect(); cancelAnimationFrame(raf) }
  })

  const at = (e: PointerEvent) => {
    const b = plot.getBoundingClientRect(), u = b.width / span
    return (e.clientX - b.left) / (CSS.supports('width', 'round(down, 1px, 1px)') ? Math.floor(u) : u)
  }
  function grab(e: PointerEvent) {
    if (e.button) return
    stop(); drag = true
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    e.preventDefault()
  }
</script>

<div class={['frame', { side, drag: drag || moving !== null }]} bind:this={frame} style="--pc:{gb.toFixed(2)};--span:{span}">
  <div class="top">
    <div class="chips" role="group" aria-label="Memory in your PC">
      {#each [16, 24, 32] as v}<button type="button" class="chip" aria-pressed={shown === v} onclick={() => choose(v)}>{v}{v === N ? '+' : ''}<small>GB</small></button>{/each}
    </div>
    <p class="key"><span><i class="k-in"></i>in memory</span>{#if disk}<span><i class="k-disk"></i>on the disk</span>{/if}<span><i class="k-rest"></i>left for your other programs</span></p>
  </div>
  <div class="you">
    <span class="who">Your PC</span>
    <span class="plot" bind:this={plot}>
      <span class="track"><i class="mine"></i><i class="rest"></i></span>
      <input type="range" min={PC_LEAST} max={PC_MOST} step="1" value={shown} oninput={(e) => choose(+e.currentTarget.value)} aria-label="Memory in your PC" aria-valuetext="{shown} GB{shown === N ? ' or more' : ''}" />
    </span>
    <span class="end"><b>{shown} GB</b>{#if shown === N}<small>or more</small>{/if}</span>
  </div>
  <div class="rows">
    {@render children(gb)}
    <span class="line-box" aria-hidden="true"><span class="pc-line" role="presentation" onpointerdown={grab} onpointermove={(e) => drag && (pc.gb = at(e))} onpointerup={() => (drag = false)} onpointercancel={() => (drag = false)}></span></span>
  </div>
</div>

<style>
  .frame {
    --side: 0px; --name: 19rem; --end: 8.6rem; --gap: 22px; --before: 0px;
    --full: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' preserveAspectRatio='none'%3E%3Crect width='17' height='20' rx='3'/%3E%3C/svg%3E");
    --ring: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' preserveAspectRatio='none'%3E%3Crect x='1' y='1' width='15' height='18' rx='2.2' fill='none' stroke='%23000' stroke-width='2'/%3E%3C/svg%3E");
    --move: 0.32s cubic-bezier(0.2, 0.7, 0.2, 1);
  }
  .frame.side { --side: 96px; --before: calc(var(--side) + var(--gap)); }
  .frame.drag { --move: 0s; }
  .top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px 28px; margin-bottom: 10px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .key { display: flex; flex-wrap: wrap; gap: 6px 20px; font-size: var(--t-small); color: var(--ink-2); }
  .key span { display: inline-flex; align-items: center; gap: 8px; }
  .key i { width: 15px; height: 15px; border-radius: 3px; }
  .k-in { background: oklch(var(--tile-l) var(--tile-c) var(--key-h, 255)); }
  .k-disk { box-shadow: inset 0 0 0 2px oklch(var(--tile-l) var(--tile-c) var(--key-h, 255)); }

  .you, .frame :global(.row) { display: grid; grid-template-columns: var(--name) minmax(0, 1fr) var(--end); gap: 4px var(--gap); align-items: center; }
  /* 14px wider on both sides, as the background of a chosen row that slides under it */
  .you { margin-inline: -14px; padding: 14px 14px 12px calc(var(--before) + 14px); position: sticky; top: 72px; z-index: 5; background: color-mix(in oklab, var(--bg) 96%, transparent); backdrop-filter: blur(10px); }
  @supports not (backdrop-filter: blur(1px)) { .you { background: var(--bg); } }
  @media (prefers-reduced-transparency: reduce) { .you { background: var(--bg); } }
  .who { font-weight: 760; font-size: 1.25rem; letter-spacing: -0.02em; margin-left: calc(-1 * var(--before)); }
  .end { display: grid; line-height: 1.2; font-variant-numeric: tabular-nums; }
  .end b { font-weight: 700; font-size: 1.0625rem; }
  .end small { font-size: var(--t-tiny); color: var(--ink-3); }

  /* a gigabyte is --u wide, in whole pixels */
  .plot, .line-box, .frame :global(.track) { container-type: inline-size; }
  .frame :global(.track > i), .plot::after, .plot input, .pc-line { --u: calc(100cqw / var(--span)); }
  @supports (width: round(down, 1px, 1px)) { .frame :global(.track > i), .plot::after, .plot input, .pc-line { --u: round(down, calc(100cqw / var(--span)), 1px); } }
  .plot { position: relative; }
  .plot::after { content: ''; position: absolute; top: 20px; bottom: -14px; left: calc(var(--u) * var(--pc) - 0.75px); width: 1.5px; background: var(--c-artlite); }
  .frame :global(.track) { display: block; position: relative; height: 18px; }
  .frame :global(.track > i) { position: absolute; inset-block: 0; -webkit-mask: var(--shape, var(--full)) 0 0 / var(--u) 100% repeat-x; mask: var(--shape, var(--full)) 0 0 / var(--u) 100% repeat-x; transition: width var(--move), left var(--move), mask-size var(--move); }
  .frame :global(.mark) { display: none; }
  .frame :global(.have) { left: 0; width: calc(var(--u) * (var(--pc) - 4)); background: var(--tile-off); }
  .frame :global(.track > .rest) { left: calc(var(--u) * (var(--pc) - 4)); width: calc(var(--u) * 4); }
  .frame :global(.rest), .k-rest { background: repeating-linear-gradient(-45deg, var(--line-strong) 0 1.5px, transparent 0 5px); }
  .mine { left: 0; width: calc(var(--u) * (var(--pc) - 4)); background: var(--ink); }

  input { position: absolute; margin: 0; top: -7px; height: 32px; appearance: none; background: none; cursor: ew-resize; left: calc(var(--u) * 12 - 13px); width: calc(var(--u) * 20 + 26px); touch-action: pan-y; }
  input::-webkit-slider-thumb { appearance: none; width: 26px; height: 32px; border-radius: 8px; border: 3px solid var(--bg); background: linear-gradient(90deg, transparent 6px, var(--bg) 6px 8px, transparent 8px 12px, var(--bg) 12px 14px, transparent 14px) var(--c-artlite); }
  input::-moz-range-thumb { width: 20px; height: 26px; border-radius: 8px; border: 3px solid var(--bg); background: linear-gradient(90deg, transparent 6px, var(--bg) 6px 8px, transparent 8px 12px, var(--bg) 12px 14px, transparent 14px) var(--c-artlite); }
  input:focus-visible { outline: none; }
  input:focus-visible::-webkit-slider-thumb { outline: 2.5px solid var(--accent); outline-offset: 1px; }
  input:focus-visible::-moz-range-thumb { outline: 2.5px solid var(--accent); outline-offset: 1px; }

  .rows { position: relative; display: grid; gap: 8px; }
  .line-box { position: absolute; inset-block: 0; left: calc(var(--before) + var(--name) + var(--gap)); right: calc(var(--end) + var(--gap)); pointer-events: none; z-index: 1; }
  .pc-line { position: absolute; inset-block: 0; width: 17px; left: calc(var(--u) * var(--pc) - 8.5px); pointer-events: auto; cursor: ew-resize; touch-action: pan-y; }
  .pc-line::before { content: ''; position: absolute; inset-block: 0; left: 7.75px; width: 1.5px; background: var(--c-artlite); }

  @media (max-width: 1080px) {
    .frame, .frame.side { --name: 15.5rem; --side: 0px; --before: 0px; }
  }
  @media (max-width: 760px) {
    .frame, .frame.side { --gap: 12px; }
    .you, .frame :global(.row) { grid-template-columns: minmax(0, 1fr) auto; }
    .you { top: 64px; padding-block: 10px 14px; }
    .plot, .frame :global(.row .track) { grid-column: 1 / -1; grid-row: 2; }
    .end { text-align: right; }
    .frame :global(.track) { height: 16px; }
    /* the line stays off the text: a mark at each row of tiles */
    .line-box { display: none; }
    .plot::after { display: none; }
    .frame :global(.track > .mark) { display: block; inset-block: -4px; left: calc(var(--u) * var(--pc) + 1px); width: 2px; border-radius: 1px; background: var(--c-artlite); -webkit-mask: none; mask: none; }
    .key { font-size: var(--t-tiny); }
  }
</style>
