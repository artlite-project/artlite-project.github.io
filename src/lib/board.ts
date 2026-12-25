/** The rows of the boards (Board.svelte): models by task, each with its files. */
import type { BoardGroup } from '../components/Board.svelte'
import shorts from '../data/shorts.json'
import { MODELS, SKILLS, type Model, gb, kitOf } from './catalog'
import { downloadSize, rolesFor } from './setup'
import { TASKS, type Task } from './tiles'

/** The task a model stands under where it does several. */
const MAIN: Record<string, Task['id']> = {
  'qwen3.6-35b-a3b': 'code', 'occamy-1.0': 'code', 'qwen3.5-9b': 'see', 'inkling-2-mini': 'see', 'minicpm-v-4.7': 'see', 'lfm3-vl-2b': 'see',
  'lfm3-audio-2b': 'listen', 'lfm3-omni-2b': 'speak', 'd1-2b': 'decide', 'd1-omni-2b': 'decide',
}
export const mainTask = (m: Model): Task['id'] => MAIN[m.slug] ?? m.columns[0]!

/** The models of the home page's board, in the order of its rows. */
export const HOME = [
  'gemma-4-e4b', 'minicpm5-15b-a2.5b', 'qwen3.8-27b', 'qwen4-35b-a3b', 'occamy-1.0', 'qwen3.6-35b-a3b', 'minicpm-v-4.7', 'qwen3.5-9b', 'inkling-2-mini', 'stable-diffusion-1.5',
  'moss-image', 'd1-2b', 'qwen3-embedding-0.6b', 'moss-transcribe', 'lfm3-omni-2b',
]

/** What a file's download takes, with the files beside it that the model's page picks. */
const size = (m: Model, id: string) => { const k = kitOf(m), f = k.files.find((x) => x.id === id)!; return gb(downloadSize(f, rolesFor(k, f, {}))) }

const row = (m: Model) => ({
  slug: m.slug, name: m.name, line: (shorts as Record<string, string>)[m.slug]!, start: m.start.id, does: m.columns,
  words: [m.name, m.fullName, m.maker, m.line, ...m.tasks.map((t) => SKILLS[t]), ...m.files.flatMap((f) => [f.quant, f.repo])].join(' ').toLowerCase(),
  files: m.files.map((f) => ({ id: f.id, quant: f.quant, from: `${f.repo.split('/')[0]}, ${size(m, f.id)}` })),
})
/** Groups by task: the named models in their order, or all from small to large. */
export function groups(slugs?: string[]): BoardGroup[] {
  const list = slugs ? slugs.map((s) => MODELS.find((m) => m.slug === s)!) : [...MODELS].sort((a, b) => a.memory - b.memory)
  return TASKS.map((t) => ({ id: t.id, label: t.label, hue: t.hue, rows: list.filter((m) => mainTask(m) === t.id).map(row) })).filter((g) => g.rows.length)
}
