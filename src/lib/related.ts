/** Where a model's page leads: the guides for what it does, and the models its own text compares it with. */
import texts from '../data/pages.json'
import { mainTask } from './board'
import { MODELS, type Model, type Skill } from './catalog'
import { guides, hueOfGuide } from './guides'
import type { ArtName } from './tiles'

const GUIDE: Record<Skill, string> = {
  chat: 'chat', code: 'coding-agents', see: 'images-and-video', watch: 'images-and-video', transcribe: 'transcription', live: 'transcription', speak: 'voice', talk: 'voice',
  paint: 'image-generation', embed: 'search', rerank: 'search', decide: 'decisions',
}
export async function related(m: Model): Promise<{ guides: { id: string; nav: string; description: string; icon: ArtName; hue: number }[]; models: Model[] }> {
  const main = mainTask(m), all = await guides()
  const skills = [...m.tasks].sort((a, b) => +(GUIDE[b] === GUIDE[main as Skill]) - +(GUIDE[a] === GUIDE[main as Skill]))
  const ids = [...new Set([...skills.map((t) => GUIDE[t]), ...(m.thinks ? ['thinking'] : []), 'memory'])].slice(0, 2)
  const about = (texts as unknown as Record<string, { about: string }>)[m.slug]!.about
  const named = MODELS.filter((x) => x !== m && about.includes(x.name)).sort((a, b) => about.indexOf(a.name) - about.indexOf(b.name))
  const near = MODELS.filter((x) => x !== m && mainTask(x) === main).sort((a, b) => Math.abs(a.memory - m.memory) - Math.abs(b.memory - m.memory))
  return {
    guides: ids.map((id) => { const g = all.find((x) => x.id === id)!; return { id, nav: g.data.nav, description: g.data.description, icon: g.data.icon as ArtName, hue: hueOfGuide(g) } }),
    models: [...new Set([...named, ...near])].slice(0, 2),
  }
}
