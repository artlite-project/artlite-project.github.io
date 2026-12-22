/**
 * The hero's picture: the NPU as a die shot. 8 columns; from the top 4 rows of cores, the row of memory tiles, the row
 * of interface tiles. Every tile has the thin-film colors of polished silicon, which move with the light (the pointer);
 * the cores also are an 8 x 4 display (tiles.ts). One full-screen triangle, no library.
 */
import { ART, type ArtName, type TileArt, level } from './tiles'

const VERT = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`

const FRAG = `#version 300 es
precision highp float;
uniform vec2 R, P;            // canvas px; the light, in die coordinates
uniform float T, D;           // seconds; 1 in the dark theme
uniform vec2 C[32];           // per core, from the top left: how lit, its hue
out vec4 o;
float rnd(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec3 enc(vec3 c) { c = clamp(c, 0., 1.); return mix(12.92 * c, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 lch(float l, float c, float h) {
  float a = c * cos(radians(h)), b = c * sin(radians(h));
  vec3 m = vec3(l + .3963377774 * a + .2158037573 * b, l - .1055613458 * a - .0638541728 * b, l - .0894841775 * a - 1.291485548 * b);
  m = m * m * m;
  return enc(vec3(4.0767416621 * m.x - 3.3077115913 * m.y + .2309699292 * m.z,
                  -1.2684380046 * m.x + 2.6097574011 * m.y - .3413193965 * m.z,
                  -.0041960863 * m.x - .7034186147 * m.y + 1.707614701 * m.z));
}
void main() {
  vec2 g = gl_FragCoord.xy / R * vec2(8., 6.), id = floor(g), f = fract(g) - .5;
  float row = 5. - id.y;
  bool core = row < 4., mem = row == 4.;
  vec2 b = vec2(.41); float r = .1;
  if (mem) { b.y = .3; r = .085; f.y -= .03; } else if (!core) { b.y = .15; r = .06; f.y -= .14; }
  float px = 8. / R.x, s = box(f, b, r), alpha = smoothstep(px * .75, -px * .75, s);
  if (alpha <= 0.) { o = vec4(0.); return; }

  vec2 w = (g - vec2(4., 3.)) / 4.;                                    // the die's center is 0
  float seed = rnd(id + 3.1);
  float film = dot(w - P, vec2(.92, .69)) + (seed - .5) * 1.5 + T * .1 + .35 * sin(length(w - P) * 2.2 - T * .17) + dot(f, vec2(.55, .8));
  vec2 q = f / b;
  float bank = core ? (q.x > .12 ? mod(floor((q.y + 1.) * 4.), 2.) * .1 + .16 : 0.) : mem ? mod(floor((q.x + 1.) * 4.), 2.) * .12 : 0.;
  film += bank;
  float up = fract(T * .22 + rnd(vec2(id.x, 7.)) * .35) * 11. - 2.5;     // data climbing the column
  float wave = exp(-pow((g.y - up) * .85, 2.));
  float v = sin(film * 1.9), v2 = sin(film * 1.3 + 1.7);

  vec2 c = core ? C[int(row) * 8 + int(id.x)] : vec2(0., 255.);
  float lit = c.x;
  vec2 n = vec2(dFdx(s), dFdy(s)); n = length(n) > 0. ? normalize(n) : vec2(0.);
  float edge = 1. - clamp(-s / .085, 0., 1.); edge *= edge;
  float face = dot(n, normalize(vec2(-.5, .85))), hi = edge * max(face, 0.), lo = edge * max(-face, 0.);
  float glint = pow(max(0., 1. - abs(dot(w - P, vec2(.617, 1.029)) - .1)), 6.);

  vec3 off, on, col;
  if (D < .5) {
    off = core ? lch(.948 + .016 * v2 - .012 * wave, .018 + .022 * wave, 258. + 96. * v) : lch(.922 + .018 * v2 - .02 * wave, .026 + .024 * wave, 258. + 96. * v);
    on = lch(.665 + .07 * v2 + .05 * wave, .165 + .02 * v, c.y + 36. * v);
    col = mix(off, on, lit) + hi * mix(.35, .38, lit) + glint * lit * .1 - lo * vec3(.13, .11, .08) * mix(.75, 1.3, lit) - bank * mix(.05, .15, lit);
  } else {
    off = core ? lch(.235 + .018 * v2 + .055 * wave, .024 + .03 * wave, 246. + 34. * v) : lch(.275 + .02 * v2 + .07 * wave, .034 + .035 * wave, 246. + 34. * v);
    on = lch(.70 + .075 * v2 + .05 * wave, .16 + .02 * v, c.y + 36. * v);
    col = mix(off, on, lit) + hi * mix(.09, .26, lit) + glint * lit * .12 - lo * mix(.04, .16, lit) - bank * mix(.03, .15, lit);
  }
  o = vec4(clamp(col, 0., 1.) * alpha, alpha);
}`

const nearest = (from: number, to: number): number => from + ((((to - from) % 360) + 540) % 360) - 180

export interface Die {
  /** Shows a picture in a hue; the tiles change from the bottom row up, as the data arrives. */
  show(art: ArtName, hue: number): void
  dark(on: boolean): void
  destroy(): void
}

/** Draws the die on `canvas`; null where WebGL 2 is missing. `still`: no motion, only the pictures at rest. */
export function mountDie(canvas: HTMLCanvasElement, opts: { still: boolean; dark: boolean; onfirst?: () => void }): Die | null {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return s
  }
  const prog = gl.createProgram()!
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.bindAttribLocation(prog, 0, 'a')
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0)
  const at = (n: string) => gl.getUniformLocation(prog, n)
  const uR = at('R'), uP = at('P'), uT = at('T'), uD = at('D'), uC = at('C[0]')

  const lit = new Float32Array(32), hue = new Float32Array(32).fill(255), out = new Float32Array(64)
  let art: TileArt = ART.chat, target = 255, since = 0, isDark = opts.dark
  let light = { x: -0.3, y: 0.4 }, aim = { ...light }, t = 4, last = 0, raf = 0, seen = true, first = true

  const frame = (now: number) => {
    raf = 0
    const dt = Math.min(0.1, last ? (now - last) / 1000 : 0.016)
    if (last && dt < 0.026 && !first) { schedule(); return }           // about 30 frames a second are enough
    last = now
    if (!opts.still) t += dt
    const age = now - since
    const n = art.frames.length
    const k = opts.still || art.ms === 0 ? 0 : art.once ? Math.min(n - 1, Math.floor(age / art.ms) + 1) % n || (age > art.ms * (n - 1) ? n - 1 : 0) : Math.floor(age / art.ms) % n
    const rows = art.frames[k] ?? art.frames[0]!
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 8; x++) {
        const i = y * 8 + x, wait = opts.still ? 0 : (3 - y) * 70 + ((x * 37) % 8) * 14
        if (age < wait) continue
        const goal = level(rows[y]![x]!), e = opts.still || first ? 1 : 1 - Math.exp(-dt * 16)
        if (goal > lit[i]! && lit[i]! < 0.2) hue[i] = target                // a dark tile lights up in the new hue
        hue[i] = nearest(target, hue[i]!) + (target - nearest(target, hue[i]!)) * e
        lit[i] = lit[i]! + (goal - lit[i]!) * e
      }
    light.x += (aim.x - light.x) * Math.min(1, dt * 3)
    light.y += (aim.y - light.y) * Math.min(1, dt * 3)
    for (let i = 0; i < 32; i++) { out[2 * i] = lit[i]!; out[2 * i + 1] = hue[i]! }
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(uR, canvas.width, canvas.height)
    gl.uniform2f(uP, light.x, light.y)
    gl.uniform1f(uT, t)
    gl.uniform1f(uD, isDark ? 1 : 0)
    gl.uniform2fv(uC, out)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (first) { first = false; opts.onfirst?.() }
    if (!opts.still) schedule()
  }
  const schedule = () => { if (!raf && seen && !document.hidden) raf = requestAnimationFrame(frame) }

  const size = new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.round(r.width * dpr))
    canvas.height = Math.max(1, Math.round(r.height * dpr))
    last = 0
    schedule()
  })
  size.observe(canvas)
  const view = new IntersectionObserver(([e]) => { seen = e!.isIntersecting; last = 0; schedule() })
  view.observe(canvas)
  const move = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    aim = { x: ((e.clientX - r.left) / r.width - 0.5) * 1.1, y: -((e.clientY - r.top) / r.height - 0.5) * 1.1 }
    aim.x = Math.max(-1.4, Math.min(1.4, aim.x))
    aim.y = Math.max(-1.2, Math.min(1.2, aim.y))
  }
  const wake = () => { last = 0; schedule() }
  if (!opts.still) addEventListener('pointermove', move, { passive: true })
  document.addEventListener('visibilitychange', wake)

  return {
    show(name, h) { art = ART[name]; target = h; since = performance.now(); last = opts.still ? 0 : last; schedule() },
    dark(on) { isDark = on; schedule() },
    destroy() {
      cancelAnimationFrame(raf)
      size.disconnect()
      view.disconnect()
      removeEventListener('pointermove', move)
      document.removeEventListener('visibilitychange', wake)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
