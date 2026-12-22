<script lang="ts">
  /**
   * A model's memory in tiles of one gigabyte, and what they mean in words. Stands in a row of Frame.svelte. What is on the disk
   * is outlined: in place where the PC has room for it, else beyond the PC's line. So a model of n GB ends at n + SPARE at most.
   */
  import { type Fit, SPARE, gbs } from '../lib/memory'
  let { fit: f, hue }: { fit: Fit; hue: number | string } = $props()
  /** No slivers of a tile. */
  const quarter = (v: number) => Math.round(v * 4) / 4
  const over = $derived(f.ram + f.disk - (f.pc - SPARE)), beyond = $derived(f.disk && over > 0.05 ? Math.max(1, Math.round(over)) : 0)
  const from = $derived(Math.ceil(quarter(f.ram))), inside = $derived(f.disk ? Math.max(0, Math.min(Math.floor(f.pc - SPARE) - from, Math.round(f.disk) - beyond)) : 0)
</script>

<span class="track" style="--h:{hue}">
  <i class="have"></i><i class="rest"></i>
  {#if f.how === 'none'}<i class="ghost" style="--n:{Math.round(f.ram)}"></i>
  {:else}<i class="used" style="--n:{quarter(f.ram)}"></i>{/if}
  <i class="disk" style="--at:{from};--n:{inside}"></i><i class="disk beyond" style="--n:{beyond}"></i>
  <i class="mark"></i>
</span>
<span class={['verdict', { no: f.how === 'none' }]}>
  {#if f.how === 'none'}needs {f.needs} GB
  {:else}<b>{gbs(f.ram)}</b>{#if f.smaller || f.disk > 0.05}<small>{f.smaller ? (f.disk ? `smaller file, ${Math.round(f.disk)} on disk` : 'smaller file') : `+ ${f.disk < 0.95 ? f.disk.toFixed(1) : Math.round(f.disk)} on the disk`}</small>{/if}{/if}
</span>

<style>
  .used { left: 0; width: calc(var(--u) * var(--n)); background: oklch(var(--tile-l) var(--tile-c) var(--h)); }
  .disk { left: calc(var(--u) * var(--at)); width: calc(var(--u) * var(--n)); background: oklch(var(--tile-l) var(--tile-c) var(--h)); }
  .beyond { left: calc(var(--u) * var(--pc) + 7px); }
  .ghost { left: 0; width: calc(var(--u) * min(var(--n), var(--span))); background: var(--line-strong); }
  .disk, .ghost { --shape: var(--ring); }
  .verdict { display: grid; line-height: 1.2; font-variant-numeric: tabular-nums; }
  .verdict b { font-weight: 700; font-size: 1.0625rem; }
  .verdict small { font-size: var(--t-tiny); color: var(--ink-3); white-space: nowrap; }
  .verdict.no { color: var(--ink-3); font-size: var(--t-small); }
  @media (max-width: 760px) { .verdict { text-align: right; justify-items: end; align-self: start; } }
</style>
