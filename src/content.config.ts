import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

/** The guides: one MDX file each. `title` may set words in *asterisks* thin; `nav` is the name in the menus. */
const guides = defineCollection({
  loader: glob({ pattern: '*.mdx', base: './src/content/guides' }),
  schema: z.object({
    title: z.string(),
    nav: z.string(),
    description: z.string().max(170),
    icon: z.string(),
    hue: z.number().optional(),
    group: z.enum(['do', 'tune', 'share']),
    order: z.number(),
    next: z.array(z.string()).max(3).default([]),
  }),
})
export const collections = { guides }
