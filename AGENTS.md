# The website of Artlite

`README.md` says how to run the site and where each thing is. This file holds the rules.

## Who reads it

Someone with a Ryzen AI PC who may never have used a terminal, and developers who want a local server. The site is friendlier than Artlite's own docs, and it links to them for the details.

## Texts

- Plain English, present tense, short sentences, active voice. Say what the reader gets, then how.
- The first time a page uses a technical word, wrap it in `<Term is="...">`. Its explanation is in `src/data/glossary.ts`.
- Every fact comes from Artlite's docs or code. Every speed is a measurement, with its model. A speed that nobody measured does not go on the site, not even as an estimate.
- A model takes "about" so much memory, from `memory.json`. Its file's size is a different number: the file is what you download.
- No em dashes, no exclamation marks, no superlatives without a number.
- A command stands on one line and names files with `"$HOME/..."`, so it works in bash and in PowerShell. JSON for curl stands on one line too.
- The site suggests a model's `start` file unless the page says why another one fits better.

## Figures

- Few words, no footnotes, no disclaimers. Bars start at a common zero. The winner's ratio stands in bold: "Artlite 2.1× faster".
- A color belongs to an engine (`--c-artlite`, `--c-flm`, `--c-oflm`, `--c-llama`) or to a task (`--h-*`), and means the same on every page.
- Text is in the text colors, never in a bar's color.
- Tile pictures are drawn on the NPU's own grid, 8 columns of 4 cores: `src/lib/tiles.ts`.
- A figure that moves comes to rest by itself, and does not move at all with `prefers-reduced-motion`.

## Pages

- Use the tokens of `src/styles/tokens.css`. Every page works in light and dark, from 360 px up, with the keyboard, and with a screen reader. Text has a contrast of 4.5:1 or more.
- Only tables and blocks of code may scroll sideways, each in its own box.
- An animated figure hides its moving parts from screen readers and has its full text in a `.vh` element.

## Code

- Islands (`*.svelte`) get their data as props. They never import `src/lib/catalog.ts` or `src/lib/bench.ts`, which would send all the data to the browser. `lib/setup.ts`, `lib/memory.ts` and `lib/speeds.ts` are safe.
- A guide cannot put `client:*` on a component. Wrap the island in an `.astro` file under `src/components/guide/`.
- `src/lib/copy.ts` adds a copy button to every block of code. In an island, use `Command.svelte`, or `data-copy="no"` on the block.
- `src/lib/code.mjs` holds the colors of code and keeps the words of a command whole. `src/middleware.ts` lets only long inline code wrap.
- Two builds of the same sources give the same pages. Keep it so: no random ids, no dates.

## Memory

`memory.json` has, for each model, in GB (10⁹ bytes): what the program itself takes (`base`), the bytes per token of conversation (`token`), the part of it that stops growing where some layers look back only so far (`ring`), and for every file its weights as the NPU holds them (`gb`), the files beside it (`beside`) and, where experts can stay on the disk, their share (`experts`). `gb` of the model is the sum for its `start` file at 32,768 tokens.

To measure one, load it and read the last part of the line that `artlite-cli`, `artlite-bench` and `artlite-server` print: "3.0 GB of RAM, 3.3 at most". Take the first number at the default context, set `base` so that the sum is right, and set `how` to `measured`. The sum decides which PCs the site says a model fits: 4 GB stay free for the system.

## Before a commit

`npm run types && npm run build && npm run check`, then look at the changed pages in light, in dark and at 360 px.
