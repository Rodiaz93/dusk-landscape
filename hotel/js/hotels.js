// Twelve ways to build a hotel. Each stands on 0,0 with up as minus y, and says where its windows are.

import { alpha, mix, shade } from './palette.js'
import { hash, rng, TAU } from './rand.js'
import { neon } from './draw.js'

export const PANE = { w: 3.2, h: 2.4 }

/** Rows of windows: the first is floor `first`, at the bottom. */
const grid = ({ cols, floors, dx = 5.4, dy = 5, x = 0, y = -4.6, first = 1, start = 1, skip = () => false }) => {
  const out = []
  for (let f = 0; f < floors; f++) {
    const n = typeof cols === 'function' ? cols(f) : cols
    for (let i = 0; i < n; i++) {
      if (skip(f, i, n)) continue
      out.push({
        number: (first + f) * 100 + start + i,
        x: x + (i - (n - 1) / 2) * dx - PANE.w / 2,
        y: y - f * dy - PANE.h / 2,
        ...PANE,
      })
    }
  }
  return out
}

// What a wall is made of, drawn only where it shows and only once it is near.
export const texture = (p, x, y, w, h, c, kind, seed = 1) => {
  const sizes = {
    brick: [0.62, 0.26], stone: [1.25, 0.8], plank: [40, 0.46], salt: [1.7, 0.95], basalt: [0.55, 3.4],
    panel: [2.7, 2.5], adobe: [2.6, 1.5], plate: [4.2, 2.5], concrete: [2.7, 5],
  }
  const [bw, bh] = sizes[kind]
  if (Math.min(bw, bh) * p.s < 2.6) return
  const v = p.view
  const x0 = Math.max(x, v.x0)
  const x1 = Math.min(x + w, v.x1)
  const y0 = Math.max(y, v.y0)
  const y1 = Math.min(y + h, v.y1)
  if (x0 >= x1 || y0 >= y1) return
  const dark = shade(c, -0.42)
  const lit = shade(c, 0.16)
  const gap = Math.max(0.03, 0.8 / p.s)
  for (let j = Math.floor((y0 - y) / bh); y + j * bh < y1; j++) {
    const by = y + j * bh
    const off = kind === 'panel' || kind === 'plate' || kind === 'concrete' || kind === 'plank' ? 0 : j % 2 ? bw / 2 : 0
    for (let i = Math.floor((x0 - x - off) / bw); x + off + i * bw < x1; i++) {
      const bx = Math.max(x, x + off + i * bw)
      const ex = Math.min(x + w, x + off + (i + 1) * bw)
      const ey = Math.min(y + h, by + bh)
      if (ex <= bx) continue
      const k = hash(i * 7 + 3, j * 131 + seed)
      const tone = ((k & 255) / 255 - 0.5) * (kind === 'plate' || kind === 'panel' ? 0.1 : 0.3)
      if (kind !== 'adobe' || k % 5 === 0) p.box(bx, by, ex - bx, ey - by, shade(c, tone))
      if (kind === 'adobe') {
        if (k % 7 === 0) p.line([bx, by, bx + bw * 0.3, by + bh * 0.4, bx + bw * 0.2, by + bh * 0.9], 0.03, dark)
        continue
      }
      p.box(bx, ey - gap, ex - bx, gap, dark)
      p.box(ex - gap, by, gap, ey - by, dark)
      if (bh * p.s > 14) p.box(bx, by, ex - bx - gap, gap, lit)
      if (kind === 'plate') {
        for (const [rx, ry] of [[0.12, 0.12], [0.88, 0.12], [0.12, 0.86], [0.88, 0.86]]) {
          p.oval(bx + bw * rx, by + bh * ry, 0.09, 0.09, lit)
        }
      }
    }
  }
}

// The wall just around a window: the frame, what hangs off it, and the light that gets out.
const dress = (p, win, ink, kind, t, seed) => {
  const { x, y, w, h } = win
  if (!p.sees(x - 3, y - 3, w + 6, h + 6)) return
  const r = hash(win.number, seed)
  if (win.isLit) p.glow(x + w / 2, y + h / 2, 4.2, ink.glow, 0.34)
  if (w * p.s < 7) return
  const f = 0.26
  p.box(x - f, y - f, w + f * 2, h + f * 2, shade(ink.trim, -0.2))
  p.box(x - f, y - f, w + f * 2, 0.08, shade(ink.trim, 0.3))
  if (w * p.s < 22) return
  if (w * p.s > 90) {
    // The moulding, for anyone with their nose to it.
    for (const [d, tone] of [[0.23, 0.35], [0.17, -0.5], [0.13, 0.15], [0.05, -0.55]]) {
      p.box(x - d, y - d, 0.03, h + d * 2, shade(ink.trim, tone))
      p.box(x + w + d - 0.03, y - d, 0.03, h + d * 2, shade(ink.trim, tone * 0.6 - 0.1))
      p.box(x - d, y - d, w + d * 2, 0.03, shade(ink.trim, tone))
    }
  }

  const isOpen = kind !== 'port'
  if (isOpen && r & 1) {
    // Shutters, folded back.
    for (const side of [-1, 1]) {
      const sx = side < 0 ? x - f - 1.02 : x + w + f + 0.08
      p.box(sx + 0.06, y - 0.02, 0.94, h + 0.18, shade(ink.wallDark, -0.4))
      p.box(sx, y - 0.1, 0.94, h + 0.2, ink.shutter)
      for (let i = 0; i < 9; i++) p.box(sx + 0.14, y + 0.1 + i * 0.25, 0.66, 0.07, shade(ink.shutter, i % 2 ? -0.4 : 0.22))
      p.box(sx, y - 0.1, 0.06, h + 0.2, shade(ink.shutter, 0.3))
    }
  }
  p.box(x - f - 0.18, y + h + f - 0.05, w + f * 2 + 0.36, 0.24, ink.trim)
  p.box(x - f - 0.18, y + h + f - 0.05, w + f * 2 + 0.36, 0.06, shade(ink.trim, 0.45))
  p.box(x - f - 0.1, y + h + f + 0.19, w + f * 2 + 0.2, 0.12, shade(ink.wallDark, -0.4))
  if (r & 2) {
    // A window box.
    const by = y + h + f - 0.42
    p.box(x + 0.1, by + 0.2, w - 0.2, 0.38, shade(ink.shutter, -0.15))
    for (let i = 0; i < 17; i++) {
      const k = hash(i, r)
      const fx = x + 0.2 + (i / 16) * (w - 0.4)
      const tall = 0.12 + (k & 7) * 0.035
      const sway = Math.sin(t * 1.1 + i) * 0.03
      p.line([fx, by + 0.24, fx + sway, by + 0.24 - tall], 0.05, ink.leaf)
      p.oval(fx + sway, by + 0.24 - tall, 0.085, 0.085, k & 8 ? ink.cloth : shade(ink.cloth, 0.35))
    }
  } else if (r & 4) {
    // Somebody's washing, or a cat, or a lamp with a moth.
    const lx = x + w + f + 0.5
    p.line([lx, y - 0.5, lx + 0.35, y - 0.5, lx + 0.35, y - 0.25], 0.06, ink.dark)
    p.box(lx + 0.2, y - 0.25, 0.3, 0.42, ink.glow)
    p.glow(lx + 0.35, y, 2.2, ink.glow, 0.6)
    const a = t * 2.1 + r
    p.oval(lx + 0.35 + Math.cos(a) * 0.5, y + Math.sin(a * 1.7) * 0.4, 0.07, 0.04, ink.trim)
  } else if (r & 8) {
    const cx = x + (r & 16 ? 0.5 : w - 0.6)
    const cy = y + h + f - 0.05
    const c = shade(ink.dark, 0.06)
    p.oval(cx, cy - 0.24, 0.24, 0.26, c)
    p.oval(cx + 0.02, cy - 0.58, 0.16, 0.14, c)
    p.poly([cx - 0.12, cy - 0.62, cx - 0.1, cy - 0.82, cx, cy - 0.68], c)
    p.poly([cx + 0.16, cy - 0.62, cx + 0.14, cy - 0.82, cx + 0.04, cy - 0.68], c)
    p.curve([cx + 0.2, cy - 0.1, cx + 0.5, cy + 0.2, cx + 0.42 + Math.sin(t * 1.4) * 0.12, cy + 0.6], 0.08, c)
    if (Math.sin(t * 0.7 + r) > -0.93) {
      p.box(cx - 0.05, cy - 0.61, 0.045, 0.045, ink.glow)
      p.box(cx + 0.07, cy - 0.61, 0.045, 0.045, ink.glow)
    }
  }
}

const wall = (p, x, y, w, h, ink, kind, seed) => {
  if (!p.sees(x, y, w, h)) return
  p.fade(x, y, w, h, ink.wallLit, ink.wall, false)
  texture(p, x, y, w, h, ink.wall, kind, seed)
  // Away from the sun, the wall goes dark.
  const side = ink.sunSide ?? 1
  p.ctx.globalCompositeOperation = 'multiply'
  p.fade(x, y, w, h, side > 0 ? ink.shadeTone : '#ffffff', side > 0 ? '#ffffff' : ink.shadeTone, true)
  p.ctx.globalCompositeOperation = 'source-over'
}

const cornice = (p, x, y, w, ink, h = 0.5) => {
  p.box(x - 0.35, y, w + 0.7, h, ink.trim)
  p.box(x - 0.35, y + h, w + 0.7, h * 0.5, shade(ink.wallDark, -0.35))
}

const flag = (p, x, y, h, c, t, seed = 0) => {
  p.line([x, y, x, y - h], 0.22, '#d9c4a8')
  const pts = [x, y - h]
  const tail = []
  for (let i = 0; i <= 6; i++) {
    const wave = Math.sin(t * 4 - i * 0.9 + seed) * 0.16 * i * 0.35
    pts.push(x + i * 0.55, y - h + wave)
    tail.unshift(x + i * 0.55, y - h + 1.7 + wave)
  }
  p.poly([...pts, ...tail], c)
}

const smoke = (p, x, y, c, t, size = 1) => {
  for (let i = 0; i < 9; i++) {
    const k = (t * 0.16 + i / 9) % 1
    p.faint((1 - k) * 0.42, () => p.oval(x + k * k * 9 * size + Math.sin(k * 9 + i) * 0.8 * size, y - k * 12 * size, (0.5 + k * 2.6) * size, (0.4 + k * 1.9) * size, c))
  }
}

const door = (p, ink, x = 0, w = 4.4, h = 5.4) => {
  p.box(x - w / 2 - 0.5, -h - 0.7, w + 1, h + 0.7, ink.trim)
  p.fade(x - w / 2, -h, w, h, shade(ink.glow, 0.3), ink.glow)
  p.box(x - 0.12, -h, 0.24, h, ink.trim)
  p.box(x - w / 2, -h * 0.62, w, 0.18, ink.trim)
  p.glow(x, -h / 2, 11, ink.glow, 0.42, 0.7)
}

const STYLES = {
  grand: {
    wall: 'brick',
    windows: () => [
      ...grid({ cols: 6, floors: 4, y: -8.6 }),
      ...grid({ cols: 1, floors: 5, x: -21.4, y: -8.6, start: 7 }),
      ...grid({ cols: 1, floors: 5, x: 21.4, y: -8.6, start: 8 }),
    ],
    back(p, ink, t) {
      wall(p, -17.6, -28.6, 35.2, 28.6, ink, 'brick', 1)
      // The steep roof, with its own small round lights.
      p.poly([-18.6, -28.4, -14.4, -38, 14.4, -38, 18.6, -28.4], ink.roof)
      p.poly([-18.6, -28.4, -14.4, -38, -10, -38, -12.4, -28.4], shade(ink.roof, -0.35))
      for (let i = 0; i < 9 && p.s > 3; i++) p.line([-18.2 + i * 0.44, -29.4 - i * 1.02, 18.2 - i * 0.44, -29.4 - i * 1.02], 0.1, shade(ink.roof, -0.3))
      for (const x of [-9.6, 0, 9.6]) {
        p.oval(x, -33, 1.7, 2.1, ink.trim)
        p.oval(x, -32.9, 1.15, 1.5, ink.glow)
      }
      p.line([-14.4, -38, 14.4, -38], 0.5, ink.trim)
      for (const x of [-21.4, 21.4]) {
        wall(p, x - 4, -33, 8, 33, ink, 'brick', 5)
        cornice(p, x - 4, -33.2, 8, ink)
        p.poly([x - 4.9, -33, x, -47, x + 4.9, -33], ink.roof)
        p.poly([x - 4.9, -33, x, -47, x - 1.2, -33], shade(ink.roof, -0.35))
        p.poly([x + 2.8, -33, x, -47, x + 4.9, -33], ink.roofLit)
        flag(p, x, -46.6, 5, ink.cloth, t, x)
      }
      cornice(p, -17.6, -28.8, 35.2, ink)
      for (let i = 1; i < 4; i++) p.box(-17.6, -6 - i * 5 - 0.1, 35.2, 0.2, shade(ink.wall, -0.25))
      p.box(-11, -39.6, 0.3, 1.8, ink.dark)
      p.box(10.7, -39.6, 0.3, 1.8, ink.dark)
      neon(p, -9.6, -44.6, 4.6, ink.sign, t)
      p.box(-11.4, -39.7, 22.8, 0.3, ink.dark)
      door(p, ink)
      p.poly([-5.4, -6.1, 0, -8, 5.4, -6.1], ink.cloth)
      for (let i = 0; i < 3; i++) p.box(-3.4 - i * 0.8, -0.8 + i * 0.4, 6.8 + i * 1.6, 0.45, shade(ink.trim, -i * 0.18))
      for (const x of [-13.6, -8.2, 8.2, 13.6]) {
        p.box(x - 1.5, -4.6, 3, 3.6, ink.trim)
        p.fade(x - 1.2, -4.3, 2.4, 3, ink.glow, shade(ink.glow, -0.35))
      }
    },
  },

  salt: {
    wall: 'salt',
    windows: () => [
      ...grid({ cols: 9, floors: 2, y: -4.4, dx: 5.6 }),
      ...grid({ cols: 5, floors: 1, y: -14.6, first: 3, dx: 5.6 }),
      ...grid({ cols: 1, floors: 1, y: -20.8, first: 4 }),
    ],
    back(p, ink, t) {
      wall(p, -26.4, -11.6, 52.8, 11.6, ink, 'salt', 1)
      wall(p, -14.6, -17.8, 29.2, 6.6, ink, 'salt', 2)
      p.oval(0, -17.6, 8.6, 8, ink.wall, 0, Math.PI, TAU)
      p.oval(2.6, -18, 5, 6.6, ink.wallLit, 0, Math.PI, TAU)
      wall(p, -3.6, -23.4, 7.2, 5.8, ink, 'salt', 3)
      cornice(p, -26.4, -11.9, 52.8, ink, 0.5)
      cornice(p, -14.6, -18, 29.2, ink, 0.4)
      p.oval(0, -23.4, 3.6, 3, ink.trim, 0, Math.PI, TAU)
      p.line([0, -26.2, 0, -31], 0.26, ink.trim)
      p.oval(0, -31, 0.7, 0.7, ink.glow)
      p.glow(0, -31, 7, ink.glow, 0.5)
      for (const x of [-26.4, 26.4]) {
        p.poly([x - 3, 0, x - 1.4, -14.4, x + 1.4, -14.4, x + 3, 0], ink.wallLit)
        p.poly([x - 3, 0, x - 1.4, -14.4, x - 0.4, -14.4, x - 1, 0], ink.wallDark)
        p.oval(x, -14.6, 1.7, 1.7, ink.trim)
      }
      neon(p, 6.6, -23.4, 3.2, ink.sign, t)
    },
  },

  liner: {
    wall: 'plate',
    windows: () => [
      ...grid({ cols: 10, floors: 1, y: -9.6 }),
      ...grid({ cols: 9, floors: 1, y: -15.4, first: 2 }),
      ...grid({ cols: 7, floors: 1, y: -20.6, first: 3, x: -1 }),
      ...grid({ cols: 4, floors: 1, y: -25.8, first: 4, x: -4 }),
    ],
    back(p, ink, t) {
      const hull = [-41, -13, 35, -13, 43, -16.4, 36, 0, 31, 3, -33, 3, -38, 0]
      for (const [x, k] of [[-12, 0], [-1, 1], [10, 2]]) {
        p.poly([x - 2.6, -28, x - 1.8, -42, x + 3.4, -42, x + 2.6, -28], ink.cloth)
        p.poly([x - 1.96, -39, x - 1.8, -42, x + 3.4, -42, x + 3.24, -39], ink.dark)
        p.poly([x + 1.4, -28, x + 2.2, -39, x + 3.24, -39, x + 2.6, -28], shade(ink.cloth, 0.3))
        smoke(p, x + 0.8, -42.4, ink.smoke, t + k * 3, 1.1)
      }
      p.line([27, -13, 29, -44], 0.4, ink.trim)
      p.line([-34, -13, -33, -38], 0.4, ink.trim)
      p.line([-33, -38, -11, -42, 11, -42, 29, -44, 43, -16], 0.14, ink.trim)
      for (let i = 0; i <= 26; i++) {
        const u = i / 26
        const x = -33 + u * 62
        p.oval(x, -39.6 - Math.sin(u * Math.PI) * 2.6 + Math.sin(u * 21) * 0.5, 0.34, 0.34, i % 2 ? ink.glow : ink.sign)
      }
      wall(p, -16, -28.4, 24, 5.6, ink, 'plate', 5)
      wall(p, -21.6, -23.2, 41.2, 5.6, ink, 'plate', 4)
      wall(p, -27.4, -18, 54.8, 5.6, ink, 'plate', 3)
      cornice(p, -16, -28.6, 24, ink, 0.4)
      cornice(p, -21.6, -23.4, 41.2, ink, 0.4)
      cornice(p, -27.4, -18.2, 54.8, ink, 0.4)
      p.poly(hull, ink.hull)
      p.clip(hull, () => {
        if (p.s > 1) texture(p, -42, -17, 86, 20, ink.hull, 'plate', 2)
        p.box(-42, -0.6, 86, 4, ink.cloth)
        p.box(-42, -12.9, 86, 0.8, ink.trim)
        p.ctx.globalCompositeOperation = 'multiply'
        p.fade(-42, -17, 86, 20, ink.shadeTone, '#ffffff', true)
        p.ctx.globalCompositeOperation = 'source-over'
      })
      neon(p, -8.4, -51.6, 5, ink.glow, t)
      for (let i = 0; i < 4; i++) {
        p.oval(-24 + i * 4.8 + (i > 1 ? 26 : 0), -19.2, 1.9, 0.9, ink.trim, 0, 0, Math.PI)
      }
    },
  },

  steps: {
    wall: 'stone',
    windows: () => [
      ...grid({ cols: 9, floors: 1, y: -4.6 }),
      ...grid({ cols: 8, floors: 1, y: -11, first: 2 }),
      ...grid({ cols: 6, floors: 1, y: -17.4, first: 3 }),
      ...grid({ cols: 4, floors: 1, y: -23.8, first: 4 }),
      ...grid({ cols: 2, floors: 1, y: -30.2, first: 5 }),
    ],
    back(p, ink, t) {
      const half = [27.4, 23.6, 18.2, 12.8, 7.4]
      half.forEach((w, i) => {
        const y = -6.4 * (i + 1)
        wall(p, -w, y, w * 2, 6.6, ink, 'stone', i + 1)
        p.box(-w - 0.7, y - 0.5, w * 2 + 1.4, 1, ink.wallLit)
        p.box(-w - 0.7, y + 0.5, w * 2 + 1.4, 0.4, shade(ink.wallDark, -0.4))
        const r = rng(i + 40)
        for (let k = 0; k < 8 - i; k++) {
          const x = r.range(-w, w)
          const len = r.range(1.5, 5)
          const sway = Math.sin(t * 0.8 + k + i) * 0.3
          p.curve([x, y, x + sway * 0.4, y + len / 2, x + sway, y + len], 0.3, ink.leaf)
          p.oval(x, y - 0.2, 1.3, 0.8, ink.leaf)
          if (k % 3 === 0) p.oval(x + 0.5, y - 0.6, 0.35, 0.35, ink.cloth)
        }
      })
      p.poly([-9, -32, 0, -41, 9, -32], ink.roof)
      p.poly([0, -41, 9, -32, 3, -32], ink.roofLit)
      for (let i = 0; i < 12 && p.s > 3; i++) p.line([-8.4 + i * 1.4, -32.2, -1.6 + i * 0.26, -40], 0.12, shade(ink.roof, -0.35))
      for (const x of [-6.6, 6.6]) p.line([x, -32, x, -36], 0.4, ink.dark)
      neon(p, -6.7, -46.6, 3.2, ink.sign, t)
      p.box(-7.4, -43, 15, 0.25, ink.dark)
      // Water off the side of the terraces.
      for (let i = 0; i < 5; i++) {
        const y = -6.4 * (i + 1)
        const x = half[i] + 0.3
        p.fade(x, y, 1.8, 6.6, shade(ink.sky, 0.45), ink.sky)
        for (let k = 0; k < 4; k++) p.box(x + 0.2 + k * 0.4, y + ((t * 5 + k * 1.7 + i) % 6.2), 0.12, 1.1, '#fffaf0')
      }
    },
  },

  mesa: {
    wall: 'adobe',
    windows(r) {
      const out = []
      const rows = [6, 7, 6, 5, 4]
      rows.forEach((n, f) => {
        for (let i = 0; i < n; i++) {
          out.push({
            number: (f + 1) * 100 + i + 1,
            x: (i - (n - 1) / 2) * 6.6 + r.range(-1, 1) + 1 - PANE.w / 2,
            y: -5.6 - f * 6.4 + r.range(-0.9, 0.9) - PANE.h / 2,
            ...PANE,
          })
        }
      })
      return out
    },
    back(p, ink, t) {
      const rock = [-31, 0.5, -28, -9, -29.5, -17, -25, -24, -25.5, -33, -19, -37.6, 4, -38.6, 17, -36.6, 21, -30, 26, -27, 27.6, -17, 30, -11, 34, 0.5]
      p.poly(rock, ink.wall)
      p.clip(rock, () => {
        p.fade(-32, -39, 68, 40, ink.wallLit, ink.wall)
        texture(p, -32, -39, 68, 40, ink.wall, 'adobe', 3)
        for (let i = 0; i < 8; i++) {
          const y = -4 - i * 4.7
          p.curve([-32, y, -14, y + 1.6, 2, y - 0.7, 18, y + 1.3, 35, y - 0.4], i % 3 === 0 ? 1 : 0.4, i % 2 ? shade(ink.wall, -0.22) : ink.wallLit)
        }
        p.ctx.globalCompositeOperation = 'multiply'
        p.fade(-32, -39, 68, 40, ink.shadeTone, '#ffffff', true)
        p.ctx.globalCompositeOperation = 'source-over'
      })
      for (const [x, y, h] of [[-15, -8.4, 5.4], [9.6, -14.6, 5.6], [-4.4, -21, 5.2], [14, -27, 5]]) {
        for (const dx of [0, 1.3]) p.line([x + dx, y + h, x + dx + 0.3, y - 1], 0.26, ink.trim)
        for (let i = 0; i < 6; i++) p.line([x, y + h - 0.7 - i, x + 1.4, y + h - 0.7 - i], 0.18, ink.trim)
      }
      door(p, ink, 1, 3.4, 4)
      p.line([-10, -38, -10, -43], 0.3, ink.dark)
      p.line([9, -38, 9, -43], 0.3, ink.dark)
      neon(p, -9, -45.6, 3.9, ink.sign, t)
      for (const [x, s] of [[-24, 1], [25, 0.8]]) {
        p.line([x, -29 + (s < 1 ? 3 : 0), x, -36 + (s < 1 ? 3 : 0)], 1.1 * s, ink.leaf)
        p.line([x, -32.4, x + 1.7, -32.8, x + 1.8, -34.6], 0.8 * s, ink.leaf)
      }
    },
  },

  tower: {
    wall: 'concrete',
    windows: () => [
      ...grid({ cols: 5, floors: 10, y: -11.4, dx: 5.2, dy: 4.7, first: 2 }),
    ],
    back(p, ink, t) {
      wall(p, -14, -57, 28, 57, ink, 'concrete', 2)
      for (let i = 0; i < 11; i++) p.box(-14.4, -9.3 - i * 4.7, 28.8, 0.34, shade(ink.wall, 0.18))
      cornice(p, -14, -57.4, 28, ink, 0.8)
      // A water tank on legs, as every roof has.
      for (const x of [-9.4, -4.6]) p.line([x, -57.4, x + 0.4, -63], 0.3, ink.dark)
      p.box(-10, -69, 6, 6, ink.shutter)
      p.poly([-10.6, -69, -7, -72, -3.4, -69], ink.dark)
      p.line([7, -57.4, 7, -73], 0.3, ink.dark)
      if (Math.sin(t * 2.6) > 0) p.glow(7, -73, 5, ink.cloth, 0.9)
      p.oval(7, -73, 0.5, 0.5, ink.cloth)
      p.box(-16.6, -48, 3, 34, ink.dark)
      neon(p, -16, -46.6, 3.9, ink.sign, t, { isDown: true, bad: 2 })
      p.box(-15.4, -7.6, 30.8, 1, ink.cloth)
      p.box(-15.4, -6.6, 30.8, 0.34, ink.glow)
      for (let i = 0; i < 14; i++) if ((i + Math.floor(t * 5)) % 3) p.oval(-14.6 + i * 2.26, -7.1, 0.3, 0.3, ink.glow)
      door(p, ink, 0, 6, 5)
      for (const x of [-9.4, 9.4]) p.fade(x - 3, -5.2, 6, 4.2, ink.glow, shade(ink.glow, -0.4))
    },
  },

  domes: {
    wall: 'panel',
    windows: () => [
      ...grid({ cols: 5, floors: 3, y: -7, x: 0, start: 4 }),
      ...grid({ cols: 1, floors: 1, y: -22, x: 0, first: 4 }),
      ...grid({ cols: 3, floors: 2, y: -5.4, x: -27, start: 1 }),
      ...grid({ cols: 3, floors: 2, y: -5.4, x: 27, start: 9 }),
    ],
    back(p, ink, t) {
      p.box(-34, -3.4, 68, 3.6, ink.hull)
      for (const [x, r] of [[-27, 12.4], [27, 12.4], [0, 19.6]]) {
        const y = -2
        p.oval(x, y, r, r * 1.28, ink.hull, 0, Math.PI, TAU)
        p.clip([x - r, y, x + r, y, x + r, y - r * 1.4, x - r, y - r * 1.4], () => p.clipOval(x, y, r - 0.6, r * 1.28 - 0.6, () => {
          p.fade(x - r, y - r * 1.3, r * 2, r * 1.3, shade(ink.sky, 0.12), ink.wall)
          const w = x === 0 ? 14.4 : 9
          const h = x === 0 ? 17.4 : 11.4
          wall(p, x - w, y - h, w * 2, h, ink, 'panel', r)
          if (x === 0) wall(p, -3.6, y - 23, 7.2, 5.6, ink, 'panel', 9)
          p.box(x - w - 0.5, y - h - 0.4, w * 2 + 1, 0.6, ink.trim)
        }))
        for (const k of [0.34, 0.72]) p.ring(x, y, r * k, r * 1.28, 0.3, ink.trim, 0, Math.PI, TAU)
        p.ring(x, y, r, r * 1.28, 0.7, ink.trim, 0, Math.PI, TAU)
        p.faint(0.5, () => p.ring(x, y, r * 0.86, r * 1.12, 0.8, '#fffaf0', 0, Math.PI * 1.14, Math.PI * 1.34))
        for (let i = 0; i < 5; i++) {
          const k = (t * 0.12 + i / 5 + r) % 1
          p.ring(x + r * 0.7 + Math.sin(k * 14 + i) * 1.2, y - r - k * 26, 0.3 + k * 0.6, 0.3 + k * 0.6, 0.16, ink.trim)
        }
      }
      neon(p, -6.4, -34, 3.1, ink.sign, t)
      p.line([0, -27, 0, -30.4], 0.3, ink.trim)
    },
  },

  balloon: {
    wall: 'plank',
    isFlying: true,
    windows: () => [
      ...grid({ cols: 6, floors: 3, y: -5, dx: 5.4 }),
      ...grid({ cols: 2, floors: 1, y: -21, dx: 6.4, first: 4 }),
    ],
    back(p, ink, t) {
      for (const [x, y, r, k] of [[-19, -58, 12, 0], [19, -56, 12.6, 1], [0, -68, 15.4, 2]]) {
        const sway = Math.sin(t * 0.5 + k) * 0.8
        for (const dx of [-0.7, 0, 0.7]) p.line([x + sway + dx * r * 0.5, y + r * 1.02, x * 0.8 + dx * 6, -20], 0.16, ink.dark)
        p.oval(x + sway, y, r, r * 1.12, ink.cloth)
        p.clipOval(x + sway, y, r, r * 1.12, () => {
          for (let i = 0; i < 4; i++) p.oval(x + sway, y, r * (0.82 - i * 0.24), r * 1.13, i % 2 ? ink.cloth : ink.trim)
          p.ctx.globalCompositeOperation = 'multiply'
          p.fade(x - r - 1, y - r * 1.2, r * 2 + 2, r * 2.4, ink.shadeTone, '#ffffff', true)
          p.ctx.globalCompositeOperation = 'source-over'
        })
        p.poly([x + sway - 1.8, y + r * 1.08, x + sway + 1.8, y + r * 1.08, x + sway + 1.2, y + r * 1.08 + 2, x + sway - 1.2, y + r * 1.08 + 2], ink.shutter)
      }
      p.poly([-18, 0.4, 18, 0.4, 13, 5.4, -13, 5.4], ink.shutter)
      p.poly([-13, 5.4, 13, 5.4, 4, 8, -4, 8], shade(ink.shutter, -0.35))
      wall(p, -17, -17.6, 34, 18, ink, 'plank', 1)
      wall(p, -7.4, -24, 14.8, 6.6, ink, 'plank', 2)
      p.poly([-9.4, -23.6, 0, -30, 9.4, -23.6], ink.roof)
      p.poly([0, -30, 9.4, -23.6, 3, -23.6], ink.roofLit)
      p.poly([-19, -17.4, -13, -21.4, -7.4, -21.4, -7.4, -17.4], ink.roof)
      p.poly([19, -17.4, 13, -21.4, 7.4, -21.4, 7.4, -17.4], ink.roofLit)
      cornice(p, -18, -17.6, 36, ink, 0.4)
      p.line([-20, -0.4, 20, -0.4], 0.36, ink.trim)
      for (let i = 0; i < 17; i++) p.line([-19.6 + i * 2.45, 0.4, -19.6 + i * 2.45, -1.7], 0.14, ink.trim)
      p.line([-20, -1.8, 20, -1.8], 0.2, ink.trim)
      neon(p, -7.4, -35.4, 3.6, ink.sign, t)
      // A ladder, for guests who came some other way.
      const sway = Math.sin(t * 0.7) * 1.6
      p.curve([8, 5, 8 + sway * 0.4, 20, 8 + sway, 36], 0.16, ink.trim)
      p.curve([9.6, 5, 9.6 + sway * 0.4, 20, 9.6 + sway, 36], 0.16, ink.trim)
      for (let i = 0; i < 15; i++) {
        const k = i / 15
        p.line([8 + sway * k * k, 6 + k * 29, 9.6 + sway * k * k, 6 + k * 29], 0.14, ink.trim)
      }
    },
  },

  modules: {
    wall: 'panel',
    windows: () => [
      ...grid({ cols: 8, floors: 1, y: -5.4, dx: 6.2 }),
      ...grid({ cols: 6, floors: 1, y: -13, dx: 6.2, first: 2, x: -3 }),
      ...grid({ cols: 3, floors: 1, y: -20.6, dx: 6.2, first: 3, x: -6 }),
    ],
    back(p, ink, t) {
      for (const [x, y, w] of [[0, -8.6, 52], [-3, -16.2, 40], [-6, -23.8, 21.6]]) {
        p.round(x - w / 2, y, w, 6.6, 3.1, ink.wall)
        p.round(x - w / 2 + 0.6, y + 0.5, w - 1.2, 2, 1, ink.wallLit)
        p.round(x - w / 2 + 0.6, y + 5, w - 1.2, 1.2, 0.6, ink.wallDark)
        if (p.s > 6) {
          for (let i = 1; i < w / 6.2 - 0.6; i++) p.box(x - w / 2 + 3 + i * 6.2 - 3.1, y + 0.2, 0.24, 6.2, shade(ink.wall, -0.3))
        }
        p.box(x - w / 2 + 3, y + 6.4, w - 6, 1.2, ink.dark)
      }
      for (const x of [-22, -11, 0, 11, 22]) {
        p.line([x, -2.4, x - 1.4, 0.4], 0.5, ink.trim)
        p.line([x, -2.4, x + 1.4, 0.4], 0.5, ink.trim)
      }
      p.line([19, -9, 19, -19], 0.6, ink.trim)
      p.at(19, -20.6, () => {
        p.oval(0, 0, 6.4, 2.6, ink.wall)
        p.oval(0, -0.5, 5.6, 1.9, ink.wallLit)
        p.line([0, -0.4, 1, -5], 0.26, ink.trim)
        p.oval(1, -5, 0.6, 0.6, ink.cloth)
      }, { turn: -0.6 + Math.sin(t * 0.12) * 0.25 })
      neon(p, -13.4, -30, 3.6, ink.sign, t)
      p.line([-13, -26, -13, -23.6], 0.25, ink.trim)
      p.line([2.6, -26, 2.6, -23.6], 0.25, ink.trim)
      p.oval(-27.6, -11.4, 1, 1, ink.cloth)
    },
  },

  lodge: {
    wall: 'plank',
    windows: () => [
      ...grid({ cols: 8, floors: 2, y: -5 }),
      ...grid({ cols: 5, floors: 1, y: -15.4, first: 3 }),
      ...grid({ cols: 3, floors: 1, y: -20.8, first: 4 }),
      ...grid({ cols: 1, floors: 1, y: -26.4, first: 5 }),
    ],
    back(p, ink, t) {
      wall(p, -23.4, -12.6, 46.8, 12.6, ink, 'plank', 1)
      const gable = [-23.6, -12.4, 0, -35, 23.6, -12.4]
      p.poly(gable, ink.wall)
      p.clip(gable, () => wall(p, -23.6, -35, 47.2, 23, ink, 'plank', 2))
      p.box(13, -33, 3.4, 12, ink.wallDark)
      smoke(p, 14.6, -33.6, ink.smoke, t, 1.2)
      p.line([-26.4, -9.6, 0, -35.4, 26.4, -9.6], 2, ink.roof, 'butt')
      // Snow has slid as far as it means to.
      p.line([-26, -11.2, 0, -36.8, 26, -11.2], 1.5, ink.snow)
      for (let i = 0; i < 26; i++) {
        const x = -25 + i * 2
        const y = -35.2 + Math.abs(x) * 0.98
        p.poly([x - 0.3, y + 0.2, x + 0.3, y + 0.2, x, y + 1.4 + (hash(i, 3) & 7) * 0.22], ink.snow)
      }
      p.box(-24.6, -12.8, 49.2, 0.7, ink.trim)
      for (let i = 0; i < 25; i++) p.line([-24 + i * 2, -12.4, -24 + i * 2, -10.8], 0.16, ink.trim)
      p.box(-24.6, -0.9, 49.2, 1.1, ink.snow)
      neon(p, -7.4, -42.6, 3.6, ink.sign, t)
      p.line([0, -37, 0, -39], 0.25, ink.dark)
    },
  },

  fort: {
    wall: 'basalt',
    windows: () => [
      ...grid({ cols: 6, floors: 3, y: -6, dx: 5.8, dy: 5.6 }),
      ...grid({ cols: 1, floors: 5, x: -23, y: -7, start: 7, dy: 6 }),
      ...grid({ cols: 1, floors: 4, x: 23, y: -7, start: 8, dy: 6 }),
    ],
    back(p, ink, t) {
      const teeth = (x, y, w) => {
        for (let i = 0; i < w / 2.4; i++) p.box(x + i * 2.4, y - 1.5, 1.4, 1.7, ink.wallLit)
      }
      wall(p, -19, -20.6, 38, 20.6, ink, 'basalt', 1)
      teeth(-18.6, -20.6, 37)
      for (const [x, h] of [[-23, 37], [23, 31]]) {
        wall(p, x - 4.6, -h, 9.2, h, ink, 'basalt', x + 40)
        p.box(x - 5.3, -h, 10.6, 1.6, ink.wall)
        teeth(x - 5.2, -h, 10.4)
        flag(p, x, -h - 1, 7, ink.cloth, t, x)
      }
      p.oval(0, -4.4, 3.4, 3.6, ink.trim, 0, Math.PI, TAU)
      door(p, ink, 0, 5, 4.2)
      for (const x of [-7.6, 7.6]) {
        p.line([x, -2.4, x, -4.4], 0.3, ink.dark)
        const f = Math.sin(t * 9 + x) * 0.2
        p.poly([x - 0.7, -4.4, x + f, -7 - f, x + 0.7, -4.4], ink.glow)
        p.glow(x, -5, 6, ink.glow, 0.6)
      }
      neon(p, -7.8, -28, 3.8, ink.sign, t)
      p.box(-8.6, -23.8, 18, 0.3, ink.dark)
    },
  },

  hacienda: {
    wall: 'adobe',
    windows: () => [
      ...grid({ cols: 9, floors: 1, y: -11.6, first: 2, dx: 5.8 }),
      ...grid({ cols: 4, floors: 1, y: -4.8, dx: 5.8, x: -14.5, start: 1 }),
      ...grid({ cols: 4, floors: 1, y: -4.8, dx: 5.8, x: 14.5, start: 5 }),
      ...grid({ cols: 1, floors: 3, y: -18.4, first: 3 }),
    ],
    back(p, ink, t) {
      wall(p, -28, -15.6, 56, 15.6, ink, 'adobe', 1)
      wall(p, -5, -31, 10, 16, ink, 'adobe', 2)
      const tiles = (x, y, w) => {
        p.box(x - 0.8, y, w + 1.6, 1.5, ink.roof)
        for (let i = 0; i < w / 1.1 + 1 && p.s > 2; i++) p.oval(x - 0.4 + i * 1.1, y + 1.5, 0.52, 0.52, ink.roofLit)
      }
      tiles(-28, -16.4, 56)
      tiles(-5, -31.8, 10)
      p.oval(0, -31.6, 4.6, 5.4, ink.roof, 0, Math.PI, TAU)
      p.oval(1.6, -31.8, 2.4, 4.6, ink.roofLit, 0, Math.PI, TAU)
      p.line([0, -37, 0, -40.4], 0.36, ink.trim)
      p.line([-1.1, -39.2, 1.1, -39.2], 0.36, ink.trim)
      for (let i = 0; i < 10; i++) {
        const x = -26.1 + i * 5.8
        p.box(x - 0.5, -8.2, 1, 8.2, ink.trim)
      }
      p.box(-28, -8.6, 56, 0.6, ink.trim)
      door(p, ink, 0, 4, 5)
      // Cut paper on strings, from the tower to the corners.
      for (const side of [-1, 1]) {
        for (let i = 0; i < 11; i++) {
          const u = i / 10
          const x = side * (5 + u * 23)
          const y = -27 + u * 11 + Math.sin(u * Math.PI) * 3
          const flap = Math.sin(t * 3 + i * 1.3) * 0.25
          p.poly([x - 0.8, y, x + 0.8, y, x + 0.8 + flap, y + 1.7, x + flap, y + 1.2, x - 0.8 + flap, y + 1.7], [ink.cloth, ink.glow, ink.sky, ink.leaf][i % 4])
        }
        p.curve([side * 5, -27, side * 16, -18.4, side * 28, -16], 0.12, ink.trim)
      }
      neon(p, -7.2, -46, 3.4, ink.sign, t)
      p.line([0, -40.4, 0, -42.4], 0.2, ink.dark)
    },
  },
}

export const styles = Object.keys(STYLES)

/** A hotel of a style: its windows, and how to draw what surrounds them. */
export const makeHotel = (style, seed, ink) => {
  const plan = STYLES[style]
  const r = rng(seed)
  const windows = plan.windows(r)
  const roles = {
    wallLit: shade(ink.wall, 0.22), wallDark: shade(ink.wall, -0.4), roofLit: shade(ink.roof, 0.25),
    hull: ink.dark, shutter: ink.roof, smoke: mix(ink.wall, ink.trim, 0.4), snow: '#eef4f0',
    shadeTone: mix(ink.dark, '#ffffff', 0.34), sign: ink.cloth, ...ink,
  }
  return {
    style,
    windows,
    isFlying: plan.isFlying === true,
    draw(p, t) {
      plan.back(p, roles, t)
      for (const win of windows) dress(p, win, roles, plan.wall, t, seed)
    },
    ink: roles,
    tint: alpha(ink.glow, 0.9),
  }
}
