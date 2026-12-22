/** Plays the tile pictures marked with `data-play`: once around for a few seconds, then back to the picture at rest. */
import { ART, type ArtName, paint, tilesOf } from './tiles'

const PLAY_MS = 5200
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const start = (svg: SVGSVGElement) => {
    if (svg.dataset.playing) return
    svg.dataset.playing = ''
    const art = ART[svg.dataset.play as ArtName] as { frames: readonly (readonly [string, string, string, string])[]; ms: number; once?: boolean }
    const rects = [...svg.querySelectorAll('rect')], hue = svg.dataset.hue!
    const show = (i: number) => tilesOf(art.frames[i]!).forEach((t, k) => { rects[k]!.style.fill = paint(hue, t.v, t.s) })
    const rounds = art.once ? 1 : Math.max(1, Math.round(PLAY_MS / (art.ms * art.frames.length)))
    let n = 0
    const timer = setInterval(() => {
      n++
      if (n < rounds * art.frames.length) return show(n % art.frames.length)
      clearInterval(timer)
      show(0)
      delete svg.dataset.playing
    }, art.ms)
  }
  const seen = new IntersectionObserver((all) => {
    for (const e of all) if (e.isIntersecting) { seen.unobserve(e.target); start(e.target as SVGSVGElement) }
  }, { threshold: 0.6 })
  for (const svg of document.querySelectorAll<SVGSVGElement>('svg[data-play]')) {
    seen.observe(svg)
    ;(svg.closest('a, article, header') ?? svg).addEventListener('pointerenter', () => start(svg))
  }
}
