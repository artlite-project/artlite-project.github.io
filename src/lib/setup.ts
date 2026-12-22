/** The commands that download and start a model, for the file and the options a visitor picks (Configure.svelte). */
import { MEMORY, ROOM, rolesOf } from './memory.ts'

export type Kind = 'chat' | 'audio' | 'omni' | 'transcribe' | 'paint' | 'embed' | 'rerank' | 'decide'
/** A file beside the model's own: its eyes, its drafter, its speech, an add-on (lora). Without a name: a part of the model's own folder. */
export interface Piece { role: string; repo: string; file: string; size: number }
export interface KitFile {
  id: string; quant: string
  repo: string
  /** What to download of the repository; null: all of it. */
  files: string[] | null
  /** The files of a whole repository that this set does not need, as a pattern. */
  without?: string
  /** The file that -m names; null: the directory. */
  main: string | null
  size: number
  beside: Piece[]
  /** Commands between the download and the start. */
  between?: { title: string; code: string }[]
}
export interface Kit { slug: string; name: string; kind: Kind; watches: boolean; files: KitFile[]; start: string }
export interface Choice { file: string; roles: string[]; tokens: number; slots: number | null }
export interface Command { title: string; code: string; after?: string }

export const HOME = '$HOME/.artlite/models/'
export const fileOf = (k: Kit, id: string): KitFile => k.files.find((f) => f.id === id)!
export const pathOf = (f: Pick<KitFile, 'repo' | 'main'>): string => (f.main ? `${f.repo}/${f.main}` : f.repo)

/** One command per repository, each on one line and with $HOME, so that they work in PowerShell too. */
export function downloads(f: Pick<KitFile, 'repo' | 'files' | 'without' | 'beside'>, roles: string[]): string[] {
  const by = new Map<string, string[] | null>([[f.repo, f.files]])
  for (const e of f.beside) {
    if (!e.file || !roles.includes(e.role)) continue
    const have = by.get(e.repo)
    if (have === null) continue
    by.set(e.repo, [...(have ?? []), ...(have?.includes(e.file) ? [] : [e.file])])
  }
  return [...by].map(([repo, files]) => ['uvx --from huggingface_hub hf download', repo, ...(files ?? []), ...(f.without && repo === f.repo ? [`--exclude "${f.without}"`] : []), `--local-dir "${HOME}${repo}"`].join(' '))
}
export const downloadSize = (f: Pick<KitFile, 'size' | 'beside'>, roles: string[]): number =>
  f.size + f.beside.filter((e) => roles.includes(e.role)).reduce((n, e) => n + e.size, 0)

/** The files a visitor can leave out: a model that hears and speaks needs its speech file. */
export const optional = (k: Kit, f: KitFile): Piece[] => f.beside.filter((e) => ['vision', 'drafter', 'lora'].includes(e.role) && k.kind !== 'omni')
/** A DFlash2 drafter cannot follow a picture: once the model sees, the drafter built into it takes over. */
export const either = (f: KitFile): boolean => f.beside.some((e) => e.role === 'vision') && f.beside.some((e) => e.role === 'drafter' && /dflash/i.test(e.file))
/** The files beside the model's own: the ones it cannot do without, and of the others those that are wanted. */
export const rolesFor = (k: Kit, f: KitFile, wanted: Record<string, boolean>): string[] => {
  const free = optional(k, f), usual = rolesOf(MEMORY[k.slug]!, f.id)
  return f.beside.filter((e) => !free.includes(e) || (wanted[e.role] ?? usual.includes(e.role))).map((e) => e.role)
}

/** How the model is used, one command per way. */
export function commands(k: Kit, c: Choice): Command[] {
  const f = fileOf(k, c.file), m = pathOf(f), piece = (role: string) => (c.roles.includes(role) ? f.beside.find((e) => e.role === role) : undefined)
  const eyes = piece('vision'), voice = piece('speech'), text = piece('text-encoder'), lora = piece('lora'), mm = eyes ?? voice
  const model = `-m ${m}${mm ? ` --mmproj ${pathOf({ repo: mm.repo, main: mm.file || null })}` : ''}${text ? ` --text-encoder ${text.repo}/${text.file}` : ''}${lora ? ` --lora ${lora.repo}/${lora.file}` : ''}`
  const pool = c.slots ? ` --moe-slots ${c.slots}` : '', room = c.tokens !== ROOM ? ` -c ${c.tokens}` : ''
  const server = `artlite-server ${model}`, cli = `artlite-cli ${model}`
  const browser = 'Open http://127.0.0.1:8080 once the window says ready.'
  switch (k.kind) {
    case 'chat': return [
      { title: 'Chat in your browser', code: `${server}${room}${pool}`, after: browser },
      eyes
        ? { title: k.watches ? 'Ask about a video in the terminal' : 'Ask about a picture in the terminal', code: k.watches ? `${cli}${pool} --video clip.mp4 -p "What happens in this video?"` : `${cli}${pool} --image photo.jpg -p "What is in this picture?"` }
        : { title: 'Ask in the terminal', code: `${cli}${pool} -p "Give me three ideas for dinner with eggs and spinach."` },
    ]
    case 'audio': return [
      { title: 'Dictate and chat in your browser', code: `${server}${room}`, after: `${browser} To dictate, open its settings and, under Voice, set Voice input to Always dictate.` },
      { title: 'Turn a recording into text', code: `${cli} --audio talk.wav` },
      { title: 'Read a text aloud', code: `${cli} --tts "Hello there." -o hello.wav` },
    ]
    case 'omni': return [
      { title: 'Chat in your browser', code: `${server}${room}`, after: browser },
      { title: 'Ask, and hear the answer', code: `${cli} -p "What is the capital of France?" --speak reply.wav` },
      { title: 'Ask about a video, sound included', code: `${cli} --video clip.mp4 -p "What is said?"` },
    ]
    case 'transcribe': return [
      { title: 'Turn a recording into text', code: `${cli} --audio talk.wav` },
      { title: 'Serve it to your own programs', code: server },
    ]
    case 'paint': return [
      { title: 'Make a picture', code: `${cli}${lora ? ' --steps 4 --cfg-scale 1' : ''} -p "a red fox in the snow" -o fox.png` },
      { title: 'Serve it to other programs', code: server, ...(lora ? { after: 'Set 4 steps and a CFG scale of 1 in the program that asks.' } : {}) },
    ]
    case 'embed': return [{ title: 'Start it', code: `${server} --embedding` }]
    case 'rerank': return [{ title: 'Start it', code: `${server} --rerank` }]
    case 'decide': return [{ title: 'Start it', code: server }]
  }
}
