<script lang="ts">
  /** One of the programs' functions as Artlite renders it for three models: the same text, each model's own number in it. */
  let { models }: { models: { name: string; n: number }[] } = $props()
  let pick = $state(0)
  const n = $derived(models[pick]!.n)
  /** `@` stands for the model's number (artlite's kmath/rows.rope.cc.jinja, its long lines broken). */
  const CODE = `for (int i = 0; i < @; i += 32) {
    const aie::vector<float, 32>
        a = aie::load_v<32>(row + i),
        b = aie::load_v<32>(row + @ + i);
    aie::accum<accfloat, 32> o0, o1;
    al::rot2<32>(a, b,
                 aie::load_v<32>(cs + i),
                 aie::load_v<32>(cs + @ + i),
                 o0, o1);
    aie::store_v(row + i,
                 o0.to_vector<float>());
    aie::store_v(row + @ + i,
                 o1.to_vector<float>());
}`
  const parts = CODE.split('@')
</script>

<div class="made">
  <div class="pick" role="group" aria-label="Model">
    {#each models as m, i}<button type="button" aria-pressed={i === pick} onclick={() => (pick = i)}>{m.name}</button>{/each}
  </div>
  <pre data-copy="no"><code>{#each parts as p, i}{#if i}{#key n}<b>{n}</b>{/key}{/if}{p}{/each}</code></pre>
</div>

<style>
  .made { display: grid; gap: 18px; min-width: 0; }
  .pick { display: flex; flex-wrap: wrap; gap: 6px; }
  .pick button { padding: 8px 14px; border-radius: 8px; font-size: var(--t-small); font-weight: 600; color: var(--ink-2); box-shadow: inset 0 0 0 1.5px var(--line-strong); }
  .pick button:hover { color: var(--ink); box-shadow: inset 0 0 0 1.5px var(--ink); }
  .pick button[aria-pressed='true'] { background: var(--ink); color: var(--bg); box-shadow: none; }
  pre { font-size: clamp(0.78rem, 0.66rem + 0.45vw, 0.94rem); line-height: 1.62; overflow-x: auto; color: var(--ink-2); }
  code { font-size: inherit; }
  b { display: inline-block; font-weight: 700; color: var(--ink); background: oklch(var(--tile-l) var(--tile-c) var(--h) / 0.42); border-radius: 5px; padding: 0 0.3em; animation: set 0.35s; }
  @keyframes set { from { scale: 1.5; } }
</style>
