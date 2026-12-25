<script lang="ts">
  /** The NPU against the graphics chip of the same processor, job by job: who is ahead and by how much, in time or in energy. */
  interface Job { work: string; model: string; speed?: number[]; time?: number[]; energy: number[] }
  let { jobs }: { jobs: Job[] } = $props()
  let view = $state<'time' | 'energy'>('time')
  const NAMES: Record<string, string> = {
    'Text generation': 'Write an answer', 'Speech to text, 30 s': 'Write down 30 seconds of speech', 'Prompt of 1k tokens': 'Read 2 pages', 'Prompt of 8k tokens': 'Read 13 pages', 'Prompt of 32k tokens': 'Read 50 pages',
    'Prompt of 33k tokens': 'Read 50 pages', 'Decision, 32 tokens': 'Decide about one sentence', 'Decision, 952 tokens': 'Decide about a page and a half', '8 decisions at once': 'Decide eight things at once',
    'Embedding, 433 tokens': 'Index a passage', 'Rerank, 20 pairs': 'Sort 20 search results', 'Question about a picture': 'Judge a picture', '8 questions about it': 'Eight questions about a picture',
  }
  /** Jobs whose energy is that of one part of them. */
  const EACH: Record<string, string> = { 'Text generation': ' a token', 'Prompt of 8k tokens': ' a token', '8 decisions at once': ' each', 'Rerank, 20 pairs': ' each', '8 questions about it': ' each' }
  const time = (s: number) => (s < 1 ? `${Math.round(s * 1000)} ms` : `${(s + 1e-9).toFixed(1)} s`), joule = (j: number) => (j < 0.1 ? `${Math.round(j * 1000)} mJ` : j < 10 ? `${+j.toFixed(1)} J` : `${Math.round(j).toLocaleString('en-US')} J`)
  /** Jobs whose speed counts tokens. */
  const TOKENS = ['Text generation', 'Prompt of 8k tokens']
  const rows = $derived(jobs.map((j) => {
    const [npu, gpu] = (view === 'energy' ? j.energy : (j.time ?? j.speed))!, more = view === 'time' && !!j.speed
    const r = more ? npu! / gpu! : gpu! / npu!
    const say = (v: number) => (view === 'energy' ? joule(v) + (EACH[j.work] ?? '') : j.time ? time(v) : `${v.toLocaleString('en-US')} ${TOKENS.includes(j.work) ? 'tokens/s' : 'a second'}`)
    return { ...j, npu: r >= 1, r: Math.max(r, 1 / r), a: say(npu!), b: say(gpu!) }
  }).sort((x, y) => (y.npu ? y.r : 1 / y.r) - (x.npu ? x.r : 1 / x.r)))
  const top = $derived(Math.max(...rows.map((r) => r.r - 1)))
  /** Percent of the width for the side of the graphics chip: enough for its longest bar, as both sides have one scale. */
  const left = $derived(rows.every((r) => r.npu) ? 0 : 24)
  const word = $derived(view === 'time' ? 'faster' : 'less energy')
</script>

<div class="duel">
  <div class="controls">
    <div class="seg" role="group" aria-label="What to compare"><button type="button" aria-pressed={view === 'time'} onclick={() => (view = 'time')}>Speed</button><button type="button" aria-pressed={view === 'energy'} onclick={() => (view = 'energy')}>Energy</button></div>
    <p class="legend"><span><i style="background:var(--c-artlite)"></i>NPU ahead</span><span><i style="background:var(--c-llama)"></i>graphics chip ahead</span></p>
  </div>
  <ul>
    {#each rows as r (r.work + r.model)}
      <li>
        <span class="what"><b>{NAMES[r.work] ?? r.work}</b><small>{r.model}</small></span>
        <span class="plot" style="--zero:{left}%;--at:calc((100% - {left}% - 7.4rem) * {((r.r - 1) / top).toFixed(4)})"><i class={{ gpu: !r.npu }}></i><em class={{ gpu: !r.npu }}><b>{r.r < 9.95 ? r.r.toFixed(1) : Math.round(r.r)}×</b> {word}</em></span>
        <span class="values"><span>NPU <b>{r.a}</b></span><span>GPU <b>{r.b}</b></span></span>
      </li>
    {/each}
  </ul>
</div>

<style>
  .duel { display: grid; gap: 22px; }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 22px; }
  .seg { display: flex; border: 1.5px solid var(--line-strong); border-radius: var(--r); overflow: hidden; background: var(--surface); min-height: 46px; }
  .seg button { padding: 0 18px; font-weight: 560; font-size: var(--t-small); color: var(--ink-2); }
  .seg button + button { border-left: 1.5px solid var(--line-strong); }
  .seg button[aria-pressed='true'] { background: var(--ink); color: var(--bg); }
  .legend { display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: var(--t-small); color: var(--ink-2); }
  .legend span { display: inline-flex; gap: 8px; align-items: center; }
  .legend i { width: 13px; height: 13px; border-radius: 3px; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: grid; grid-template-columns: 17rem minmax(0, 1fr) 14rem; gap: 4px 24px; align-items: center; min-height: 50px; border-top: 1px solid var(--line); }
  li:last-child { border-bottom: 1px solid var(--line); }
  .what { line-height: 1.25; padding-block: 7px; }
  .what b { display: block; font-weight: 680; }
  small { font-size: var(--t-tiny); color: var(--ink-3); }
  .plot { position: relative; align-self: stretch; }
  .plot::before { content: ''; position: absolute; inset-block: 0; left: var(--zero); width: 1.5px; background: var(--line-strong); }
  .plot i { position: absolute; top: calc(50% - 11px); height: 22px; width: max(3px, var(--at)); left: calc(var(--zero) + 1.5px); background: var(--c-artlite); border-radius: 0 5px 5px 0; transition: width 0.35s cubic-bezier(0.2, 0.7, 0.2, 1), left 0.35s; }
  .plot i.gpu { left: auto; right: calc(100% - var(--zero)); background: var(--c-llama); border-radius: 5px 0 0 5px; }
  .plot em { position: absolute; top: 50%; translate: 0 -50%; left: calc(var(--zero) + var(--at) + 11px); font-style: normal; font-size: var(--t-small); white-space: nowrap; }
  .plot em.gpu { left: calc(var(--zero) + 11px); }
  .plot em b { font-weight: 760; }
  .values { display: grid; grid-template-columns: 1fr 1fr; gap: 2px 12px; font-size: var(--t-small); color: var(--ink-3); font-variant-numeric: tabular-nums; line-height: 1.25; }
  .values b { display: block; color: var(--ink); font-weight: 600; white-space: nowrap; }
  @media (max-width: 860px) {
    li { grid-template-columns: minmax(0, 1fr) auto; padding-block: 8px; }
    .plot { grid-column: 1 / -1; grid-row: 2; min-height: 34px; }
    .values { grid-template-columns: auto auto; }
  }
</style>
