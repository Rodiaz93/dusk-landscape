// The ground and the sky, pixel by pixel. A height is a sum of waves that never runs out of smaller ones,
// so a ridge is as crisp from far away as it is from the hotel's front steps.

import { clamp, fall, hash, noise1, noise2, smooth, speck, TAU } from './rand.js'

const LINE_LIT = 1.35

const waves = (x, s, { f, amp, seed, rough = 0.5, sharp = 0 }) => {
  let y = 0
  let a = amp
  let k = f
  for (let i = 0; i < 15 && a * s > 0.25; i++) {
    const n = noise1(x * k + seed * 13.7 + i * 71.3)
    y += a * (sharp > 0 ? n * (1 - sharp) + (0.55 - 1.3 * Math.abs(n)) * sharp : n)
    a *= rough
    k *= 2.03
  }
  return y
}

// The same grain at any zoom: specks a few pixels wide, whatever a pixel is worth.
const grain = (x, y, s) => {
  const k = 2 ** Math.floor(Math.log2(s) - 1)
  return speck(x * k, y * k) * 0.8
}

/** Levels the ground where a building stands. */
const level = (y, x, flat) => {
  if (flat === undefined) return y
  const k = 1 - smooth(flat.w, flat.w * 1.7, Math.abs(x - flat.x))
  return y + (flat.y - y) * k
}

/** Mountains and hills. Slopes that face the sun are lit, and folds run down them. */
export const ridge = o => {
  const { base, sun = 0, fade = 34, fold = 0.16, light = 1, dark = 0, snow = 0, edge = 1, peak } = o
  const bump = peak === undefined ? () => 0 : x => {
    let v = 0
    for (const [px, h, w] of peak) v = Math.max(v, h * (1 - smooth(0, w, Math.abs(x - px)) ** 0.8))
    return v
  }
  const top = (x, s) => level(base - bump(x) - waves(x, s, o), x, o.flat)
  return {
    ramp: o.ramp,
    top,
    shade(x, y, depth, s, slope) {
      if (edge > 0 && depth * s < LINE_LIT) return edge
      const facing = clamp(0.5 + slope * 0.9 * (sun >= x ? 1 : -1))
      const lean = slope > 0 ? -0.75 : 0.75
      const run = noise2((x + depth * lean) * fold + o.seed * 5.1, depth * fold * 0.32 + o.seed)
      const fine = noise2((x + depth * lean) * fold * 3.1, depth * fold * 0.9 + 9)
      const near = fall(depth / fade)
      let v = dark + light * (facing * (0.35 + 0.75 * near) * clamp(0.5 + run * 1.3 + fine * 0.35) + near * 0.16)
      if (snow > 0) v += snow * near * clamp(0.6 + run) * 0.6
      return clamp(v + grain(x, y, s) * 0.09)
    },
  }
}

/** Dunes, meadows, sea bed: a soft top and a slow gradient, with rows that follow it. */
export const hill = o => {
  const { base, fade = 40, light = 0.8, dark = 0.1, rows = 0, edge = 0.9 } = o
  return {
    ramp: o.ramp,
    top: (x, s) => level(base - waves(x, s, { rough: 0.32, ...o }), x, o.flat),
    shade(x, y, depth, s, slope) {
      if (edge > 0 && depth * s < LINE_LIT) return edge
      const near = fall(depth / fade)
      let v = dark + light * near * (0.65 + slope * 0.6)
      if (rows > 0) {
        const at = (x * 0.35 + depth * 1.9 + noise1(x * 0.05) * 3) * rows
        const width = s / rows
        v += Math.sin(at * TAU) * 0.13 * clamp((width - 2) / 4)
      }
      return clamp(v + noise2(x * 0.12, y * 0.34) * 0.07 + grain(x, y, s) * 0.09)
    },
  }
}

/** Heaped clouds. */
export const billow = o => {
  const { base, amp, f, seed, speed = 0, fade = 26 } = o
  const bump = (x, k, i) => Math.abs(Math.sin(x * k + i * 2.1 + seed)) ** 0.7
  return {
    ramp: o.ramp,
    moving: speed,
    top(x, s, t = 0) {
      const u = x + t * speed
      let y = 0
      let a = amp
      let k = f
      for (let i = 0; i < 9 && a * s > 0.3; i++) {
        y += a * (bump(u + noise1(u * k * 0.4 + i) * 3, k, i) - 0.4)
        a *= 0.46
        k *= 2.3
      }
      return level(base - y - waves(u, s, { f: f * 0.23, amp: amp * 0.9, seed: seed + 3 }), x, o.flat)
    },
    shade(x, y, depth, s, slope, t = 0) {
      const u = x + t * speed
      const puff = noise2(u * 0.11 + seed, y * 0.17) * 0.5 + noise2(u * 0.31, y * 0.43 + seed) * 0.25
      return clamp(0.98 - depth / fade * 0.75 + slope * 0.12 + puff * 0.42 + grain(u, y, s) * 0.08)
    },
  }
}

/** A row of towers, with windows that are on or off. */
export const blocks = o => {
  const { base, amp, width, seed, lit = 0.35, dark = 0.1 } = o
  const at = x => {
    const u = x / width + seed * 3.7
    const i = Math.floor(u)
    const h = hash(i & 0xffff, seed)
    const inset = (h & 7) / 60
    const f = u - i
    return { i, f, h, isGap: f < inset || f > 1 - inset }
  }
  return {
    ramp: o.ramp,
    top(x) {
      const b = at(x)
      if (b.isGap) return base
      const tall = ((b.h >>> 8) & 255) / 255
      const step = b.f > 0.3 && b.f < 0.7 && b.h & 64 ? 0.12 : 0
      return base - amp * (0.25 + 0.75 * tall * tall + step)
    },
    shade(x, y, depth, s) {
      const b = at(x)
      if (depth * s < LINE_LIT) return dark + 0.24
      const cols = 5 + (b.h & 3)
      const cx = Math.floor(b.f * cols)
      const cy = Math.floor(y / 2.3)
      const fx = b.f * cols - cx
      const fy = y / 2.3 - cy
      const isPane = fx > 0.28 && fx < 0.74 && fy > 0.25 && fy < 0.75
      const isOn = (hash(cx + cy * 31, b.h) & 1023) / 1023 < lit
      const v = dark + (b.f > 0.5 ? 0.06 : 0) + fall(depth / 60) * 0.06
      return isPane && isOn && s * width / cols > 1.6 ? 0.72 + (b.h & 15) / 55 : v
    },
  }
}

/** Still ground that runs to a level horizon: salt, moon dust, a lawn. */
export const plain = o => {
  const { base, light = 0.7, dark = 0.1, cells = 0, depthTo = 90, grainy = 0.1 } = o
  return {
    ramp: o.ramp,
    top: () => base,
    shade(x, y, depth, s) {
      const z = depthTo / (depth + 3)
      let v = dark + light * clamp(0.25 + z / 14) + noise2(x * 0.02 * z, z * 6) * 0.12
      if (cells > 0) {
        const u = (x - 192) * z * cells
        const w = z * 34 * cells
        const a = Math.abs(noise2(u * 0.7, w * 0.7)) * 2.2
        v += a < 0.16 ? 0.2 : 0
      }
      return clamp(v + grain(x, y, s) * grainy)
    },
  }
}

/** Water keeps what is above it, upside down and broken by ripples. */
export const water = o => ({ isWater: true, top: () => o.base, shade: () => 0, ...o })

export class Painter {
  constructor(width, height) {
    this.width = width
    this.height = height
    this.image = new ImageData(width, height)
    this.px = new Int32Array(this.image.data.buffer)
    /** 0 at dusk and 1 in the morning: the sun stands higher and the sky lets more through. */
    this.dawn = 0
  }

  /** Paints a world's sky and ground into the box, given where the world's corner is and its scale. */
  paint(world, t, tx, ty, s, x0, y0, x1, y1, from = 0, every = 1) {
    const { px, width, dawn } = this
    const { sky, layers } = world
    const n = layers.length
    const tops = new Float64Array(n)
    const slopes = new Float64Array(n)
    const { sun, horizon, glow = 0, rays = 0, cloud = 0, stars = 0 } = sky
    const table = sky.table
    const step = 1 / s
    const base = wy => (sky.lift ?? 0) + dawn * 0.14 + clamp(wy / horizon) ** (sky.curve ?? 1.4) * (sky.reach ?? 0.62)
    const rows = (this.rows ??= new Float64Array(this.height))
    for (let y = y0; y < y1; y++) rows[y] = base((y + 0.5 - ty) * step)
    const skyAt = (wx, wy, start) => {
      let v = start
      if (sun !== undefined) {
        const dx = wx - sun.x
        const dy = wy - sun.y + dawn * 16
        const d = Math.sqrt(dx * dx + dy * dy)
        if (d < sun.r) return -1
        const reach = sun.reach ?? 26
        if (d < sun.r + reach * 7) v += glow * fall((d - sun.r) / reach)
      }
      if (cloud > 0 && wy > 0) {
        const c = noise2(wx * 0.021 + t * 0.012, wy * 0.09) + noise2(wx * 0.06 + t * 0.02, wy * 0.24) * 0.5
        v += cloud * clamp(c - 0.1) * clamp(wy / 40)
      }
      if (rays > 0) {
        const r = noise1((wx + wy * 0.45) * 0.085 + t * 0.09) + noise1((wx + wy * 0.45) * 0.21 - t * 0.12) * 0.5
        v += rays * clamp(r) * clamp(1 - wy / (horizon * 0.9))
      }
      return v
    }

    for (let x = x0 + ((from + every - (x0 % every)) % every); x < x1; x += every) {
      const wx = (x + 0.5 - tx) * step
      for (let k = 0; k < n; k++) {
        const layer = layers[k]
        const a = layer.top(wx, s, t)
        tops[k] = a
        slopes[k] = layer.isWater ? 0 : clamp((layer.top(wx + 1.6, s, t) - layer.top(wx - 1.6, s, t)) / 3.2, -1, 1)
      }
      let end = y1
      for (let k = n - 1; k >= 0 && end > y0; k--) {
        const layer = layers[k]
        if (layer.isWater) continue
        const from = Math.max(y0, Math.ceil(tops[k] * s + ty))
        if (from >= end) continue
        const colors = layer.table
        const slope = slopes[k]
        for (let y = from, i = from * width + x; y < end; y++, i += width) {
          const wy = (y - ty) * step
          px[i] = colors[(layer.shade(wx, wy, wy - tops[k], s, slope, t) * 255) | 0]
        }
        end = from
      }
      for (let y = y0, i = y0 * width + x; y < end; y++, i += width) {
        const wy = (y + 0.5 - ty) * step
        const v = skyAt(wx, wy, rows[y])
        px[i] = v < 0 ? sun.packed : table[(clamp(v) * 255) | 0]
      }
    }

    for (const layer of layers) {
      if (layer.isWater) this.reflect(layer, (wx, wy) => skyAt(wx, wy, base(wy)), table, world, t, tx, ty, s, x0, y0, x1, y1, from, every)
    }
    if (stars > 0 && dawn < 0.6) this.stars(world, t, tx, ty, s, x0, y0, x1, y1)
  }

  reflect(layer, skyAt, table, world, t, tx, ty, s, x0, y0, x1, y1, from, every) {
    const { px, width } = this
    const line = layer.base * s + ty
    const { calm = 1, tint = 0.86, table: deep } = layer
    const step = 1 / s
    for (let y = Math.max(y0, Math.ceil(line)); y < y1; y++) {
      const wy = (y + 0.5 - ty) * step
      const depth = wy - layer.base
      const size = 0.35 + depth * 0.06
      // Ripples lie in bands that widen toward you, each sliding on its own.
      const band = Math.log2(1 + depth * 0.55) * 7 - t * 0.12
      const row = Math.floor(band)
      const part = band - row
      const soft = part * part * (3 - 2 * part)
      const k0 = 0.075 / size
      const shift0 = hash(row & 0xffff, 17) % 997 + t * 0.21
      const shift1 = hash((row + 1) & 0xffff, 17) % 997 + t * 0.21
      const first = x0 + ((from + every - (x0 % every)) % every)
      for (let x = first, i = y * width + first; x < x1; x += every, i += every) {
        const wx = (x + 0.5 - tx) * step
        const n0 = noise1(wx * k0 + shift0)
        const wave = (n0 + (noise1(wx * k0 + shift1) - n0) * soft) * calm
        const my = Math.floor(2 * line - y + wave * size * s)
        const fleck = wave / calm > 0.74
        if (fleck && calm > 0.4) {
          px[i] = deep[Math.min(255, 90 + (wave / calm - 0.74) * 640) | 0]
          continue
        }
        const v = my >= y0 && my < line ? px[my * width + x] : (() => {
          const w = skyAt(wx, 2 * layer.base - wy + wave * size)
          return w < 0 ? world.sky.sun.packed : table[(clamp(w) * 255) | 0]
        })()
        const d = deep[(clamp(0.2 + depth / 110) * 90) | 0]
        const k = tint - clamp(depth / 160) * 0.3
        const q = 1 - k
        px[i] = (255 << 24) |
          ((((v >> 16) & 255) * k + ((d >> 16) & 255) * q) << 16) |
          (((((v >> 8) & 255) * k + ((d >> 8) & 255) * q) & 255) << 8) |
          (((v & 255) * k + (d & 255) * q) & 255)
      }
    }
  }

  stars(world, t, tx, ty, s, x0, y0, x1, y1) {
    const { px, width } = this
    const size = Math.max(1, Math.round(s * 0.28))
    for (const star of world.sky.points) {
      const x = Math.round(star.x * s + tx)
      const y = Math.round(star.y * s + ty)
      if (x < x0 || y < y0 || x + size > x1 || y + size > y1) continue
      if (Math.sin(t * star.speed + star.phase) < -0.72) continue
      const wx = star.x
      if (world.layers.some(l => l.top(wx, s, t) < star.y + 1)) continue
      for (let dy = 0; dy < size; dy++) {
        for (let dx = 0; dx < size; dx++) px[(y + dy) * width + x + dx] = star.packed
      }
    }
  }
}
