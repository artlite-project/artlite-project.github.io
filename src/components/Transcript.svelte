<script lang="ts">
  /** A recording and what the model wrote down: the sentence that sounds is marked, a click plays it. */
  import { onDestroy } from 'svelte'
  import audio from '../data/audio.json'
  import transcript from '../data/transcript.json'
  import { Sound } from '../lib/sound.svelte'
  import Wave from './Wave.svelte'
  let { limit = 0 }: { limit?: number } = $props()
  const HUES: Record<string, number> = { S01: 172, S02: 255, S03: 40 }
  const wave = audio['transcript-dialog']
  const sound = new Sound('/audio/transcript-dialog.mp3', wave.seconds)
  let all = $state(false)
  const shown = $derived(limit && !all ? transcript.segments.slice(0, limit) : transcript.segments)
  const who = (i: number) => {
    const t = ((i + 0.5) / wave.levels.length) * wave.seconds
    return HUES[(transcript.segments.find((s) => t < s.end) ?? transcript.segments.at(-1)!).speaker]!
  }
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
  onDestroy(() => sound.stop())
</script>

<div class="transcript">
  <Wave {sound} levels={wave.levels} hue={172} label="three people reading, 89 seconds" tone={who} />
  <ol>
    {#each shown as s, i (i)}
      <li class={{ on: sound.t > 0 && sound.t >= s.start && sound.t < s.end }} style="--h:{HUES[s.speaker]}">
        <button type="button" onclick={() => sound.seek(s.start)}>
          <time>{clock(s.start)}</time><b>Speaker {+s.speaker.slice(1)}</b><span>{s.text}</span>
        </button>
      </li>
    {/each}
  </ol>
  {#if limit && !all}<button type="button" class="all" onclick={() => (all = true)}>Show all {transcript.segments.length} sentences</button>{/if}
</div>

<style>
  .transcript { display: grid; gap: 20px; }
  ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
  li button { display: grid; grid-template-columns: 2.6rem 6.2rem minmax(0, 1fr); gap: 0 10px; width: 100%; text-align: left; padding: 7px 10px; margin-inline: -10px; border-radius: 8px; line-height: 1.45; align-items: baseline; }
  li button:hover { background: color-mix(in oklab, oklch(var(--tile-l) var(--tile-c) var(--h)) 10%, transparent); }
  .on button { background: color-mix(in oklab, oklch(var(--tile-l) var(--tile-c) var(--h)) 20%, transparent); }
  time { font-size: var(--t-small); color: var(--ink-3); font-variant-numeric: tabular-nums; }
  b { font-size: var(--t-small); font-weight: 660; }
  b::before { content: ''; display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 7px; background: oklch(var(--tile-l) var(--tile-c) var(--h)); }
  .all { justify-self: start; font-weight: 620; color: var(--accent); padding: 6px 0; }
  .all:hover { text-decoration: underline; }
  @media (max-width: 560px) { li button { grid-template-columns: 2.6rem minmax(0, 1fr); } li span { grid-column: 2; } }
</style>
