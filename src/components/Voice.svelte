<script lang="ts">
  import { onDestroy } from 'svelte'
  import audio from '../data/audio.json'
  import { Sound } from '../lib/sound.svelte'
  import Wave from './Wave.svelte'
  let { id, hue, label }: { id: keyof typeof audio; hue: number; label: string } = $props()
  // svelte-ignore state_referenced_locally
  const sound = new Sound(`/audio/${id}.mp3`, audio[id].seconds)
  onDestroy(() => sound.stop())
</script>

<Wave {sound} levels={audio[id].levels} {hue} {label} />
