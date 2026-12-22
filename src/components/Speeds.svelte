<script lang="ts">
  /**
   * How fast one model is: writing, reading, the wait for the first word, pictures. Bars on one baseline with their values;
   * the wait as lines over the prompt's length, with the values at the pointer and in a table.
   */
  import { type Run, type SpeedSet, bestRatio, decodeRatio, fastest, pagesOf, prefillRatio, rate, seconds, times, tokensLabel } from '../lib/speeds'
  type View = 'write' | 'read' | 'wait' | 'look'
  let { set, open = 'write', length = 1024 }: { set: SpeedSet; open?: View; length?: number } = $props()

  let view = $state<View>('write'), n = $state(1024), eye = $state('')
  $effect.pre(() => { view = open })
  $effect.pre(() => { n = length })
  $effect.pre(() => { eye = set.pictures?.encoders[0]?.id ?? ''; if (view === 'look' && !set.pictures) view = 'write' })
  const VIEWS = $derived<[View, string][]>([['write', 'Writing'], ['read', 'Reading'], ['wait', 'First word'], ...(set.pictures ? [['look', 'Pictures'] as [View, string]] : [])])
  const COLOUR: Record<string, string> = { Artlite: 'var(--c-artlite)', FastFlowLM: 'var(--c-flm)', OpenFlowLM: 'var(--c-oflm)', 'llama.cpp': 'var(--c-llama)' }

  interface Bar { who: string; what: string; v: number; ours: boolean }
  const bars = $derived.by((): Bar[] => {
    const of = (r: Run): Bar[] => {
      const ours = r.runtime === 'Artlite', file = ours ? (set.ours.length > 1 ? r.quant : '') : r.model === r.group ? '' : r.model
      const one = (v: number | undefined, what: string): Bar[] => (v === undefined ? [] : [{ who: r.runtime, what: file && what ? `${file}, ${what}` : file || what, v, ours }])
      if (view === 'read') return one(r.prefill[n], '')
      return [...[...r.drafters].sort((a, b) => (b.decode[n] ?? 0) - (a.decode[n] ?? 0)).flatMap((d) => one(d.decode[n], `with ${d.name}`)), ...one(r.decode[n], r.drafters.length && ours ? 'no helper' : '')]
    }
    const quick = (r: Run) => (view === 'read' ? r.prefill[n] : fastest(r, n)?.tps) ?? 0
    return [...[...set.ours].sort((a, b) => quick(b) - quick(a)).flatMap((r) => of(r)), ...set.rivals.flatMap((p) => of(p.theirs))]
  })
  const top = $derived(Math.max(...bars.map((b) => b.v)))
  const faster = $derived(set.rivals.flatMap((p) => {
    const r = view === 'write' ? decodeRatio(p, n) : view === 'read' ? prefillRatio(p, n) : view === 'wait' ? wait(p.theirs, far) / wait(p.ours, far) : null
    return r && r > 1.02 ? [{ who: p.theirs.runtime, r, best: view === 'write' ? bestRatio(p, n) : null }] : []
  }))
  const best = $derived(Math.max(...bars.filter((b) => b.ours).map((b) => b.v)))

  // the wait for the first word
  const main = $derived(set.ours[0]!), lines = $derived([main, ...set.rivals.map((p) => p.theirs)])
  const wait = (r: Run, at: number) => r.ttft[at] ?? NaN
  const stops = $derived(Object.keys(main.ttft).map(Number).sort((a, b) => a - b))
  /** The longest prompt every engine was measured with. */
  const far = $derived(Math.max(...stops.filter((t) => lines.every((r) => r.ttft[t] !== undefined))))
  let width = $state(720), at = $state<number | null>(null)
  const H = 330, L = 52, B = 38, T = 14, R = $derived(width > 620 ? 128 : 16)
  const last = $derived(stops.at(-1)!)
  const points = (r: Run) => Object.entries(r.ttft).map(([t, s]) => [+t, s] as const).filter(([t]) => t <= last).sort((a, b) => a[0] - b[0])
  const highest = $derived(Math.max(...lines.flatMap((r) => points(r).map((p) => p[1]))))
  const step = $derived([1, 2, 5, 10, 20, 30, 60, 120, 300].find((s) => highest / s <= 5) ?? 600)
  const roof = $derived(Math.ceil(highest / step) * step)
  const x = (t: number) => L + ((width - L - R) * t) / last
  const y = (s: number) => T + (H - T - B) * (1 - s / roof)
  const ends = $derived.by(() => {
    const e = lines.map((r) => { const p = points(r).at(-1)!; return { r, x: x(p[0]), y: y(p[1]) } }).sort((a, b) => a.y - b.y)
    for (let i = 1; i < e.length; i++) if (e[i]!.y - e[i - 1]!.y < 17 && Math.abs(e[i]!.x - e[i - 1]!.x) < 90) e[i]!.y = e[i - 1]!.y + 17
    return e
  })
  const clock = (s: number) => (step < 60 ? `${s} s` : s ? `${s / 60} min` : '0')
  function point(e: PointerEvent) {
    const b = (e.currentTarget as SVGElement).getBoundingClientRect(), t = ((e.clientX - b.left - L) / (width - L - R)) * last
    at = stops.reduce((a, s) => (Math.abs(s - t) < Math.abs(a - t) ? s : a))
  }
  function key(e: KeyboardEvent) {
    const i = stops.indexOf(at ?? stops[0]!), to = e.key === 'ArrowRight' ? i + (at === null ? 0 : 1) : e.key === 'ArrowLeft' ? i - 1 : null
    if (to === null) return
    e.preventDefault()
    at = stops[Math.max(0, Math.min(stops.length - 1, to))]!
  }

  // pictures
  const looks = $derived((set.pictures?.images ?? []).map((im) => ({ ...im, bars: set.pictures!.runs.flatMap((r) => { const v = r.images[eye]?.[im.id]; return v === undefined ? [] : [{ who: r.runtime === 'llama.cpp' ? 'llama.cpp, graphics chip' : r.runtime, run: r.runtime, v }] }) })))
  const slowest = $derived(Math.max(...looks.flatMap((l) => l.bars.map((b) => b.v))))
</script>

<div class="speeds">
  <div class="controls">
    <div class="seg" role="group" aria-label="What to look at">
      {#each VIEWS as [id, name]}<button type="button" aria-pressed={view === id} onclick={() => (view = id)}>{name}</button>{/each}
    </div>
    {#if view === 'write' || view === 'read'}
      <div class="seg" role="group" aria-label="Length of the prompt">
        {#each [1024, 32768] as t}<button type="button" aria-pressed={n === t} onclick={() => (n = t)}>{pagesOf(t)} pages<small>{tokensLabel(t)} tokens</small></button>{/each}
      </div>
    {:else if view === 'look' && set.pictures!.encoders.length > 1}
      <div class="seg" role="group" aria-label="How closely it looks">
        {#each set.pictures!.encoders as e}<button type="button" aria-pressed={eye === e.id} onclick={() => (eye = e.id)}>{e.name}<small>{e.id} file</small></button>{/each}
      </div>
    {/if}
  </div>

  {#if faster.length && view !== 'look'}
    <p class="faster" aria-live="polite">Artlite <b>{times(faster[0]!.r)} faster</b> than {faster[0]!.who}{#if faster[1]}, <b>{times(faster[1].r)}</b> than {faster[1].who}{:else if faster[0]!.best}, <b>{times(faster[0]!.best.r)}</b> {faster[0]!.best.both ? 'when both use a helper' : 'with its helper'}{/if}{#if view === 'wait'}{' '}after {pagesOf(far)} pages{/if}</p>
  {/if}

  {#if view === 'write' || view === 'read'}
    <ul class="bars">
      {#each bars as b (b.who + b.what + b.ours)}
        <li><span class="who"><b>{b.who}</b>{b.what}</span><span class="bar"><i style="width:{(100 * b.v) / top}%;--c:{COLOUR[b.ours ? 'Artlite' : b.who]}"></i><em>{rate(b.v)}</em></span></li>
      {/each}
    </ul>
    <p class="unit">{#if view === 'write'}Tokens a second, after a prompt of about {pagesOf(n)} pages. {rate(best)} tokens are about {Math.round(best * 0.75)} words. People read about 4 words a second.{:else}Tokens a second. Artlite reads {best / 650 < 9.5 ? (best / 650).toFixed(1) : Math.round(best / 650)} pages a second.{/if}</p>
  {:else if view === 'wait'}
    <div class="plot" bind:clientWidth={width}>
      <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
      <svg {width} height={H} viewBox="0 0 {width} {H}" role="img" tabindex="0" aria-label="Seconds until the first word, by the length of the prompt. The table below has the values." onpointermove={point} onpointerdown={point} onpointerleave={() => (at = null)} onkeydown={key} onblur={() => (at = null)}>
        {#each Array.from({ length: Math.round(roof / step) + 1 }, (_, i) => i * step) as s}
          <line x1={L} x2={width - R} y1={y(s)} y2={y(s)} class={['grid', { base: s === 0 }]} /><text x={L - 10} y={y(s) + 4.5} text-anchor="end">{clock(s)}</text>
        {/each}
        {#each stops.filter((t) => t > 4000) as t}<text x={x(t)} y={H - 12} text-anchor={t === last && R < 40 ? 'end' : 'middle'}>{pagesOf(t)}{t === last ? ' pages' : ''}</text>{/each}
        {#if at !== null}<line x1={x(at)} x2={x(at)} y1={T} y2={H - B} class="hair" />{/if}
        {#each [...lines].reverse() as r (r.runtime)}
          <polyline points={points(r).map((p) => `${x(p[0])},${y(p[1])}`).join(' ')} style="stroke:{COLOUR[r.runtime]}" />
          {#each points(r) as p}<circle cx={x(p[0])} cy={y(p[1])} r={at === p[0] ? 6 : 4} style="fill:{COLOUR[r.runtime]}" />{/each}
        {/each}
        {#if R > 40}{#each ends as e}<text x={e.x + 12} y={e.y + 5} class="end">{e.r.runtime}</text>{/each}{/if}
      </svg>
      {#if at !== null}
        <div class="tip" style={x(at) > width * 0.6 ? `right:${width - x(at) + 14}px` : `left:${x(at) + 14}px`}>
          <b>{pagesOf(at)} pages</b>
          {#each lines as r}{#if r.ttft[at] !== undefined}<span><i style="background:{COLOUR[r.runtime]}"></i>{r.runtime}<em>{seconds(r.ttft[at]!)}</em></span>{/if}{/each}
        </div>
      {/if}
    </div>
    {#if R < 40 && lines.length > 1}<p class="legend">{#each lines as r}<span><i style="background:{COLOUR[r.runtime]}"></i>{r.runtime}</span>{/each}</p>{/if}
    <p class="unit">From sending the prompt to the first word of the answer{set.ours.length > 1 ? `, with the ${main.quant} file` : ''}.</p>
    <details><summary>The same as a table</summary>
      <table><thead><tr><th>Prompt</th>{#each lines as r}<th>{r.runtime}</th>{/each}</tr></thead>
        <tbody>{#each stops as t}<tr><th>{pagesOf(t)} pages, {tokensLabel(t)} tokens</th>{#each lines as r}<td>{r.ttft[t] === undefined ? '' : seconds(r.ttft[t])}</td>{/each}</tr>{/each}</tbody></table>
    </details>
  {:else}
    <div class="looks">
      {#each looks as l (l.id)}
        <section><h4>{l.name}</h4>
          <ul class="bars">{#each l.bars as b}<li><span class="who"><b>{b.who}</b></span><span class="bar"><i style="width:{(100 * b.v) / slowest}%;--c:{COLOUR[b.run]}"></i><em>{seconds(b.v)}</em></span></li>{/each}</ul>
        </section>
      {/each}
    </div>
    <p class="unit">From sending a picture to the first word about it. Shorter is better.</p>
  {/if}
</div>

<style>
  .speeds { display: grid; gap: 22px; min-width: 0; }
  .controls { display: flex; flex-wrap: wrap; gap: 12px 18px; }
  .seg { display: flex; border: 1.5px solid var(--line-strong); border-radius: var(--r); overflow: hidden; background: var(--surface); min-height: 48px; }
  .seg button { padding: 0 16px; font-weight: 560; font-size: var(--t-small); line-height: 1.15; color: var(--ink-2); }
  .seg button + button { border-left: 1.5px solid var(--line-strong); }
  .seg button:hover { color: var(--ink); }
  .seg button small { display: block; font-size: 0.75rem; font-weight: 400; color: var(--ink-3); }
  .seg button[aria-pressed='true'] { background: var(--ink); color: var(--bg); }
  .seg button[aria-pressed='true'] small { color: inherit; opacity: 0.72; }
  .faster { font-size: clamp(1.35rem, 1.15rem + 0.8vw, 1.75rem); line-height: 1.2; letter-spacing: -0.02em; font-weight: 300; }
  .faster b { font-weight: 800; }

  .bars { display: grid; gap: 7px; list-style: none; margin: 0; padding: 0; }
  .bars li { display: grid; grid-template-columns: 12.5rem minmax(0, 1fr); align-items: center; gap: 2px 16px; min-height: 30px; }
  .who { font-size: var(--t-small); color: var(--ink-3); line-height: 1.25; }
  .who b { font-weight: 680; color: var(--ink); margin-right: 0.45em; }
  .bar { display: flex; align-items: center; gap: 10px; min-width: 0; padding-right: 4.2rem; }
  .bar i { height: 24px; min-width: 3px; border-radius: 0 5px 5px 0; background: var(--c); transition: width 0.35s cubic-bezier(0.2, 0.7, 0.2, 1); flex: none; }
  .bar em { font-style: normal; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .unit, .legend { font-size: var(--t-small); color: var(--ink-3); line-height: 1.5; max-width: 48em; }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 18px; color: var(--ink-2); }
  .legend span { display: inline-flex; gap: 8px; align-items: center; }
  .legend i, .tip i { width: 12px; height: 12px; border-radius: 3px; flex: none; }

  .plot { position: relative; min-width: 0; }
  svg { width: 100%; touch-action: pan-y; border-radius: var(--r-s); }
  .grid { stroke: var(--line); stroke-width: 1; }
  .grid.base { stroke: var(--line-strong); }
  .hair { stroke: var(--ink-3); stroke-width: 1; stroke-dasharray: 3 4; }
  text { font: 400 0.8125rem var(--font); fill: var(--ink-3); font-variant-numeric: tabular-nums; }
  .end { font-size: 0.9375rem; font-weight: 680; fill: var(--ink); }
  polyline { fill: none; stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; }
  circle { stroke: var(--bg); stroke-width: 2; }
  .tip { position: absolute; top: 8px; pointer-events: none; display: grid; gap: 4px; padding: 12px 15px; border-radius: var(--r); background: var(--ink); color: var(--bg); font-size: var(--t-small); line-height: 1.35; min-width: 11.5rem; }
  .tip span { display: flex; align-items: center; gap: 9px; }
  .tip em { margin-left: auto; padding-left: 16px; font-style: normal; font-weight: 700; font-variant-numeric: tabular-nums; }
  details { font-size: var(--t-small); }
  summary { cursor: pointer; color: var(--ink-2); width: fit-content; }
  table { border-collapse: collapse; margin-top: 12px; font-variant-numeric: tabular-nums; }
  th, td { text-align: left; font-weight: 400; padding: 7px 22px 7px 0; border-bottom: 1px solid var(--line); }
  thead th { font-weight: 640; color: var(--ink-3); }
  .looks { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(26rem, 100%), 1fr)); gap: 26px clamp(28px, 4vw, 64px); }
  h4 { margin-bottom: 9px; font-variation-settings: 'FLAR' 0; }
  .looks .bars li { grid-template-columns: 6.6rem minmax(0, 1fr); }
  @media (max-width: 620px) {
    .bars li { grid-template-columns: minmax(0, 1fr); }
    .seg button { padding: 0 12px; }
  }
</style>
