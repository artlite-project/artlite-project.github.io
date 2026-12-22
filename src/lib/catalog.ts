/** The models: src/data/models.json (their facts), blurbs.json (one line each), hf.json (file sizes, licenses). */
import blurbs from '../data/blurbs.json'
import hfJson from '../data/hf.json'
import raw from '../data/models.json'
import { MEMORY, gbs } from './memory'
export { gb, pages } from './memory'
import { HOME, type Kind, type Kit, type KitFile } from './setup'
import type { Task } from './tiles'

export type Skill = 'chat' | 'code' | 'see' | 'watch' | 'transcribe' | 'live' | 'speak' | 'talk' | 'paint' | 'embed' | 'rerank' | 'decide'
export interface Extra { role: string; repo?: string; file: string }
interface RawFiles { id: string; quant: string; repo: string; files: string[] | null; without?: string; extra?: Extra[]; start?: boolean; convert?: boolean }
export interface RawModel {
  slug: string; name: string; maker: string; docs: string; docsAnchor: string | null; benchKey: string | null
  tasks: Skill[]; thinks: boolean; tools: boolean | null; parallel: number | null
  /** The drafters that Artlite finds beside the model or in its file. */
  helpers?: string[]
  files: RawFiles[]
}
interface Hf { license: string | null; gated: boolean; files: Record<string, number>; total?: number; list?: Record<string, number> }
const HF = hfJson as unknown as Record<string, Hf>

export interface FileSet extends RawFiles {
  extra: Extra[]
  /** Bytes of the model's own files, and of the files beside it (vision encoder, drafter, speech). */
  size: number; extraSize: number
  license: string | null
}
export interface Model extends Omit<RawModel, 'files'> {
  fullName: string
  line: string
  files: FileSet[]
  start: FileSet
  /** The longest conversation it takes, in tokens. */
  context: number | null
  /** The tasks of the home page's eight columns. */
  columns: Task['id'][]
  /** GB the start file takes with the files beside it and a conversation of 32,768 tokens (lib/memory.ts). */
  memory: number
}

const COLUMN: Record<Skill, Task['id']> = {
  chat: 'chat', code: 'code', see: 'see', watch: 'see', transcribe: 'listen', live: 'listen', speak: 'speak', talk: 'speak', paint: 'paint',
  embed: 'search', rerank: 'search', decide: 'decide',
}
export const SKILLS: Record<Skill, string> = {
  chat: 'Chat', code: 'Coding agents', see: 'Pictures', watch: 'Videos', transcribe: 'Transcripts', live: 'Live captions', speak: 'Speech',
  talk: 'Spoken answers', paint: 'Painting', embed: 'Search', rerank: 'Search ranking', decide: 'Decisions',
}

/** Names shorter than the ones on Hugging Face. */
const NAME: Record<string, string> = { 'moss-image': 'MOSS-Image', 'moss-transcribe': 'MOSS-Transcribe', 'minicpm-v-4.7': 'MiniCPM-V 4.7', 'd3-lite': 'd3-lite', 'd3-nano': 'd3-nano', 'decision-2.0-kai': 'Decision 2.0 Kai' }

/** The files that Artlite reads of a checkpoint directory whose repository holds many more. */
const PART: Record<string, string[]> = {
  'stable-diffusion-v1-5/stable-diffusion-v1-5': [
    'model_index.json', 'scheduler/scheduler_config.json', 'unet/config.json', 'unet/diffusion_pytorch_model.safetensors', 'text_encoder/config.json',
    'text_encoder/model.safetensors', 'vae/config.json', 'vae/diffusion_pytorch_model.safetensors', 'tokenizer/vocab.json', 'tokenizer/merges.txt',
  ],
}
const sizeOf = (repo: string, files: string[] | null, without?: string): number => {
  const h = HF[repo], named = files ?? PART[repo]
  if (!h) return 0
  if (named) return named.reduce((n, f) => n + (h.files[f] ?? h.list?.[f] ?? 0), 0)
  return Object.entries(h.list ?? {}).reduce((n, [f, s]) => n + (without && f.startsWith(without.replace('*', '')) ? 0 : s), 0)
}

export const MODELS: Model[] = (raw as unknown as RawModel[]).map((m) => {
  const files = m.files.map((f): FileSet => {
    const extra = f.extra ?? [], first = extra.filter((e, i) => extra.findIndex((x) => x.role === e.role) === i)
    return { ...f, extra, size: sizeOf(f.repo, f.convert ? null : f.files, f.without), extraSize: first.reduce((n, e) => n + sizeOf(e.repo ?? f.repo, [e.file]), 0), license: HF[f.repo]?.license ?? null }
  })
  const start = files.find((f) => f.start) ?? files[0]!
  return {
    ...m,
    name: NAME[m.slug] ?? m.name,
    fullName: m.name,
    line: (blurbs as Record<string, string>)[m.slug]!,
    files, start,
    columns: [...new Set(m.tasks.map((t) => COLUMN[t]))],
    memory: MEMORY[m.slug]!.gb,
    context: MEMORY[m.slug]!.context ?? null,
  }
})
export const modelOf = (slug: string): Model => {
  const m = MODELS.find((x) => x.slug === slug)
  if (!m) throw new Error(`no model ${slug}`)
  return m
}

/** A text's memory figures: "{gb:flint}" is "26 GB", "{n:flint}" "26". */
export const fill = (text: string): string => text.replace(/\{(gb|n):([\w.-]+)\}/g, (_, kind: string, slug: string) => (kind === 'gb' ? gbs(modelOf(slug).memory) : gbs(modelOf(slug).memory).replace(' GB', '')))

/** Checkpoint folders that hold the model's eyes. */
const SEES = ['z-lab/Qwen3.6-35B-A3B-PARO', 'z-lab/Qwen3.5-0.8B-PARO', 'Qwen/Qwen3.5-0.8B']
/** A model's files as the configurator and the download commands take them (lib/setup.ts). */
export const kitFile = (f: FileSet): KitFile => ({
  id: f.id, quant: f.quant, repo: f.repo, files: f.convert ? null : (f.files ?? PART[f.repo] ?? null), main: f.files?.[0] ?? null, size: f.size, ...(f.without ? { without: f.without } : {}),
  beside: [
    ...f.extra.filter((e, i) => f.extra.findIndex((x) => x.role === e.role) === i).map((e) => ({ role: e.role, repo: e.repo ?? f.repo, file: e.file, size: sizeOf(e.repo ?? f.repo, [e.file]) })),
    ...(SEES.includes(f.repo) ? [{ role: 'vision', repo: f.repo, file: '', size: 0 }] : []),
  ],
  ...(between(f) ? { between: between(f)! } : {}),
})
const between = (f: FileSet): KitFile['between'] => {
  const at = `${HOME}${f.repo}/`
  if (f.convert) return [{ title: 'Convert it with llama.cpp', code: `git clone --depth 1 https://github.com/ggml-org/llama.cpp\nuv run --no-project --isolated --index https://download.pytorch.org/whl/cpu --with torch --with "transformers>=5.17" --with sentencepiece --with protobuf python llama.cpp/convert_hf_to_gguf.py "${at.slice(0, -1)}" --outtype q8_0 --outfile "${at}${f.files![0]}"` }]
  const table = f.extra.find((e) => e.role === 'ngram-table')
  return table && [{ title: 'Put its table in place', code: `mv "${at}${table.file}" "${at}${f.files![0]!.replace('00001-of', '00002-of')}"` }]
}
const KIND: Record<string, Kind> = { 'lfm3-audio-2b': 'audio', 'lfm3-omni-2b': 'omni' }
export const kitOf = (m: Model): Kit => ({
  slug: m.slug, name: m.name, start: m.start.id, files: m.files.map(kitFile), watches: m.tasks.includes('watch'),
  kind: KIND[m.slug] ?? (['paint', 'embed', 'rerank', 'transcribe', 'decide'] as const).find((k) => m.tasks.includes(k)) ?? 'chat',
})
