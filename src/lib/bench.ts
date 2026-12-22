/**
 * The measurements of Artlite's docs/data/*.json (copied by scripts/sync-data.mjs), paired as its docs/charts.py pairs
 * them: a rival's row stands beside the Artlite row of the same model whose quant comes first in its comparable_quants.
 */
import artliteJson from '../data/bench/artlite.json'
import devicesJson from '../data/bench/devices.json'
import flmJson from '../data/bench/fastflowlm.json'
import llamaJson from '../data/bench/llama.cpp.json'
import oflmJson from '../data/bench/openflowlm.json'
import { type ByLength, type Pair, type Run, type Runtime, type SpeedSet, decodeRatio, fastest, prefillRatio, shortModel } from './speeds'
export * from './speeds'

interface RawDrafter { drafter?: string; decode_tps: ByLength; tokens_per_step?: ByLength }
interface RawRow {
  model: string; quant: string; label?: string; same_shapes_as?: string; comparable_quants?: string[]
  ttft_s?: ByLength; prefill_tps?: ByLength; decode_tps?: ByLength; mtp?: RawDrafter | RawDrafter[]
  image_ttft_s?: Record<string, ByLength>
}

const run = (runtime: Runtime) => (r: RawRow): Run => ({
  runtime,
  group: r.same_shapes_as ?? r.model,
  model: r.model,
  quant: r.quant,
  label: r.label ?? runtime,
  ttft: r.ttft_s ?? {},
  prefill: r.prefill_tps ?? {},
  decode: r.decode_tps ?? {},
  drafters: (r.mtp ? [r.mtp].flat() : []).map((d) => ({ name: d.drafter ?? 'MTP', decode: d.decode_tps, perStep: d.tokens_per_step ?? {} })),
  images: r.image_ttft_s ?? {},
})

const rows = (j: unknown): RawRow[] => (j as { results: RawRow[] }).results

export const RUNS: Run[] = rows(artliteJson).map(run('Artlite'))
export const GROUPS: string[] = [...new Set(RUNS.map((r) => r.group))]

const pairUp = (runtime: Runtime, json: unknown): Pair[] =>
  rows(json).flatMap((raw) => {
    const theirs = run(runtime)(raw)
    const ours = (raw.comparable_quants ?? [raw.quant]).flatMap((q) => RUNS.filter((a) => a.group === theirs.group && a.quant === q))[0]
    return ours ? [{ ours, theirs }] : []
  })

export const PAIRS: Pair[] = [...pairUp('FastFlowLM', flmJson), ...pairUp('OpenFlowLM', oflmJson), ...pairUp('llama.cpp', llamaJson)]
export const pairOf = (group: string, runtime: Runtime = 'FastFlowLM'): Pair | undefined =>
  PAIRS.find((p) => p.ours.group === group && p.theirs.runtime === runtime)

/** The run that stands for a model where only one is shown: the compared one, else the first. */
export const mainRun = (group: string): Run | undefined => pairOf(group)?.ours ?? RUNS.find((r) => r.group === group)

const range = (v: (number | null)[]): [number, number] => {
  const x = v.filter((n): n is number => n !== null)
  return [Math.min(...x), Math.max(...x)]
}
const flm = PAIRS.filter((p) => p.theirs.runtime === 'FastFlowLM')
/** The headline ranges: Artlite over FastFlowLM after a 1K prompt. */
export const FASTER = { reading: range(flm.map((p) => prefillRatio(p, 1024))), writing: range(flm.map((p) => decodeRatio(p, 1024))) }

export const DEVICES = devicesJson
export const IMAGE_PROMPTS = (artliteJson as unknown as { image_prompts: { chart: string; title: string; encoders: Record<string, string>; images: Record<string, { label: string; size: [number, number] }> }[] }).image_prompts
export const VERSIONS = { flm: (flmJson as { version: string }).version.split(' ')[0]!, flmDate: (flmJson as { date: string }).date }

export interface Course { model: string; tokens: number; lanes: [Lane, Lane] }
export interface Lane { name: string; read: number; tps: number; drafter: string | null }
/** The races that can be replayed: models both engines ran, each at its fastest, after 1K and 32K prompts. */
export const COURSES: Course[] = PAIRS.filter((p) => p.theirs.runtime === 'FastFlowLM' && p.theirs.group === p.theirs.model).flatMap((p) =>
  [1024, 32768].flatMap((n) => {
    const a = fastest(p.ours, n), b = fastest(p.theirs, n), ra = p.ours.ttft[n], rb = p.theirs.ttft[n]
    if (!a || !b || ra === undefined || rb === undefined) return []
    const lane = (name: string, read: number, f: { tps: number; drafter: string | null }): Lane => ({ name, read, ...f })
    return [{ model: shortModel(p.ours.group), tokens: n, lanes: [lane('Artlite', ra, a), lane('FastFlowLM', rb, b)] as [Lane, Lane] }]
  }),
)

/** The picture tests' names in plain words. */
const PICTURES: Record<string, string> = {
  'test-1.jpeg': 'Small, 640 × 488', 'sd15-astronaut.jpg': 'Square, 512 × 512', 'hk_OCR.jpg': 'Wide, 1300 × 858', 'airplane.jpeg': 'Large, 1920 × 1440',
  'airplane-720p.jpg': '720p', 'airplane-1080p.jpg': '1080p', 'airplane-2k.jpg': '1440p', 'airplane-4k.jpg': '4K',
}
const ENCODERS: Record<string, string> = { '16x': 'Quick look', '4x': 'Fine detail', 'own size': 'Own size' }
/** Everything the chart of one model needs (Speeds.svelte). */
export function speedsOf(group: string): SpeedSet {
  const main = mainRun(group)!, all = [...PAIRS.filter((p) => p.ours.group === group)], rivals = all.filter((p) => p.theirs.runtime !== 'llama.cpp')
  const seen = [main, ...all.map((p) => p.theirs)].filter((r) => Object.keys(r.images).length), first = seen[0]
  return {
    group: shortModel(group), ours: [main, ...RUNS.filter((r) => r.group === group && r !== main)], rivals,
    pictures: first ? {
      encoders: Object.keys(first.images).map((id) => ({ id, name: ENCODERS[id]! })),
      images: Object.entries(Object.values(first.images)[0]!).sort((x, y) => x[1] - y[1]).map(([id]) => ({ id, name: PICTURES[id]! })),
      runs: seen,
    } : null,
  }
}
