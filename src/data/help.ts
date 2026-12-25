/** Questions people ask, with short answers (HTML). Facts: Artlite's docs, its issues and discussions. `os`: only there. */
import { SITE } from '../lib/site'

export interface Answer { id: string; q: string; a: string; os?: 'Linux' | 'Windows 11' }
export interface Topic { id: string; name: string; items: Answer[] }

const issues = `${SITE.repo}/issues`

export const HELP: Topic[] = [
  {
    id: 'before', name: 'Before you start', items: [
      { id: 'npu', q: 'Does my PC have the right NPU?', a: 'Artlite needs an XDNA 2 NPU, which the Ryzen AI 300, Ryzen AI 400 and Ryzen AI Max processors have. <a href="/#check">The check on the front page</a> looks for yours. The Ryzen 7040, 8040 and 200 have an older NPU that Artlite cannot use.' },
      { id: 'systems', q: 'Which operating systems does it run on?', a: 'Linux and Windows 11. On both you build it on your own PC, which takes a few commands. <a href="/start/">Get started</a> has them.' },
      { id: 'linux-driver', q: 'Which driver do I need on Linux?', a: 'Linux 6.14 and newer have it built in. On an older one, install <a href="https://github.com/amd/xdna-driver">AMD’s driver</a>. You do not need XRT or any other AMD software.' },
      { id: 'memory', q: 'How much memory do I need?', a: 'With 16 GB you can run most of the models, with 32 GB all of them. <a href="/models/">The list of models</a> shows what fits your PC.' },
      { id: 'cost', q: 'What does it cost?', a: 'Nothing. Artlite is free software under the LGPL 2.1 or later. The models come from others and have their own licenses, which you find where you download them.' },
      { id: 'private', q: 'Does anything leave my PC?', a: 'No. The model runs on your NPU, and there is no account and no tracking. Artlite downloads one thing by itself: the page of the web chat, when the server starts for the first time. Only your own PC can reach the server until you <a href="/guides/share/">open it to others</a>.' },
    ],
  },
  {
    id: 'models', name: 'Models', items: [
      { id: 'which', q: 'Which model should I take?', a: '<a href="/models/gemma-4-e4b/">Gemma 4 E4B</a> to begin with. <a href="/models/qwen4-35b-a3b/">Qwen4</a> knows much more and wants 24 GB of memory or more. For coding agents, take <a href="/models/qwen3.6-35b-a3b/">Qwen3.6 35B-A3B</a>.' },
      { id: 'folder', q: 'Where do the files go?', a: 'Into <code>.artlite/models</code> in your home folder, sorted as on Hugging Face: the account, the repository, the file. The download commands on this site put them there. <a href="/guides/memory/#keep-the-files-on-another-drive">Another drive</a> works too.' },
      { id: 'own-gguf', q: 'Can I use the GGUF files I already have?', a: 'Yes, if Artlite supports the model. Give <code>-m</code> the path of the file. The page of each model lists the files that were tested.' },
      { id: 'q4nx', q: 'Can I use my FastFlowLM or OpenFlowLM models?', a: 'No, Artlite does not read q4nx files. They are made from GGUF files, so you can usually download the same model as a GGUF.' },
      { id: 'too-large', q: 'Can I run a model that is larger than my memory?', a: 'Three of them: Qwen4, Qwen3.6 35B-A3B and Occamy 1.0. Artlite keeps as many of their experts in memory as fit and reads the others from the disk. It does so by itself. <a href="/guides/memory/#run-a-model-that-is-larger-than-your-memory">How it works</a>' },
      { id: 'helper', q: 'Do I have to choose a drafter?', a: 'No. The download commands on this site put it where Artlite looks, and Artlite uses it by itself. For a file you keep somewhere else, add <code>-md</code> and its path. <a href="/guides/speed/#keep-the-drafter">What a drafter does</a>' },
      { id: 'lora', q: 'Can I add a LoRA?', a: `To MOSS-Image, yes: <a href="/guides/image-generation/#add-a-style-or-a-character">the picture guide</a> shows how. Language models do not take one yet. You can follow the wish <a href="${SITE.repo}/discussions/44">on GitHub</a>.` },
      { id: 'missing', q: 'Can you add my favorite model?', a: `Ask for it <a href="${issues}">on GitHub</a>. Most of the models here began with such a request.` },
    ],
  },
  {
    id: 'speed', name: 'Speed', items: [
      { id: 'first-start', q: 'Why does the first start take so long?', a: 'Artlite makes the programs for your model and your NPU, which takes from a few seconds to a few minutes. It keeps them, so the next start is quick. After an update of Artlite it may have to make them again.' },
      { id: 'gpu', q: 'Is the NPU faster than the graphics chip?', a: 'At reading, often. At writing, no. With the NPU, your processor uses less energy for both, and the graphics chip stays free. A whole laptop still uses more energy when the NPU writes, because writing takes longer there. <a href="/benchmarks/#npu-or-gpu">See the numbers</a>' },
      { id: 'uses-gpu', q: 'Does Artlite use the graphics chip too?', a: 'No. The model runs on the NPU, and the processor does a little of the work around it.' },
      { id: 'short', q: 'Why is the speed for a short question so low?', a: 'Reading a few words takes about as long as reading a hundred, so the number of tokens a second looks small. It says little about your NPU. <code>artlite-bench</code> measures it properly.' },
      { id: 'windows-slow', q: 'Is it slower on Windows?', a: `Reading is: a long prompt can take about twice as long as on Linux. Writing loses much less. The reason is known, and <a href="${issues}/23">the work on it</a> is public.` },
      { id: 'prochot', q: 'artlite-bench warns about PROCHOT', a: 'Your laptop tells its processor to slow down, often to protect the power supply and not because it is hot. The NPU then runs at its lowest speed for a moment. Artlite notices this at the first prompt and works at a pace that loses less.' },
      { id: 'power', q: 'Do I have to set a power mode?', a: 'No. On Windows, <code>artlite-cli</code> and <code>artlite-server</code> switch the NPU to its performance mode when they start, unless you have chosen a mode yourself. On Linux the normal mode is fast.' },
    ],
  },
  {
    id: 'daily', name: 'Every day', items: [
      { id: 'agents', q: 'Does it work with Claude Code, Codex and opencode?', a: 'Yes. Each of them fixed a bug in a real Python package with Qwen3.6 35B. <a href="/guides/coding-agents/">The guide</a> has the settings.' },
      { id: 'programs', q: 'How do I connect my own program?', a: 'Start <code>artlite-server</code> and give the program the address <code>http://127.0.0.1:8080/v1</code>. Whatever works with OpenAI’s API should work with it.' },
      { id: 'switch', q: 'Can I switch between models?', a: 'Yes. Start <code>artlite-server</code> without naming a model, and pick one in the web chat. <a href="/guides/several-models/">More about it</a>' },
      { id: 'phone', q: 'Can I use it from my phone?', a: 'Yes, in the same network. <a href="/guides/share/">Sharing</a> shows how to open the server and protect it with a key.' },
      { id: 'update', q: 'How do I update Artlite?', a: 'Run <code>git pull</code> and <code>uv sync --no-dev</code> in its folder. On Windows, set <code>XILINX_XRT</code> for the second one, as when you installed it. <a href="/start/#update">The commands</a>' },
      { id: 'disk', q: 'What does it keep on my disk?', a: 'Your models in <code>.artlite/models</code>, and the programs it made for them in <code>.cache/artlite</code>, both in your home folder. It removes programs that were not used for 30 days. <code>artlite-cache</code> shows and cleans them.' },
      { id: 'remove', q: 'How do I remove it?', a: 'Delete three folders: Artlite’s own, <code>.cache/artlite</code> and <code>.artlite</code> in your home folder. The last one holds your models.' },
    ],
  },
  {
    id: 'errors', name: 'Errors', items: [
      { id: 'no-accel0', q: 'There is no accel0 in /dev/accel', os: 'Linux', a: 'The driver is not loaded. Run <code>sudo modprobe amdxdna</code>, then <code>sudo dmesg | grep amdxdna</code>, which says what is missing. Linux before 6.14 needs <a href="https://github.com/amd/xdna-driver">AMD’s driver</a>.' },
      { id: 'permission', q: 'Permission denied', os: 'Linux', a: 'Your user is not in the group <code>render</code> yet. Run <code>sudo usermod -aG render $USER</code>, then log out and in again.' },
      { id: 'memlock', q: 'Cannot allocate memory, or Operation not permitted', os: 'Linux', a: 'Linux limits how much memory a program may lock, and <code>ulimit -l</code> must say <code>unlimited</code>. <a href="/start/#prepare">The first step of the installation</a> raises the limit. A terminal or tmux that was open before keeps the old one, and a systemd service needs <code>LimitMEMLOCK=infinity</code>.' },
      { id: 'iommu', q: 'SVA bind device failed', os: 'Linux', a: 'The IOMMU is off, often because of <code>amd_iommu=off</code> on the kernel’s command line. The NPU needs it. Remove that option and restart. <code>iommu=pt</code> is fine.' },
      { id: 'xrt-missing', q: 'XRT not found', os: 'Windows 11', a: '<code>XILINX_XRT</code> does not point to the folder with <code>include</code> and <code>lib</code> in it. With the commands of this site that is <code>C:\\Xilinx\\XRT</code>.' },
      { id: 'xrt-core', q: 'No such library xrt_core.dll', os: 'Windows 11', a: '<code>XILINX_XRT</code> is still set. It is for building only. Run <code>Remove-Item Env:XILINX_XRT</code>, or open a new terminal.' },
      { id: 'timeout', q: 'DispatchError with the state TIMEOUT', a: `The driver stopped a job that hung. Please <a href="${issues}">open an issue</a> with the lines below the error. They say where it stopped.` },
      { id: 'reset', q: 'The whole PC restarts while the NPU and the graphics chip are busy', a: `This happens on some PCs with a Ryzen AI Max and comes from <a href="https://github.com/ROCm/TheRock/issues/8709">a fault in the processor</a>, not from Artlite. On Linux, <code>sudo scripts/fclk-hold hold</code> in Artlite’s folder stopped it in our tests, though not on every PC. On Windows, update AMD’s driver and the BIOS. <a href="${SITE.docs}docs/install.md#strix-halo-resets-under-npu-and-igpu-load">All that is known</a>` },
      { id: 'pages', q: 'artlite-probe says “host buffers: 4 KB pages”', os: 'Linux', a: 'Large memory pages are off, which slows the NPU down. <code>echo madvise | sudo tee /sys/kernel/mm/transparent_hugepage/enabled</code> turns them on until the next restart.' },
      { id: 'stale', q: 'A warning about the version of mlir_aie or llvm_aie', a: 'Artlite was updated, but its compilers were not. Run <a href="/start/#update">the update commands</a> again.' },
      { id: 'not-found', q: 'A program says “model not found”', a: 'It asked for a name the server does not know. Open <code>http://127.0.0.1:8080/v1/models</code> and copy a name from there into the program. A server that you start with <code>-m</code> and one model answers to any name.' },
    ],
  },
]
export const answer = (id: string): Answer => {
  const a = HELP.flatMap((t) => t.items).find((x) => x.id === id)
  if (!a) throw new Error(`no answer ${id} in help.ts`)
  return a
}
