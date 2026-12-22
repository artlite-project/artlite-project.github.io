import { defineMiddleware } from 'astro:middleware'

/** What a page's text is made of: elements whose text stays as it is, tags, and the text between them. */
const PARTS = /<(script|style|pre|code|svg|textarea)\b[^]*?<\/\1>|<[^>]+>|[^<]+/g
/** A number and its unit stay on one line. */
const units = (text: string) => text.replace(/(\d) (?=(?:GB|MB|KB|kB|ms|s|W|J|px|tokens?|seconds?|minutes?|pages?|times)\b)/g, '$1\u00a0')
/** Inline code stays on one line too (base.css); a long one may wrap. */
const long = (html: string) => html.replace(/<code( data-astro-[^\s>]+)?>([^<]{23,})<\/code>/g, '<code class="long"$1>$2</code>')

export const onRequest = defineMiddleware(async (_, next) => {
  const page = await next()
  if (!page.headers.get('content-type')?.startsWith('text/html')) return page
  return new Response(long((await page.text()).replace(PARTS, (part) => (part[0] === '<' ? part : units(part)))), page)
})
