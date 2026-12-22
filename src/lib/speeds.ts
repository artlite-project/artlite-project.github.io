/** The benchmark runs' types and arithmetic, without their data (bench.ts), for the islands. */
export type ByLength = Record<string, number>
export type Runtime = 'Artlite' | 'FastFlowLM' | 'OpenFlowLM' | 'llama.cpp'
export type Metric = 'decode' | 'prefill' | 'ttft'

export interface Drafter { name: string; decode: ByLength; perStep: ByLength }
export interface Run {
  runtime: Runtime
  /** The model whose chart the run belongs to (artlite.json's "model"). */
  group: string
  model: string
  quant: string
  label: string
  ttft: ByLength
  prefill: ByLength
  decode: ByLength
  drafters: Drafter[]
  images: Record<string, ByLength>
}

/** Two runs of the same model in comparable formats. */
export interface Pair { ours: Run; theirs: Run }

/** The fastest writing speed at a prompt length, with a drafter where that is faster. */
export function fastest(r: Run, n: number | string): { tps: number; drafter: string | null } | null {
  const plain = r.decode[n]
  const best = r.drafters.filter((d) => d.decode[n] !== undefined).sort((a, b) => b.decode[n]! - a.decode[n]!)[0]
  if (best && (plain === undefined || best.decode[n]! > plain)) return { tps: best.decode[n]!, drafter: best.name }
  return plain === undefined ? null : { tps: plain, drafter: null }
}

/** How two runs' writing speeds are compared: without a drafter where both were measured so, else each one's fastest. */
export function decodeRatio(p: Pair, n: number | string): number | null {
  const a = p.ours.decode[n], b = p.theirs.decode[n]
  if (a !== undefined && b !== undefined) return a / b
  const x = fastest(p.ours, n), y = fastest(p.theirs, n)
  return x && y ? x.tps / y.tps : null
}
/** The same with each one's fastest setting, where that differs: the ratio and whether both used a drafter. */
export function bestRatio(p: Pair, n: number | string): { r: number; both: boolean } | null {
  const x = fastest(p.ours, n), y = fastest(p.theirs, n), fair = decodeRatio(p, n)
  if (!x || !y || fair === null || (!x.drafter && !y.drafter)) return null
  const r = x.tps / y.tps
  return times(r) === times(fair) ? null : { r, both: !!x.drafter && !!y.drafter }
}
export const prefillRatio = (p: Pair, n: number | string): number | null => {
  const a = p.ours.prefill[n], b = p.theirs.prefill[n]
  return a !== undefined && b !== undefined ? a / b : null
}

/** "3.3×", "11×" */
export const times = (r: number): string => `${r < 9.95 ? r.toFixed(1) : r.toFixed(0)}×`
export const shortModel = (m: string): string => m.replace(/ (Instruct|it)$/, '').replace(' (35B-A3B)', '')
export const tokensLabel = (n: number | string): string => (+n % 1024 === 0 ? `${+n / 1024}K` : String(n))
export const seconds = (s: number): string => (s < 1 ? `${s.toFixed(2)} s` : s < 10 ? `${s.toFixed(1)} s` : s < 90 ? `${s.toFixed(0)} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`)
export const rate = (v: number): string => (v < 100 ? v.toFixed(1) : Math.round(v).toLocaleString('en-US'))
/** "about 2 pages" for a prompt of 1,024 tokens. */
export const pagesOf = (tokens: number): string => (tokens / 655.36).toFixed(0)

/** What the chart of one model shows: Artlite's runs, the first of them compared, the rivals with the run each is compared to, and its picture tests. */
export interface SpeedSet {
  group: string
  ours: Run[]
  rivals: Pair[]
  pictures: { encoders: { id: string; name: string }[]; images: { id: string; name: string }[]; runs: Run[] } | null
}
