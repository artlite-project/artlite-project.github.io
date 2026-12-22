/** Every option of the five tools, the server's routes and the environment variables: src/data/options.json. */
import json from '../data/options.json'

export interface Option { flags: string[]; value: string | null; default: string | null; env: string | null; text: string; tags: string[] }
export interface Tool { tool: string; usage: string; about: string; groups: { name: string; options: Option[] }[] }
export interface Route { route: string; method: string; aliases: string[]; text: string; api: string }
export const TOOLS = json.tools as unknown as Tool[]
export const ROUTES = json.routes as unknown as Route[]
export const ENVIRONMENT = json.environment as { name: string; default: string | null; text: string }[]
export const CACHE_COMMANDS = json.cache_commands as { cmd: string; text: string }[]

export const takes = (tool: string, flag: string): boolean => !!TOOLS.find((t) => t.tool === tool)?.groups.some((g) => g.options.some((x) => x.flags.includes(flag)))

export function optionOf(tool: string, flag: string): Option {
  const o = TOOLS.find((t) => t.tool === tool)?.groups.flatMap((g) => g.options).find((x) => x.flags.includes(flag))
  if (!o) throw new Error(`${tool} has no option ${flag}`)
  return o
}
