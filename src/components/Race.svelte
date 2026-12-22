<script lang="ts">
  /** At rest: a chart of the time to read a prompt and write an answer. On the button: the same bars, live. */
  import { type Snippet, onDestroy } from 'svelte'
  interface Lane { name: string; read: number; tps: number; drafter: string | null }
  interface Course { model: string; tokens: number; lanes: [Lane, Lane] }
  let { courses, answer, question, start, children }: { courses: Course[]; answer: string[]; question: string; start: string; children?: Snippet } = $props()

  const models = [...new Set(courses.map((c) => c.model))]
  let model = $state(start), tokens = $state(1024)
  const course = $derived(courses.find((c) => c.model === model && c.tokens === tokens) ?? courses.find((c) => c.model === model)!)
  const total = (l: Lane) => l.read + answer.length / l.tps
  const longest = $derived(Math.max(...course.lanes.map(total)))
  const ratio = $derived(total(course.lanes[1]) / total(course.lanes[0]))
  /** Playback speed: real time while the slower lane takes under 25 s. */
  const pace = $derived(longest < 25 ? 1 : longest < 60 ? 4 : longest < 180 ? 10 : 20)

  let clock = $state(Infinity)
  let running = $state(false)
  let raced = $state(false)
  let raf = 0
  const stop = () => { cancelAnimationFrame(raf); running = false; clock = Infinity }
  function go() {
    cancelAnimationFrame(raf)
    running = raced = true
    clock = 0
    const from = performance.now(), end = longest, k = pace
    const step = (now: number) => {
      clock = ((now - from) / 1000) * k
      if (clock < end) raf = requestAnimationFrame(step)
      else { clock = Infinity; running = false }
    }
    raf = requestAnimationFrame(step)
  }
  onDestroy(() => typeof cancelAnimationFrame !== 'undefined' && cancelAnimationFrame(raf))
  $effect(() => { model; tokens; stop(); raced = false })

  const written = (l: Lane) => Math.max(0, Math.min(answer.length, Math.floor((clock - l.read) * l.tps)))
  const time = (l: Lane) => Math.min(clock, total(l))
  const fmt = (s: number) => (s < 100 ? s.toFixed(1) : s.toFixed(0))
  const lengths = $derived(courses.filter((c) => c.model === model).map((c) => c.tokens))
</script>

<div class={['race', { running }]}>
  {@render children?.()}
  <div class="controls">
    <label class="pick"><span>Model</span>
      <select bind:value={model}>{#each models as m}<option value={m}>{m}</option>{/each}</select>
    </label>
    <div class="seg" role="group" aria-label="Length of the prompt">
      {#each [1024, 32768] as n}
        <button type="button" aria-pressed={course.tokens === n} disabled={!lengths.includes(n)} onclick={() => (tokens = n)}>{n / 1024}K prompt<small>{n === 1024 ? 'about 2 pages' : 'about 50 pages'}</small></button>
      {/each}
    </div>
    <button type="button" class="btn start" onclick={() => (running ? stop() : go())}>{running ? 'Stop' : 'Start the race'}</button>
    {#if pace > 1}<span class="pace">{pace}× speed</span>{/if}
  </div>

  <div class="lanes" style="--first:{total(course.lanes[0]) / longest}">
  {#each course.lanes as l, i (l.name)}
    {const done = $derived(time(l) >= total(l))}
    <div class={['lane', { ours: i === 0, done }]}>
      <div class="who"><b>{l.name}</b><span>{l.tps < 100 ? l.tps.toFixed(1) : Math.round(l.tps)} tokens/s{l.drafter ? ' with a helper' : ''}</span></div>
      <div class="track">
        <div class="read" style="--part:{Math.min(time(l), l.read) / longest}"></div>
        <div class="write" style="--part:{Math.max(0, time(l) - l.read) / longest}"></div>
        <div class="clock">{fmt(time(l))} s{#if i === 0 && !running}<strong>{ratio.toFixed(1)}× faster</strong>{/if}</div>
      </div>
      {#if raced}<p class="text" aria-hidden={i === 1 ? 'true' : undefined}>
        {#if clock < l.read}<span class="wait">Reading {tokens.toLocaleString('en-US')} tokens…</span>
        {:else}{answer.slice(0, written(l)).join('')}{#if !done}<i class="caret"></i>{/if}<span class="ghost" aria-hidden="true">{answer.slice(written(l)).join('')}</span>{/if}
      </p>{/if}
    </div>
  {/each}
  </div>
  <ul class="key"><li><i class="k read"></i>reads the prompt</li><li><i class="k write"></i>writes the answer to “{question}”</li></ul>
</div>

<style>
  .race, .lanes { display: grid; gap: 26px; }
  .race :global(.head) { margin-bottom: 14px; }
  .controls { display: flex; flex-wrap: wrap; align-items: end; gap: 14px 18px; }
  .pick { display: grid; gap: 5px; }
  .pick span { font-size: var(--t-tiny); color: var(--ink-3); }
  select {
    appearance: none; height: 50px; padding: 0 42px 0 16px; border-radius: var(--r); background: var(--surface); border: 1.5px solid var(--line-strong); font-weight: 620; max-width: 100%;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%237b8a9d' stroke-width='2'%3E%3Cpath d='m1 1.5 5 5 5-5'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 16px center;
  }
  .seg { display: flex; border: 1.5px solid var(--line-strong); border-radius: var(--r); overflow: hidden; background: var(--surface); height: 50px; }
  .seg button { padding: 0 16px; font-weight: 560; font-size: var(--t-small); line-height: 1.15; color: var(--ink-2); }
  .seg button + button { border-left: 1.5px solid var(--line-strong); }
  .seg button small { display: block; font-size: 0.75rem; font-weight: 400; color: var(--ink-3); }
  .seg button[aria-pressed='true'] { background: var(--ink); color: var(--bg); }
  .seg button[aria-pressed='true'] small { color: inherit; opacity: 0.72; }
  .seg button:disabled { opacity: 0.4; cursor: not-allowed; }
  .start { min-width: 168px; background: color-mix(in oklab, var(--c-artlite) 88%, #000); color: #fff; }
  .start:hover { background: color-mix(in oklab, var(--c-artlite) 76%, #000); }
  .pace { font-size: var(--t-small); color: var(--ink-3); padding-bottom: 13px; }

  .lane { display: grid; grid-template-columns: 11.5rem minmax(0, 1fr); gap: 4px 24px; --c: var(--c-flm); --soft: var(--c-flm-soft); }
  .ours { --c: var(--c-artlite); --soft: var(--c-artlite-soft); }
  .who { display: grid; align-content: center; line-height: 1.3; }
  .who b { font-size: 1.25rem; font-weight: 760; letter-spacing: -0.015em; }
  .who span { font-size: var(--t-small); color: var(--ink-3); }
  .track { display: flex; align-items: center; height: 46px; min-width: 0; }
  /* the longest bar leaves room for its time, the first one for its time and the ratio */
  .track > .read, .track > .write { height: 34px; flex: none; width: calc(min(100% - 5.25rem, (100% - 14rem) / var(--first)) * var(--part)); }
  .track > .read { background: var(--soft); border-radius: 4px 0 0 4px; }
  .track > .write { background: var(--c); border-radius: 0 6px 6px 0; box-shadow: -2px 0 0 var(--bg); }
  .clock { flex: none; padding-left: 12px; font-weight: 640; font-variant-numeric: tabular-nums; white-space: nowrap; display: flex; gap: 12px; align-items: baseline; }
  .clock strong { font-weight: 800; font-size: 1.35rem; letter-spacing: -0.02em; }
  .text { grid-column: 2; font-size: var(--t-small); line-height: 1.55; color: var(--ink-2); min-height: 4.65em; }
  .ghost { visibility: hidden; }
  .wait { color: var(--ink-3); }
  .caret { display: inline-block; width: 0.5em; height: 1em; vertical-align: -0.12em; background: var(--c); border-radius: 2px; margin-left: 2px; }
  .key { display: flex; flex-wrap: wrap; gap: 6px 22px; font-size: var(--t-small); color: var(--ink-3); }
  .key li { display: flex; gap: 8px; }
  .k { flex: none; width: 14px; height: 14px; border-radius: 4px; margin-top: 0.3em; }
  .k.read { background: linear-gradient(135deg, var(--c-artlite-soft) 50%, var(--c-flm-soft) 50%); }
  .k.write { background: linear-gradient(135deg, var(--c-artlite) 50%, var(--c-flm) 50%); }
  @media (max-width: 720px) {
    .lane { grid-template-columns: minmax(0, 1fr); }
    .who { display: flex; gap: 10px; align-items: baseline; }
    .text { grid-column: 1; min-height: 6.2em; }
    .start { flex: 1; }
    .track > .read, .track > .write { width: calc(min(100% - 4.75rem, (100% - 12.5rem) / var(--first)) * var(--part)); }
    .clock { gap: 8px; padding-left: 9px; }
    .clock strong { font-size: 1.2rem; }
  }
</style>
