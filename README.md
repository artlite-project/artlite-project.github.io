# artlite-project.github.io

The website of [Artlite](https://github.com/artlite-project/artlite), which runs AI models on the NPU of AMD Ryzen AI processors: <https://artlite-project.github.io/>.

It is a static site, made with [Astro](https://astro.build/) and a few interactive parts in [Svelte](https://svelte.dev/). It has no cookies and no tracking, and it loads nothing from other hosts.

## Run it on your PC

You need Node.js 24 or newer.

```bash
npm ci
npm run dev       # http://localhost:4321, follows your edits (all but the search)
npm run build     # the whole site in dist/, with its search index
npm run check     # after a build: the pages' commands, options, model files, JSON and links
npm run types     # the types of the code
npm run preview   # serves dist/
```

A push to `main` builds, checks and publishes the site. A pull request is built and checked.

## Where things are

| To change | Edit |
|---|---|
| a guide | `src/content/guides/<name>.mdx`. A new file becomes a new page, in the menus and in the search |
| the front page, the installation, "How it works" | `src/pages/` |
| an answer on the help page | `src/data/help.ts` |
| the explanation of a word (`<Term>`) | `src/data/glossary.ts` |
| an option, a route or a variable in the reference | `src/data/options.json` |
| a processor in the NPU check | `src/data/hardware.json` |
| the text of a model's page | `src/data/pages.json` |
| a model's one line in the lists | `src/data/blurbs.json` and `src/data/shorts.json` |
| a model's files, tasks and helpers | `src/data/models.json`, then `node scripts/hf-files.mjs` |
| what a model takes in memory | `src/data/memory.json` |
| the speeds in the charts | `src/data/bench/`, from Artlite's `docs/data/` (below) |
| colors, type, spacing | `src/styles/tokens.css` |
| the pictures that chats show for a link | nothing: `npm run og` draws them from the built pages |

`AGENTS.md` has the rules for texts, figures and code.

## Follow a change in Artlite

```bash
npm run data -- ../artlite             # the path of a checkout of Artlite
npm run data -- ../artlite --dry-run   # only the report
```

This copies the measurements in Artlite's `docs/data/`. It lists every number that changed, the texts here that quote it, and the options that only one side has. The charts follow by themselves. Read the listed texts and correct them by hand.

## Add a model

1. Add it to `src/data/models.json`. `start` marks the file that the site suggests first.
2. Run `node scripts/hf-files.mjs`. It gets the sizes and licenses from Hugging Face, and fails if a file does not exist.
3. Add its line to `blurbs.json` and `shorts.json`, and its page to `pages.json`.
4. Add its memory to `memory.json` (see "Memory" in `AGENTS.md`).
5. Run `npm run build && npm run check`, then `npm run og models/<slug>`.
