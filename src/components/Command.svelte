<script lang="ts">
  /** A command in an island: Cmd.astro's look for a text that changes. */
  import { COPY, DONE, copyBlock } from '../lib/clipboard'
  import { BLOCK, command } from '../lib/shell'
  let { code }: { code: string } = $props()
  let pre: HTMLElement
  let done = $state(false)
  async function copy() {
    if (!(await copyBlock(pre))) return
    done = true
    setTimeout(() => (done = false), 1600)
  }
</script>

<div class="code-box">
  <pre class="astro-code" data-language="bash" data-copy="no" style={BLOCK} bind:this={pre}><code>{#each code.split('\n') as line}<span class="line">{#each command(line) as word}<span class={{ w: !word.space }}>{#each word.tokens as p}<span style="--shiki-light:{p.light};--shiki-dark:{p.dark}">{p.text}</span>{/each}</span>{/each}</span>{'\n'}{/each}</code></pre>
  <button type="button" class="copy" onclick={copy} aria-label={done ? 'Copied' : 'Copy'}>{@html done ? DONE : COPY}</button>
</div>
