/** The memory of the visitor's PC in GB: one value for every board of the site, kept for the next page and visit. */
const KEY = 'ram'
let gb = $state(24)
let known = false

export const PC_LEAST = 12, PC_MOST = 32
export const pc = {
  get gb(): number { return gb },
  set gb(v: number) {
    gb = Math.min(PC_MOST, Math.max(PC_LEAST, Math.round(v)))
    try { localStorage.setItem(KEY, String(gb)) } catch {}
  },
}
/** Call once a component has mounted: the saved value, else the browser's own figure where it gives one. */
export function recall(): void {
  if (known) return
  known = true
  let v = 0
  try { v = Number(localStorage.getItem(KEY)) } catch {}
  v ||= (navigator as { deviceMemory?: number }).deviceMemory ?? 0
  if (v >= 12) gb = Math.min(PC_MOST, Math.round(v))
}
