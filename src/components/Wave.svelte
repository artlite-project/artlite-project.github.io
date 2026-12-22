<script lang="ts">
  /** A sound as a skyline of tiles, four rows high like the NPU's cores. */
  import { shimmer } from '../lib/tiles'
  import type { Sound } from '../lib/sound.svelte'
  let { sound, levels, hue, label, tone }: { sound: Sound; levels: number[]; hue: number; label: string; tone?: (i: number) => number } = $props()
  const tiles = $derived(levels.flatMap((n, x) => Array.from({ length: Math.max(n, 1) }, (_, k) => ({ x, y: 3 - k, faint: n === 0 }))))
  const at = $derived((sound.t / sound.seconds) * levels.length)
  const busy = $derived(sound.playing || sound.t > 0)
  const seek = (e: MouseEvent) => {
    const r = (e.currentTarget as Element).getBoundingClientRect()
    sound.seek(((e.clientX - r.left) / r.width) * sound.seconds)
  }
</script>

<div class="wave">
  <button type="button" class="play" style="--h:{hue}" onclick={() => sound.toggle()} aria-label="{sound.playing ? 'Pause' : 'Play'}: {label}">
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
      {#if sound.playing}<rect x="6" y="5" width="4.2" height="14" rx="1.2" /><rect x="13.8" y="5" width="4.2" height="14" rx="1.2" />{:else}<path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.6-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6z" />{/if}
    </svg>
  </button>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <svg class="sky" viewBox="0 0 {levels.length} 4" preserveAspectRatio="none" aria-hidden="true" onclick={seek}>
    {#each tiles as { x, y, faint }}
      {const s = $derived(shimmer(x % 8, y))}
      {const h = $derived(tone ? tone(x) : hue)}
      <rect x={x + 0.1} y={y + 0.1} width="0.8" height="0.8" rx="0.2" style="fill:{faint || (busy && x > at) ? 'var(--off, var(--tile-off))' : `oklch(calc(var(--tile-l) + ${(0.05 * s).toFixed(3)}) var(--tile-c) ${(h + 22 * s).toFixed(0)})`}" />
    {/each}
  </svg>
</div>

<style>
  .wave { display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: 18px; align-items: center; }
  .play {
    width: 56px; height: 56px; border-radius: 14px; display: grid; place-items: center; color: var(--ink);
    background: var(--surface); box-shadow: 0 0 0 1.5px oklch(var(--tile-l) var(--tile-c) var(--h) / 0.45); transition: box-shadow 0.15s;
  }
  .play:hover { box-shadow: 0 0 0 2.5px oklch(var(--tile-l) var(--tile-c) var(--h)); }
  .sky { width: 100%; height: 56px; cursor: pointer; }
</style>
