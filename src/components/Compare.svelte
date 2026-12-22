<script lang="ts">
  /** All measured models on one chart, fastest first: a bar per engine, lighter where a helper adds speed. A row opens the model's own chart. */
  import { flip } from 'svelte/animate'
  import { slide } from 'svelte/transition'
  import { type Run, type SpeedSet, bestRatio, decodeRatio, fastest, pagesOf, rate, seconds, times, tokensLabel } from '../lib/speeds'
  import Speeds from './Speeds.svelte'
  type View = 'write' | 'read' | 'wait'
  export interface Entry { slug: string; name: string; set: SpeedSet }
  let { entries }: { entries: Entry[] } = $props()

  let view = $state<View>('write'), n = $state(1024), open = $state<string | null>(null), still = $state(false)
  $effect(() => { still = matchMedia('(prefers-reduced-motion: reduce)').matches })
  const COLOUR: Record<string, string> = { Artlite: 'var(--c-artlite)', FastFlowLM: 'var(--c-flm)', OpenFlowLM: 'var(--c-oflm)' }
  const VIEWS: [View, string][] = [['write', 'Writing'], ['read', 'Reading'], ['wait', 'First word']]

  interface Bar { who: string; v: number; base: number; more: string; helped: string }
  const value = (r: Run): Pick<Bar, 'v' | 'base'> | null => {
    if (view === 'write') { const f = fastest(r, n); return f && { v: f.tps, base: r.decode[n] ?? f.tps } }
    const v = view === 'read' ? r.prefill[n] : r.ttft[n]
    return v === undefined ? null : { v, base: v }
  }
  const rows = $derived(entries.flatMap((e) => {
    const main = e.set.ours[0]!, a = value(main)
    if (!a) return []
    const rivals = e.set.rivals.flatMap((p): Bar[] => {
      const b = value(p.theirs)
      if (!b) return []
      const r = (view === 'write' ? decodeRatio(p, n) : view === 'wait' ? b.v / a.v : a.v / b.v)!, best = view === 'write' ? bestRatio(p, n) : null
      return [{ who: p.theirs.runtime, ...b, more: r > 1.02 ? `Artlite ${times(r)} faster` : '', helped: best ? `${times(best.r)} with ${best.both ? 'both helpers' : 'its helper'}` : '' }]
    })
    return [{ ...e, bars: [{ who: 'Artlite', ...a, more: '', helped: '' }, ...rivals] as Bar[] }]
  }).sort((x, y) => (view === 'wait' ? x.bars[0]!.v - y.bars[0]!.v : y.bars[0]!.v - x.bars[0]!.v)))
  const top = $derived(Math.max(...rows.flatMap((r) => r.bars.map((b) => b.v))))
  const engines = $derived([...new Set(rows.flatMap((r) => r.bars.map((b) => b.who)))])
  const show = (v: number) => (view === 'wait' ? seconds(v) : rate(v))
</script>

<div class="compare">
  <div class="controls">
    <div class="seg" role="group" aria-label="What to compare">
      {#each VIEWS as [id, name]}<button type="button" aria-pressed={view === id} onclick={() => (view = id)}>{name}</button>{/each}
    </div>
    <div class="seg" role="group" aria-label="Length of the prompt">
      {#each [1024, 32768] as t}<button type="button" aria-pressed={n === t} onclick={() => (n = t)}>{pagesOf(t)} pages<small>{tokensLabel(t)} tokens</small></button>{/each}
    </div>
    <p class="legend">{#each engines as e}<span><i style="background:{COLOUR[e]}"></i>{e}</span>{/each}{#if view === 'write'}<span><i class="soft"></i>with a helper</span>{/if}</p>
  </div>
  <p class="unit">{view === 'write' ? `Tokens written a second, after a prompt of about ${pagesOf(n)} pages. A token is about three quarters of a word.` : view === 'read' ? `Tokens read a second, in a prompt of about ${pagesOf(n)} pages. A page has about 650.` : `From sending a prompt of about ${pagesOf(n)} pages to the first word of the answer. Shorter is better.`}</p>
  <ul class="rows">
    {#each rows as r (r.slug)}
      <li animate:flip={{ duration: still ? 0 : 450 }} class={{ open: open === r.slug }}>
        <button type="button" class="row" aria-expanded={open === r.slug} onclick={() => (open = open === r.slug ? null : r.slug)}>
          <span class="name">{r.name}</span>
          <span class="bars">
            {#each r.bars as b (b.who)}
              <span class="bar" style="--c:{COLOUR[b.who]}"><span class="vh">{b.who}: </span><i style="width:{(100 * b.base) / top}%" class={{ whole: b.base === b.v }}></i>{#if b.v > b.base}<i class="add" style="width:{(100 * (b.v - b.base)) / top}%"></i>{/if}<b>{show(b.v)}</b>{#if b.more || b.helped}<em>{b.more}{#if b.helped}{b.more ? ', ' : 'Artlite '}<span>{b.helped}</span>{/if}</em>{/if}</span>
            {/each}
          </span>
        </button>
        {#if open === r.slug}
          <div class="detail" transition:slide={{ duration: still ? 0 : 260 }}>
            <Speeds set={r.set} open={view} length={n} />
            <p><a class="more" href="/models/{r.slug}/">Set up {r.name}</a></p>
          </div>
        {/if}
      </li>
    {/each}
  </ul>
</div>

<style>
  .compare { display: grid; gap: 20px; min-width: 0; }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; }
  .seg { display: flex; border: 1.5px solid var(--line-strong); border-radius: var(--r); overflow: hidden; background: var(--surface); min-height: 48px; }
  .seg button { padding: 0 16px; font-weight: 560; font-size: var(--t-small); line-height: 1.15; color: var(--ink-2); }
  .seg button + button { border-left: 1.5px solid var(--line-strong); }
  .seg button:hover { color: var(--ink); }
  .seg button small { display: block; font-size: 0.75rem; font-weight: 400; color: var(--ink-3); }
  .seg button[aria-pressed='true'] { background: var(--ink); color: var(--bg); }
  .seg button[aria-pressed='true'] small { color: inherit; opacity: 0.72; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 18px; margin-left: auto; font-size: var(--t-small); color: var(--ink-2); }
  .legend span { display: inline-flex; gap: 8px; align-items: center; }
  .legend i { width: 13px; height: 13px; border-radius: 3px; background: var(--ink-3); }
  .legend .soft { opacity: 0.5; }
  .unit { font-size: var(--t-small); color: var(--ink-3); }
  .rows { list-style: none; margin: 0; padding: 0; }
  li { border-top: 1px solid var(--line); background: var(--bg); }
  li:last-child { border-bottom: 1px solid var(--line); }
  .row { display: grid; grid-template-columns: 13.5rem minmax(0, 1fr) 24px; gap: 6px 20px; align-items: center; width: 100%; text-align: left; padding: 11px 0; }
  .row::after { content: ''; width: 9px; height: 9px; margin: 0 auto; border: solid var(--ink-3); border-width: 0 2px 2px 0; rotate: 45deg; translate: 0 -2px; transition: rotate 0.2s, translate 0.2s; }
  .open .row::after { rotate: -135deg; translate: 0 3px; }
  .row:hover .name { color: var(--accent); }
  .name { font-weight: 700; font-size: 1.0625rem; letter-spacing: -0.012em; line-height: 1.25; }
  .bars { display: grid; gap: 4px; min-width: 0; }
  .bar { display: flex; align-items: center; font-size: var(--t-small); line-height: 1.15; min-width: 0; padding-right: 12.4rem; }
  .bar i { flex: none; height: 17px; min-width: 2px; background: var(--c); transition: width 0.45s cubic-bezier(0.2, 0.7, 0.2, 1); }
  .bar i.whole, .bar .add { border-radius: 0 4px 4px 0; }
  .bar .add { background: color-mix(in oklab, var(--c) 52%, var(--bg)); margin-left: 2px; }
  .bar b { margin-left: 9px; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .bar em { margin-left: 10px; font-style: normal; font-weight: 700; white-space: nowrap; color: var(--ink-2); }
  .bar em span { white-space: nowrap; }
  .detail { padding: 10px 0 34px; display: grid; gap: 24px; }
  @media (max-width: 760px) {
    .row { grid-template-columns: minmax(0, 1fr) 24px; }
    .bars { grid-column: 1 / -1; grid-row: 2; }
    .bar { padding-right: 9.9rem; }
    .bar em { margin-right: -9.9rem; min-width: 0; white-space: normal; }
    .legend { margin-left: 0; }
  }
</style>
