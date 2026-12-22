<script lang="ts">
  /** The machine checker: a button reads the graphics chip's name in the browser, a field looks a PC or a processor up. */
  import { type Hit, type Verdict, look, readRenderer, rendererName, series } from '../lib/check'
  import { shimmer } from '../lib/tiles'

  type State = 'rest' | 'looking' | Verdict | 'hidden' | 'other'
  let { issue }: { issue: string } = $props()
  let now = $state<State>('rest')
  let title = $state(''), text = $state('')
  let query = $state('')
  let picked = $state('')
  let field: HTMLInputElement
  const hits = $derived(query.trim().length > 1 && query !== picked ? look(query) : [])
  // typing another name puts the last answer away
  $effect(() => { if (query !== picked) now = 'rest' })

  const HUE: Record<State, number | null> = { rest: null, looking: 255, yes: 160, same: 200, old: 60, none: null, hidden: null, other: null }
  const tiles = Array.from({ length: 48 }, (_, i) => ({ x: i % 8, y: Math.floor(i / 8) }))
  const lit = $derived(now === 'yes' || now === 'same')
  const fill = (x: number, y: number) => {
    const hue = HUE[now]
    if (now === 'rest') return `oklch(var(--rest-l) var(--rest-c) ${(230 + 70 * shimmer(x, y)).toFixed(0)})`
    if (hue === null || (now === 'old' && !(y >= 1 && y < 4 && x < 4))) return 'var(--tile-off)'
    const s = shimmer(x, y)
    return `oklch(calc(var(--tile-l) + ${(0.05 * s).toFixed(3)}) var(--tile-c) ${(hue + 30 * s).toFixed(0)})`
  }

  const LLAMA = 'The same model files run on your processor and graphics chip with llama.cpp.'
  /** `who` is a processor or a PC by name; without it the answer rests on the graphics chip alone. */
  function say(v: Exclude<State, 'rest' | 'looking'>, who = '', detail = '') {
    now = v
    if (v === 'yes') {
      title = 'Yes, it has one'
      text = who ? `${who} has an XDNA 2 NPU, and Artlite runs on it.` : ''
    } else if (v === 'same') {
      title = 'Yes, the same NPU'
      text = `${who || 'It'} has the NPU Artlite is made for, but nobody has told us how it runs there yet. You could be the first.`
    } else if (v === 'old') {
      title = 'Not this one'
      text = `${who ? `${who} has the older XDNA 1 NPU.` : 'They have the older XDNA 1 NPU, or none.'} Artlite is written for XDNA 2. ${LLAMA}`
    } else if (v === 'none') {
      title = 'No NPU in this one'
      text = `${who ? `${who} has no NPU.` : 'They have no NPU.'} ${LLAMA}`
    } else if (v === 'other') {
      title = 'The browser sees another chip'
      text = `This page runs on ${who}. If your PC has a Ryzen AI processor too, look it up by name.`
    } else {
      title = 'The browser keeps it secret'
      text = 'It does not say which graphics chip you have. Look your processor up by name instead.'
    }
    if (detail) text = `${detail} ${text}`.trim()
  }

  function check() {
    now = 'looking'
    query = picked = ''
    const r = readRenderer(rendererName())
    setTimeout(() => {
      if (!('families' in r)) { say(r.verdict, r.what); field.focus({ preventScroll: true }); return }
      const comes = `Your ${r.what} comes with ${series(r.families)} processors.`
      if (r.verdict === 'yes' || r.verdict === 'same') {
        say(r.verdict, '', comes)
        text = `${comes} They have the NPU Artlite is made for.${r.except.length ? ` Only the ${r.except.join(' and ')} comes without one.` : ''}`
      } else say(r.verdict, '', comes)
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1100)
  }
  function pick(h: Hit) {
    query = picked = h.label
    const the = h.pc ? `The ${h.label.replace(/ \(.*\)$/, '')} (${h.detail})` : `The ${h.label}`
    say(h.verdict, the)
    if (h.note) text += ` ${h.note}`
  }
  const MARK: Record<Verdict, string> = { yes: 'Yes', same: 'Same NPU', old: 'No', none: 'No' }
</script>

<div class="check">
  <div class="ask">
    <button type="button" class="btn" onclick={check} disabled={now === 'looking'}>{now === 'looking' ? 'Looking…' : 'Check this PC'}</button>
    <p class="small">It reads the name of your graphics chip here in the browser. Nothing is sent.</p>
    <div class="find">
      <label for="pc">Or look one up</label>
      <input id="pc" type="search" bind:this={field} bind:value={query} placeholder="HX 370, Max+ 395, Framework…" autocomplete="off" spellcheck="false" aria-controls="pc-hits" onkeydown={(e) => e.key === 'Enter' && hits[0] && pick(hits[0])} />
      <ul id="pc-hits" class="hits" aria-label="Matches">
        {#each hits as h (h.label)}
          <li><button type="button" onclick={() => pick(h)}><b>{h.label}</b><span>{h.detail}</span><i class={h.verdict}>{MARK[h.verdict]}</i></button></li>
        {:else}
          {#if query.trim().length > 1 && query !== picked}<li class="nothing">Nothing by that name. Only processors called Ryzen AI have this NPU. If yours is one, try its number, like 370 or 395.</li>{/if}
        {/each}
      </ul>
    </div>
  </div>

  <div class={['card', { lit }]} data-state={now}>
    <svg viewBox="0 0 8 6" aria-hidden="true">
      {#each tiles as { x, y }}
        <rect style="fill:{fill(x, y)};--d:{(x * 60 + y * 34).toFixed(0)}ms" x={x + 0.09} width="0.82" rx="0.1" y={y + (y < 4 ? 0.09 : y === 4 ? 0.17 : 0.49)} height={y < 4 ? 0.82 : y === 4 ? 0.6 : 0.3} />
      {/each}
    </svg>
    <div class="say" aria-live="polite">
      {#if now === 'rest' || now === 'looking'}
        <h3>{now === 'rest' ? 'It looks like this' : 'Looking…'}</h3>
        <p>An XDNA 2 NPU: 32 cores in eight columns. It is in Ryzen AI 300, Ryzen AI 400 and Ryzen AI Max processors.</p>
      {:else}
        <h3>{title}</h3>
        <p>{text}</p>
        {#if lit}<p class="next"><a class="btn small" href="/start/">Get started</a>{#if now === 'same'}<a class="btn small quiet" href={issue}>Tell us how it runs</a>{:else}<a class="btn small quiet" href="#models">What can it run?</a>{/if}</p>{/if}
      {/if}
    </div>
  </div>
</div>

<style>
  .check { display: grid; grid-template-columns: minmax(0, 0.92fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 80px); align-items: start; }
  .ask { display: grid; gap: 14px; justify-items: start; }
  .ask .btn { min-width: 190px; }
  .find { display: grid; gap: 8px; width: 100%; margin-top: 18px; }
  label { font-weight: 640; }
  input { width: 100%; height: 54px; padding: 0 18px; border-radius: var(--r); border: 1.5px solid var(--line-strong); background: var(--surface); font-size: 1.125rem; }
  input::placeholder { color: var(--ink-3); opacity: 1; }
  .hits { display: grid; min-height: 58px; }
  .hits button { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 14px; width: 100%; padding: 9px 12px; text-align: left; border-radius: 8px; line-height: 1.35; align-items: center; }
  .hits button:hover { background: var(--bg-deep); }
  .hits b { font-weight: 620; }
  .hits span { grid-row: 2; font-size: var(--t-small); color: var(--ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .hits i { grid-row: 1 / 3; grid-column: 2; font-style: normal; font-weight: 640; font-size: var(--t-small); color: var(--ink-3); }
  .hits i.yes, .hits i.same { color: var(--good); }
  .nothing { padding: 9px 12px; color: var(--ink-3); font-size: var(--t-small); }

  .card { display: grid; grid-template-columns: minmax(120px, 232px) minmax(0, 1fr); gap: 28px; align-items: center; padding: clamp(20px, 2.6vw, 34px); border-radius: var(--r-l); background: var(--surface); box-shadow: inset 0 0 0 1.5px var(--line); min-height: 268px; }
  .card.lit { background: oklch(0.972 0.02 165); box-shadow: none; }
  :global(:root[data-theme='dark']) .card.lit { background: oklch(0.215 0.026 165); }
  @media (prefers-color-scheme: dark) { :global(:root:not([data-theme='light'])) .card.lit { background: oklch(0.215 0.026 165); } }
  .say { display: grid; gap: 10px; }
  .say h3 { font-size: clamp(1.5rem, 1.2rem + 1vw, 2rem); }
  .say p { color: var(--ink-2); line-height: 1.5; }
  .next { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; }
  rect { transition: fill 0.45s var(--d); }
  [data-state='looking'] rect { animation: scan 0.9s var(--d) both; }
  @keyframes scan { 0%, 100% { opacity: 1; } 45% { opacity: 0.25; } }
  @media (max-width: 900px) { .check { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 520px) { .card { grid-template-columns: minmax(0, 1fr); gap: 20px; } .card svg { max-width: 220px; } }
</style>
