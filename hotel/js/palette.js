// A few inks and an 8x8 screen of dots. Any color becomes the two inks that mix nearest to it.

import { clamp, lerp } from './rand.js'

export const rgb = hex => {
  const n = parseInt(hex.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}
export const hex = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')
export const mix = (a, b, t) => {
  const x = rgb(a)
  const y = rgb(b)
  return hex([lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)])
}
export const shade = (c, t) => (t < 0 ? mix(c, '#080508', -t) : mix(c, '#fff4e4', t))
export const alpha = (c, a) => {
  const [r, g, b] = rgb(c)
  return `rgba(${r},${g},${b},${a})`
}
export const luma = c => {
  const [r, g, b] = rgb(c)
  return (r * 0.3 + g * 0.59 + b * 0.11) / 255
}

export const BAYER = new Uint8Array(64)
for (let y = 0; y < 8; y++) {
  for (let x = 0; x < 8; x++) {
    let v = 0
    for (let bit = 0; bit < 3; bit++) {
      const bx = (x >> bit) & 1
      const by = (y >> bit) & 1
      v |= ((bx ^ by) << 1 | by) << (2 * (2 - bit))
    }
    BAYER[y * 8 + x] = v
  }
}

const packed = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r

const MORNING = ['#1c2748', '#4c5f96', '#b98a9c', '#f6b98a', '#ffe2a8', '#fffaf0'].map(rgb)
/** The same ink with the sun up: blue in the darks, gold in the lights. */
export const morningOf = (ink, amount = 0.62) => {
  const at = clamp(luma(ink) * 1.12) * (MORNING.length - 1)
  const i = Math.min(MORNING.length - 2, Math.floor(at))
  const f = at - i
  const a = MORNING[i]
  const b = MORNING[i + 1]
  return mix(ink, hex([0, 1, 2].map(k => lerp(a[k], b[k], f))), amount)
}

export class Palette {
  constructor(inks, morning = inks.map(c => morningOf(c)), isCoarse = false) {
    // Rooms have more inks and flicker more, so they round colors harder and remember them sooner.
    this.mask = isCoarse ? 0b111110111110111110 : 0b111111111111111111
    this.inks = inks
    this.colors = inks.map(rgb)
    this.morning = morning
    this.table = new Uint8Array(262144)
    this.a = new Uint8Array(262144)
    this.b = new Uint8Array(262144)
    this.packed = new Int32Array(inks.length)
    this.setDawn(0)
  }

  /** 0 is dusk and 1 is morning. Only the inks change, so every dot stays where it is. */
  setDawn(amount) {
    if (amount === this.dawn) return
    this.dawn = amount
    this.inks.forEach((c, i) => {
      this.packed[i] = packed(...rgb(mix(c, this.morning[i], clamp(amount))))
    })
  }

  /** Finds two inks and how many dots of 64 the second one takes, then remembers them. */
  fill(key) {
    const r = ((key >> 12) & 63) * 4.048
    const g = ((key >> 6) & 63) * 4.048
    const b = (key & 63) * 4.048
    const { colors } = this
    let best = Infinity
    let bi = 0
    let bj = 0
    let bm = 0
    for (let i = 0; i < colors.length; i++) {
      const p = colors[i]
      for (let j = i; j < colors.length; j++) {
        const q = colors[j]
        const dr = q[0] - p[0]
        const dg = q[1] - p[1]
        const db = q[2] - p[2]
        const len = dr * dr * 0.35 + dg * dg * 0.5 + db * db * 0.15
        let m = 0
        if (len > 0) {
          m = clamp(((r - p[0]) * dr * 0.35 + (g - p[1]) * dg * 0.5 + (b - p[2]) * db * 0.15) / len)
          m = Math.round(m * 64) / 64
        }
        const er = p[0] + dr * m - r
        const eg = p[1] + dg * m - g
        const eb = p[2] + db * m - b
        // Two far inks make a coarse mix, so a near pair wins when it is almost as close.
        const e = er * er * 0.35 + eg * eg * 0.5 + eb * eb * 0.15 + len * m * (1 - m) * 0.09
        if (e < best) {
          best = e
          bi = i
          bj = j
          bm = m
        }
      }
    }
    this.a[key] = bi
    this.b[key] = bj
    this.table[key] = 1 + Math.round(bm * 64)
    return this.table[key]
  }

  /** Turns the pixels of a box from colors to dots of ink. */
  ink(source, target, width, x0, y0, x1, y1) {
    const { table, a, b, packed: inks, mask } = this
    for (let y = y0; y < y1; y++) {
      const row = (y & 7) << 3
      let i = y * width + x0
      for (let x = x0; x < x1; x++, i++) {
        const v = source[i]
        const key = (((v & 0xfc) << 10) | ((v >> 4) & 0xfc0) | ((v >> 18) & 63)) & mask
        const dots = table[key] || this.fill(key)
        target[i] = inks[BAYER[row | (x & 7)] < dots - 1 ? b[key] : a[key]]
      }
    }
  }
}

/** 256 packed colors along a gradient of [position, hex] stops. */
export const ramp = stops => {
  const out = new Int32Array(256)
  for (let i = 0; i < 256; i++) {
    const t = i / 255
    let k = 0
    while (k < stops.length - 2 && t > stops[k + 1][0]) k++
    const [p0, c0] = stops[k]
    const [p1, c1] = stops[k + 1] ?? stops[k]
    const f = p1 === p0 ? 0 : clamp((t - p0) / (p1 - p0))
    const a = rgb(c0)
    const b = rgb(c1)
    out[i] = packed(Math.round(lerp(a[0], b[0], f)), Math.round(lerp(a[1], b[1], f)), Math.round(lerp(a[2], b[2], f)))
  }
  return out
}
