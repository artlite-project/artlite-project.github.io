<script lang="ts">
  /**
   * What fits a PC: a row per model, a tile per gigabyte. Dragging the PC's memory shows how each model follows: whole, from
   * a smaller file, or with a part of its experts on the disk.
   */
  import { MEMORY, fit, fitFile, total } from '../lib/memory'
  import { pc } from '../lib/pc.svelte'
  import { ART, type ArtName, paint, tilesOf } from '../lib/tiles'
  import Frame from './Frame.svelte'
  import Track from './Track.svelte'
  export interface BoardFile { id: string; quant: string; from: string }
  export interface BoardRow { slug: string; name: string; line: string; start: string; files: BoardFile[]; does: string[]; words: string }
  export interface BoardGroup { id: string; label: string; hue: number; rows: BoardRow[] }
  /** `open`: the board of all models, with their files, a search and the tasks to choose from. */
  let { groups, open = false }: { groups: BoardGroup[]; open?: boolean } = $props()
  let shown = $state<Record<string, boolean>>({})
  let query = $state(''), task = $state<string | null>(null), fits = $state(false)
  const wanted = $derived(query.toLowerCase().split(/\s+/).filter(Boolean))
  const list = $derived(groups.map((g) => ({ ...g, rows: g.rows.filter((r) => (!task || r.does.includes(task)) && wanted.every((w) => r.words.includes(w)) && (!fits || fit(MEMORY[r.slug]!, r.start, pc.gb).how !== 'none')) })).filter((g) => g.rows.length))
  const count = $derived(list.reduce((n, g) => n + g.rows.length, 0)), all = $derived(groups.reduce((n, g) => n + g.rows.length, 0))
  const tiles = (id: string) => tilesOf(ART[id as ArtName].frames[0]!)
</script>

{#snippet icon(id: string, hue: number, width: number)}<svg viewBox="0 0 8 4" {width} aria-hidden="true">{#each tiles(id) as t}<rect x={t.x + 0.1} y={t.y + 0.1} width="0.8" height="0.8" rx="0.18" style="fill:{paint(hue, t.v, t.s)}" />{/each}</svg>{/snippet}

{#if open}
  <div class="find">
    <input type="search" id="find-model" placeholder="Find a model" aria-label="Find a model" autocomplete="off" spellcheck="false" bind:value={query} />
    <div class="tasks" role="group" aria-label="What it does">
      {#each groups as g}<button type="button" aria-pressed={task === g.id} style="--h:{g.hue}" onclick={() => (task = task === g.id ? null : g.id)}>{@render icon(g.id, g.hue, 36)}{g.label}</button>{/each}
    </div>
    <label class="fits"><input type="checkbox" id="only-fits" bind:checked={fits} />Only what fits my PC</label>
    <p class="count" role="status">{count === all ? `${all} models` : `${count} of ${all} models`}</p>
  </div>
{/if}

<Frame slide side>
  {#snippet children(gb)}
    {#each list as g (g.id)}
      <section style="--h:{g.hue}">
        <svelte:element this={open ? 'h2' : 'h3'} class="task">{@render icon(g.id, g.hue, 44)}{g.label}</svelte:element>
        <ul class="models">
          {#each g.rows as r (r.slug)}
            {const m = $derived(MEMORY[r.slug]!)}
            <li>
              <div class="row">
                <span class="name"><a href="/models/{r.slug}/">{r.name}</a>
                  {#if open && r.files.length > 1}<button type="button" class="more-files" aria-expanded={!!shown[r.slug]} onclick={() => (shown[r.slug] = !shown[r.slug])}>{r.files.length} files</button>{/if}
                  <span class="line">{r.line}</span></span>
                <Track fit={fit(m, r.start, gb)} hue={g.hue} />
              </div>
              {#if open && shown[r.slug]}
                <ul class="files">
                  {#each [...r.files].sort((a, b) => total(m, b.id) - total(m, a.id)) as f (f.id)}
                    <li class="row file"><span class="name">{f.quant}<span class="line">{f.from}</span></span><Track fit={fitFile(m, f.id, gb)} hue={g.hue} /></li>
                  {/each}
                </ul>
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    {:else}
      <p class="none">No model matches. <button type="button" onclick={() => { query = ''; task = null; fits = false }}>Show all</button></p>
    {/each}
  {/snippet}
</Frame>

<style>
  .find { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 22px; margin-bottom: clamp(28px, 3.4vw, 44px); }
  .find input[type='search'] { flex: 1 1 15rem; max-width: 22rem; min-width: 0; height: 48px; padding: 0 16px; border: 0; border-radius: var(--r); background: var(--surface); box-shadow: inset 0 0 0 1.5px var(--line-strong); font-size: 1.0625rem; }
  .find input[type='search']:focus { outline: none; box-shadow: inset 0 0 0 2px var(--accent); }
  .tasks { display: flex; flex-wrap: wrap; gap: 8px; }
  .tasks button { display: inline-flex; align-items: center; gap: 10px; min-height: 48px; padding: 0 14px; border-radius: var(--r); font-weight: 620; font-size: var(--t-small); background: oklch(var(--tint-l) var(--tint-c) var(--h)); --tile-off: oklch(var(--tint-off-l) var(--tint-off-c) var(--h)); }
  .tasks button:hover { background: oklch(var(--tint-hover-l) var(--tint-hover-c) var(--h)); }
  .tasks button[aria-pressed='true'] { box-shadow: inset 0 0 0 2px var(--ink); }
  .fits { display: inline-flex; align-items: center; gap: 10px; cursor: pointer; font-size: var(--t-small); font-weight: 560; min-height: 40px; }
  .fits input { width: 20px; height: 20px; margin: 0; accent-color: var(--c-artlite); }
  .count { font-size: var(--t-small); color: var(--ink-3); margin-left: auto; }
  @media (max-width: 560px) { .find input[type='search'] { max-width: none; flex-basis: 100%; } }
  .none { padding-block: 28px; border-top: 1px solid var(--line); }
  .none button { color: var(--accent); font-weight: 620; }
  section { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 0 22px; border-top: 1px solid var(--line); padding-block: 8px 2px; }
  .task { display: grid; gap: 7px; align-content: start; font-size: var(--t-small); font-weight: 640; letter-spacing: 0; line-height: 1.2; color: var(--ink-2); font-variation-settings: 'FLAR' 0; padding-top: 7px; }
  .models { display: grid; }
  .row { position: relative; min-height: 52px; padding-block: 5px; }
  .name { display: block; line-height: 1.28; min-width: 0; }
  .name a { color: inherit; text-decoration: none; font-weight: 700; font-size: 1.0625rem; letter-spacing: -0.012em; }
  .name a::after { content: ''; position: absolute; inset: 0; }
  .row:hover .name a { color: var(--accent); }
  .line { display: block; font-size: 0.875rem; line-height: 1.35; color: var(--ink-3); }
  .more-files { position: relative; z-index: 1; margin-left: 8px; padding: 1px 8px 2px; border-radius: 5px; font-size: var(--t-tiny); font-weight: 560; color: var(--ink-2); background: oklch(var(--tint-hover-l) var(--tint-hover-c) var(--h)); }
  .more-files::before { content: ''; position: absolute; inset: -12px -6px; }
  .more-files::after { content: ' +'; }
  .more-files[aria-expanded='true']::after { content: ' −'; }
  .files { padding-bottom: 12px; }
  .file { min-height: 40px; }
  .file .name { padding-left: 14px; font-size: var(--t-small); font-weight: 560; }
  .file :global(.track) { height: 12px; }
  @media (max-width: 1080px) {
    section { grid-template-columns: minmax(0, 1fr); padding-block: 12px 4px; }
    .task { display: flex; align-items: center; gap: 12px; padding: 0 0 4px; }
  }
  @media (max-width: 760px) { .row { padding-block: 9px 11px; gap: 8px 12px; } }
</style>
