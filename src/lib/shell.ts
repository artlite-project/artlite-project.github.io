import { COLOUR, words } from './code.mjs'

/** The words of a shell command, coloured as the pages' code blocks (light, dark). */
export interface Part { text: string; light: string; dark: string }
export const BLOCK = `--shiki-light:${COLOUR.plain[0]};--shiki-dark:${COLOUR.plain[1]}`

export function command(line: string): { space: boolean; tokens: Part[] }[] {
  let first = true
  return words((line.match(/"[^"]*"|\s+|[^\s"]+/g) ?? []).flatMap((t): Part[] => {
    const as = (text: string, kind: keyof typeof COLOUR): Part => ({ text, light: COLOUR[kind][0]!, dark: COLOUR[kind][1]! })
    if (/^\s+$/.test(t)) return [as(t, 'plain')]
    if (first) { first = false; return [as(t, 'command')] }
    if (/^--?[a-z]/.test(t)) return [as(t, 'option')]
    return t.split(/(\$HOME)/).filter(Boolean).map((x) => as(x, x === '$HOME' ? 'plain' : 'text'))
  }))
}
