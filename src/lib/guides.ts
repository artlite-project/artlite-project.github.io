import { type CollectionEntry, getCollection } from 'astro:content'
import { hueOf } from './tiles'

export type Guide = CollectionEntry<'guides'>
export const GROUPS = [['do', 'What it can do'], ['tune', 'Make it yours'], ['share', 'More models, more people']] as const
export const guides = async (): Promise<Guide[]> => {
  const at = (g: Guide) => GROUPS.findIndex(([id]) => id === g.data.group) * 100 + g.data.order
  return (await getCollection('guides')).sort((a, b) => at(a) - at(b))
}
export const hueOfGuide = (g: Guide): number => g.data.hue ?? hueOf(g.data.icon)
/** "Let an agent *work*" with the marked words thin. */
export const thin = (title: string): string =>
  title.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`).replace(/\*([^*]+)\*/g, '<em>$1</em>')
export const plain = (title: string): string => title.replaceAll('*', '')
