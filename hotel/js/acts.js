// What a guest is doing when you look in. Each act draws its own props around the figure, facing right.

import { figure, POSE } from './figure.js'
import { shade } from './palette.js'
import { hash, TAU } from './rand.js'

const wave = (t, speed, size, at = 0) => Math.sin(t * speed + at) * size
const breathe = t => Math.sin(t * 1.3) * 0.012

const SIT = { hip: [0, -15.5], legs: [[1.5, 0.05], [1.42, -0.1]], arms: [[0.4, 1.3], [0.3, 1.2]], lean: -0.05 }
const sit = (t, more = {}) => ({ ...SIT, lean: SIT.lean + breathe(t), ...more })

const armchair = (p, c) => {
  p.round(-13, -31, 11, 28, 4, shade(c.cloth, -0.3))
  p.round(-11.6, -30, 8, 26, 3, c.cloth)
  p.round(-9, -15, 23, 10, 3, shade(c.cloth, 0.08))
  p.box(-10, -7, 23, 4, shade(c.cloth, -0.3))
  p.box(-10, -3.4, 2, 3.4, c.woodDark)
  p.box(10.6, -3.4, 2, 3.4, c.woodDark)
}
const armrest = (p, c) => {
  p.round(-9.4, -20.6, 19, 4.6, 2, shade(c.cloth, 0.2))
  p.round(-9, -17.4, 18, 13.4, 1.6, shade(c.cloth, -0.1))
}
const chair = (p, c, x = 0) => {
  p.line([x - 6.4, 0, x - 6, -15, x - 7.6, -34], 1.7, c.woodDark)
  p.line([x - 7, -31, x - 6.6, -22], 1.4, c.wood)
  p.box(x - 7, -15.6, 14, 2.2, c.wood)
  p.line([x + 5.6, -14, x + 6, 0], 1.6, c.wood)
}
const stool = (p, c) => {
  p.line([-3, -14, -5.4, 0], 1.4, c.woodDark)
  p.line([3, -14, 5.4, 0], 1.4, c.woodDark)
  p.round(-6, -16, 12, 2.8, 1, c.wood)
}
const table = (p, c, x, w, h = 20) => {
  p.line([x + 2, -h, x + 1, 0], 1.8, c.woodDark)
  p.line([x + w - 2, -h, x + w - 1, 0], 1.8, c.woodDark)
  p.box(x, -h - 1.8, w, 2.6, c.wood)
  p.box(x, -h - 1.8, w, 0.7, shade(c.wood, 0.3))
}
const steam = (p, x, y, t, c = '#fff4dc') => {
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.3 + i / 3) % 1
    p.faint(0.5 * (1 - k), () => p.oval(x + Math.sin(k * 7 + i * 2) * 1.4, y - k * 10, 0.7 + k, 1 + k, c))
  }
}
const cup = (p, x, y, c) => {
  p.poly([x - 2, y - 3, x + 2, y - 3, x + 1.4, y, x - 1.4, y], c)
  p.ring(x + 2.4, y - 1.8, 0.9, 0.9, 0.5, c)
  p.box(x - 3, y, 6, 0.6, c)
}
const note = (p, x, y, c) => {
  p.oval(x, y, 1.2, 0.9, c, -0.3)
  p.line([x + 1, y, x + 1, y - 4.4, x + 3, y - 3.6], 0.5, c)
}
const notes = (p, x, y, t, c) => {
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.22 + i / 3) % 1
    p.faint(Math.sin(k * Math.PI) * 0.9, () => note(p, x + k * 9 + Math.sin(k * 8 + i) * 3, y - k * 22, c))
  }
}

export const ACTS = {
  stand: (p, l, t) => figure(p, l, { lean: breathe(t), arms: [[0.02, 0.2], [-0.1, 0.1]] }, t),

  look: (p, l, t) => figure(p, l, { lean: -0.06 + breathe(t), nod: -0.16, arms: [[-0.35, 0.5], [-0.3, 0.55]] }, t),

  wave: (p, l, t) => figure(p, l, { lean: breathe(t), arms: [[2.5, 2.9 + wave(t, 6, 0.35)], [0, 0.1]] }, t),

  read(p, l, t, c) {
    armchair(p, c)
    figure(p, l, sit(t, { arms: [[0.7, 1.9], [0.6, 1.8]], nod: 0.24, legs: [[1.5, 0.55], [1.45, -0.05]] }), t, j => {
      const [x, y] = j.arms[0].hand
      p.poly([x - 4.6, y - 5.4, x + 0.4, y - 4, x + 0.4, y + 2.4, x - 4.6, y + 1], c.accent)
      p.poly([x + 0.4, y - 4, x + 5.4, y - 5.8, x + 5.4, y + 0.8, x + 0.4, y + 2.4], shade(c.accent, -0.3))
      p.poly([x - 4, y - 6, x + 0.4, y - 4.6, x + 5, y - 6.4, x + 0.4, y - 3.4], '#fff4dc')
    })
    armrest(p, c)
  },

  doze(p, l, t, c) {
    armchair(p, c)
    figure(p, { ...l, isAsleep: true }, sit(t, { lean: -0.16, nod: 0.34 + wave(t, 1.1, 0.04), arms: [[0.3, 0.9], [0.2, 0.8]], legs: [[1.4, 0.4], [1.5, 0.2]] }), t)
    armrest(p, c)
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.18 + i / 3) % 1
      const s = 1.4 + k * 2.2
      p.faint(1 - k, () => p.line([6 + k * 8, -48 - k * 20, 6 + k * 8 + s, -48 - k * 20, 6 + k * 8, -48 - k * 20 + s, 6 + k * 8 + s, -48 - k * 20 + s], 0.6, '#fff4dc'))
    }
  },

  tea(p, l, t, c) {
    chair(p, c)
    const up = Math.max(0, Math.sin(t * 0.7))
    figure(p, l, sit(t, { arms: [[0.5 + up * 0.5, 1.5 + up * 1.1], [0.4, 1.4]], nod: up * -0.1 }), t, j => {
      table(p, c, 9, 22, 20)
      p.oval(22, -23.4, 4.4, 3.8, c.accent)
      p.curve([25.6, -24, 29, -25, 29.6, -28], 1.2, c.accent)
      p.oval(22, -27.2, 1.6, 0.8, shade(c.accent, 0.3))
      steam(p, 29.6, -29, t)
      cup(p, j.arms[0].hand[0] + 1.6, j.arms[0].hand[1], '#fff4dc')
    })
  },

  write(p, l, t, c) {
    chair(p, c)
    figure(p, l, sit(t, { lean: 0.14, nod: 0.24, arms: [[0.7, 1.62 + wave(t, 7, 0.05)], [0.6, 1.5]] }), t, j => {
      table(p, c, 7, 30, 20)
      p.poly([10, -22.2, 20, -22.2, 22, -23.2, 12, -23.2], '#fff4dc')
      p.line([j.arms[0].hand[0], j.arms[0].hand[1], j.arms[0].hand[0] + 2.6, j.arms[0].hand[1] - 5.4], 0.7, c.accent)
      p.box(27, -25, 2.6, 3, '#1c1822')
      for (let i = 0; i < 4; i++) p.box(30.6 + (i % 2) * 0.4, -23 - i * 1, 5.4, 0.9, i % 2 ? '#fff4dc' : '#e8d8b8')
    })
  },

  type(p, l, t, c) {
    chair(p, c)
    figure(p, l, sit(t, { lean: 0.1, nod: 0.16, arms: [[0.6, 1.6 + wave(t, 13, 0.09)], [0.55, 1.55 + wave(t, 11, 0.1, 2)]] }), t, () => {
      table(p, c, 8, 30, 18)
      const slide = ((t * 1.2) % 1) * 5
      p.poly([12, -20, 26, -20, 24, -27, 15, -27], c.metal)
      p.poly([12, -20, 17, -23, 24, -23, 26, -20], shade(c.metal, -0.35))
      p.round(12 + slide * 0.6, -29, 13, 2.6, 1.2, shade(c.metal, -0.5))
      p.poly([14 + slide * 0.6, -28, 23 + slide * 0.6, -28, 23 + slide * 0.6, -37, 14 + slide * 0.6, -37], '#fff4dc')
      for (let i = 0; i < 4; i++) p.box(15.4 + slide * 0.6, -35.4 + i * 1.8, i === 3 ? 3 : 6, 0.5, '#4a3a40')
      p.oval(32, -20.6, 3.4, 1.1, '#fff4dc')
      p.oval(33.6, -21.6, 2.2, 1.5, '#e8d8b8')
    })
  },

  paint(p, l, t, c) {
    const dab = wave(t, 2.6, 0.16)
    p.line([27, -44, 20, 0], 1.3, c.woodDark)
    p.line([27, -44, 35, 0], 1.3, c.wood)
    p.box(18, -15, 18, 1.6, c.wood)
    p.box(18, -42, 18, 27, shade(c.wood, -0.3))
    p.box(19, -41, 16, 25, '#fff4dc')
    p.oval(27, -31, 4, 4, c.accent)
    p.poly([19, -16, 19, -24, 24, -29, 29, -23, 32, -26, 35, -22, 35, -16], c.wall)
    p.box(19, -20, 16, 4, shade(c.wall, -0.3))
    figure(p, l, { lean: breathe(t), nod: 0.02, arms: [[1.3 + dab, 1.7 + dab], [0.5, 1.4]] }, t, j => {
      const [x, y] = j.arms[1].hand
      p.oval(x + 1.6, y, 4.6, 2, c.wood)
      ;['#e8583a', '#ffc861', '#5f9a96', '#fff4dc'].forEach((k, i) => p.oval(x - 0.6 + i * 1.6, y - 0.6 + (i % 2), 0.8, 0.6, k))
      const h = j.arms[0].hand
      p.line([h[0], h[1], h[0] + 4.6, h[1] - 1.4], 0.7, c.woodDark)
      p.oval(h[0] + 5, h[1] - 1.5, 0.9, 0.7, c.accent)
    })
  },

  cello(p, l, t, c) {
    stool(p, c)
    const bow = wave(t, 1.9, 1)
    figure(p, l, sit(t, { legs: [[1.25, -0.15], [1.7, 0.2]], arms: [[1.15, 1.25 + bow * 0.12], [1.5, 2.9 + wave(t, 5, 0.06)]], nod: 0.12 + bow * 0.05, lean: 0.03 }), t, j => {
      p.at(9.4, -2, () => {
        p.line([0, 0, 0, 2.4], 0.8, c.metal)
        p.blob([-6.6, -3, -6, -11, -3.4, -14, -5, -20, 0, -23, 5, -20, 3.4, -14, 6, -11, 6.6, -3, 0, 0], '#8a3c1c')
        p.blob([-5, -3.4, -4.6, -10, -2.4, -14, -3.6, -19, 0, -21.4, 3.6, -19, 2.4, -14, 4.4, -10, 4.6, -4, 0, -1.6], '#c0662c')
        p.line([0, -10, 0, -38], 1.6, '#2a1418')
        p.oval(0, -39.4, 1.7, 1.7, '#8a3c1c')
        for (const x of [-0.5, 0.5]) p.line([x, -5, x, -36], 0.24, '#ffe6b0')
        p.line([-3, -11, -2.4, -14], 0.5, '#2a1418')
        p.line([3, -11, 2.4, -14], 0.5, '#2a1418')
      }, { turn: -0.24 })
      const [x, y] = j.arms[0].hand
      p.line([x - 5 + bow * 3, y + 1, x + 15 + bow * 3, y - 2.6], 0.7, '#ffe6b0')
    })
    notes(p, 14, -40, t, '#fff4dc')
  },

  violin(p, l, t, c) {
    const bow = wave(t, 3.4, 1)
    figure(p, l, { lean: -0.05 + wave(t, 1.7, 0.03), nod: 0.2, arms: [[1.35 + bow * 0.12, 2.4 - bow * 0.2], [1.5, 1.95]] }, t, j => {
      const [x, y] = j.head
      p.at(x + 4, y + 6, () => {
        p.blob([-3, -2, 0, -3, 2.4, -1.8, 5, -3, 7.4, 0, 5, 3, 2.4, 1.8, 0, 3, -3, 2], '#b5592a')
        p.line([4, 0, 16, 0], 1.1, '#2a1418')
      }, { turn: -0.12 })
      const h = j.arms[0].hand
      p.line([h[0] - 2, h[1] + 2, h[0] + 3 + bow * 2, h[1] - 14], 0.6, '#ffe6b0')
    })
    notes(p, 18, -52, t, '#fff4dc')
  },

  accordion(p, l, t) {
    const s = wave(t, 1.8, 1)
    figure(p, l, { lean: wave(t, 1.8, 0.05), arms: [[0.75 + s * 0.12, 1.5 + s * 0.1], [0.2 - s * 0.2, 1]], nod: 0.06 }, t, j => {
      const [x, y] = j.arms[0].hand
      const w = 9 + s * 3
      p.poly([x - w - 2, y - 7, x - w + 3, y - 8, x - w + 3, y + 6, x - w - 2, y + 5], '#a43030')
      for (let i = 0; i < 6; i++) {
        const u = i / 6
        p.poly([x - w + 3 + (w - 3) * u, y - 8.4 + (i % 2), x - w + 3 + (w - 3) * (u + 0.17), y - 7.4 - (i % 2), x - w + 3 + (w - 3) * (u + 0.17), y + 6 + (i % 2), x - w + 3 + (w - 3) * u, y + 7 - (i % 2)], i % 2 ? '#fff4dc' : '#6a2028')
      }
      p.poly([x, y - 8.4, x + 4.4, y - 7, x + 4.4, y + 6, x, y + 7], '#a43030')
      for (let i = 0; i < 6; i++) p.box(x + 1.4, y - 6 + i * 2, 2.2, 1, '#fff4dc')
    })
    notes(p, 16, -44, t, '#fff4dc')
  },

  guitar(p, l, t, c) {
    stool(p, c)
    figure(p, l, sit(t, { legs: [[1.4, 0.3], [1.5, -0.1]], arms: [[0.32, 1.3 + wave(t, 7, 0.12)], [0.9, 2.2 + wave(t, 1.4, 0.06)]], nod: 0.2 }), t, () => {
      p.at(4, -20, () => {
        p.blob([-8, -3, -6, -7, -1, -6, 2, -4, 6, -5.4, 8, 0, 6, 5, 2, 4, -1, 6.4, -6, 7, -8, 3], '#c98232')
        p.oval(1.4, 0, 2.2, 2.2, '#2a1418')
        p.line([4, 0, 25, 0], 1.8, '#5a2a1a')
        p.box(24.6, -1.6, 4.4, 3.2, '#2a1418')
        for (const y of [-0.4, 0.4]) p.line([-4, y, 25, y], 0.2, '#ffe6b0')
      }, { turn: -0.32 })
    })
    notes(p, 14, -42, t, '#fff4dc')
  },

  trumpet(p, l, t) {
    const puff = Math.max(0, wave(t, 2.2, 1))
    figure(p, l, { lean: -0.1 - puff * 0.06, nod: -0.12, arms: [[1.5, 2], [1.4, 1.9]] }, t, j => {
      const [x, y] = j.head
      p.at(x + 5, y + 2.4, () => {
        p.line([0, 0, 17, 0], 1.3, '#f0b84a')
        p.round(4, 0, 9, 3.8, 1.6, '#d0922e')
        p.round(5, 1, 7, 1.8, 0.8, '#5a3a1a')
        p.poly([16, -0.8, 22, -3.6, 22, 3.6, 16, 0.8], '#f0b84a')
        for (const k of [6, 8, 10]) p.line([k, -0.4, k, -3], 0.8, '#ffe6a8')
      }, { turn: -0.2 - puff * 0.1 })
    })
    notes(p, 30, -54, t, '#ffd98a')
  },

  knit(p, l, t, c) {
    armchair(p, c)
    const k = wave(t, 6, 0.09)
    figure(p, l, sit(t, { arms: [[0.55 + k, 1.7 - k], [0.5 - k, 1.6 + k]], nod: 0.3 }), t, j => {
      const [x, y] = j.arms[0].hand
      const run = [x, y + 1, x + 4, y + 9, 16, -9, 20, -2, 30, -1.4, 42, -2.2, 54, -1.2]
      p.curve(run, 5.6, c.accent)
      p.curve(run.map((v, i) => (i % 2 ? v - 1 : v)), 1.4, '#fff4dc')
      p.line([x - 1, y - 1, x + 6, y - 5 + k * 10], 0.5, c.metal)
      p.line([x + 3, y - 1, x - 3, y - 5.4 - k * 10], 0.5, c.metal)
    })
    armrest(p, c)
    p.oval(-14, -3.4, 3.6, 3.4, c.accent)
    p.curve([-16, -5, -14, -2, -11, -4], 0.4, '#fff4dc')
  },

  chess(p, l, t, c) {
    chair(p, c)
    p.at(39, 0, () => chair(p, c), { sx: -1, sy: 1 })
    const think = Math.sin(t * 0.4) > 0.2
    figure(p, l, sit(t, { lean: 0.1, nod: 0.2, arms: [think ? [0.6, 2.5] : [0.9, 1.6], [0.5, 1.5]] }), t, () => {
      table(p, c, 9, 21, 19)
      for (let i = 0; i < 8; i++) p.box(11 + i * 2.1, -21.7, 2.1, 1, i % 2 ? '#fff4dc' : '#2a1a24')
      for (let i = 0; i < 9; i++) {
        const x = 11.6 + (hash(i, 2) % 160) / 10
        const h = 2.4 + (hash(i, 8) % 30) / 10
        const k = i % 2 ? '#fff4dc' : '#2a1a24'
        p.line([x, -21.6, x, -21.6 - h], 1.1, k)
        p.oval(x, -21.8 - h, 0.8, 0.8, k)
      }
    })
  },

  dance: (p, l, t) => p.at(wave(t, 1.5, 4), 0, () => figure(p, l, {
    hip: [wave(t, 3, 1.4), -26 + Math.abs(wave(t, 3, 1.2))], lean: wave(t, 3, 0.12),
    legs: [[0.3 + wave(t, 3, 0.3), 0.05 + wave(t, 3, 0.2, 1)], [-0.32 + wave(t, 3, 0.28, 2), -0.35 + wave(t, 3, 0.2)]],
    arms: [[2 + wave(t, 3, 0.4), 2.4 + wave(t, 3, 0.4, 1)], [-1.4 + wave(t, 3, 0.4), -2 + wave(t, 3, 0.4, 2)]], tilt: wave(t, 3, 0.12),
  }, t)),

  iron(p, l, t, c) {
    const s = wave(t, 1.6, 3)
    figure(p, l, { lean: 0.16, nod: 0.2, arms: [[0.7 + s * 0.05, 1.3 + s * 0.05], [0.5, 1.2]] }, t, () => {
      p.line([10, -21, 24, 0], 1.3, c.metal)
      p.line([26, -21, 11, 0], 1.3, c.metal)
      p.poly([2, -23.6, 30, -23.6, 35, -22, 30, -21, 2, -21], shade(c.accent, 0.3))
      p.poly([6, -23.6, 26, -23.6, 28, -14, 23, -13, 22, -20, 9, -20], '#fff4dc')
      p.at(16 + s, -24, () => {
        p.poly([-4, 0, 5.4, 0, 2.4, -3, -4, -3], c.metal)
        p.line([-3, -3.4, -2.6, -5.8, 2, -5.4], 1.1, '#1c1822')
      })
      steam(p, 20 + s, -26, t)
    })
  },

  fish(p, l, t, c) {
    stool(p, c)
    p.oval(31, 1.4, 11, 3.2, '#0c1a28')
    p.oval(31, 2, 9.4, 2.4, '#1f5a78')
    for (let i = 0; i < 2; i++) {
      const k = (t * 0.35 + i / 2) % 1
      p.faint(1 - k, () => p.ring(31, 1.8, 1 + k * 8, 0.4 + k * 2, 0.4, '#8fd0d6'))
    }
    figure(p, l, sit(t, { arms: [[0.8, 1.6], [0.7, 1.5]], nod: 0.12 }), t, j => {
      const [x, y] = j.arms[0].hand
      p.line([x - 5, y + 3, x + 15, y - 21], 0.9, '#c98a4a')
      const bite = Math.sin(t * 0.5) > 0.86 ? wave(t, 22, 0.8) : 0
      p.curve([x + 15, y - 21, 30, y - 10, 31, 0.6 + bite], 0.2, '#fff4dc')
      p.oval(31, 0.4 + bite, 1, 1, '#e8583a')
    })
    p.box(-15, -7, 7, 7, c.metal)
    p.poly([-13, -7, -11, -12, -9.4, -7], '#8fd0d6')
  },

  candle: (p, l, t) => figure(p, l, { lean: breathe(t), arms: [[1, 1.9], [0, 0.2]] }, t, j => {
    const [x, y] = j.arms[0].hand
    p.oval(x + 1.4, y - 0.4, 3.4, 1, '#d0a24a')
    p.box(x + 0.4, y - 7, 2.2, 6.4, '#fff4dc')
    const f = wave(t, 11, 0.3)
    p.blob([x + 0.4, y - 8, x + 1.5 + f, y - 13, x + 2.6, y - 8, x + 1.5, y - 7], '#ffc861')
    p.glow(x + 1.5, y - 10, 34, '#ffb050', 0.6)
  }),

  bird: (p, l, t) => figure(p, l, { lean: breathe(t), arms: [[1.3, 2], [0, 0.2]], nod: -0.04 }, t, j => {
    const [x, y] = j.arms[0].hand
    const hop = Math.abs(wave(t, 2.2, 1)) > 0.93 ? 1 : 0
    p.oval(x + 1.4, y - 3.6 - hop, 2.8, 2, '#4a90b8', -0.3)
    p.oval(x - 0.6, y - 6 - hop, 1.5, 1.5, '#4a90b8')
    p.poly([x - 1.8, y - 6.2 - hop, x - 3.8, y - 5.6 - hop, x - 1.8, y - 5.2 - hop], '#ffc861')
    p.line([x + 3.4, y - 3 - hop, x + 7.4, y - 1 - hop], 1.3, '#2a5a80')
    p.line([x + 1, y - 2 - hop, x + 1, y], 0.4, '#ffc861')
  }),

  water(p, l, t, c) {
    p.poly([21, 0, 31, 0, 33, -11, 19, -11], '#b8603a')
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI * (0.12 + i * 0.11)
      p.curve([26, -11, 26 + Math.cos(a) * 6, -18 + Math.sin(a) * 6, 26 + Math.cos(a) * 13, -13 + Math.sin(a) * 13 + wave(t, 1, 0.4, i)], 1.7, i % 2 ? '#4f8a52' : '#2f6a4a')
    }
    p.oval(27, -27, 2, 2, c.accent)
    figure(p, l, { lean: 0.08, nod: 0.16, arms: [[0.9, 1.5], [0.2, 0.5]] }, t, j => {
      const [x, y] = j.arms[0].hand
      p.poly([x - 4, y - 5, x + 2.4, y - 5, x + 3, y + 3, x - 4.4, y + 3], c.metal)
      p.line([x + 2.6, y, x + 9, y - 5], 1.2, c.metal)
      for (let i = 0; i < 6; i++) {
        const k = (t * 1.6 + i / 6) % 1
        p.box(x + 9.4 + k * 4 + (i % 3), y - 5 + k * k * 18, 0.6, 1.3, '#8fd0d6')
      }
    })
  },

  juggle(p, l, t) {
    const n = 5
    figure(p, l, { lean: breathe(t), nod: -0.24, arms: [[0.7, 1.9 + wave(t, 7, 0.24)], [0.5, 1.7 + wave(t, 7, 0.24, 2)]] }, t)
    for (let i = 0; i < n; i++) {
      const k = (t * 0.62 + i / n) % 1
      const x = k < 0.5 ? 4 + k * 24 : 16 - (k - 0.5) * 24
      const y = -30 - Math.sin((k % 0.5) * TAU) * (k < 0.5 ? 34 : 30)
      p.oval(x, y, 2.5, 2.5, i % 2 ? '#ff9a4a' : '#ffc861')
      p.glow(x, y, 9, '#ff9a4a', 0.5)
    }
  },

  float(p, l, t) {
    const y = -14 + wave(t, 0.9, 2.4)
    p.oval(0, 0, 13 + y * 0.12, 2, 'rgba(8,4,10,.45)')
    p.at(0, y, () => figure(p, { ...l, isAsleep: true }, { hip: [0, -4], lean: 0.01, legs: [[1.75, -1.5], [1.4, -1.2]], arms: [[0.7, 1.4], [0.6, 1.5]] }, t))
    for (let i = 0; i < 7; i++) {
      const a = t * 0.3 + i * 0.9
      p.oval(Math.cos(a) * 21, y - 18 + Math.sin(a * 1.3) * 12, 1.1, 1.1, '#ffe9b0')
    }
  },

  handstand: (p, l, t) => p.at(0, -45, () => figure(p, l, {
    hip: [0, 0], lean: wave(t, 1.6, 0.03), arms: [[Math.PI - 0.1, Math.PI + 0.02], [Math.PI + 0.12, Math.PI + 0.08]],
    legs: [[0.2 + wave(t, 1.6, 0.12), 0.1], [-0.24 + wave(t, 1.6, 0.12, 1), -0.5]],
  }, t), { turn: Math.PI, sx: 1 }),

  mirror(p, l, t, c) {
    p.line([24, 0, 27, -6], 1.4, c.woodDark)
    p.line([34, 0, 31, -6], 1.4, c.woodDark)
    p.oval(29, -31, 9, 25, c.wood)
    p.oval(29, -31, 7.4, 23, '#a9c6cc')
    p.clipOval(29, -31, 7.4, 23, () => p.at(37, 0, () => figure(p, l, { arms: [[0.9, 2.6], [0.8, 2.5]] }, t + 0.4), { sx: -0.9, sy: 0.94 }))
    p.line([24.6, -42, 28, -50], 1, '#fffaf0')
    figure(p, l, { lean: breathe(t), arms: [[0.9, 2.6 + wave(t, 2, 0.06)], [0.8, 2.5]] }, t)
  },

  pack(p, l, t, c) {
    const k = (t * 0.3) % 1
    figure(p, l, { lean: 0.12, nod: 0.24, arms: [[0.9 - k * 0.2, 1.4], [0.7, 1.3]] }, t, j => {
      p.line([14, -12, 26, 0], 1.3, c.woodDark)
      p.line([28, -12, 15, 0], 1.3, c.woodDark)
      p.poly([10, -23, 34, -23, 37, -39, 13, -39], '#7a4626')
      p.poly([12, -24.6, 33, -24.6, 35, -37, 14.4, -37], '#c98a4a')
      p.box(9, -23, 26, 11, '#9a5c30')
      p.box(9, -23, 26, 1.4, '#c98a4a')
      for (const x of [14, 28]) p.box(x, -23, 1.8, 11, '#5a3420')
      for (let i = 0; i < 4; i++) p.box(12 + i * 5, -25.4 - (i % 2), 4.6, 2.6, ['#fff4dc', c.accent, '#5f9a96', '#e8d8b8'][i])
      const [x, y] = j.arms[0].hand
      p.poly([x - 2, y - 2, x + 6, y - 2.6, x + 7, y + 3, x - 1, y + 3.4], c.accent)
    })
  },

  map: (p, l, t) => figure(p, l, { lean: breathe(t), nod: 0.2, arms: [[0.95, 1.8], [0.85, 1.7]] }, t, j => {
    const [x, y] = j.arms[0].hand
    for (let i = 0; i < 5; i++) {
      const dx = -4 + i * 4.4
      const f = i % 2 ? 1.3 : 0
      p.poly([x + dx, y - 9 + f, x + dx + 4.4, y - 7.7 - f, x + dx + 4.4, y + 7.3 - f, x + dx, y + 6 + f], i % 2 ? '#e2cf9e' : '#fff0c8')
    }
    p.curve([x - 2, y - 3, x + 4, y + 2, x + 9, y - 4, x + 15, y + 3], 0.7, '#c03a2a')
    p.oval(x + 6, y - 5, 2, 1.4, '#5f9a96')
    p.line([x + 14, y + 2, x + 16, y + 4], 0.8, '#c03a2a')
    p.line([x + 16, y + 2, x + 14, y + 4], 0.8, '#c03a2a')
  }),

  sew(p, l, t, c) {
    chair(p, c)
    figure(p, l, sit(t, { lean: 0.12, nod: 0.26, arms: [[0.7, 1.6], [0.6, 1.5]] }), t, () => {
      table(p, c, 8, 28, 19)
      p.box(18, -23, 15, 2, '#1c1822')
      p.box(28, -32, 4, 10, '#1c1822')
      p.round(17, -34, 15, 4, 2, '#1c1822')
      p.line([18.6, -30, 18.6, -23 + Math.abs(wave(t, 20, 1.6)) - 1.6], 0.6, c.metal)
      p.ring(33.4, -31, 2.8, 2.8, 1, c.metal)
      p.line([33.4, -31, 33.4 + Math.cos(t * 10) * 2.6, -31 + Math.sin(t * 10) * 2.6], 0.7, c.metal)
      p.poly([10, -21.2, 26, -21.2, 24, -6, 20, -13, 17, -4, 13, -12], c.accent)
      for (let i = 0; i < 6; i++) p.oval(12.4 + i * 2, -18.6 + (i % 2) * 3, 0.7, 0.7, '#fff4dc')
    })
  },

  umbrella: (p, l, t) => figure(p, l, { lean: breathe(t), arms: [[0.6, 2.6], [0, 0.1]] }, t, j => {
    const [x, y] = j.arms[0].hand
    p.line([x, y + 5, x, y - 25], 0.8, '#5a3420')
    p.at(x, y - 24, () => {
      p.oval(0, 0, 21, 11, l.prop ?? '#a43030', 0, Math.PI, TAU)
      p.oval(3, 0, 9, 11, shade(l.prop ?? '#a43030', 0.22), 0, Math.PI, TAU)
      for (let i = 0; i < 4; i++) p.oval(-15.7 + i * 10.5, 0, 5.25, 2.3, shade(l.prop ?? '#a43030', -0.4), 0, Math.PI, TAU)
      p.line([0, -11, 0, -13.6], 0.8, '#5a3420')
    })
  }),

  sweep(p, l, t, c) {
    const s = wave(t, 2, 1)
    figure(p, l, { lean: 0.12 + s * 0.03, nod: 0.2, arms: [[0.7 + s * 0.12, 1], [0.9 + s * 0.12, 1.8]] }, t, j => {
      const [x, y] = j.arms[0].hand
      p.line([x - 3, y - 16, x + 7 + s * 3, -5], 1.1, c.wood)
      p.poly([x + 5 + s * 3, -6, x + 9 + s * 3, -5, x + 14 + s * 4, 0, x + 4 + s * 4, 0], '#e0b860')
    })
    for (let i = 0; i < 6; i++) p.oval(29 + (i % 3) * 4 + s, -0.8 - (i % 2) * 1.4, 1.3, 1, i % 2 ? '#ffe9b0' : '#fff4dc')
    p.glow(33, -1, 12, '#ffe9b0', 0.5)
  },

  kite: (p, l, t) => figure(p, l, { lean: -0.06, nod: -0.3, arms: [[1.5 + wave(t, 1.4, 0.1), 2.3], [1.2, 2]] }, t, j => {
    const [x, y] = j.arms[0].hand
    const kx = 40 + wave(t, 0.8, 5)
    const ky = -98 + wave(t, 1.1, 4)
    p.curve([x, y, x + 20, y - 8, kx, ky], 0.25, '#fff4dc')
    p.at(kx, ky, () => {
      p.poly([0, -10, 6.6, 0, 0, 12, -6.6, 0], '#e8583a')
      p.poly([0, -10, 6.6, 0, 0, 0], '#ffc861')
      p.poly([-6.6, 0, 0, 0, 0, 12], '#ffc861')
      p.curve([0, 12, 4, 18, -3, 23, 2 + wave(t, 3, 2), 30], 0.4, '#fff4dc')
    }, { turn: 0.5 + wave(t, 1, 0.14) })
  }),

  radio(p, l, t, c) {
    chair(p, c)
    figure(p, l, sit(t, { lean: 0.16, nod: 0.14, tilt: 0.16, arms: [[0.8, 1.7 + wave(t, 1.2, 0.05)], [0.5, 1.4]] }), t, () => {
      table(p, c, 9, 24, 19)
      p.round(14, -36, 18, 15, 6, c.wood)
      p.round(15.4, -34.6, 15, 12.4, 5, shade(c.wood, -0.35))
      for (let i = 0; i < 6; i++) p.line([17 + i * 1.3, -33, 17 + i * 1.3, -24], 0.5, '#e0b860')
      p.oval(27.4, -29, 2, 2, '#ffd98a')
      p.glow(27.4, -29, 12, '#ffd98a', 0.6)
      p.oval(27.4, -24.6, 1, 1, '#fff4dc')
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.5 + i / 3) % 1
        p.faint(1 - k, () => p.ring(23, -36, 5 + k * 16, 5 + k * 16, 0.5, '#ffd98a', 0, -2.2, -0.9))
      }
    })
  },

  cook(p, l, t, c) {
    const s = wave(t, 2.4, 1)
    figure(p, l, { lean: 0.1, nod: 0.16, arms: [[0.9, 1.6 + s * 0.1], [0.4, 0.9]] }, t, j => {
      p.box(13, -20, 22, 20, '#3a3440')
      p.box(13, -21.4, 22, 2, '#6a6470')
      p.box(16, -14, 16, 10, '#1a141c')
      p.glow(24, -9, 14, '#ff7a30', 0.9)
      p.round(16, -33, 15, 11.6, 2, c.metal)
      p.box(14, -33.6, 19, 1.8, shade(c.metal, 0.3))
      const [x, y] = j.arms[0].hand
      p.line([x, y, x + 5 + s * 1.6, -30], 0.9, c.wood)
      for (let i = 0; i < 5; i++) {
        const k = (t * 0.24 + i / 5) % 1
        p.faint((1 - k) * 0.7, () => p.oval(23.4 + Math.sin(k * 8 + i * 2) * 3, -35 - k * 26, 1.4 + k * 3, 1.4 + k * 2.6, '#fff4dc'))
      }
    })
  },

  mend(p, l, t, c) {
    chair(p, c)
    figure(p, l, sit(t, { lean: 0.2, nod: 0.24, arms: [[0.8, 1.7 + wave(t, 3, 0.06)], [0.7, 1.5]] }), t, () => {
      table(p, c, 9, 26, 19)
      p.oval(21, -30, 8.6, 8.6, c.wood)
      p.oval(21, -30, 7, 7, '#fff4dc')
      for (let i = 0; i < 12; i++) p.oval(21 + Math.sin(i / 12 * TAU) * 5.8, -30 - Math.cos(i / 12 * TAU) * 5.8, 0.4, 0.4, '#2a1a24')
      p.line([21, -30, 21 + Math.sin(-t * 0.8) * 4.8, -30 - Math.cos(-t * 0.8) * 4.8], 0.7, '#2a1a24')
      p.line([21, -30, 23, -27], 0.9, '#2a1a24')
      for (let i = 0; i < 5; i++) {
        p.ring(31 + (i % 2) * 2.6, -21.8 - (i % 3) * 0.4, 1.3, 0.6, 0.6, '#d0a24a')
      }
    })
  },

  camera: (p, l, t, c) => {
    figure(p, l, { lean: 0.24, nod: 0.02, arms: [[1.1, 1.9], [0.9, 1.8]] }, t, () => {
      for (const x of [18, 25, 32]) p.line([25, -28, x, 0], 1.1, c.wood)
      p.box(18, -41, 9, 12, '#3a2a30')
      for (let i = 0; i < 4; i++) p.box(27 + i * 1.6, -40 + i * 0.6, 1.6, 10 - i * 1.2, i % 2 ? '#6a2a2a' : '#8a3a34')
      p.box(33.4, -37, 3, 5.4, c.metal)
      p.poly([18, -42, 27, -42, 26, -34, 12, -30, 11, -40], '#1c1822')
      if (Math.sin(t * 0.45) > 0.985) p.glow(38, -46, 90, '#ffffff', 1)
      p.line([33, -28, 38, -46], 0.7, c.metal)
      p.box(35, -48, 7, 2.6, c.metal)
    })
  },

  telescope: (p, l, t, c) => {
    figure(p, l, { lean: 0.3, nod: 0.02, arms: [[1.5, 2.3], [1.1, 1.9]] }, t, () => {
      for (const x of [18, 27, 37]) p.line([27, -48, x, 0], 1.1, c.wood)
      p.at(27, -51, () => {
        p.box(-15, -1.6, 11, 3.2, c.metal)
        p.box(-5, -2.4, 14, 4.8, '#c98a3a')
        p.box(8, -3.4, 15, 6.8, '#d9a24a')
        p.box(22, -4, 2, 8, '#fff0c0')
      }, { turn: -0.26 + wave(t, 0.3, 0.04) })
    })
  },

  yoga: (p, l, t) => figure(p, l, { hip: [0, -26], lean: 0.04 + wave(t, 1.1, 0.03), legs: [[0.02, 0.02], [1.7, -1.1]], arms: [[2.9, 3.2], [-2.9, -3.2]] }, t),

  ladder(p, l, t, c) {
    for (const x of [-7, 7]) p.line([x, 0, x * 0.7 + 1, -52], 1.7, c.wood)
    for (let i = 0; i < 7; i++) p.line([-6.6 + i * 0.3, -5 - i * 7, 6.6 - i * 0.12, -5 - i * 7], 1.2, c.wood)
    p.at(0, -19, () => figure(p, l, { legs: [[0.26, -0.24], [-0.1, -0.1]], nod: -0.4, arms: [[2.9, 3.1 + wave(t, 5, 0.1)], [0.6, 1.5]] }, t, j => {
      const [x, y] = j.arms[0].hand
      p.oval(x, y - 3, 2, 2.4, '#ffe9b0')
      p.glow(x, y - 3, 26, '#ffd98a', 0.7)
    }))
  },

  pigeons(p, l, t) {
    figure(p, l, { lean: 0.06, nod: 0.2, arms: [[0.8, 1.2 + wave(t, 1.8, 0.24)], [0.5, 1.6]] }, t)
    for (let i = 0; i < 7; i++) {
      const x = 14 + i * 5.4 + Math.sin(i * 7 + t * 0.2) * 2
      const y = -0.4 + (i % 3) * 1.8 - 2
      const peck = Math.sin(t * 5 + i * 2) > 0.2
      p.oval(x, y - 3, 3, 2, i % 3 ? '#8a94a8' : '#fff4dc', 0.1)
      p.oval(x - 2.6, peck ? y - 1.4 : y - 5.4, 1.2, 1.2, i % 3 ? '#5a6a80' : '#e8d8c0')
      p.line([x + 2.4, y - 3, x + 5, y - 2.4], 1, '#5a6a80')
      p.line([x, y - 1.4, x, y], 0.4, '#e8583a')
    }
  },

  suitcase: (p, l, t) => {
    p.round(-9, -15, 18, 15, 1.6, '#8a5030')
    p.box(-9, -11, 18, 1.4, '#5a3420')
    p.box(-6, -15, 1.8, 15, '#5a3420')
    p.box(4.4, -15, 1.8, 15, '#5a3420')
    p.box(-2, -8, 4, 3, '#fff0c8')
    figure(p, l, { hip: [0, -16], legs: [[1.3, -0.1], [1.42, 0.12]], arms: [[0.55, 1.1], [0.5, 1]], lean: breathe(t) - 0.02, nod: 0.04 }, t)
  },

  puppet(p, l, t) {
    const s = wave(t, 3, 1)
    figure(p, l, { lean: 0.08, nod: 0.2, arms: [[1.4, 1.9 + s * 0.1], [1.3, 1.7 - s * 0.1]] }, t, j => {
      const [x, y] = j.arms[0].hand
      const px = x + 3
      p.line([x - 3, y - 0.4, x + 7, y - 1.4], 0.9, '#c98a4a')
      for (const [dx, dy] of [[-3, 14], [3, 8], [7, 14]]) p.line([x + dx * 0.9, y - 0.6, px + dx * 0.6, y + dy], 0.18, '#fff4dc')
      p.oval(px + 1.4, y + 10, 2.4, 2.6, '#f3bd94')
      p.poly([px - 0.6, y + 8.6, px + 1.6, y + 4, px + 3.4, y + 8.6], '#e8583a')
      p.poly([px - 1, y + 12.6, px + 3.8, y + 12.6, px + 5, y + 20, px - 2, y + 20], '#4a90b8')
      p.line([px - 0.6, y + 13.4, px - 4, y + 15 - s * 2], 1.1, '#4a90b8')
      p.line([px + 3.4, y + 13.4, px + 7, y + 15 + s * 2], 1.1, '#4a90b8')
      p.line([px, y + 20, px - 1 + s, y + 25], 1.1, '#2a1a24')
      p.line([px + 3, y + 20, px + 4 - s, y + 25], 1.1, '#2a1a24')
    })
  },

  /** Nothing to draw: the furniture has the guest in it. */
  bath() {},
  bed() {},
  piano() {},
  none() {},
}

export const actNames = Object.keys(ACTS)
export { POSE, chair, table, steam, notes, sit, breathe, wave }
