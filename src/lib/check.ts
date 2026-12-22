/**
 * Does a PC have the NPU Artlite runs on? A browser cannot see the NPU, but it names the graphics chip, and AMD's
 * processors with an XDNA 2 NPU have graphics chips of their own. Data: src/data/hardware.json.
 */
import data from '../data/hardware.json'

/** yes: tested family; same: the same NPU, untested; old: an XDNA 1 NPU; none: no NPU. */
export type Verdict = 'yes' | 'same' | 'old' | 'none'
export interface Chip { name: string; family: string; gpu: string; verdict: Verdict }
export interface Found { what: string; verdict: Verdict; families: string[]; except: string[] }
export type Reading = Found | { what: string; verdict: 'hidden' | 'other' }

const CHIPS = data.chips as Chip[]
const GPUS = data.gpus as Record<string, { verdict: Verdict; families: string[]; except: string[] }>
const PCS = data.pcs as { name: string; chips: string[]; note?: string }[]

/** The names on the box of the processors behind AMD's code names. */
const SERIES: Record<string, string> = {
  'Strix Point': 'Ryzen AI 300', 'Krackan Point': 'Ryzen AI 300', 'Strix Halo': 'Ryzen AI Max', 'Gorgon Point': 'Ryzen AI 400', 'Gorgon Halo': 'Ryzen AI Max 400',
  'Hawk Point': 'Ryzen 8040 and 200', Phoenix: 'Ryzen 7040', Rembrandt: 'Ryzen 6000',
}
/** "Ryzen AI 300 and Ryzen AI Max" */
export const series = (families: string[]): string => [...new Set(families.map((f) => SERIES[f] ?? 'older Ryzen'))].join(' and ')

/** Names of the graphics chips where a driver gives a code name or a PCI id instead of the product's name. */
const CODES: [RegExp, string][] = [
  [/strix[_ ]?halo|gfx1151|0x0*1586/i, '8060S'],
  [/strix(1|_point)?\b|gfx1150|0x0*150e/i, '890M'],
  [/krackan|gfx115[23]|0x0*1114|0x0*1902/i, '860M'],
  [/phoenix2|0x0*15c8/i, '740M'],
  [/phoenix|hawk|gfx1103|0x0*15bf|0x0*190[01]/i, '780M'],
]

export function readRenderer(renderer: string): Reading {
  const s = renderer.trim()
  if (/radeon (rx|pro|vii)\b/i.test(s)) return { what: 'a Radeon graphics card', verdict: 'other' }
  const named = Object.keys(GPUS).find((g) => new RegExp(`\\b${g}\\b`, 'i').test(s))
  if (named) return { what: `Radeon ${named}`, ...GPUS[named]! }
  for (const [re, g] of CODES) if (re.test(s)) return { what: 'graphics chip', ...GPUS[g]! }
  // Firefox rounds every Radeon to "Radeon R9 200 Series, or similar"; a plain "Radeon Graphics" names no chip
  if (!s || /or similar|radeon|\bamd\b|swiftshader|llvmpipe|basic render/i.test(s)) return { what: '', verdict: 'hidden' }
  if (/nvidia|geforce|rtx|quadro/i.test(s)) return { what: 'an NVIDIA graphics card', verdict: 'other' }
  if (/intel/i.test(s)) return { what: 'Intel graphics', verdict: 'other' }
  if (/apple/i.test(s)) return { what: 'an Apple chip', verdict: 'other' }
  if (/adreno|mali|powervr|xclipse|snapdragon|qualcomm/i.test(s)) return { what: 'a phone or tablet chip', verdict: 'other' }
  return { what: '', verdict: 'hidden' }
}

/** The graphics chip's name as WebGL gives it; nothing leaves the page. */
export function rendererName(): string {
  try {
    const gl = document.createElement('canvas').getContext('webgl')
    if (!gl) return ''
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '')
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return name
  } catch { return '' }
}

export interface Hit { label: string; detail: string; verdict: Verdict; pc: boolean; note?: string }
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim()
const RANK: Record<Verdict, number> = { yes: 0, same: 1, old: 2, none: 3 }

const INDEX: (Hit & { name: string; text: string })[] = [
  ...CHIPS.map((c) => ({ label: c.name, detail: c.family, verdict: c.verdict, pc: false, name: plain(`amd ${c.name}`), text: plain(`${c.family} ${c.gpu}`) })),
  ...PCS.map((p) => {
    const chips = p.chips.map((n) => CHIPS.find((c) => c.name === n)!).sort((a, b) => RANK[a.verdict] - RANK[b.verdict])
    return { label: p.name, detail: p.chips.join(', '), verdict: chips[0]!.verdict, pc: true, note: p.note, name: plain(p.name), text: plain(p.chips.join(' ')) }
  }),
]
const NOISE = new Set(['processor', 'cpu', 'with', 'graphics', 'the', 'pc', 'laptop', 'w'])
/** How well a word matches a name: the whole word, its start, or a part of it. */
const match = (text: string, w: string): number => {
  const tokens = text.split(' ')
  return tokens.includes(w) ? 3 : tokens.some((t) => t.startsWith(w)) ? 2 : text.includes(w) ? 1 : 0
}

/** Names typed without their spaces: HX370, Max+395, 370HX. */
const apart = (s: string) => s.replace(/\b(ryzen|ai|max\+?|pro|hx)(?=\d)/gi, '$1 ').replace(/(?<=\d)(?=hx\b)/gi, ' ')

/** Processors and PCs that have every word of the query, those with the words in their own name first. */
export function look(query: string, limit = 6): Hit[] {
  const words = plain(apart(query)).split(' ').filter((w) => w && !NOISE.has(w))
  if (!words.length) return []
  return INDEX.map((h) => {
    let score = 0
    for (const w of words) {
      const s = Math.max(3 * match(h.name, w), match(h.text, w))
      if (!s) return null
      score += s
    }
    return { ...h, score: score - h.name.length / 40 - RANK[h.verdict] / 10 }
  }).filter((h) => h !== null).sort((a, b) => b.score - a.score).slice(0, limit)
}
