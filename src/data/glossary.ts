/** The words a newcomer meets, in plain English: the pop-ups of <Term> and the list on the help page. */
export const WORDS = {
  token: ['Token', 'A piece of text, about three quarters of a word. Models read and write in tokens. You read about five tokens a second.'],
  context: ['Context', 'Everything a model can see at once: your messages, its answers and the files you gave it. It is counted in tokens.'],
  npu: ['NPU', 'A small processor inside your main processor, made for the arithmetic of AI. The one Artlite uses has 32 cores.'],
  gpu: ['Graphics chip', 'The part of your processor that draws the screen. It can run AI models too, and draws more power than the NPU while it does.'],
  b: ['4B, 9B, 27B', 'The size of a model in billions of numbers. Larger models know more and answer more slowly.'],
  moe: ['Mixture of experts', 'A model built from many small experts, of which only a few work on each word. It knows as much as a large model and answers as fast as a small one. Names like 35B-A3B mean 35 billion numbers with 3 billion at work.'],
  quant: ['Quantization', 'Rounding the numbers of a model so that it takes less memory. A Q4 file keeps about 4 bits of every number instead of 16. Q8 is larger and closer to the original.'],
  gguf: ['GGUF', 'The file format of llama.cpp. Most open models can be downloaded in it, and Artlite reads it as it is.'],
  prompt: ['Prompt', 'What you send to the model: your question, and everything that comes with it.'],
  drafter: ['Drafter', 'A small helper that guesses the next few words. The model checks all the guesses in one go and keeps the right ones, so the text is its own and comes out faster.'],
  thinking: ['Thinking', 'Some models write notes to themselves before they answer. It takes longer and helps with hard questions.'],
  mmproj: ['Vision file', 'A second file, called mmproj, that lets a model look at pictures. For some models it also holds the ears.'],
  lora: ['LoRA', 'A small add-on file that changes how a model works, such as the style of its pictures.'],
  embedding: ['Embedding', 'A list of numbers that stands for the meaning of a text. Texts that mean similar things get similar lists, which is how search by meaning works.'],
  reranker: ['Reranker', 'A model that reads a question and a passage and says how well they fit. It puts search results in the right order.'],
  server: ['Server', 'A program that waits for requests from other programs. Artlite’s runs on your own PC, and only your PC can reach it until you say otherwise.'],
  api: ['API', 'The way programs talk to each other. Artlite’s server understands the ones of OpenAI and Anthropic.'],
  terminal: ['Terminal', 'The window where you type commands. On Windows it is the app called Terminal or PowerShell.'],
} as const satisfies Record<string, readonly [string, string]>
export type Word = keyof typeof WORDS
