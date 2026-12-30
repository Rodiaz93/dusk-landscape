// Twelve places a painting can lead to. The first is the dusk this repository began with.

import { mix, ramp, rgb, shade } from './palette.js'
import { billow, blocks, hill, plain, ridge, water } from './terrain.js'
import { hash, noise1, rng, TAU } from './rand.js'

const packed = c => {
  const [r, g, b] = rgb(c)
  return (255 << 24) | (b << 16) | (g << 8) | r
}

const wrap = (v, n) => ((v % n) + n) % n

// Small lives that several places share.
const bird = (p, x, y, size, flap, c) => {
  const lift = Math.sin(flap) * size * 0.7
  p.line([x - size, y - lift, x - size * 0.35, y - size * 0.14, x, y, x + size * 0.35, y - size * 0.14, x + size, y - lift], size * 0.2, c)
}
const flock = (p, t, { n, x, y, speed, size, c, seed }) => {
  const r = rng(seed)
  for (let i = 0; i < n; i++) {
    const row = Math.ceil(i / 2) * (i % 2 ? 1 : -1)
    const bx = wrap(x + t * speed - Math.abs(row) * size * 3, 430) - 20
    bird(p, bx + r() * 2, y + row * size * 1.6 + Math.sin(t * 0.7 + i) * 1.4, size * (0.8 + r() * 0.4), t * 7 + r() * 9, c)
  }
}
const pine = (p, x, y, h, c, lit) => {
  if (h * p.s < 3) {
    p.line([x, y, x, y - h], h * 0.3, c, 'butt')
    return
  }
  for (let i = 0; i < 4; i++) {
    const w = h * (0.3 - i * 0.062)
    const b = y - h * i * 0.21
    p.poly([x - w, b, x, b - h * 0.4, x + w, b], c)
    p.poly([x + w * 0.2, b, x, b - h * 0.4, x + w, b], lit)
  }
}
const palm = (p, x, y, h, c, t) => {
  const lean = Math.sin(x) * h * 0.2
  p.curve([x, y, x + lean * 0.2, y - h * 0.5, x + lean, y - h], h * 0.05, c)
  // Each frond is a rib with leaflets that hang.
  const tx = x + lean
  const ty = y - h
  for (let i = 0; i < 9; i++) {
    const side = i / 8 * 2 - 1
    const r = h * (0.5 - Math.abs(Math.abs(side) - 0.6) * 0.14)
    const sway = Math.sin(t * 0.9 + x + i) * h * 0.02
    const rise = (1 - Math.abs(side)) * h * 0.3 + h * 0.1
    const ex = tx + side * r + sway
    const ey = ty - rise + Math.abs(side) ** 1.5 * h * 0.46
    const mx = tx + side * r * 0.55
    const my = ty - rise * 1.15
    p.curve([tx, ty, mx, my, ex, ey], h * 0.028, c)
    for (let k = 3; k < 11; k++) {
      const u = k / 11
      const v = 1 - u
      const px = v * v * tx + 2 * v * u * mx + u * u * ex
      const py = v * v * ty + 2 * v * u * my + u * u * ey
      p.line([px, py, px + side * h * 0.03 + sway, py + Math.sin(u * Math.PI) * h * 0.15 + h * 0.02], h * 0.02, c)
    }
  }
  p.oval(tx, ty + h * 0.03, h * 0.045, h * 0.045, c)
}

export const BIOMES = {
  dusk: {
    names: ['the first landscape'],
    inks: ['#0e0c0b', '#2b120b', '#8a2f0c', '#ee5a1c', '#ff9a68', '#ffb08a', '#ffe9d2'],
    morning: ['#20315f', '#41568f', '#7d86b8', '#e79a86', '#ffc98a', '#ffe1a6', '#fffaf0'],
    style: 'grand',
    hotel: { x: 146, y: 139, k: 1 },
    ink: { dark: '#0e0c0b', wall: '#8a2f0c', roof: '#2b120b', trim: '#ff9a68', glow: '#ffe9d2', cloth: '#ee5a1c', leaf: '#8a2f0c', sky: '#ee5a1c', sign: '#ffb08a', wallLit: '#c2470f', shadeTone: '#5a2a18' },
    sky: {
      ramp: [[0, '#0e0c0b'], [0.34, '#5a1f0b'], [0.62, '#ee5a1c'], [1, '#ffb08a']],
      horizon: 150, reach: 0.36, curve: 1.5, glow: 0.62, cloud: 0.12, stars: 34, star: '#ff9a68',
      sun: { x: 232, y: 92, r: 24, reach: 24, color: '#ffb08a' },
    },
    layers: [
      ridge({ base: 136, f: 0.0165, amp: 21, seed: 3, sharp: 0.75, sun: 232, fade: 26, fold: 0.2, peak: [[52, 34, 62], [318, 36, 66], [196, 6, 40]], ramp: ['#0e0c0b', '#8a2f0c', '#ff9a68'] }),
      ridge({ base: 152, f: 0.021, amp: 17, seed: 9, sharp: 0.7, sun: 232, fade: 20, fold: 0.24, peak: [[96, 22, 44], [272, 12, 40], [372, 26, 50]], ramp: ['#0e0c0b', '#a53a10', '#ffb08a'] }),
      ridge({ base: 166, f: 0.013, amp: 15, seed: 21, sharp: 0.55, sun: 232, fade: 30, fold: 0.2, light: 0.86, flat: { x: 146, w: 33, y: 139 }, ramp: ['#0e0c0b', '#8a2f0c', '#ff9a68'] }),
      ridge({ base: 199, f: 0.017, amp: 13, seed: 41, sharp: 0.6, sun: 232, fade: 24, fold: 0.26, light: 0.8, ramp: ['#0e0c0b', '#7a2a0c', '#ff9a68'] }),
    ],
    back(p, t) {
      flock(p, t, { n: 7, x: 60, y: 64, speed: 2.6, size: 1.7, c: '#0e0c0b', seed: 4 })
    },
    front(p, t, w) {
      // The road up, with one car that has not arrived yet.
      const road = [146, 139.6, 150, 143, 171, 147, 186, 152, 168, 158, 139, 162, 128, 169, 150, 177, 186, 184, 204, 196, 196, 216]
      p.curve(road, 1.5, '#2b120b')
      p.curve(road, 0.36, '#ff9a68')
      const k = wrap(t * 0.016, 1) * (road.length / 2 - 1)
      const i = Math.min(road.length / 2 - 2, Math.floor(k))
      const f = k - i
      const at = j => road[(road.length / 2 - 1 - i) * 2 + j] * (1 - f) + road[(road.length / 2 - 2 - i) * 2 + j] * f
      p.box(at(0) - 0.8, at(1) - 0.9, 1.7, 0.8, '#0e0c0b')
      p.glow(at(0), at(1) - 0.6, 6, '#ffe9d2', 0.8)
      for (const pine_ of w.trees) pine(p, ...pine_, '#0e0c0b', '#6a240b')
    },
    trees: { n: 60, from: 104, to: 192, y: [139, 142], h: [3, 7], avoid: 32, layer: 2 },
  },

  salt: {
    names: ['the salt flat', 'the flat white sea', 'the place where the sky is kept'],
    inks: ['#171d3d', '#2f4a86', '#6d9bcb', '#b9d3e6', '#f3a79c', '#ffd3b4', '#fff6e8', '#c94f63', '#ffb24d'],
    style: 'salt',
    hotel: { x: 196, y: 141, k: 1 },
    ink: { dark: '#171d3d', wall: '#d9c6c4', roof: '#6d9bcb', trim: '#fff6e8', glow: '#ffb24d', cloth: '#c94f63', leaf: '#2f4a86', sky: '#6d9bcb', shutter: '#2f4a86', shadeTone: '#8a92c0' },
    sky: {
      ramp: [[0, '#171d3d'], [0.3, '#2f4a86'], [0.52, '#6d9bcb'], [0.74, '#f3a79c'], [0.9, '#ffd3b4'], [1, '#fff6e8']],
      horizon: 141, reach: 0.86, curve: 1.1, glow: 0.3, cloud: 0.2, stars: 60, star: '#fff6e8',
      sun: { x: 92, y: 122, r: 9, reach: 30, color: '#fff6e8' },
    },
    layers: [
      ridge({ base: 134, f: 0.012, amp: 7, seed: 13, sharp: 0.6, sun: 92, fade: 10, peak: [[322, 24, 54], [28, 10, 40]], ramp: ['#2f4a86', '#6d9bcb', '#ffd3b4'], snow: 0.3 }),
      water({ base: 141, calm: 0.3, tint: 0.9, ramp: ['#2f4a86', '#6d9bcb', '#fff6e8'] }),
    ],
    mirror: 0.42,
    back(p, t) {
      // A very long train.
      const x = wrap(t * 3.4, 620) - 170
      for (let i = 0; i < 15; i++) p.box(x + i * 7.4, 138.4, 6.6, 2.4, i === 14 ? '#c94f63' : '#171d3d')
      for (let i = 0; i < 14; i++) p.box(x + i * 7.4 + 1, 139, 4.4, 0.6, '#ffb24d')
      p.glow(x + 111, 139.6, 9, '#ffb24d', 0.8)
    },
    front(p, t) {
      const r = rng(8)
      for (let i = 0; i < 16; i++) {
        const x = 268 + r() * 92
        const y = 150 + r() * 44
        const k = (y - 132) / 17
        const dip = Math.sin(t * 0.6 + i * 2) > 0.3
        p.line([x, y, x, y - 4 * k], 0.16 * k, '#c94f63')
        p.line([x + 0.6 * k, y, x + 0.5 * k, y - 4 * k], 0.16 * k, '#c94f63')
        p.oval(x + 0.5 * k, y - 4.7 * k, 1.7 * k, 1 * k, '#f3a79c', -0.2)
        p.curve(dip
          ? [x + 1.8 * k, y - 5 * k, x + 4 * k, y - 5.4 * k, x + 3.4 * k, y - 0.4 * k]
          : [x + 1.8 * k, y - 5 * k, x + 3.6 * k, y - 6.4 * k, x + 1.9 * k, y - 8.4 * k], 0.42 * k, '#f3a79c')
        if (!dip) p.oval(x + 2.2 * k, y - 8.5 * k, 0.6 * k, 0.4 * k, '#c94f63')
        p.faint(0.4, () => p.oval(x + 0.5 * k, y + 4.4 * k, 1.7 * k, 0.8 * k, '#f3a79c'))
      }
    },
  },

  sea: {
    names: ['open water', 'the slow ocean', 'a sea with no other side'],
    inks: ['#07131f', '#0d2f45', '#14606f', '#2f9f98', '#9fe3cb', '#f5f0d2', '#f0a24a', '#c8463a'],
    style: 'liner',
    hotel: { x: 186, y: 151, k: 1.05 },
    ink: { dark: '#07131f', wall: '#cfe0cf', roof: '#14606f', trim: '#f5f0d2', glow: '#f0a24a', cloth: '#c8463a', leaf: '#2f9f98', sky: '#2f9f98', hull: '#0d2f45', shadeTone: '#5b8a94', wallDark: '#7fa8a2' },
    sky: {
      ramp: [[0, '#07131f'], [0.35, '#0d2f45'], [0.62, '#14606f'], [0.84, '#2f9f98'], [1, '#f5f0d2']],
      horizon: 148, reach: 0.62, curve: 1.3, glow: 0.34, cloud: 0.34, stars: 90, star: '#f5f0d2',
      sun: { x: 300, y: 52, r: 15, reach: 34, color: '#f5f0d2' },
    },
    layers: [
      billow({ base: 146, amp: 13, f: 0.031, seed: 4, speed: 0.5, fade: 30, ramp: ['#0d2f45', '#14606f', '#9fe3cb'] }),
      water({ base: 148, calm: 1.5, tint: 0.62, ramp: ['#07131f', '#14606f', '#f5f0d2'] }),
    ],
    front(p, t) {
      // The bow wave, and something that breathes.
      for (let i = 0; i < 26; i++) {
        const x = 142 + i * 3.6
        const y = 153.6 + Math.sin(t * 1.6 + i * 0.9) * 0.6
        p.oval(x, y, 2.5, 0.75, i % 3 ? '#9fe3cb' : '#f5f0d2')
      }
      const k = wrap(t * 0.045, 1)
      const x = 60 + Math.sin(Math.floor(t * 0.045) * 7) * 24
      if (k < 0.5) {
        const u = Math.sin(k * TAU)
        p.clip([x - 30, 184, x + 30, 184, x + 30, 130, x - 30, 130], () => {
          p.oval(x, 188 - u * 7, 17, 7.6, '#0d2f45')
          p.oval(x - 3, 186.4 - u * 7, 13, 5, '#14606f')
          p.poly([x + 13, 186 - u * 7, x + 23, 176 - u * 9, x + 19, 184 - u * 7, x + 29, 181 - u * 8, x + 18, 189 - u * 7], '#0d2f45')
          p.box(x - 11, 187 - u * 7, 0.8, 0.8, '#f5f0d2')
        })
        if (k > 0.12 && k < 0.34) {
          for (let i = 0; i < 12; i++) {
            const a = (k - 0.12) / 0.22
            p.faint(1 - a, () => p.oval(x - 7 + Math.sin(i * 5) * a * 6, 178 - a * 16 - (i % 5) * 1.6, 0.9, 1.1, '#f5f0d2'))
          }
        }
        p.oval(x, 184.4, 20, 1.1, '#9fe3cb')
      }
    },
  },

  jungle: {
    names: ['the green country', 'the forest that leans in', 'a valley of birds'],
    inks: ['#06130f', '#0f3320', '#1f6b38', '#6fae3d', '#d9e36c', '#f8f4c8', '#ea5a7c', '#1b4d59', '#f39a3c'],
    style: 'steps',
    hotel: { x: 176, y: 150, k: 1 },
    ink: { dark: '#06130f', wall: '#a9a56a', roof: '#c8643c', trim: '#f8f4c8', glow: '#f39a3c', cloth: '#ea5a7c', leaf: '#1f6b38', sky: '#1b4d59', shadeTone: '#4f7a5a' },
    sky: {
      ramp: [[0, '#1b4d59'], [0.4, '#2f7a58'], [0.7, '#6fae3d'], [0.9, '#d9e36c'], [1, '#f8f4c8']],
      horizon: 150, reach: 0.78, curve: 0.9, glow: 0.4, cloud: 0.24, stars: 0,
      sun: { x: 262, y: 66, r: 13, reach: 40, color: '#f8f4c8' },
    },
    layers: [
      ridge({ base: 118, f: 0.02, amp: 16, seed: 31, sharp: 0.1, rough: 0.6, sun: 262, fade: 40, light: 0.5, dark: 0.42, edge: 0.95, peak: [[64, 40, 40], [330, 44, 46]], ramp: ['#1b4d59', '#2f7a58', '#d9e36c'] }),
      billow({ base: 142, amp: 8, f: 0.09, seed: 14, fade: 28, ramp: ['#0f3320', '#1f6b38', '#a4c84c'] }),
      billow({ base: 160, amp: 8, f: 0.12, seed: 3, fade: 24, flat: { x: 176, w: 32, y: 150 }, ramp: ['#06130f', '#1f6b38', '#6fae3d'] }),
      billow({ base: 198, amp: 10, f: 0.075, seed: 8, fade: 30, ramp: ['#06130f', '#0f3320', '#1f6b38'] }),
    ],
    back(p, t) {
      p.fade(74, 92, 3.4, 60, '#f8f4c8', '#8fc4b0')
      for (let i = 0; i < 9; i++) p.box(74.4 + (i % 3) * 1.1, 92 + wrap(t * 16 + i * 7, 58), 0.4, 4, '#f8f4c8')
      for (let i = 0; i < 5; i++) {
        const x = wrap(40 + i * 90 + t * 1.2, 460) - 40
        p.faint(0.34, () => p.oval(x, 134 + Math.sin(i * 3) * 8, 44, 3.4, '#f8f4c8'))
      }
    },
    front(p, t) {
      for (const [x, y, h] of [[52, 176, 42], [84, 182, 34], [286, 178, 44], [314, 186, 36], [252, 170, 26], [118, 172, 24]]) palm(p, x, y, h, '#06130f', t)
      for (let i = 0; i < 5; i++) {
        const x = wrap(t * 11 + i * 9, 460) - 30
        const y = 96 + i * 5 + Math.sin(t * 1.3 + i) * 4
        const f = Math.sin(t * 8 + i * 2)
        p.oval(x, y, 2.6, 0.9, i % 2 ? '#ea5a7c' : '#f39a3c')
        p.poly([x - 1, y, x + 1, y, x - 0.6, y - f * 3.4], '#1b4d59')
        p.line([x - 2, y, x - 6.4, y + 0.8], 0.6, i % 2 ? '#f39a3c' : '#ea5a7c')
      }
      // Leaves close enough to touch.
      for (const [x, y, a, r] of [[-6, 216, -0.9, 74], [10, 226, -1.35, 62], [392, 214, -2.2, 80], [372, 228, -1.75, 60]]) {
        const sway = Math.sin(t * 0.4 + x) * 0.03
        const ex = x + Math.cos(a + sway) * r
        const ey = y + Math.sin(a + sway) * r
        for (let i = 2; i < 13; i++) {
          const k = i / 13
          const cx = x + (ex - x) * k
          const cy = y + (ey - y) * k
          const l = Math.sin(k * Math.PI) * r * 0.36
          for (const side of [-1, 1]) p.line([cx, cy, cx + Math.cos(a + side * 1.05) * l, cy + Math.sin(a + side * 1.05) * l], 1.9, i % 2 ? '#06130f' : '#0f3320')
        }
        p.line([x, y, ex, ey], 1.1, '#1f6b38')
      }
    },
  },

  desert: {
    names: ['the red country', 'a desert with two suns', 'the long afternoon'],
    inks: ['#1c0d18', '#4a1a2c', '#8f3036', '#db643c', '#f4a64b', '#ffe3a3', '#3a6c79', '#a9d1bf', '#fff6e0'],
    style: 'mesa',
    hotel: { x: 150, y: 152, k: 1.05 },
    ink: { dark: '#1c0d18', wall: '#c4553a', roof: '#4a1a2c', trim: '#ffe3a3', glow: '#fff6e0', cloth: '#3a6c79', leaf: '#3a6c79', sky: '#a9d1bf', sign: '#a9d1bf', shadeTone: '#7a3c46' },
    sky: {
      ramp: [[0, '#3a6c79'], [0.4, '#a9d1bf'], [0.68, '#ffe3a3'], [0.86, '#f4a64b'], [1, '#fff6e0']],
      horizon: 152, reach: 0.82, curve: 0.8, glow: 0.3, cloud: 0.1, stars: 0,
      sun: { x: 278, y: 104, r: 18, reach: 22, color: '#fff6e0' },
    },
    layers: [
      ridge({ base: 136, f: 0.009, amp: 5, seed: 6, sharp: 0.3, sun: 278, fade: 24, fold: 0.34, dark: 0.3, peak: [[330, 34, 22], [40, 40, 26], [70, 26, 30]], ramp: ['#8f3036', '#db643c', '#f4a64b'] }),
      hill({ base: 153, f: 0.012, amp: 5, seed: 12, fade: 26, rows: 0.12, flat: { x: 150, w: 36, y: 152 }, ramp: ['#4a1a2c', '#c4553a', '#f4a64b'] }),
      hill({ base: 186, f: 0.01, amp: 10, seed: 22, fade: 40, rows: 0.16, ramp: ['#1c0d18', '#8f3036', '#db643c'] }),
    ],
    back(p, t) {
      p.oval(318, 62, 7, 7, '#fff6e0')
      p.glow(318, 62, 24, '#f4a64b', 0.24)
    },
    front(p, t) {
      const cactus = (x, y, h, c, lit) => {
        p.line([x, y, x, y - h], h * 0.15, c)
        p.line([x + h * 0.03, y - 1, x + h * 0.03, y - h], h * 0.03, lit)
        p.line([x, y - h * 0.4, x - h * 0.24, y - h * 0.44, x - h * 0.25, y - h * 0.72], h * 0.1, c)
        p.line([x, y - h * 0.3, x + h * 0.22, y - h * 0.34, x + h * 0.23, y - h * 0.58], h * 0.1, c)
      }
      cactus(64, 172, 24, '#1c0d18', '#3a6c79')
      cactus(236, 164, 13, '#4a1a2c', '#3a6c79')
      cactus(336, 184, 40, '#1c0d18', '#3a6c79')
      // A tumbleweed in no hurry.
      const x = wrap(t * 7, 470) - 40
      const hop = Math.abs(Math.sin(t * 1.9)) * 5
      p.at(x, 188 - hop, () => {
        for (let i = 0; i < 7; i++) p.ring(0, 0, 4 - i * 0.2, 1.4 + i * 0.4, 0.35, '#1c0d18', i * 0.45)
      }, { turn: t * 1.6 })
      flock(p, t, { n: 3, x: 200, y: 40, speed: 1.3, size: 3, c: '#4a1a2c', seed: 9 })
    },
  },

  city: {
    names: ['the city that stays up', 'downtown, raining', 'ten thousand other windows'],
    inks: ['#07090f', '#151d35', '#28416f', '#d2356c', '#ff7fa3', '#36c4c4', '#ffe08c', '#93a0bf'],
    style: 'tower',
    hotel: { x: 172, y: 178, k: 1.08 },
    ink: { dark: '#07090f', wall: '#5d6d95', roof: '#151d35', trim: '#93a0bf', glow: '#ffe08c', cloth: '#d2356c', leaf: '#36c4c4', sky: '#28416f', sign: '#ff7fa3', shadeTone: '#3a4060' },
    sky: {
      ramp: [[0, '#07090f'], [0.45, '#151d35'], [0.75, '#28416f'], [0.92, '#d2356c'], [1, '#ff7fa3']],
      horizon: 170, reach: 0.86, curve: 1.6, glow: 0, cloud: 0.5, stars: 0,
    },
    layers: [
      blocks({ base: 172, amp: 104, width: 17, seed: 3, lit: 0.3, dark: 0.34, ramp: ['#151d35', '#28416f', '#36c4c4'] }),
      blocks({ base: 176, amp: 84, width: 24, seed: 11, lit: 0.34, dark: 0.16, ramp: ['#07090f', '#28416f', '#ffe08c'] }),
      blocks({ base: 178, amp: 40, width: 31, seed: 27, lit: 0.42, dark: 0.02, ramp: ['#07090f', '#151d35', '#ffe08c'] }),
      water({ base: 178.4, calm: 1.1, tint: 0.7, ramp: ['#07090f', '#28416f', '#ff7fa3'] }),
    ],
    mirror: 0.18,
    front(p, t) {
      for (let i = 0; i < 12; i++) {
        const dir = i % 2 ? 1 : -1
        const x = wrap(i * 41 + dir * t * (16 + (i % 3) * 5), 420) - 18
        const y = dir > 0 ? 180.6 : 178.9
        p.box(x - 2.4, y - 1.6, 4.8, 1.5, '#07090f')
        p.box(x - 1.3, y - 2.5, 2.6, 1, '#07090f')
        p.glow(x + dir * 3, y - 0.9, 6, dir > 0 ? '#ffe08c' : '#d2356c', 0.7)
      }
      const v = p.view
      const n = 90
      const w = v.x1 - v.x0
      const h = v.y1 - v.y0
      for (let i = 0; i < n; i++) {
        const k = hash(i, 5)
        const x = v.x0 + wrap((k & 1023) / 1023 * w - t * w * 0.05, w)
        const y = v.y0 + wrap(((k >> 10) & 1023) / 1023 * h + t * h * (1.1 + (i % 4) * 0.2), h)
        p.line([x, y, x - h * 0.006, y + h * 0.035], 0.05, i % 3 ? '#28416f' : '#93a0bf')
      }
    },
  },

  reef: {
    names: ['the bottom of a warm sea', 'forty fathoms, garden view', 'below'],
    inks: ['#031018', '#06293d', '#0b4f6c', '#1f8fa0', '#7fd6c8', '#ff7f5e', '#ffd4a6', '#f7f7e8'],
    style: 'domes',
    hotel: { x: 196, y: 168, k: 0.96 },
    ink: { dark: '#031018', wall: '#e08a6c', roof: '#0b4f6c', trim: '#7fd6c8', glow: '#ffd4a6', cloth: '#ff7f5e', leaf: '#1f8fa0', sky: '#0b4f6c', hull: '#0b4f6c', shutter: '#0b4f6c', shadeTone: '#4a6d8a' },
    sky: {
      ramp: [[0, '#031018'], [0.3, '#06293d'], [0.55, '#0b4f6c'], [0.8, '#1f8fa0'], [1, '#f7f7e8']],
      horizon: 216, reach: -0.52, curve: 0.8, rays: 0.42, glow: 0, stars: 0, lift: 0.66,
    },
    layers: [
      ridge({ base: 150, f: 0.018, amp: 18, seed: 19, sharp: 0.2, rough: 0.6, sun: 190, fade: 40, light: 0.5, dark: 0.1, edge: 0.5, peak: [[40, 44, 34], [350, 50, 40]], ramp: ['#06293d', '#0b4f6c', '#1f8fa0'] }),
      hill({ base: 172, f: 0.016, amp: 8, seed: 4, fade: 40, flat: { x: 196, w: 46, y: 168 }, ramp: ['#031018', '#0b4f6c', '#7fd6c8'] }),
    ],
    back(p, t) {
      for (let i = 0; i < 6; i++) {
        const r = 5 + (hash(i, 2) & 7)
        const x = 30 + i * 66 + Math.sin(t * 0.2 + i) * 9
        const y = 120 - wrap(t * 2.2 + i * 31, 150) + 40
        const beat = 1 + Math.sin(t * 1.8 + i) * 0.14
        p.oval(x, y, r * beat, r * 0.8 / beat, i % 2 ? '#ff7f5e' : '#ffd4a6', 0, Math.PI, TAU)
        for (let k = -2; k <= 2; k++) {
          p.curve([x + k * r * 0.3, y, x + k * r * 0.3 + Math.sin(t * 1.4 + k + i) * 2, y + r, x + k * r * 0.24, y + r * 2.2], 0.4, i % 2 ? '#ffd4a6' : '#ff7f5e')
        }
        p.glow(x, y, r * 2.4, '#ff7f5e', 0.2)
      }
    },
    front(p, t) {
      for (let i = 0; i < 24; i++) {
        const x = (hash(i, 7) % 384)
        if (Math.abs(x - 196) < 50) continue
        const h = 22 + (hash(i, 8) % 46)
        const pts = []
        for (let k = 0; k <= 7; k++) pts.push(x + Math.sin(t * 0.7 + k * 0.7 + i) * k * 0.7, 206 - (k / 7) * h)
        p.curve(pts, 1.7, i % 3 ? '#06293d' : '#031018')
      }
      for (let i = 0; i < 9; i++) {
        const x = 20 + i * 44
        if (Math.abs(x - 196) < 40) continue
        const c = i % 2 ? '#ff7f5e' : '#ffd4a6'
        for (let k = 0; k < 7; k++) {
          const a = -Math.PI * (0.12 + k * 0.127)
          p.line([x, 200, x + Math.cos(a) * 8, 200 + Math.sin(a) * 11], 1.3, c)
        }
      }
      for (let i = 0; i < 34; i++) {
        const k = hash(i, 91)
        const a = t * 0.24 + i * 0.12
        const x = 206 + Math.cos(a) * (96 + (k & 31)) 
        const y = 104 + Math.sin(a * 2) * 22 + ((k >> 6) & 15)
        const dir = Math.sin(a) > 0 ? -1 : 1
        p.oval(x, y, 1.9, 0.8, '#7fd6c8')
        p.poly([x - dir * 1.6, y, x - dir * 3, y - 0.9, x - dir * 3, y + 0.9], '#7fd6c8')
      }
    },
  },

  clouds: {
    names: ['above the weather', 'a hotel with no address', 'the upper air'],
    inks: ['#2a3352', '#5a78aa', '#94badb', '#f6c7a6', '#ffe7ca', '#fffaf0', '#e1784f', '#a43c40'],
    style: 'balloon',
    hotel: { x: 178, y: 140, k: 0.92 },
    ink: { dark: '#2a3352', wall: '#ffe7ca', roof: '#a43c40', trim: '#fffaf0', glow: '#ffe7ca', cloth: '#e1784f', leaf: '#5a78aa', sky: '#94badb', shutter: '#5a78aa', shadeTone: '#8a94c0', wallDark: '#b98f88' },
    sky: {
      ramp: [[0, '#5a78aa'], [0.4, '#94badb'], [0.72, '#f6c7a6'], [0.9, '#ffe7ca'], [1, '#fffaf0']],
      horizon: 200, reach: 0.8, curve: 1, glow: 0.3, cloud: 0.3, stars: 0,
      sun: { x: 306, y: 118, r: 14, reach: 50, color: '#fffaf0' },
    },
    layers: [
      billow({ base: 158, amp: 13, f: 0.028, seed: 2, speed: 0.7, fade: 40, ramp: ['#5a78aa', '#f6c7a6', '#fffaf0'] }),
      billow({ base: 178, amp: 12, f: 0.034, seed: 7, speed: 1.3, fade: 34, ramp: ['#2a3352', '#94badb', '#ffe7ca'] }),
      billow({ base: 202, amp: 12, f: 0.026, seed: 5, speed: 2.4, fade: 36, ramp: ['#2a3352', '#5a78aa', '#f6c7a6'] }),
    ],
    back(p, t) {
      flock(p, t, { n: 9, x: 20, y: 60, speed: 5, size: 2.2, c: '#2a3352', seed: 11 })
    },
    front(p, t) {
      // Mail.
      const x = wrap(t * 9, 520) - 60
      const y = 74 + Math.sin(t * 0.6) * 5
      p.at(x, y, () => {
        p.poly([-9, 0, 6, -2.4, 9, 0, 6, 1.8, -7, 1.6], '#a43c40')
        p.poly([-9, 0.4, -11, -4, -7.6, -3.6, -6, 0], '#a43c40')
        p.line([-3, -5, 5, -5], 0.9, '#fffaf0')
        p.line([-3, 1.8, 5, 1.8], 0.9, '#fffaf0')
        p.line([-1, -5, -1, 1.8], 0.3, '#2a3352')
        p.line([4, -5, 4, 1.8], 0.3, '#2a3352')
        p.oval(1, -2.7, 1, 1, '#2a3352')
        p.line([9.4, -3 * Math.sin(t * 40), 9.4, 3 * Math.sin(t * 40)], 0.4, '#2a3352')
      }, { turn: Math.cos(t * 0.6) * 0.08 })
    },
  },

  moon: {
    names: ['the quiet side of the moon', 'the Sea of Rest', 'one-sixth of everything'],
    inks: ['#050507', '#1b1c23', '#454750', '#87888f', '#cbcac1', '#f8f4e5', '#2d70b1', '#80c4e7', '#f3b43e'],
    style: 'modules',
    hotel: { x: 158, y: 150, k: 1.05 },
    ink: { dark: '#050507', wall: '#a9a89f', roof: '#454750', trim: '#cbcac1', glow: '#f3b43e', cloth: '#f3b43e', leaf: '#87888f', sky: '#1b1c23', shutter: '#454750', shadeTone: '#44464f' },
    sky: {
      ramp: [[0, '#050507'], [1, '#1b1c23']],
      horizon: 200, reach: 0.12, curve: 2, glow: 0, stars: 210, star: '#f8f4e5',
    },
    layers: [
      ridge({ base: 146, f: 0.011, amp: 11, seed: 15, sharp: 0.1, sun: 400, fade: 34, fold: 0.1, light: 0.8, dark: 0.06, peak: [[60, 22, 70], [336, 28, 80]], ramp: ['#050507', '#454750', '#cbcac1'] }),
      hill({ base: 153, f: 0.014, amp: 4, seed: 7, fade: 70, light: 0.66, dark: 0.22, flat: { x: 158, w: 34, y: 150 }, ramp: ['#1b1c23', '#87888f', '#f8f4e5'] }),
    ],
    back(p, t) {
      const [x, y, r] = [276, 58, 25]
      p.oval(x, y, r, r, '#2d70b1')
      p.clipOval(x, y, r, r, () => {
        const turn = t * 0.7
        const land = (dx, dy, pts) => p.blob(pts.map((v, i) => (i % 2 ? y + dy + v : x + wrap(dx + turn, 90) - 45 + v)), '#cbcac1')
        land(20, -4, [-6, -12, 3, -13, 8, -6, 4, 0, 1, 2, 5, 5, 7, 12, 2, 19, -1, 12, -3, 4, -7, -2])
        land(62, -2, [-5, -9, 6, -11, 14, -6, 9, 0, 3, 3, 1, 11, -4, 5, -7, -2])
        for (let i = 0; i < 5; i++) p.oval(x - 20 + wrap(i * 13 + t * 1.1, 56) - 8, y - 16 + i * 8, 11, 1.6, '#f8f4e5')
        p.oval(x - 16, y + 7, r * 1.16, r * 1.16, 'rgba(5,5,7,.62)')
        p.oval(x - 22, y + 11, r * 1.1, r * 1.1, 'rgba(5,5,7,.8)')
      })
      p.glow(x + 5, y - 4, 46, '#2d70b1', 0.3)
    },
    front(p, t) {
      const r = rng(5)
      for (let i = 0; i < 26; i++) {
        const y = 158 + r() ** 1.5 * 56
        const x = r() * 384
        const k = (y - 146) / 13
        if (Math.abs(x - 158) < 36 && y < 162) continue
        const w = (1.4 + r() * 4) * k
        p.oval(x, y, w, w * 0.28, '#f8f4e5')
        p.oval(x - w * 0.06, y + w * 0.05, w * 0.94, w * 0.25, '#454750')
        p.oval(x + w * 0.1, y + w * 0.12, w * 0.74, w * 0.16, '#87888f')
      }
      for (let i = 0; i < 26; i++) {
        p.oval(196 + i * 5, 153 + i * 1.4 + (i % 2) * 1.4 + Math.sin(i * 0.5) * 2, 0.4 + i * 0.05, 0.2 + i * 0.022, '#454750')
      }
      // Someone left a flag, and someone else a swing.
      p.line([330, 190, 330, 164], 0.6, '#cbcac1')
      p.poly([330, 164, 343, 165, 342, 172, 330, 171], '#f3b43e')
      const a = Math.sin(t * 0.55) * 0.5
      p.line([70, 188, 78, 158, 86, 188], 0.6, '#cbcac1')
      p.line([78, 158, 78 + Math.sin(a) * 22, 158 + Math.cos(a) * 22], 0.25, '#f8f4e5')
      p.line([75.6 + Math.sin(a) * 22, 158 + Math.cos(a) * 22, 80.4 + Math.sin(a) * 22, 158 + Math.cos(a) * 22], 0.8, '#f3b43e')
    },
  },

  aurora: {
    names: ['the far south', 'a night that crackles', 'the end of the road, and then some'],
    inks: ['#060a18', '#10203e', '#254e70', '#70a5ba', '#e0f2f0', '#1aa774', '#92f1b3', '#f3a75b', '#b14b6b'],
    style: 'lodge',
    hotel: { x: 168, y: 158, k: 1.05 },
    ink: { dark: '#060a18', wall: '#8a5148', roof: '#10203e', trim: '#e0f2f0', glow: '#f3a75b', cloth: '#b14b6b', leaf: '#1aa774', sky: '#254e70', shutter: '#254e70', snow: '#e0f2f0', shadeTone: '#46507a' },
    sky: {
      ramp: [[0, '#060a18'], [0.5, '#10203e'], [1, '#254e70']],
      horizon: 160, reach: 0.8, curve: 1.6, glow: 0, stars: 130, star: '#e0f2f0',
    },
    layers: [
      ridge({ base: 134, f: 0.017, amp: 15, seed: 25, sharp: 0.85, sun: 60, fade: 40, fold: 0.22, snow: 0.6, peak: [[286, 56, 34], [262, 40, 22], [312, 44, 24], [60, 26, 50]], ramp: ['#060a18', '#254e70', '#e0f2f0'] }),
      hill({ base: 160, f: 0.012, amp: 6, seed: 33, fade: 50, light: 0.66, dark: 0.3, flat: { x: 168, w: 32, y: 158 }, ramp: ['#10203e', '#70a5ba', '#e0f2f0'] }),
      hill({ base: 192, f: 0.01, amp: 9, seed: 35, fade: 50, light: 0.7, dark: 0.2, ramp: ['#060a18', '#254e70', '#e0f2f0'] }),
    ],
    back(p, t) {
      const { ctx } = p
      ctx.globalCompositeOperation = 'lighter'
      for (let band = 0; band < 3; band++) {
        for (let i = 0; i < 96; i++) {
          const x = i * 4
          const y = 40 + band * 17 + noise1(i * 0.09 + t * 0.09 + band * 9) * 21 + Math.sin(i * 0.13 + band + t * 0.12) * 8
          const h = 34 + noise1(i * 0.5 + t * 0.5 + band * 5) * 17
          const a = 0.2 + 0.36 * Math.max(0, noise1(i * 0.17 - t * 0.21 + band * 3))
          const c = band === 1 ? '146,241,179' : band === 2 ? '177,75,107' : '26,167,116'
          const g = ctx.createLinearGradient(0, y - h, 0, y + 4)
          g.addColorStop(0, `rgba(${c},0)`)
          g.addColorStop(0.82, `rgba(${c},${a})`)
          g.addColorStop(1, `rgba(${c},0)`)
          ctx.fillStyle = g
          ctx.fillRect(x, y - h, 4.02, h + 4)
        }
      }
      ctx.globalCompositeOperation = 'source-over'
    },
    front(p, t, w) {
      for (const tree of w.trees) pine(p, ...tree, '#060a18', '#254e70')
      const v = p.view
      for (let i = 0; i < 80; i++) {
        const k = hash(i, 51)
        const wide = v.x1 - v.x0
        const tall = v.y1 - v.y0
        const x = v.x0 + wrap((k & 1023) / 1023 * wide + Math.sin(t * 0.5 + i) * wide * 0.02 + t * wide * 0.01, wide)
        const y = v.y0 + wrap(((k >> 10) & 1023) / 1023 * tall + t * tall * (0.05 + (i % 5) * 0.012), tall)
        p.box(x, y, tall * 0.003, tall * 0.003, '#e0f2f0')
      }
      // Penguins, on business.
      for (let i = 0; i < 6; i++) {
        const x = wrap(60 + i * 9 + t * 1.5, 430) - 20
        const y = 198 + Math.sin(i * 4) * 3
        const lean = Math.sin(t * 5 + i) * 0.16
        p.at(x, y, () => {
          p.oval(0, -3.4, 1.9, 3.5, '#060a18')
          p.oval(0.6, -3, 1.2, 2.6, '#e0f2f0')
          p.oval(0.2, -7, 1.3, 1.3, '#060a18')
          p.poly([1.2, -7.3, 2.7, -6.9, 1.2, -6.6], '#f3a75b')
        }, { turn: lean })
      }
    },
    trees: { n: 74, from: 0, to: 384, y: [160, 170], h: [8, 20], avoid: 36, layer: 1 },
  },

  volcano: {
    names: ['the warm mountain', 'a slope with opinions', 'the floor of the world'],
    inks: ['#0a0607', '#2b1012', '#601515', '#b9240f', '#ff5b15', '#ffb12f', '#fff1b2', '#4c4b57', '#a39aa0'],
    style: 'fort',
    hotel: { x: 134, y: 154, k: 1 },
    ink: { dark: '#0a0607', wall: '#5e5a66', roof: '#2b1012', trim: '#a39aa0', glow: '#ffb12f', cloth: '#b9240f', leaf: '#601515', sky: '#601515', sign: '#ff5b15', shadeTone: '#4a3a40' },
    sky: {
      ramp: [[0, '#0a0607'], [0.4, '#2b1012'], [0.7, '#601515'], [0.9, '#b9240f'], [1, '#ff5b15']],
      horizon: 160, reach: 0.66, curve: 1.2, glow: 0, cloud: 0.6, stars: 20, star: '#ffb12f',
    },
    layers: [
      ridge({ base: 150, f: 0.02, amp: 8, seed: 5, sharp: 0.5, sun: 272, fade: 60, fold: 0.16, light: 0.7, peak: [[272, 92, 96]], ramp: ['#0a0607', '#601515', '#ff5b15'] }),
      ridge({ base: 164, f: 0.03, amp: 9, seed: 17, sharp: 0.7, sun: 272, fade: 22, fold: 0.34, light: 0.7, flat: { x: 134, w: 34, y: 154 }, ramp: ['#0a0607', '#2b1012', '#ffb12f'] }),
      ridge({ base: 196, f: 0.026, amp: 12, seed: 23, sharp: 0.7, sun: 272, fade: 18, fold: 0.34, light: 0.7, ramp: ['#0a0607', '#2b1012', '#ff5b15'] }),
    ],
    back(p, t) {
      p.glow(272, 60, 70, '#ff5b15', 0.75)
      for (let i = 0; i < 16; i++) {
        const k = wrap(t * 0.05 + i / 16, 1)
        p.faint((1 - k) * 0.8, () => p.oval(272 - k * 80 + Math.sin(i * 5) * 8, 58 - k * 62 + Math.cos(i * 3) * 4, 6 + k * 22, 5 + k * 13, i % 3 ? '#2b1012' : '#601515'))
      }
      for (let i = 0; i < 40; i++) {
        const k = wrap(t * (0.24 + (i % 5) * 0.03) + i * 0.618, 1)
        const a = -Math.PI / 2 + Math.sin(i * 12.9) * 0.7
        const x = 272 + Math.cos(a) * k * 62
        const y = 60 + Math.sin(a) * k * 66 + k * k * 76
        p.box(x, y, 1.1 - k * 0.6, 1.1 - k * 0.6, k < 0.4 ? '#fff1b2' : k < 0.7 ? '#ffb12f' : '#ff5b15')
      }
      for (const [dx, seed] of [[0, 1], [-9, 2], [8, 3], [3, 4]]) {
        const pts = [272 + dx * 0.4, 62]
        for (let i = 1; i < 10; i++) pts.push(272 + dx * (0.4 + i * 0.52) + noise1(i * 0.9 + seed * 7) * 6, 62 + i * 10.4)
        p.curve(pts, 2.4, '#b9240f')
        p.curve(pts, 1.1, '#ffb12f')
        for (let i = 0; i < 3; i++) {
          const k = wrap(t * 0.05 + i / 3 + seed * 0.2, 1) * 8.9
          const j = Math.floor(k)
          p.oval(pts[j * 2] + (pts[j * 2 + 2] - pts[j * 2]) * (k - j), pts[j * 2 + 1] + 10.4 * (k - j), 0.8, 1.4, '#fff1b2')
        }
      }
    },
    front(p, t) {
      const river = [384, 178, 340, 182, 300, 180, 262, 188, 224, 190, 196, 200, 170, 216]
      p.curve(river, 7, '#601515')
      p.curve(river, 4.6, '#ff5b15')
      p.curve(river, 2, '#ffb12f')
      p.glow(280, 186, 60, '#ff5b15', 0.4, 0.5)
      for (let i = 0; i < 22; i++) {
        const k = wrap(t * 0.11 + i * 0.37, 1)
        p.faint(1 - k, () => p.box(200 + (hash(i, 6) % 184) + Math.sin(t + i) * 4, 190 - k * 60, 0.7, 0.7, '#ffb12f'))
      }
    },
  },

  fields: {
    names: ['the blue agave fields', 'a valley at supper time', 'where the road smells of rain'],
    inks: ['#151020', '#3e2442', '#7c3c4c', '#c96b4b', '#ebb256', '#fae8aa', '#5f7d46', '#2d4a3f', '#79b0a6'],
    style: 'hacienda',
    hotel: { x: 170, y: 150, k: 1.02 },
    ink: { dark: '#151020', wall: '#e0a25c', roof: '#7c3c4c', trim: '#fae8aa', glow: '#fae8aa', cloth: '#c96b4b', leaf: '#5f7d46', sky: '#79b0a6', shutter: '#2d4a3f', shadeTone: '#8a5a62', wallDark: '#7c3c4c' },
    sky: {
      ramp: [[0, '#3e2442'], [0.36, '#7c3c4c'], [0.62, '#c96b4b'], [0.84, '#ebb256'], [1, '#fae8aa']],
      horizon: 146, reach: 0.8, curve: 1, glow: 0.3, cloud: 0.36, stars: 30, star: '#fae8aa',
      sun: { x: 74, y: 128, r: 16, reach: 40, color: '#fae8aa' },
    },
    layers: [
      ridge({ base: 134, f: 0.01, amp: 12, seed: 45, sharp: 0.3, sun: 74, fade: 30, fold: 0.1, dark: 0.2, light: 0.7, peak: [[300, 26, 90]], ramp: ['#3e2442', '#7c3c4c', '#c96b4b'] }),
      hill({ base: 151, f: 0.01, amp: 5, seed: 2, fade: 34, rows: 0.4, flat: { x: 170, w: 34, y: 150 }, ramp: ['#2d4a3f', '#5f7d46', '#ebb256'] }),
      hill({ base: 178, f: 0.009, amp: 9, seed: 16, fade: 50, rows: 0.24, light: 0.7, ramp: ['#151020', '#2d4a3f', '#79b0a6'] }),
    ],
    back() {},
    front(p, t) {
      for (let row = 0; row < 5; row++) {
        const y = 184 + row * 8
        for (let i = 0; i < 26 - row * 3; i++) {
          const x = (i + (row % 2) * 0.5) * (15.6 + row * 2.4)
          const k = 2.4 + row * 0.9
          for (let j = 0; j < 7; j++) {
            const a = -Math.PI * (0.1 + j * 0.133)
            p.poly([x - k * 0.13, y, x + Math.cos(a) * k * 1.5, y + Math.sin(a) * k * 1.5, x + k * 0.13, y], j < 3 ? '#79b0a6' : '#2d4a3f')
          }
        }
      }
      for (let i = 0; i < 40; i++) {
        const k = hash(i, 71)
        const on = Math.sin(t * 1.3 + i * 2.7)
        if (on < 0.2) continue
        const x = (k & 1023) / 1023 * 384 + Math.sin(t * 0.4 + i) * 7
        const y = 146 + ((k >> 10) & 1023) / 1023 * 62 + Math.cos(t * 0.5 + i * 2) * 4
        p.box(x, y, 0.7, 0.7, '#fae8aa')
        p.glow(x, y, 4, '#ebb256', on * 0.5)
      }
      // A dog who knows the way.
      const x = wrap(t * 5, 460) - 40
      const y = 152.4 + Math.sin(x * 0.03) * 0.6
      if (Math.abs(x - 170) > 0) {
        p.box(x - 1.7, y - 2.2, 3.4, 1.2, '#151020')
        for (let i = 0; i < 4; i++) p.line([x - 1.4 + i * 0.9, y - 1.4, x - 1.4 + i * 0.9 + Math.sin(t * 10 + i * 2) * 0.5, y], 0.36, '#151020')
        p.oval(x + 2.2, y - 2.9, 0.8, 0.6, '#151020')
        p.line([x - 1.7, y - 2.1, x - 2.7, y - 3.2 + Math.sin(t * 12) * 0.3], 0.3, '#151020')
      }
    },
  },
}

export const biomeNames = Object.keys(BIOMES)

/** Works out what does not change from frame to frame. */
export const prepare = name => {
  const b = BIOMES[name]
  if (b.sky.table === undefined) {
    b.sky.table = ramp(b.sky.ramp)
    if (b.sky.sun !== undefined) b.sky.sun.packed = packed(b.sky.sun.color)
    for (const layer of b.layers) layer.table = ramp(layer.ramp.map((c, i, all) => [i / (all.length - 1), c]))
    const r = rng(hash(name.length, 99))
    b.sky.points = Array.from({ length: b.sky.stars ?? 0 }, () => ({
      x: r() * 384, y: r() ** 1.4 * (b.sky.horizon - 12), speed: r.range(0.2, 1.6), phase: r() * 9, packed: packed(r() < 0.7 ? b.sky.star : mix(b.sky.star, b.inks[1], 0.5)),
    }))
    b.treeList = []
    if (b.trees !== undefined) {
      const { n, from, to, h, avoid, layer } = b.trees
      for (let i = 0; i < n; i++) {
        const x = r.range(from, to)
        if (Math.abs(x - b.hotel.x) < avoid) continue
        const y = b.layers[layer].top(x, 8) + r.range(0, 4)
        b.treeList.push([x, y + 0.6, r.range(h[0], h[1])])
      }
      b.treeList.sort((p, q) => p[1] - q[1])
    }
  }
  return b
}

export const inkOf = (name, i) => shade(BIOMES[name].inks[i], 0)
