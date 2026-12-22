<script lang="ts">
  /** A model's memory in tiles of one gigabyte, and what they mean in words. Stands in a row of Frame.svelte. */
  import { type Fit, gbs } from '../lib/memory'
  let { fit: f, hue }: { fit: Fit; hue: number | string } = $props()
  /** No slivers of a tile. */
  const quarter = (v: number) => Math.round(v * 4) / 4
</script>

<span class="track" style="--h:{hue}">
  <i class="have"></i><i class="rest"></i>
  {#if f.how === 'none'}<i class="ghost" style="--n:{Math.min(32, Math.round(f.ram))}"></i>
  {:else}<i class="used" style="--n:{quarter(f.ram)}"></i>{/if}
  <i class="disk" style="--n:{f.disk ? Math.max(1, Math.round(f.disk)) : 0}"></i>
</span>
<span class={['verdict', { no: f.how === 'none' }]}>
  {#if f.how === 'none'}needs {f.needs} GB
  {:else}<b>{gbs(f.ram)}</b>{#if f.smaller || f.disk > 0.05}<small>{f.smaller ? (f.disk ? `smaller file, ${Math.round(f.disk)} on disk` : 'smaller file') : `+ ${f.disk < 0.95 ? f.disk.toFixed(1) : Math.round(f.disk)} on the disk`}</small>{/if}{/if}
</span>

<style>
  .used { left: 0; width: calc(var(--u) * var(--n)); background: oklch(var(--tile-l) var(--tile-c) var(--h)); }
  .disk { left: calc(var(--u) * var(--pc) + 7px); width: calc(var(--u) * var(--n)); background: oklch(var(--tile-l) var(--tile-c) var(--h)); }
  .ghost { left: 0; width: calc(var(--u) * var(--n)); background: var(--line-strong); }
  .disk, .ghost { --shape: var(--ring); }
  .verdict { display: grid; line-height: 1.2; font-variant-numeric: tabular-nums; }
  .verdict b { font-weight: 700; font-size: 1.0625rem; }
  .verdict small { font-size: var(--t-tiny); color: var(--ink-3); white-space: nowrap; }
  .verdict.no { color: var(--ink-3); font-size: var(--t-small); }
  @media (max-width: 760px) { .verdict { text-align: right; justify-items: end; align-self: start; } }
</style>
