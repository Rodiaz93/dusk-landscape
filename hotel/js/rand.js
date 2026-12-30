// Everything in the hotel comes from its address: the same room is the same room for everyone.

export const hash = (a, b = 0) => {
  let h = (a ^ Math.imul(b + 0x9e3779b9, 0x85ebca6b)) >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return (h ^ (h >>> 16)) >>> 0
}

export const hashText = text => {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  }
  return hash(h >>> 0, text.length)
}

/** A small seeded generator: r() in [0,1), and the usual helpers. */
export const rng = seed => {
  let a = seed >>> 0
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  r.range = (lo, hi) => lo + (hi - lo) * r()
  r.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * r())
  r.pick = list => list[Math.floor(r() * list.length)]
  r.chance = p => r() < p
  r.sign = () => (r() < 0.5 ? -1 : 1)
  r.shuffle = list => {
    const out = [...list]
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1))
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }
  return r
}

export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v)
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (lo, hi, v) => {
  const t = clamp((v - lo) / (hi - lo))
  return t * t * (3 - 2 * t)
}
export const TAU = Math.PI * 2

// One dimension: smooth random values on the integers, about -1 to 1.
const LINE = new Float32Array(4096)
{
  const r = rng(77)
  for (let i = 0; i < LINE.length; i++) LINE[i] = r() * 2 - 1
}
export const noise1 = x => {
  const i = Math.floor(x)
  const f = x - i
  const u = f * f * (3 - 2 * f)
  const a = LINE[i & 4095]
  return a + (LINE[(i + 1) & 4095] - a) * u
}

// Two dimensions: one wrapped tile of value noise, read with smoothing.
const SIZE = 256
const MASK = SIZE - 1
const TILE = new Float32Array(SIZE * SIZE)
{
  const r = rng(4242)
  for (let i = 0; i < TILE.length; i++) TILE[i] = r() * 2 - 1
}
export const noise2 = (x, y) => {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const fx = x - xi
  const fy = y - yi
  const u = fx * fx * (3 - 2 * fx)
  const v = fy * fy * (3 - 2 * fy)
  const y0 = (yi & MASK) << 8
  const y1 = ((yi + 1) & MASK) << 8
  const x0 = xi & MASK
  const x1 = (xi + 1) & MASK
  const a = TILE[y0 | x0]
  const b = TILE[y0 | x1]
  const c = TILE[y1 | x0]
  const d = TILE[y1 | x1]
  const top = a + (b - a) * u
  return top + (c + (d - c) * u - top) * v
}

/** One raw value from the tile, for texture too small to need smoothing. */
export const speck = (x, y) => TILE[((Math.floor(y) & MASK) << 8) | (Math.floor(x) & MASK)]
/** Falls from 1 toward 0 much as exp(-q) does, for less work. */
export const fall = q => 1 / (1 + q * (1 + q * (0.5 + q * 0.17)))
