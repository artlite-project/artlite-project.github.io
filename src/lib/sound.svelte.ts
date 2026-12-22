/** One sound at a time on the page; `t` follows the one that plays. */
export class Sound {
  t = $state(0)
  playing = $state(false)
  #audio: HTMLAudioElement | null = null
  #raf = 0
  constructor(readonly src: string, readonly seconds: number) {}

  #get(): HTMLAudioElement {
    if (this.#audio) return this.#audio
    const a = new Audio(this.src)
    a.preload = 'auto'
    a.addEventListener('play', () => { this.playing = true; document.dispatchEvent(new CustomEvent('sound', { detail: this })); this.#follow() })
    a.addEventListener('pause', () => { this.playing = false })
    a.addEventListener('ended', () => { this.playing = false; this.t = 0; a.currentTime = 0 })
    document.addEventListener('sound', (e) => { if ((e as CustomEvent).detail !== this) a.pause() })
    return (this.#audio = a)
  }
  #follow = () => {
    if (!this.#audio || !this.playing) return
    this.t = this.#audio.currentTime
    this.#raf = requestAnimationFrame(this.#follow)
  }
  /** play() also fails where the sound is stopped before it has loaded. Where it does not load, the next press tries again. */
  #play(a: HTMLAudioElement): void {
    a.play().catch(() => { if (a.error) { a.pause(); this.playing = false; this.#audio = null } })
  }
  toggle(): void {
    const a = this.#get()
    if (a.paused) this.#play(a)
    else a.pause()
  }
  seek(t: number): void {
    const a = this.#get()
    this.t = a.currentTime = Math.max(0, Math.min(this.seconds, t))
    if (a.paused) this.#play(a)
  }
  /** Also runs on the server, where there is no sound to stop. */
  stop(): void { if (this.#audio) { cancelAnimationFrame(this.#raf); this.#audio.pause() } }
}
