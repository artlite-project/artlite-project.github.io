import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import svelte from '@astrojs/svelte'
import { SHIKI } from './src/lib/code.mjs'

export default defineConfig({
  site: 'https://artlite-project.github.io',
  trailingSlash: 'always',
  integrations: [mdx(), svelte(), sitemap()],
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  markdown: { shikiConfig: SHIKI },
})
