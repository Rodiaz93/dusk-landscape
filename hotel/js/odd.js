// What is wrong with the room. `back` is behind the furniture, `mid` is around it, `front` is over everything.
// The room is 240 by 180: the far wall runs from 38 to 202 and stands on 122, and the near edge is at 180.

import { figure } from './figure.js'
import { shade } from './palette.js'
import { hash, noise1, rng, TAU } from './rand.js'

const wrap = (v, n) => ((v % n) + n) % n
/** Floor position at depth z (0 far, 1 near), and how large things are there. */
export const floorAt = z => ({ y: 122 + 58 * z, k: 1 + 0.46 * z })

const fishy = (p, x, y, d, size, c) => {
  p.oval(x, y, size, size * 0.55, c)
  p.poly([x - d * size * 0.8, y, x - d * size * 1.7, y - size * 0.6, x - d * size * 1.7, y + size * 0.6], c)
  p.box(x + d * size * 0.45, y - size * 0.25, size * 0.24, size * 0.24, '#120c10')
}

export const ODD = {
  none: {},

  flood: {
    mid(p, room, t) {
      const top = 146
      p.ctx.globalAlpha = 0.72
      const pts = [0, 180]
      for (let i = 0; i <= 30; i++) pts.push(i * 8, top + Math.sin(i * 0.9 + t * 1.3) * 1.1 + Math.sin(i * 0.4 - t * 0.8) * 1.2)
      pts.push(240, 180)
      p.poly(pts, '#1f6f86')
      p.ctx.globalAlpha = 1
      for (let i = 0; i < 26; i++) {
        const y = top + 2 + (hash(i, 3) % 32)
        const x = wrap((hash(i, 4) % 240) + t * (2 + i % 3), 260) - 10
        p.line([x, y, x + 6 + (i % 4) * 3, y], 0.7, i % 3 ? '#5fb0b8' : '#dff2ee')
      }
      for (let i = 0; i < 3; i++) {
        const x = wrap(40 + i * 84 + t * 3, 270) - 15
        const y = top + 4 + i * 8 + Math.sin(t * 1.3 + i) * 1
        const k = 1 + i * 0.3
        p.poly([x - 8 * k, y, x + 8 * k, y, x + 4 * k, y + 4 * k, x - 4 * k, y + 4 * k], '#fff4dc')
        p.poly([x - 4 * k, y, x, y - 7 * k, x + 4 * k, y], '#e8d8c0')
      }
      fishy(p, wrap(t * 9, 300) - 30, 170, 1, 6, '#ff8a4a')
    },
  },

  snow: {
    mid(p) {
      p.blob([-10, 190, -6, 158, 28, 150, 62, 160, 104, 168, 150, 163, 190, 152, 226, 150, 250, 162, 250, 190], '#e6eef2')
      p.blob([30, 126, 60, 118, 96, 124, 130, 120, 168, 118, 206, 124, 200, 130, 40, 130], '#c9d8e4')
      for (let i = 0; i < 9; i++) p.oval(70 + i * 12, 158 + (i % 2) * 3.6 + i * 0.7, 2.2, 1, '#9fb4c8')
    },
    front(p, room, t) {
      for (let i = 0; i < 90; i++) {
        const k = hash(i, 44)
        const x = wrap((k % 240) + Math.sin(t * 0.6 + i) * 6, 240)
        const y = wrap(((k >> 9) % 180) + t * (9 + (i % 5) * 3), 184) - 2
        p.oval(x, y, 0.7 + (i % 3) * 0.35, 0.7 + (i % 3) * 0.35, '#fffaf0')
      }
    },
  },

  forest: {
    back(p, room, t) {
      const r = rng(room.seed)
      for (let i = 0; i < 9; i++) {
        const x = 42 + i * 19 + r.range(-5, 5)
        if (x > 80 && x < 160) continue
        p.line([x, 124, x + r.range(-4, 4), 10], 3.4, '#e8dccb')
        for (let k = 0; k < 7; k++) p.box(x - 1.6, 20 + k * 15 + r() * 8, 2 + r() * 1.4, 1, '#3a2a30')
      }
    },
    mid(p, room, t) {
      for (const [x, w] of [[14, 9], [226, 10]]) {
        p.poly([x - w, 182, x - w * 0.6, -4, x + w * 0.5, -4, x + w, 182], '#d8c8b4')
        for (let k = 0; k < 11; k++) p.box(x - w * 0.6 + (hash(k, x) % 7), 8 + k * 16, w * 0.7, 1.8, '#3a2a30')
      }
      for (let i = 0; i < 60; i++) {
        const x = hash(i, 5) % 240
        const y = hash(i, 6) % 24 + (x < 50 || x > 190 ? 10 : -6)
        p.oval(x + Math.sin(t * 0.7 + i) * 1.2, y, 6, 3.6, ['#4f8a52', '#2f5f44', '#7da34a'][i % 3], i)
      }
      for (let i = 0; i < 26; i++) {
        const x = 10 + (hash(i, 9) % 220)
        const y = 150 + (hash(i, 10) % 28)
        p.line([x, y, x - 1.4, y - 6], 0.8, '#4f8a52')
        p.line([x, y, x + 1.8, y - 5], 0.8, '#7da34a')
      }
      for (const [x, y] of [[60, 164], [67, 168], [184, 170], [205, 160]]) {
        p.box(x - 1, y - 5, 2.4, 5, '#fff0dc')
        p.oval(x, y - 5, 4.4, 3, '#c8323a', 0, Math.PI, TAU)
        p.oval(x - 1.4, y - 6.4, 0.7, 0.6, '#fff4dc')
        p.oval(x + 1.7, y - 6, 0.7, 0.6, '#fff4dc')
      }
    },
  },

  stars: {
    ambient: '#4a4a86',
    back(p, room, t) {
      p.poly([0, 0, 240, 0, 202, 24, 38, 24], '#0c1230')
      p.fade(38, 22, 164, 66, '#0c1230', '#2a2f6a')
      const r = rng(room.seed)
      const spots = Array.from({ length: 70 }, () => [r() * 240, r() ** 1.3 * 82])
      const inside = spots.filter(([x, y]) => y < 22 || (x > 40 && x < 200)).sort((a, b) => a[0] - b[0])
      for (let i = 1; i < inside.length - 1; i++) if (i % 7 < 5 && Math.abs(inside[i][1] - inside[i + 1][1]) < 34) p.line([...inside[i], ...inside[i + 1]], 0.35, '#8a94d8')
      inside.forEach(([x, y], i) => {
        const s = 0.6 + (i % 4) * 0.3 + Math.sin(t * 2 + i) * 0.2
        p.oval(x, y, s, s, i % 5 ? '#fff4dc' : '#ffc861')
      })
      const k = wrap(t * 0.12, 1)
      if (k < 0.12) p.line([50 + k * 900, 14 + k * 260, 40 + k * 900, 11 + k * 260], 0.8, '#fffaf0')
    },
  },

  deep: {
    ambient: '#3a86a0',
    mid(p, room, t) {
      p.ctx.globalAlpha = 0.34
      p.fade(0, 0, 240, 180, '#5fd0d6', '#0f4a6a')
      p.ctx.globalAlpha = 1
      for (const x of [8, 20, 214, 230]) {
        const pts = []
        for (let k = 0; k <= 8; k++) pts.push(x + Math.sin(t * 0.8 + k * 0.8 + x) * k * 0.9, 182 - k * 13)
        p.curve(pts, 4, x % 20 ? '#2f6a4a' : '#4f8a52')
      }
    },
    front(p, room, t) {
      for (let i = 0; i < 11; i++) {
        const a = t * 0.22 + i * 1.9
        const x = 120 + Math.sin(a) * 104
        const y = 34 + (i * 31) % 120 + Math.sin(a * 2.3) * 7
        if (x > 84 && x < 156 && y > 34 && y < 86) continue
        fishy(p, x, y, Math.cos(a) > 0 ? 1 : -1, 3.4 + (i % 3) * 1.6, ['#ff8a4a', '#ffd24a', '#e85a7a', '#fff4dc'][i % 4])
      }
      for (let i = 0; i < 22; i++) {
        const k = wrap(t * 0.13 + i * 0.137, 1)
        p.ring(12 + (hash(i, 8) % 216) + Math.sin(k * 12 + i) * 3, 180 - k * 190, 1 + (i % 3) * 0.8, 1 + (i % 3) * 0.8, 0.5, '#dff2ee')
      }
    },
  },

  upside: {
    mid(p, room) {
      const c = room.colors
      p.at(120, 1, () => {
        p.box(-26, -26, 52, 3, c.wood)
        for (const x of [-24, 22]) p.box(x, -23, 2, 23, c.woodDark)
        p.oval(-8, -29, 6, 2, '#fff4dc')
        p.box(8, -34, 4, 8, c.accent)
        p.poly([14, -26, 20, -26, 19, -33, 15, -33], '#5f9a96')
        for (const side of [-1, 1]) {
          p.box(side * 40 - 6, -16, 12, 2, c.wood)
          p.box(side * 40 + side * 5, -34, 2, 34, c.woodDark)
          p.box(side * 40 - side * 6, -16, 2, 16, c.woodDark)
        }
        p.oval(68, -7, 6, 6, '#241a22')
        p.oval(74, -13, 3.6, 3.4, '#241a22')
        p.oval(75, -13.4, 0.8, 0.8, '#ffd24a')
      }, { sx: 1.1, sy: -1.1 })
    },
  },

  whale: {
    mid(p, room, t) {
      const side = -room.side
      const x = side < 0 ? 0 : 240
      const b = Math.sin(t * 0.5) * 2
      p.at(x, 84 + b, () => {
        // Bricks where the wall used to be.
        for (let i = 0; i < 11; i++) p.at(14 + (hash(i, 2) % 34), 88 - b - (hash(i, 7) % 9), () => p.box(-4, -2, 8, 4.4, shade(room.colors.wall, -0.2)), { turn: i })
        p.blob([-20, -56, 26, -46, 58, -14, 66, 16, 52, 40, 18, 52, -20, 56], '#243a5e')
        p.blob([-20, -48, 22, -40, 50, -14, 58, 8, 20, 10, -20, 6], '#35557e')
        p.blob([-20, 16, 24, 20, 60, 20, 50, 38, 18, 49, -20, 52], '#c9d4da')
        for (let i = 0; i < 6; i++) p.curve([-16, 24 + i * 4.6, 16, 27 + i * 4, 48 - i * 5, 25 + i * 3], 0.7, '#7f95a8')
        p.curve([-10, 14, 30, 18, 63, 16], 1.4, '#15243c')
        const isShut = Math.sin(t * 0.6) > 0.96
        p.oval(26, 2, 7, 6, '#15243c')
        if (!isShut) {
          p.oval(27, 2, 4.6, 4.4, '#fff4dc')
          p.oval(29, 2.4, 2.8, 3, '#15101c')
          p.oval(30, 1, 0.9, 0.9, '#fffaf0')
        }
        for (const [bx, by] of [[10, -34], [30, -28], [44, -12]]) p.oval(bx, by, 2.6, 2, '#8fa4b4')
      }, { sx: -side, sy: 1 })
    },
  },

  moon: {
    ambient: '#5a5a94',
    mid(p, room, t) {
      const x = 120 - room.side * 26
      const y = 156 + Math.sin(t * 0.6) * 0.8
      p.oval(x, 171, 17, 3, 'rgba(8,4,14,.5)')
      p.oval(x, y, 15, 15, '#ffeebb')
      p.oval(x - 3, y - 3, 11, 11, '#fffaf0')
      for (const [dx, dy, r] of [[-6, 3, 2.6], [4, -6, 2], [6, 5, 3], [-2, -9, 1.4], [0, 9, 1.6]]) p.oval(x + dx, y + dy, r, r * 0.9, '#d8c38a')
      p.glow(x, y, 78, '#ffeebb', 0.62)
      p.line([x + 12, y - 7, x + 26, y - 1, x + 34, y + 14], 0.6, '#c8b8a0')
    },
  },

  train: {
    mid(p, room, t) {
      const at = u => {
        const a = u * TAU
        return [120 + Math.cos(a) * 96, 150 + Math.sin(a) * 19]
      }
      p.ring(120, 150, 98, 20.6, 0.8, room.colors.metal)
      p.ring(120, 150, 93, 17.6, 0.8, room.colors.metal)
      for (let i = 0; i < 44; i++) {
        const [x, y] = at(i / 44)
        p.line([x - 2.6, y, x + 2.6, y + 1], 0.8, room.colors.woodDark)
      }
      for (let i = 7; i >= 0; i--) {
        const u = t * 0.05 - i * 0.023
        const [x, y] = at(u)
        const k = 0.8 + (y - 130) / 60
        p.box(x - 4.6 * k, y - 7 * k, 9.2 * k, 6 * k, i === 0 ? '#1c1420' : ['#a43030', '#e8b04a', '#2f6f86'][i % 3])
        p.box(x - 3 * k, y - 5.6 * k, 2.2 * k, 2 * k, '#ffe6a8')
        p.box(x + 0.8 * k, y - 5.6 * k, 2.2 * k, 2 * k, '#ffe6a8')
        p.oval(x - 2.6 * k, y - 0.6 * k, 1.4 * k, 1.4 * k, '#1c1420')
        p.oval(x + 2.6 * k, y - 0.6 * k, 1.4 * k, 1.4 * k, '#1c1420')
        if (i === 0) {
          p.box(x - 1, y - 11 * k, 2.4 * k, 4 * k, '#1c1420')
          for (let j = 0; j < 6; j++) {
            const [sx, sy] = at(u - j * 0.012)
            p.faint(0.7 - j * 0.1, () => p.oval(sx, sy - 13 * k - j * 2.6, 2 + j, 1.6 + j * 0.8, '#fff4dc'))
          }
        }
      }
    },
  },

  rain: {
    ambient: '#6a7894',
    mid(p, room, t) {
      for (let i = 0; i < 6; i++) p.oval(40 + i * 34, 166 + (i % 3) * 5, 18, 3, '#5f8aa8')
      for (let i = 0; i < 12; i++) {
        const k = wrap(t * 1.4 + i * 0.31, 1)
        p.faint(1 - k, () => p.ring(20 + (hash(i, 6) % 200), 160 + (hash(i, 9) % 18), k * 7, k * 2, 0.5, '#dff2ee'))
      }
    },
    front(p, room, t) {
      for (let i = 0; i < 70; i++) {
        const k = hash(i, 21)
        const x = k % 240
        const y = wrap(((k >> 9) % 160) + t * 150, 160) + 16
        p.line([x, y, x - 0.8, y + 6], 0.5, i % 3 ? '#8fb4c8' : '#dff2ee')
      }
      for (let i = 0; i < 24; i++) p.oval(6 + i * 10 + Math.sin(t * 0.3 + i) * 3, 7 + (hash(i, 3) % 9), 13, 8, i % 3 ? '#8a94a8' : '#b8c0cc')
      if (Math.sin(t * 0.9) > 0.985) p.glow(60, 14, 160, '#fffaf0', 0.8)
    },
  },

  balloons: {
    mid(p, room, t) {
      for (let i = 0; i < 34; i++) {
        const x = 8 + (hash(i, 31) % 226)
        const y = 14 + (hash(i, 32) % 16) + Math.sin(t * 0.9 + i) * 1.4 + (x < 60 || x > 180 ? (hash(i, 33) % 24) : -4)
        const c = ['#e8583a', '#ffc861', '#5fb0b0', '#f59ab0', '#fff0dc'][i % 5]
        p.curve([x, y + 7, x + Math.sin(t + i) * 2, y + 22, x + Math.sin(t * 0.8 + i) * 3, y + 38], 0.35, '#fff4dc')
        p.oval(x, y, 7.4, 8.6, shade(c, -0.18))
        p.oval(x + 1, y - 1, 5.8, 7, c)
        p.oval(x + 2.6, y - 4, 1.4, 2, '#fffaf0')
      }
    },
  },

  candles: {
    ambient: '#6a4a5a',
    mid(p, room, t) {
      for (let i = 0; i < 26; i++) {
        const x = 12 + (hash(i, 12) % 216)
        const y = 148 + (hash(i, 14) % 29)
        const h = 6 + (hash(i, 15) % 12)
        if (Math.abs(x - 120 - room.side * 62) < 18) continue
        p.box(x - 1.8, y - h, 3.6, h, '#fff0dc')
        p.oval(x, y, 3.4, 1, '#e8d0b0')
        p.oval(x, y - h - 2.4, 1.1, 2.6 + Math.sin(t * 9 + i) * 0.4, '#ffc861')
        if (i % 2) p.glow(x, y - h - 2, 20, '#ff9a40', 0.42)
      }
    },
  },

  clocks: {
    back(p, room, t) {
      const r = rng(room.seed)
      for (let i = 0; i < 46; i++) {
        const x = 44 + r() * 152
        const y = 28 + r() * 86
        if (x > 78 && x < 162 && y > 30 && y < 92) continue
        const s = 4 + r() * 5
        const c = r.pick([room.colors.wood, '#a43030', '#d0a24a', '#2f5f6f'])
        if (r() < 0.3) p.box(x - s * 1.1, y - s * 1.1, s * 2.2, s * 2.2, c)
        else p.oval(x, y, s * 1.2, s * 1.2, c)
        p.oval(x, y, s, s, '#fff4dc')
        const a = t * r.range(-1.4, 1.4) + r() * 9
        p.line([x, y, x + Math.sin(a) * s * 0.75, y - Math.cos(a) * s * 0.75], 0.6, '#1c1420')
        p.line([x, y, x + Math.sin(a / 12) * s * 0.5, y - Math.cos(a / 12) * s * 0.5], 0.9, '#1c1420')
      }
    },
  },

  books: {
    mid(p, room) {
      const c = room.colors
      for (let i = 0; i < 17; i++) {
        const x = 8 + (hash(i, 61) % 224)
        if (Math.abs(x - 120 - room.side * 62) < 26 || Math.abs(x - 120) < 24) continue
        const y = 142 + (hash(i, 62) % 34)
        const n = 4 + (hash(i, 63) % 15)
        for (let j = 0; j < n; j++) {
          const w = 13 + (hash(j, i) % 6)
          p.box(x - w / 2 + (hash(j, i + 9) % 5) - 2, y - (j + 1) * 3.2, w, 2.9, [c.accent, '#a43030', c.cloth, '#fff0c8', '#2f5f44', '#e8b04a', c.wood][hash(j, i + 3) % 7])
          p.box(x - w / 2 + (hash(j, i + 9) % 5) - 2, y - (j + 1) * 3.2, w, 0.6, '#fff4dc')
        }
      }
    },
  },

  laundry: {
    mid(p, room, t) {
      for (const [y, seed] of [[26, 1], [40, 2]]) {
        p.curve([0, y - 10, 60, y + 1, 120, y - 14 + seed * 3, 180, y + 1, 240, y - 10], 0.5, '#fff4dc')
        for (let i = 0; i < 10; i++) {
          const x = 8 + i * 24 + seed * 7
          if (x > 78 && x < 158 && seed === 2) continue
          const top = y - 6 + Math.sin(x / 240 * TAU * 2 - 1.5) * 4 - (seed === 1 && x > 80 && x < 160 ? 12 : 0)
          const s = Math.sin(t * 1.1 + i) * 1.4
          const c = ['#fff4dc', '#f59ab0', '#8fc4d0', '#ffc861', '#e8583a'][(i + seed) % 5]
          if (i % 3 === 0) p.poly([x - 7, top, x + 7, top, x + 11 + s, top + 7, x + 6 + s, top + 8, x + 6 + s, top + 19, x - 6 + s, top + 19, x - 6 + s, top + 8, x - 11 + s, top + 7], c)
          else if (i % 3 === 1) p.poly([x - 8, top, x + 8, top, x + 8 + s, top + 21, x - 8 + s, top + 21], c)
          else {
            for (const k of [-4, 3]) p.line([x + k, top, x + k + s * 0.4, top + 8, x + k + 3 + s * 0.6, top + 10], 3.4, c)
          }
        }
      }
    },
  },

  butterflies: {
    front(p, room, t) {
      for (let i = 0; i < 30; i++) {
        const a = t * (0.16 + (i % 4) * 0.03) + i * 2.1
        const x = 120 + Math.sin(a) * (60 + (i * 13) % 58) + Math.sin(a * 5) * 4
        const y = 70 + Math.sin(a * 1.7 + i) * 56 + Math.cos(a * 7) * 3
        if (x > 86 && x < 154 && y > 38 && y < 80) continue
        const f = Math.abs(Math.sin(t * 9 + i * 2))
        const c = ['#ff9a4a', '#4aa0d0', '#ffd24a', '#f07a9a'][i % 4]
        p.poly([x, y, x - 5 * f, y - 4, x - 6 * f, y + 1, x - 3 * f, y + 4], c)
        p.poly([x, y, x + 5 * f, y - 4, x + 6 * f, y + 1, x + 3 * f, y + 4], shade(c, 0.2))
        p.line([x, y - 2, x, y + 3], 0.8, '#1c1420')
      }
    },
  },

  birds: {
    front(p, room, t) {
      for (let i = 0; i < 22; i++) {
        const a = t * 0.7 + i * 0.29
        const x = 120 + Math.cos(a) * (84 + (i % 5) * 6)
        const y = 40 + Math.sin(a) * 18 + (i % 4) * 5
        const f = Math.sin(t * 11 + i) * 3
        if (Math.sin(a) > 0 && x > 80 && x < 160) continue
        p.line([x - 6, y - f, x - 2, y, x, y + 0.6, x + 2, y, x + 6, y - f], 1.5, i % 4 ? '#fff4dc' : '#2a2a48')
      }
      for (let i = 0; i < 5; i++) {
        const k = wrap(t * 0.08 + i / 5, 1)
        p.oval(30 + i * 44 + Math.sin(k * 14) * 7, k * 180, 2.6, 0.9, '#fff4dc', Math.sin(k * 14) * 0.7)
      }
    },
  },

  dune: {
    mid(p, room, t) {
      p.blob([-14, 196, -14, 138, 18, 128, 54, 140, 92, 163, 132, 170, 172, 162, 208, 150, 254, 158, 254, 196], '#e0a860')
      p.blob([-14, 196, -14, 150, 14, 138, 40, 146, 60, 166, 40, 184], '#f4c880')
      for (let i = 0; i < 9; i++) p.curve([4 + i * 26, 166 + (i % 3) * 5, 14 + i * 26, 163 + (i % 3) * 5, 25 + i * 26, 167 + (i % 3) * 5], 0.7, '#b87a40')
      const x = 120 - room.side * 100
      p.line([x, 142, x, 112], 6, '#4f8a52')
      p.line([x, 128, x + 9, 126, x + 9, 117], 4, '#4f8a52')
      p.line([x + 1.4, 140, x + 1.4, 112], 1, '#8fc07a')
      for (let i = 0; i < 26; i++) {
        const k = wrap(t * 0.2 + i * 0.11, 1)
        p.box(k * 250 - 5, 132 + (hash(i, 4) % 34) + Math.sin(k * 9 + i) * 3, 1, 0.6, '#f4c880')
      }
    },
  },

  orange: {
    mid(p, room, t) {
      const x = 120 - room.side * 76
      const lean = room.side * 5
      for (let i = 0; i < 6; i++) p.at(x + (i - 2.5) * 8, 146 + (i % 2) * 3, () => p.box(-5, -1.4, 10, 2.8, room.colors.wood), { turn: (i - 2.5) * 0.2 })
      p.curve([x - 3, 150, x - 1, 110, x + lean, 66], 7, '#6a4028')
      p.curve([x, 104, x + 14, 90, x + 20, 66], 3, '#6a4028')
      p.curve([x, 96, x - 12, 84, x - 18, 62], 3, '#6a4028')
      for (let i = 0; i < 40; i++) {
        const a = hash(i, 4) / 4294967296 * TAU
        const r = Math.sqrt(hash(i, 5) / 4294967296)
        p.oval(x + lean * 0.4 + Math.cos(a) * r * 32, 46 + Math.sin(a) * r * 25 + Math.sin(t * 0.8 + i) * 0.7, 7, 4.6, ['#2f5f44', '#4f8a52', '#7da34a'][i % 3], i)
      }
      for (let i = 0; i < 13; i++) {
        const a = hash(i, 14) / 4294967296 * TAU
        const r = Math.sqrt(hash(i, 15) / 4294967296)
        const ox = x + lean * 0.4 + Math.cos(a) * r * 28
        const oy = 48 + Math.sin(a) * r * 22
        p.oval(ox, oy, 3.4, 3.4, '#ff8a2a')
        p.oval(ox + 0.8, oy - 1, 1.2, 1.1, '#ffe0a0')
      }
      for (let i = 0; i < 5; i++) p.oval(x - 18 + i * 10, 158 + (i % 2) * 5, 3.6, 3.4, '#ff8a2a')
    },
  },

  doorway: {
    back(p, room, t) {
      // On the side wall, a door that opens on a shore.
      const s = -room.side
      const x = v => 120 + s * v
      const frame = [x(88), 16, x(110), 2, x(110), 158, x(88), 128]
      p.poly(frame, '#fff0dc')
      const hole = [x(90), 21, x(108), 9, x(108), 154, x(90), 127]
      p.clip(hole, () => {
        p.fade(0, 0, 240, 84, '#6fb4d4', '#ffe6c0')
        p.fade(0, 78, 240, 84, '#2f8fa8', '#8fd4cc')
        p.oval(x(99), 62, 6, 6, '#fffaf0')
        for (let i = 0; i < 7; i++) p.line([x(88), 84 + i * 9 + Math.sin(t + i) * 1.4, x(110), 86 + i * 10 + Math.sin(t + i) * 1.4], 0.9, '#dff2ee')
        p.poly([x(88), 122, x(110), 140, x(110), 162, x(88), 134], '#f4d8a0')
      })
      p.poly([x(88), 128, x(110), 158, x(60), 176, x(52), 140], '#e8c890')
      for (let i = 0; i < 3; i++) p.oval(x(64 - i * 5), 160 + i * 5, 2.4, 1.2, '#e8583a')
      p.glow(x(94), 88, 80, '#ffe6c0', 0.4)
    },
  },

  parade: {
    mid(p, room, t) {
      for (let i = 0; i < 26; i++) {
        const u = wrap(t * 6 + i * 9.4, 250) - 5
        const y = 166 + Math.sin(u * 0.05) * 6
        const b = Math.abs(Math.sin(t * 6 + i)) * 0.8
        const c = ['#e8583a', '#ffc861', '#5fb0b0', '#fff0dc', '#7a5aa0'][i % 5]
        p.box(u - 1.2, y - 6 - b, 2.4, 4.6, c)
        p.oval(u, y - 7.4 - b, 1.3, 1.4, '#e2a276')
        p.line([u - 0.6, y - 1.6 - b, u - 0.6 + Math.sin(t * 6 + i), y], 0.6, '#1c1420')
        p.line([u + 0.6, y - 1.6 - b, u + 0.6 - Math.sin(t * 6 + i), y], 0.6, '#1c1420')
        if (i % 4 === 0) {
          p.line([u + 1, y - 5 - b, u + 2, y - 14 - b], 0.4, '#d0a24a')
          p.oval(u + 2, y - 15 - b, 1.8, 2, '#ffd98a')
          p.glow(u + 2, y - 15 - b, 11, '#ffb050', 0.6)
        } else if (i % 7 === 3) p.poly([u + 1, y - 5, u + 6, y - 8, u + 6, y - 3], '#d0a24a')
      }
    },
  },

  city: {
    ambient: '#5a5a8a',
    mid(p, room, t) {
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i < 17; i++) {
          const k = hash(i, row + 50)
          const x = 66 + i * 6.6 + row * 2 - row * 5
          const y = 142 + row * 9
          const h = 5 + (k % 15) + (k % 11 === 0 ? 12 : 0)
          const w = 5.4 + row * 0.5
          p.box(x, y - h, w, h, ['#2a2f55', '#3a3f6a', '#1f2444'][k % 3])
          for (let j = 1; j < h / 2.4; j++) {
            for (let m = 0; m < 3; m++) if (hash(j * 3 + m, k) % 3) p.box(x + 0.8 + m * 1.6, y - j * 2.4, 0.8, 1, '#ffe08c')
          }
        }
      }
      for (let i = 0; i < 12; i++) p.box(wrap(i * 19 + t * (i % 2 ? 9 : -9), 118) + 62, 151 + (i % 3) * 9, 1.4, 0.8, i % 2 ? '#fff4dc' : '#e8583a')
      p.glow(120, 152, 74, '#ffb050', 0.34, 0.5)
    },
  },

  leaves: {
    mid(p) {
      for (let i = 0; i < 150; i++) {
        const x = hash(i, 71) % 240
        const y = 146 + (hash(i, 72) % 34)
        p.oval(x, y, 3.2, 1.5, ['#d9682e', '#a43030', '#e8b04a', '#8a4a2a'][i % 4], i)
      }
    },
    front(p, room, t) {
      for (let i = 0; i < 18; i++) {
        const k = wrap(t * 0.09 + i * 0.173, 1)
        p.oval((hash(i, 73) % 240) + Math.sin(k * 11 + i) * 11, k * 172, 3.2, 1.3, ['#d9682e', '#a43030', '#e8b04a'][i % 3], Math.sin(k * 11 + i) * 1.2)
      }
    },
  },

  mirrorball: {
    ambient: '#5a4a8a',
    mid(p, room, t) {
      p.line([120, 0, 120, 16], 0.6, '#1c1420')
      p.oval(120, 23, 9, 9, '#8a94b8')
      for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) if ((i + j + Math.floor(t * 3)) % 3 === 0) p.box(113 + i * 2.4, 16.6 + j * 2.8, 2, 2.2, '#fffaf0')
    },
    front(p, room, t) {
      for (let i = 0; i < 64; i++) {
        const a = i * 2.4 + t * 0.4
        const r = 26 + (i * 37) % 130
        const x = 120 + Math.cos(a) * r
        const y = 70 + Math.sin(a) * r * 0.62
        if (x > 86 && x < 154 && y > 38 && y < 80) continue
        p.oval(x, y, 2.8, 2, ['#fff4dc', '#ff9ab8', '#8fe0e0', '#ffd98a'][i % 4], a)
      }
    },
  },

  echo: {
    ambient: '#7a7aa0',
    back(p, room, t) {
      if (room.guest === undefined) return
      for (let i = 4; i > 0; i--) {
        p.faint(0.62 - i * 0.1, () => p.at(120 + room.side * (62 - i * 27), 150 - i * 3, () => {
          figure(p, { ...room.guest.look, top: '#dfe8f0', bottom: '#b8c8d8', skin: '#f0f4f8', hairColor: '#c8d4e0', trim: '#fff' }, { lean: Math.sin(t * 0.8 - i) * 0.06, arms: [[0.1, 0.3], [-0.1, 0.1]] }, t - i)
        }, { sx: -room.side * 1.2, sy: 1.2 }))
      }
    },
  },

  vines: {
    mid(p, room, t) {
      const r = rng(room.seed)
      for (let i = 0; i < 17; i++) {
        const side = i % 2 ? 1 : -1
        // They leave the guest room to breathe.
        const x0 = 120 + side * r.range(side === room.side ? 104 : 82, 122)
        const pts = [x0, -4]
        let x = x0
        const n = r.int(6, 12)
        for (let k = 1; k < n; k++) {
          x += r.range(-9, 9) - (side === room.side ? 0 : side * 1.6)
          pts.push(x + Math.sin(t * 0.5 + k + i) * 1, k * 13)
        }
        p.curve(pts, 1.3, '#2f5f44')
        for (let k = 2; k < pts.length; k += 2) {
          p.oval(pts[k] + 3, pts[k + 1], 3.8, 2.1, '#4f8a52', 0.6)
          p.oval(pts[k] - 3, pts[k + 1] + 4, 3.8, 2.1, '#7da34a', -0.6)
          if ((k + i) % 5 === 0) {
            p.oval(pts[k], pts[k + 1] + 2, 3, 3, '#f59ab0')
            p.oval(pts[k], pts[k + 1] + 2, 1.1, 1.1, '#ffd24a')
          }
        }
      }
    },
  },

  tentacles: {
    mid(p, room, t) {
      const x0 = 120 - room.side * 52
      for (let i = 0; i < 7; i++) {
        const dir = (i - 3) * 0.32
        const pts = []
        for (let k = 0; k < 9; k++) {
          pts.push(x0 + dir * k * 14 + Math.sin(t * 0.9 + k * 0.7 + i) * k * 0.8, 146 - Math.sin(k / 8 * 2.3) * (26 + i * 3) + k * 2.2)
        }
        for (let k = 0; k < 8; k++) p.line(pts.slice(k * 2, k * 2 + 4), 7.4 - k * 0.78, i % 2 ? '#a8405a' : '#c8586a')
        for (let k = 1; k < 8; k++) p.oval(pts[k * 2], pts[k * 2 + 1] + 2, 1.5 - k * 0.13, 1.2 - k * 0.1, '#ffd0c0')
      }
      p.oval(x0, 148, 26, 4, '#1c1018')
    },
  },

  small: { scale: 1.78 },
  vast: { scale: 0.46 },

  gravity: {
    front(p, room, t) {
      const c = room.colors
      const things = [
        () => p.box(-6, -4, 12, 8, '#a43030'), () => { p.poly([-4, -3, 4, -3, 3, 4, -3, 4], '#fff4dc'); p.ring(5, 0, 2, 2, 1, '#fff4dc') },
        () => p.oval(0, 0, 5, 5, '#ff8a2a'), () => { p.box(-1, -8, 2, 16, c.wood); p.oval(0, -9, 3, 4, c.metal) },
        () => p.poly([-7, -5, 7, -5, 9, 5, -5, 5], '#fff0c8'), () => { p.box(-7, -1, 14, 2, c.wood); p.box(-6, 1, 1.6, 9, c.woodDark); p.box(5, 1, 1.6, 9, c.woodDark); p.box(-7, -11, 1.8, 10, c.wood) },
        () => { p.oval(0, 0, 4, 6, '#5f9a96'); p.box(-1.4, -10, 2.8, 5, '#5f9a96') }, () => p.oval(0, 0, 7, 2.6, '#fff4dc'),
      ]
      things.forEach((draw, i) => {
        const side = i % 2 ? 1 : -1
        p.at(120 + side * (54 + (i * 17) % 46) + Math.sin(t * 0.3 + i) * 6, 34 + (i * 29) % 104 + Math.sin(t * 0.5 + i * 2) * 5, draw, { turn: t * 0.24 * side + i })
      })
    },
  },

  smoke: {
    ambient: '#8a7a80',
    front(p, room, t) {
      for (let i = 0; i < 9; i++) {
        const x = wrap(i * 34 + t * 5, 320) - 40
        p.faint(0.3, () => p.oval(x, 150 + (i % 3) * 11 + Math.sin(t * 0.4 + i) * 3, 40, 9, '#fff0e4'))
      }
    },
  },

  letters: {
    mid(p) {
      for (let i = 0; i < 120; i++) {
        const x = hash(i, 81) % 240
        const y = 140 + (hash(i, 82) % 40)
        p.at(x, y, () => {
          p.box(-5, -3, 10, 6, i % 4 ? '#fff4dc' : '#e8d0b0')
          p.line([-5, -3, 0, 0.6, 5, -3], 0.4, '#a89080')
          p.box(2.6, -2.2, 1.6, 1.6, i % 3 ? '#e8583a' : '#3a7a98')
        }, { turn: (hash(i, 83) % 100) / 50 - 1 })
      }
    },
    front(p, room, t) {
      for (let i = 0; i < 7; i++) {
        const k = wrap(t * 0.1 + i / 7, 1)
        p.at((hash(i, 84) % 200) + 20 + Math.sin(k * 9) * 10, k * 160, () => {
          p.box(-5, -3, 10, 6, '#fff4dc')
          p.line([-5, -3, 0, 0.6, 5, -3], 0.4, '#a89080')
        }, { turn: Math.sin(k * 9) * 0.6 })
      }
    },
  },

  cats: {
    mid(p, room, t) {
      for (let i = 0; i < 15; i++) {
        const x = 12 + (hash(i, 91) % 218)
        if (Math.abs(x - 120 - room.side * 62) < 16) continue
        const y = 150 + (hash(i, 92) % 28)
        const c = ['#241a22', '#d98a4a', '#fff0dc', '#7a7484'][i % 4]
        const d = i % 2 ? 1 : -1
        const nod = Math.sin(t * 0.8 + i)
        p.oval(x, y - 6, 5.4, 6, c)
        p.oval(x + d * 1.4, y - 14 + nod * 0.4, 4, 3.6, c)
        p.poly([x + d * -1.6, y - 16, x + d * -1.2, y - 20, x + d * 1, y - 17], c)
        p.poly([x + d * 4.6, y - 16, x + d * 4.6, y - 20, x + d * 2.2, y - 17], c)
        p.curve([x - d * 4, y - 2, x - d * 12, y - 1, x - d * 11 + nod * 2, y - 10], 1.8, c)
        p.oval(x + d * 0.6, y - 14.2 + nod * 0.4, 0.7, 0.9, c === '#fff0dc' ? '#2f6f86' : '#ffd24a')
        p.oval(x + d * 3.4, y - 14.2 + nod * 0.4, 0.7, 0.9, c === '#fff0dc' ? '#2f6f86' : '#ffd24a')
      }
    },
  },

  fireflies: {
    ambient: '#4a5a80',
    front(p, room, t) {
      for (let i = 0; i < 34; i++) {
        const on = Math.sin(t * 1.2 + i * 2.6)
        if (on < 0) continue
        const x = 120 + Math.sin(t * 0.21 + i * 1.7) * 108
        const y = 96 + Math.cos(t * 0.26 + i * 2.3) * 74
        if (x > 86 && x < 154 && y > 38 && y < 80) continue
        p.oval(x, y, 1, 1, '#fff4b0')
        p.glow(x, y, 13, '#d8e060', on * 0.6)
      }
    },
  },

  sway: {
    /** A cabin at sea: the lamp and the horizon disagree. */
    back(p, room, t) {
      const a = Math.sin(t * 0.7) * 5
      const x = 120 - room.side * 62
      p.oval(x, 66, 17, 17, '#d0a24a')
      p.clipOval(x, 66, 14, 14, () => {
        p.box(x - 15, 50, 30, 32, '#8fc4d0')
        p.poly([x - 16, 66 + a, x + 16, 66 - a, x + 16, 84, x - 16, 84], '#1f6f86')
        p.line([x - 16, 67 + a, x + 16, 67 - a], 1.2, '#dff2ee')
      })
      for (let i = 0; i < 8; i++) p.oval(x + Math.cos(i / 8 * TAU) * 15.6, 66 + Math.sin(i / 8 * TAU) * 15.6, 0.9, 0.9, '#7a5a20')
    },
  },

  laptop: {
    /** The night shift: a small screen that has kept working. */
    ambient: '#3a3f7a',
    mid(p, room, t) {
      const x = 120 + room.side * 21
      const y = 98
      p.poly([x - 13, y, x + 13, y, x + 16, y + 3, x - 16, y + 3], '#8a94a8')
      p.box(x - 12, y - 17, 24, 17, '#1c1420')
      p.box(x - 10.6, y - 15.6, 21.2, 14, '#141a3a')
      p.oval(x + 3, y - 8, 2.8, 2.8, '#ff9a68')
      p.poly([x - 10.6, y - 1.6, x - 10.6, y - 5, x - 6, y - 8.6, x - 1, y - 4, x + 4, y - 7, x + 10.6, y - 3, x + 10.6, y - 1.6], '#8a2f0c')
      const n = Math.floor(t * 2.2) % 5
      for (let i = 0; i <= n; i++) p.box(x - 9.4, y - 14.4 + i * 1.5, 4 + (hash(i, 7 + Math.floor(t * 0.44)) % 9), 0.7, i === n ? '#fff4dc' : '#6a8ab0')
      p.glow(x, y - 8, 46, '#8fb4e8', 0.5)
      p.glow(120 - room.side * 40, 118, 40, '#6a8ab0', 0.2)
    },
  },

  ribbon: {
    mid(p, room, t) {
      const pts = []
      for (let i = 0; i <= 26; i++) pts.push(i * 10 - 10, 150 + noise1(i * 0.5 + room.seed % 50) * 18 + Math.sin(t * 0.5 + i * 0.4) * 1.4)
      p.curve(pts, 7, shade(room.colors.accent, -0.2))
      p.curve(pts.map((v, i) => (i % 2 ? v - 1.6 : v)), 2.4, '#fff4dc')
    },
  },
}

export const oddNames = Object.keys(ODD)
