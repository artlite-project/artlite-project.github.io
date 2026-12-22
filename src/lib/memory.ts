/**
 * What a model takes in a PC's memory: the program with one of the model's files, the files beside it, the conversation,
 * and for a mixture of experts the experts that may stay on the disk (--moe-slots). The figures: src/data/memory.json.
 */
import raw from '../data/memory.json' with { type: 'json' }

export interface FileMemory {
  gb: number
  /** GB of the file's experts, where Artlite can leave a part of them on the disk. */
  experts?: number
  /** GB of the files beside it, by role. */
  beside?: Record<string, number>
  /** True where the download needs a step by hand: such a file is suggested last. */
  manual?: boolean
}
export interface Memory {
  /** The start file with the usual files beside it and ROOM tokens. */
  gb: number
  how: 'measured' | 'estimate'
  /** The longest conversation the model takes, in tokens. */
  context?: number
  /** GB the program takes beside the files. */
  base: number
  /** Bytes per token of conversation. */
  token: number
  /** The part of a conversation that stops growing at so many tokens, where some of the layers look back no further. */
  ring?: { gb: number; tokens: number }
  /** Experts in each layer. */
  experts?: number
  /** The files beside it that count by default; without it, all. */
  usual?: string[]
  files: Record<string, FileMemory>
}
export const MEMORY = raw as unknown as Record<string, Memory>

/** GB left to the system and the other programs. */
export const SPARE = 4
/** The server's default length of a conversation, in tokens. */
export const ROOM = 32768
/** A PC runs a model with at least this share of its experts in memory: a little below the measured runs, which kept 43% to 55%. */
export const LEAST_SHARE = 0.35
/** Above this share, the model's first file with experts on the disk is taken before a smaller file. */
const GOOD_SHARE = 0.6

export const rolesOf = (m: Memory, id: string): string[] => m.usual ?? Object.keys(m.files[id]!.beside ?? {})

/** GB of a conversation with room for so many tokens. */
export const roomFor = (m: Memory, tokens: number): number => (m.token * tokens) / 1e9 + (m.ring ? m.ring.gb * Math.min(1, tokens / m.ring.tokens) : 0)

export function total(m: Memory, id: string, o: { tokens?: number; roles?: string[]; share?: number } = {}): number {
  const f = m.files[id]!, { tokens = ROOM, roles = rolesOf(m, id), share = 1 } = o
  return m.base + f.gb + roles.reduce((n, r) => n + (f.beside?.[r] ?? 0), 0) + roomFor(m, tokens) - (1 - share) * (f.experts ?? 0)
}

export interface Fit {
  /** GB of the PC. */
  pc: number
  how: 'whole' | 'part' | 'none'
  file: string
  /** True where the PC takes another file than the one to start with. */
  smaller: boolean
  /** GB in memory and GB of experts left on the disk. */
  ram: number
  disk: number
  /** Experts of each layer in memory. */
  slots: number | null
  /** For 'none': the PC it needs. */
  needs: number | null
}
export interface Options { tokens?: number; roles?: string[] }
const PCS = [16, 24, 32, 48, 64, 96, 128]

/** One file on a PC with `pc` GB: whole, with experts on the disk (as many in memory as fit, or `slots`), or not at all. */
export function fitFile(m: Memory, id: string, pc: number, o: Options & { slots?: number | null } = {}): Fit {
  const free = pc - SPARE, all = total(m, id, o), e = m.files[id]!.experts ?? 0, n = m.experts ?? 0
  const at = (slots: number): Fit => ({ pc, how: slots < n ? 'part' : 'whole', file: id, smaller: false, ram: all - e * (1 - slots / n), disk: e * (1 - slots / n), slots, needs: null })
  const none = (ram: number): Fit => ({ pc, how: 'none', file: id, smaller: false, ram, disk: 0, slots: null, needs: PCS.find((x) => x > pc && fitFile(m, id, x, o).how !== 'none') ?? 128 })
  if (e && o.slots) return at(o.slots).ram <= free ? at(o.slots) : none(at(o.slots).ram)
  if (all <= free) return { pc, how: 'whole', file: id, smaller: false, ram: all, disk: 0, slots: m.experts ?? null, needs: null }
  const share = e ? 1 - (all - free) / e : 0
  return share >= LEAST_SHARE ? { ...at(Math.floor(share * n)), ram: free, disk: all - free } : none(all)
}

/** How a PC runs a model: the file to start with, else a smaller one. */
export function fit(m: Memory, start: string, pc: number, o: Options = {}): Fit {
  const first = fitFile(m, start, pc, o), good = (f: Fit) => f.how === 'whole' || (f.how === 'part' && f.slots! >= GOOD_SHARE * m.experts!)
  if (good(first)) return first
  const others = Object.keys(m.files).filter((id) => id !== start).map((id) => ({ ...fitFile(m, id, pc, o), smaller: true })).filter((f) => f.how !== 'none')
  return others.filter((f) => f.how === 'whole').sort((a, b) => b.ram - a.ram)[0]
    ?? [...(first.how === 'part' ? [first] : []), ...others].sort((a, b) => +!!m.files[a.file]!.manual - +!!m.files[b.file]!.manual || b.slots! - a.slots!)[0]
    ?? { ...first, needs: PCS.find((x) => x > pc && fit(m, start, x, o).how !== 'none') ?? 128 }
}

/** The least memory the model can be set up in: its smallest file, or the experts that the smallest PC it runs on has room for. */
export const least = (m: Memory, start: string): number =>
  Math.min(...Object.keys(m.files).map((id) => total(m, id)), PCS.map((pc) => fit(m, start, pc)).find((f) => f.how !== 'none')!.ram)

/** "7.4 GB", "25 GB" */
export const gbs = (n: number): string => `${n < 9.95 ? n.toFixed(1) : n.toFixed(0)} GB`
/** "12–25 GB" where the model can be set up in much less than its usual memory, else the usual figure alone. */
export const range = (low: number, usual: number): string => (usual - low > 0.18 * usual ? `${gbs(low).slice(0, -3)}–${gbs(usual)}` : gbs(usual))
/** A file's bytes: "240 MB", "4.7 GB" */
export const gb = (bytes: number): string => (bytes < 1e9 ? `${Math.round(bytes / 1e6)} MB` : `${(bytes / 1e9).toFixed(1)} GB`)
/** A conversation's length in pages of a book: about 650 tokens each. */
export const pages = (tokens: number): number => (tokens < 20000 ? Math.round(tokens / 650) : tokens < 100000 ? Math.round(tokens / 6500) * 10 : Math.round(tokens / 65000) * 100)
