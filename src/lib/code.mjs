/** Blocks of code: the colours (light, dark; at least 4.5:1 on `--code`) and the words of commands, for Shiki and for the islands (shell.ts). */
export const COLOUR = {
  plain: ['#0f1620', '#eef3f9'],
  comment: ['#58677b', '#8a9aae'],
  text: ['#1f4b70', '#a9cdf2'],
  option: ['#1a5bb5', '#7db4fa'],
  command: ['#6a3fc0', '#c3a5ff'],
  keyword: ['#a02a6c', '#f08fc0'],
}

/** TextMate scopes; the later and the longer one wins. */
const SCOPES = {
  text: ['string', 'punctuation.definition.string', 'string.unquoted'],
  option: ['constant', 'variable.language', 'support.constant', 'support.type.property-name', 'keyword.other.definition.ini', 'variable.other.key.toml', 'constant.other.option', 'variable.parameter.function-call'],
  command: ['entity.name.function', 'entity.name.command', 'support.function', 'meta.function-call.generic', 'entity.name.section', 'entity.name.tag'],
  keyword: ['keyword', 'storage'],
  plain: ['keyword.operator.assignment', 'punctuation', 'variable.other', 'punctuation.definition.variable'],
  comment: ['comment', 'punctuation.definition.comment'],
}

const theme = (type, i) => ({
  name: `artlite-${type}`,
  type,
  colors: { 'editor.background': ['#eaeff6', '#141c28'][i], 'editor.foreground': COLOUR.plain[i] },
  tokenColors: Object.entries(SCOPES).map(([kind, scope]) => ({ scope, settings: { foreground: COLOUR[kind][i] } })),
})
const THEMES = { light: theme('light', 0), dark: theme('dark', 1) }

/** The tokens of a line ({ text, ... }) as words: a command wraps between its words (base.css `.w`). White space is a word of its own. */
export function words(tokens) {
  const all = []
  let open = false
  for (const t of tokens) for (const text of t.text.split(/(\s+)/)) {
    if (!text) continue
    const space = /^\s/.test(text)
    if (space || !open) all.push({ space, tokens: [] })
    all.at(-1).tokens.push({ ...t, text })
    open = !space
  }
  return all
}

/** The options of every highlighter: Shiki's themes, and the words of commands. */
export const SHIKI = {
  themes: THEMES,
  defaultColor: false,
  transformers: [{
    name: 'words',
    line(node) {
      if (this.options.lang !== 'bash' && this.options.lang !== 'powershell') return
      const tokens = node.children.map((el) => ({ el, text: el.children[0].value }))
      node.children = words(tokens).map((w) => (w.space
        ? { type: 'text', value: w.tokens[0].text }
        : { type: 'element', tagName: 'span', properties: { class: 'w' }, children: w.tokens.map((t) => ({ ...t.el, children: [{ type: 'text', value: t.text }] })) }))
    },
  }],
}
