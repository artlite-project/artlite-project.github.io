<script lang="ts">
  /**
   * A model set up for the visitor's PC: which of its files, how long a conversation, with eyes, a helper or fewer experts
   * in memory, and the commands that follow from it. Until the visitor picks a file, the one that suits the PC is picked.
   */
  import { MEMORY, type Fit, ROOM, SPARE, fit, fitFile, gb, gbs, pages, roomFor, total } from '../lib/memory'
  import { PC_MOST, pc } from '../lib/pc.svelte'
  import { type Kit, commands, downloadSize, downloads, either, fileOf, optional, rolesFor } from '../lib/setup'
  import Command from './Command.svelte'
  import Frame from './Frame.svelte'
  import Track from './Track.svelte'
  let { kit, hue }: { kit: Kit; hue: number } = $props()

  const m = MEMORY[kit.slug]!, N = m.experts ?? 0, talks = ['chat', 'audio', 'omni'].includes(kit.kind)
  const rooms = talks && m.context ? [...new Set([8192, ROOM, 131072, m.context].filter((t) => t <= m.context!))].sort((a, b) => a - b) : []
  const NAMES: Record<string, string> = { vision: kit.slug === 'd1-omni-2b' ? 'It hears, and sees pictures and videos' : kit.watches ? 'It sees pictures and videos' : 'It sees pictures', drafter: 'A helper guesses the next words', lora: 'Paint in 4 steps, not 50' }
  const NOTES: Record<string, string> = { lora: '6 seconds a picture, not 129' }

  let chosen = $state<string | null>(null)
  let wanted = $state<Record<string, boolean>>({})
  let tokens = $state(ROOM)
  let slots = $state<number | null>(null)

  const rolesOfFile = (id: string) => rolesFor(kit, fileOf(kit, id), wanted)
  /** A file on a PC, with fewer experts in memory where the visitor asked for that. */
  function on(id: string, ram: number): Fit {
    const o = { tokens, roles: rolesOfFile(id) }, most = fitFile(m, id, ram, o)
    return slots && most.slots && slots < most.slots ? fitFile(m, id, ram, { ...o, slots }) : most
  }
  const best = $derived(fit(m, kit.start, pc.gb, { tokens, roles: rolesOfFile(kit.start) }))
  const file = $derived(chosen ?? (best.how === 'none' ? kit.start : best.file))
  const f = $derived(fileOf(kit, file)), roles = $derived(rolesOfFile(file)), now = $derived(on(file, pc.gb))
  const most = $derived(fitFile(m, file, pc.gb, { tokens, roles }))
  const extras = $derived(optional(kit, f)), elastic = $derived(!!m.files[file]!.experts)
  const rows = [...kit.files].sort((a, b) => total(m, b.id, { roles: [] }) - total(m, a.id, { roles: [] }))

  /** Wide enough for each file that may run with a part on the disk (Track.svelte says where that part ends). */
  const span = $derived(Math.max(PC_MOST, ...rows.filter((r) => m.files[r.id]!.experts && on(r.id, PC_MOST).how !== 'none').map((r) => Math.ceil(total(m, r.id, { tokens, roles: rolesOfFile(r.id) })) + SPARE)))

  function toggle(role: string, to: boolean) {
    wanted = { ...wanted, [role]: to, ...(either(f) && to ? { [role === 'vision' ? 'drafter' : 'vision']: false } : {}) }
  }

  const steps = $derived.by(() => {
    const c = commands(kit, { file, roles, tokens, slots: now.slots && now.slots < (most.slots ?? 0) ? now.slots : null })
    return [
      { title: 'Download', note: `${gb(downloadSize(f, roles))}, once`, codes: downloads(f, roles), or: false },
      ...(f.between ?? []).map((b) => ({ title: b.title, note: '', codes: [b.code], or: false })),
      ...c.map((x, i) => ({ title: x.title, note: x.after ?? '', codes: [x.code], or: i > 0 })),
    ]
  })

  /** The experts' tiles light up in a mixed order, as a cache holds them. */
  const order = (() => {
    const o = Array.from({ length: 256 }, (_, i) => i)
    let seed = 11
    for (let i = 255; i > 0; i--) { seed = (seed * 16807) % 2147483647; const j = seed % (i + 1); [o[i], o[j]] = [o[j]!, o[i]!] }
    return o
  })()
</script>

<div class="set" style="--h:{hue};--key-h:{hue}">
  <Frame disk={!!N} {span}>
    {#snippet children(ram)}
      <fieldset class="files">
        <legend class="vh">Which file</legend>
        {#each rows as r (r.id)}
          <label class={['row file', { on: r.id === file, only: rows.length === 1 }]}>
            <span class="name">
              {#if rows.length > 1}<input type="radio" name="file" value={r.id} checked={r.id === file} onchange={() => (chosen = r.id)} />{/if}
              <span class="say"><b>{r.quant}</b>{#if r.id === kit.start && rows.length > 1}<em>recommended</em>{/if}<span class="line">{r.repo.split('/')[0]}, {gb(downloadSize(r, rolesOfFile(r.id)))}</span></span>
            </span>
            <Track fit={on(r.id, ram)} {hue} />
          </label>
        {/each}
      </fieldset>
    {/snippet}
  </Frame>

  {#if now.how === 'none'}
    <p class="hint" role="status"><b>{f.quant} needs a PC with {now.needs} GB.</b>
      {#if best.how !== 'none'}On yours, <button type="button" onclick={() => (chosen = null)}>take {fileOf(kit, best.file).quant}</button>.{:else if tokens > ROOM}Try a shorter conversation.{/if}</p>
  {/if}

  {#if rooms.length > 1 || extras.length || elastic}
    <div class="options">
      {#if rooms.length > 1}
        <fieldset>
          <legend>Longest conversation</legend>
          <div class="chips">{#each rooms as t}<button type="button" class="chip" aria-pressed={tokens === t} onclick={() => (tokens = t)}>{pages(t).toLocaleString('en-US')}<small>pages</small></button>{/each}</div>
          <p class="note">{tokens.toLocaleString('en-US')} tokens take {gbs(roomFor(m, tokens))}.</p>
        </fieldset>
      {/if}
      {#if extras.length}
        <fieldset>
          <legend>Extras</legend>
          {#each extras as e (e.role)}
            {const more = $derived(m.files[file]!.beside?.[e.role])}
            <label class="switch"><input type="checkbox" role="switch" checked={roles.includes(e.role)} onchange={(x) => toggle(e.role, x.currentTarget.checked)} /><i></i><span>{NAMES[e.role]}{#if more}<small>+ {gbs(more)}</small>{:else if NOTES[e.role]}<small>{NOTES[e.role]}</small>{/if}</span></label>
          {/each}
          {#if either(f)}<p class="note">{roles.includes('vision') ? 'With pictures, the helper built into the model takes over.' : 'One of the two at a time.'}</p>{/if}
        </fieldset>
      {/if}
      {#if elastic}
        <fieldset class="pool">
          <legend>Experts in memory</legend>
          {#if most.how === 'none'}<p class="note">Too few would fit on this PC.</p>
          {:else}
            <div class="count"><b>{now.slots}</b> of {N}
              {#if slots && now.slots !== most.slots}<button type="button" onclick={() => (slots = null)}>as many as fit</button>{:else}<small>as many as fit</small>{/if}</div>
            <div class="tiles" aria-hidden="true">{#each order as o}<i class={{ in: o < (now.slots ?? 0) }}></i>{/each}</div>
            <input type="range" min="64" max={N} step="8" value={now.slots} style="--at:{(100 * ((now.slots ?? 64) - 64)) / (N - 64)}%" oninput={(e) => { const v = +e.currentTarget.value; slots = v < (most.slots ?? 0) ? v : null; e.currentTarget.value = String(now.slots) }} aria-label="Experts of each layer in memory" aria-valuetext="{now.slots} of {N}" />
            <p class="note">{now.disk > 0.05 ? `The other ${N - now.slots!} stay on the disk until a word needs them. The answers stay the same and come more slowly.` : 'Move it to the left to save memory.'}</p>
          {/if}
        </fieldset>
      {/if}
    </div>
  {/if}

  <ol class="steps">
    {#each steps as s, i (i)}
      <li class={{ or: s.or }}>
        <div class="what"><h3>{s.title}</h3>{#if s.note}<p>{s.note}</p>{/if}</div>
        <div class="codes">{#each s.codes as code}<Command {code} />{/each}</div>
      </li>
    {/each}
  </ol>
</div>

<style>
  .set { display: grid; gap: clamp(28px, 3.4vw, 44px); --on: oklch(var(--tile-l) var(--tile-c) var(--h)); }
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
  .files { display: grid; isolation: isolate; }
  .file { position: relative; min-height: 54px; padding-block: 7px; cursor: pointer; border-top: 1px solid var(--line); }
  .file::before { content: ''; position: absolute; inset: 0 -14px; border-radius: var(--r); z-index: -1; }
  .file:hover::before { background: oklch(var(--tint-l) var(--tint-c) var(--h)); }
  .file.on::before { background: oklch(var(--tint-hover-l) var(--tint-hover-c) var(--h)); }
  .file.on, .file.on + .file, .file:hover, .file:hover + .file { border-color: transparent; }
  .file.only { cursor: default; border: 0; }
  .file.only::before { content: none; }
  .name { display: flex; align-items: center; gap: 14px; min-width: 0; }
  .say { line-height: 1.28; min-width: 0; }
  .say b { font-weight: 700; font-size: 1.0625rem; letter-spacing: -0.012em; }
  .say em { font-style: normal; font-size: var(--t-tiny); color: var(--ink-3); margin-left: 8px; }
  .line { display: block; font-size: 0.875rem; color: var(--ink-3); }
  input[type='radio'] { appearance: none; flex: none; width: 22px; height: 22px; margin: 0; border-radius: 6px; box-shadow: inset 0 0 0 1.75px var(--line-strong); background: var(--surface); cursor: pointer; }
  input[type='radio']:checked { box-shadow: inset 0 0 0 1.75px var(--on), inset 0 0 0 5px var(--surface); background: var(--on); }

  .hint { font-size: 1.0625rem; }
  .hint button, .count button { color: var(--accent); font-weight: 620; text-decoration: underline; text-underline-offset: 0.18em; text-decoration-thickness: 1px; }

  .options { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(17rem, 100%), 1fr)); gap: 34px clamp(28px, 4vw, 64px); align-items: start; }
  legend { font-weight: 760; font-size: 1.25rem; letter-spacing: -0.02em; padding: 0; margin-bottom: 14px; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { padding: 7px 13px; font-size: 1.0625rem; }
  .note { font-size: var(--t-small); color: var(--ink-3); margin-top: 12px; line-height: 1.45; max-width: 32em; }
  .switch { display: flex; gap: 12px; align-items: center; padding-block: 7px; cursor: pointer; line-height: 1.3; }
  .switch input { position: absolute; opacity: 0; width: 44px; height: 26px; margin: 0; cursor: pointer; }
  .switch i { flex: none; width: 44px; height: 26px; border-radius: 8px; background: var(--line-strong); position: relative; transition: background-color 0.18s; }
  .switch i::after { content: ''; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 5px; background: var(--surface); transition: translate 0.18s; }
  .switch input:checked + i { background: var(--on); }
  .switch input:checked + i::after { translate: 18px 0; }
  .switch input:focus-visible + i { outline: 2.5px solid var(--accent); outline-offset: 2px; }
  .switch small { display: block; font-size: var(--t-small); color: var(--ink-3); }

  .count { display: flex; align-items: baseline; gap: 8px; font-size: 1.0625rem; color: var(--ink-2); line-height: 1; font-variant-numeric: tabular-nums; }
  .count b { font-size: 1.9rem; font-weight: 800; letter-spacing: -0.04em; color: var(--ink); }
  .count small, .count button { margin-left: auto; font-size: var(--t-small); }
  .count small { color: var(--ink-3); }
  .tiles { display: grid; grid-template-columns: repeat(32, minmax(0, 1fr)); gap: 2px; margin-top: 14px; }
  .tiles i { aspect-ratio: 1; border-radius: 18%; box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--on) 42%, transparent); transition: background-color 0.2s; }
  .tiles .in { background: var(--on); box-shadow: none; }
  .pool input { appearance: none; width: 100%; height: 28px; margin: 10px 0 0; cursor: ew-resize; background: linear-gradient(90deg, var(--on) var(--at), var(--line-strong) 0) center / 100% 6px no-repeat; border-radius: 3px; }
  .pool input::-webkit-slider-thumb { appearance: none; width: 22px; height: 26px; border-radius: 7px; border: 3px solid var(--bg); background: var(--on); }
  .pool input::-moz-range-thumb { width: 16px; height: 20px; border-radius: 7px; border: 3px solid var(--bg); background: var(--on); }

  .steps { list-style: none; margin: 0; padding: 0; counter-reset: s; display: grid; gap: 26px; border-top: 1px solid var(--line); padding-top: clamp(28px, 3.4vw, 44px); }
  .steps > li { display: grid; grid-template-columns: minmax(0, 19rem) minmax(0, 1fr); gap: 10px 22px; align-items: start; }
  .steps > li:not(.or) { counter-increment: s; }
  h3 { font-size: 1.25rem; letter-spacing: -0.02em; display: flex; gap: 0.55em; align-items: baseline; }
  h3::before { content: counter(s); font-weight: 100; font-size: 1.5em; line-height: 0.8; color: var(--c-artlite); width: 0.62em; flex: none; }
  .or h3::before { content: 'or'; font-size: 1em; font-weight: 420; line-height: 1.2; width: auto; color: var(--ink-3); }
  .what p { font-size: var(--t-small); color: var(--ink-3); margin: 5px 0 0 calc(1.25rem * 1.5 * 0.62 + 0.55 * 1.25rem); line-height: 1.45; }
  .or .what p { margin-left: 0; }
  .codes { display: grid; gap: 10px; min-width: 0; }
  @media (max-width: 1080px) { .steps > li { grid-template-columns: minmax(0, 15.5rem) minmax(0, 1fr); } }
  @media (max-width: 760px) { .steps > li { grid-template-columns: minmax(0, 1fr); } .file::before { inset-inline: -10px; } .file { padding-block: 10px 12px; } }
</style>
