// The things in the rooms. Each stands on 0,0 against the back wall, with up as minus y, and faces you.

import { figure } from './figure.js'
import { shade } from './palette.js'
import { hash, TAU } from './rand.js'

const legs = (p, c, xs, h) => xs.forEach(x => p.box(x, -h, 1.8, h, c.woodDark))
const panel = (p, x, y, w, h, c) => {
  p.box(x, y, w, h, shade(c, -0.24))
  p.box(x + 0.8, y + 0.8, w - 0.8, h - 0.8, shade(c, 0.1))
  p.box(x + 1.2, y + 1.2, w - 2.4, h - 2.4, c)
}
const books = (p, x, y, w, h, seed, c) => {
  let at = x
  for (let i = 0; at < x + w - 1.4; i++) {
    const k = hash(i, seed)
    const bw = 1.4 + (k & 3) * 0.5
    const bh = h * (0.68 + ((k >> 4) & 7) * 0.045)
    const tone = [c.accent, c.cloth, '#a43030', '#fff0c8', c.wood, '#2f5f44', '#e8b04a'][k % 7]
    p.box(at, y - bh, bw, bh, tone)
    p.box(at, y - bh * 0.8, bw, 0.6, shade(tone, -0.4))
    at += bw + 0.2
  }
}

/** Large pieces, 40 to 66 wide, for the side of the room without the guest. */
export const LARGE = {
  bed(p, c, t, room) {
    p.round(-33, -34, 8, 34, 2, c.woodDark)
    p.round(-32, -33, 6, 32, 2, c.wood)
    p.box(29, -20, 4, 20, c.wood)
    p.box(-29, -11, 60, 7, c.woodDark)
    p.round(-28, -17, 58, 8, 2, '#fff0dc')
    p.round(-26, -23, 16, 8, 3, '#fff6e8')
    p.round(-25, -21, 13, 5, 2, shade('#fff0dc', -0.12))
    const who = room.guest !== undefined && room.guest.act === 'bed' ? room.guest : undefined
    if (who !== undefined) {
      const rise = Math.sin(t * 1.1) * 0.7
      p.at(-14, -23.6, () => figure(p, { ...who.look, isAsleep: true, isHeadless: false }, { hip: [16, 5], lean: -1.52, legs: [[1.55, 1.5], [1.5, 1.5]], arms: [[1.2, 1.4], [1.3, 1.5]], nod: -0.06 }, t), { sx: 0.95 })
      p.blob([-8, -10, -6, -23 - rise, 4, -26 - rise, 16, -23 - rise, 28, -21, 31, -15, 30, -6, -8, -6], c.accent)
      p.blob([-6, -10, -4, -22 - rise, 4, -25 - rise, 12, -22 - rise, 12, -8], shade(c.accent, 0.2))
    } else {
      p.round(-9, -18.6, 39, 13, 2, c.accent)
      p.round(-9, -18.6, 39, 4, 2, shade(c.accent, 0.3))
    }
    for (let i = 0; i < 6; i++) p.box(-6 + i * 6, -14, 2.6, 8, shade(c.accent, -0.22))
    p.line([-8, -7, 30, -7], 1, '#fff0dc')
  },
  wardrobe(p, c) {
    p.box(-23, -66, 46, 65, c.woodDark)
    p.box(-25, -68, 50, 4, c.wood)
    panel(p, -21, -62, 20, 47, c.wood)
    panel(p, 1, -62, 20, 47, c.wood)
    p.box(-21, -13, 42, 9, c.wood)
    p.oval(-3, -38, 1, 1.4, c.metal)
    p.oval(3, -38, 1, 1.4, c.metal)
    p.oval(0, -8.6, 1.4, 1, c.metal)
    p.round(-19, -76, 24, 8, 1, '#8a5030')
    p.box(-14, -76, 1.4, 8, '#4a2418')
    p.box(-2, -76, 1.4, 8, '#4a2418')
    p.oval(14, -71, 8, 3.2, c.accent)
  },
  shelves(p, c, t, room) {
    p.box(-27, -72, 54, 72, c.woodDark)
    for (let i = 0; i < 5; i++) {
      p.box(-25, -70 + i * 14, 50, 12, shade(c.woodDark, -0.4))
      p.box(-27, -58.6 + i * 14, 54, 2, c.wood)
      books(p, -24.4, -58.6 + i * 14, i % 2 ? 48 : 34, 10.6, room.seed % 97 + i, c)
      if (i % 2 === 0) {
        p.oval(17, -62 + i * 14, 4, 3.6, [c.accent, c.metal, '#5f9a96'][i / 2])
        p.oval(18, -63 + i * 14, 1.6, 1.4, '#fff4dc')
      }
    }
    p.line([25, 0, 31, -66], 1.4, c.wood)
    p.line([30, 0, 36, -66], 1.4, c.wood)
    for (let i = 0; i < 7; i++) p.line([25.6 + i * 0.7, -7 - i * 8.6, 30.6 + i * 0.7, -7 - i * 8.6], 1.1, c.wood)
  },
  piano(p, c, t, room) {
    p.box(-30, -45, 60, 45, '#1c1420')
    p.box(-32, -47, 64, 4, '#2f2434')
    panel(p, -27, -41, 25, 13, '#33263a')
    panel(p, 2, -41, 25, 13, '#33263a')
    p.box(-31, -25, 62, 6, '#2f2434')
    p.box(-28, -25.6, 56, 3.4, '#fff4dc')
    for (let i = 0; i < 28; i++) p.box(-28 + i * 2, -25.6, 0.4, 3.4, '#8a7a80')
    for (let i = 0; i < 27; i++) if (![2, 6].includes(i % 7)) p.box(-26.6 + i * 2, -25.6, 1.2, 2, '#1c1420')
    p.poly([-9, -40, 9, -40, 11, -29, -11, -29], '#fff4dc')
    for (let i = 0; i < 4; i++) p.box(-7, -38 + i * 2.6, 14, 0.4, '#8a7a80')
    p.box(-28, -52, 3, 5, '#fff4dc')
    p.oval(-26.5, -54, 1, 1.8, '#ffc861')
    p.glow(-26.5, -54, 18, '#ffb050', 0.6)
    if (room.guest?.act === 'piano') {
      const s = Math.sin(t * 2.4)
      // Seen from behind, which is how you mostly see a pianist.
      const l = room.guest.look
      const top = l.top ?? '#33263a'
      p.at(0, 21, () => {
        for (const x of [-10, 9]) p.box(x, -15, 2, 15, c.woodDark)
        p.round(-13, -19, 26, 5, 1.6, c.cloth)
        for (const side of [-1, 1]) {
          const reach = 11 + side * s * 4
          p.line([side * 5, -34, side * 13, -28, side * reach, -36], 4.6, shade(top, side < 0 ? -0.3 : -0.05))
          p.oval(side * reach, -37, 2.2, 2, l.skin ?? '#c98258')
        }
        p.blob([-8, -14, -8.6, -28, -6, -39, 6, -39, 8.6, -28, 8, -14], shade(top, -0.28))
        p.blob([-3, -15, -4, -28, -1, -38, 6, -38, 7.4, -28, 7, -15], top)
        p.oval(s * 0.9, -44.6, 5.4, 6.4, l.skin ?? '#c98258')
        p.oval(s * 0.9, -46.4, 5.8, 5.6, l.hairColor ?? '#2a1a18')
        p.oval(1.4 + s * 0.9, -48, 3.2, 2.8, shade(l.hairColor ?? '#2a1a18', 0.3))
      }, { sx: 1.12 })
    }
  },
  bath(p, c, t, room) {
    p.line([-27, -20, -27, -58, -13, -58], 1.8, c.metal)
    p.poly([-17, -57, -9, -57, -7, -53, -19, -53], c.metal)
    if (room.guest?.act === 'bath') {
      p.at(-6, 1, () => figure(p, { ...room.guest.look, wear: 'tank', top: room.guest.look.skin ?? '#e2a276' }, { hip: [-6, -17], lean: -0.16, legs: [[1.5, 1.5], [1.5, 1.5]], arms: [[1.5, 2.3 + Math.sin(t * 1.4) * 0.3], [0.8, 1.2]] }, t), { sx: 1.3 })
    }
    p.blob([-33, -26, -31, -4, -22, -2.6, 22, -2.6, 31, -5, 34, -26, 0, -24], '#fff0e0')
    p.blob([-29, -23, -27, -6, 4, -4, 4, -22], '#fffaf2')
    p.round(-36, -28, 73, 4, 2, '#fffaf2')
    p.round(-36, -25.6, 73, 1.4, 1, '#c8b8b0')
    p.oval(-22, -1.6, 3, 2, '#d0a24a')
    p.oval(22, -1.6, 3, 2, '#d0a24a')
    for (let i = 0; i < 14; i++) {
      const r = 2 + (hash(i, 6) & 3)
      p.oval(-27 + i * 4.4, -28.6 - (hash(i, 7) & 3) - Math.sin(t + i) * 0.4, r, r * 0.9, i % 3 ? '#fffaf2' : '#bfe0dc')
    }
    const x = 16 + Math.sin(t * 0.6) * 5
    p.oval(x, -33, 3.4, 2.4, '#ffd24a')
    p.oval(x + 2.6, -36, 1.9, 1.9, '#ffd24a')
    p.poly([x + 4.2, -36.4, x + 6.6, -35.6, x + 4.2, -35], '#e8583a')
    p.box(x + 3, -36.8, 0.7, 0.7, '#120c10')
  },
  desk(p, c, t, room) {
    p.box(-29, -29, 58, 4, c.wood)
    p.box(-29, -29, 58, 1, shade(c.wood, 0.3))
    for (const x of [-28, 13]) {
      p.box(x, -25, 15, 25, c.woodDark)
      for (let i = 0; i < 3; i++) {
        panel(p, x + 1, -24 + i * 8, 13, 7, c.wood)
        p.oval(x + 7.5, -20.5 + i * 8, 1, 1, c.metal)
      }
    }
    p.box(-15, -25, 28, 4, c.woodDark)
    p.line([-20, -29, -17, -44, -9, -47], 1.4, c.metal)
    p.poly([-13, -49, -5, -46, -3, -41, -15, -42], '#2f5f44')
    p.glow(-8, -36, 26, '#ffe0a0', 0.7)
    books(p, 12, -29, 15, 11, room.seed % 89, c)
    p.poly([-8, -29.6, 5, -29.6, 7, -31, -6, -31], '#fff4dc')
    p.oval(-24, -33, 3, 4, c.accent)
    for (let i = 0; i < 4; i++) p.line([-24, -36, -26 + i * 1.6, -43 - (i % 2) * 2], 0.6, '#e8d8b8')
  },
  aquarium(p, c, t) {
    p.box(-31, -18, 62, 18, c.woodDark)
    panel(p, -29, -16, 28, 13, c.wood)
    panel(p, 1, -16, 28, 13, c.wood)
    p.fade(-30, -56, 60, 38, '#3fa0b0', '#0f3d5a')
    p.box(-30, -21, 60, 3, '#e0b878')
    for (let i = 0; i < 7; i++) p.curve([-26 + i * 8.6, -20, -25 + i * 8.6 + Math.sin(t + i) * 2, -30, -26 + i * 8.6 + Math.sin(t + i + 1) * 3, -36 - (i % 3) * 6], 1.6, i % 2 ? '#4f8a52' : '#2f6a4a')
    for (let i = 0; i < 7; i++) {
      const a = t * (0.2 + i * 0.03) + i * 2.4
      const x = Math.sin(a) * 23
      const y = -38 + Math.sin(a * 1.7 + i) * 11
      const d = Math.cos(a) > 0 ? 1 : -1
      const k = ['#ff8a4a', '#ffd24a', '#fff4dc', '#e85a7a'][i % 4]
      p.oval(x, y, 3 - (i % 3) * 0.5, 1.8, k)
      p.poly([x - d * 2.4, y, x - d * 5, y - 2, x - d * 5, y + 2], k)
      p.box(x + d * 1.4, y - 0.7, 0.8, 0.8, '#120c10')
    }
    p.poly([12, -21, 12, -31, 15, -35, 18, -31, 18, -21], '#c8b8b0')
    p.box(-32, -58, 64, 3, c.woodDark)
    p.box(-32, -19, 64, 2, c.woodDark)
    p.faint(0.5, () => p.line([-26, -52, -20, -28], 1.6, '#fffaf0'))
    p.glow(0, -38, 48, '#5fd0d6', 0.4)
  },
  kitchen(p, c, t) {
    p.box(-30, -29, 60, 29, c.wall === '#fff' ? c.wood : '#e8d8c0')
    p.box(-31, -31, 62, 3, c.wood)
    p.box(-28, -25, 24, 22, '#fff0dc')
    p.box(-25, -20, 18, 14, '#241a20')
    p.glow(-16, -13, 15, '#ff7a30', 0.8)
    for (let i = 0; i < 4; i++) p.oval(-25 + i * 6, -23, 1, 1, '#a43030')
    panel(p, 2, -25, 12, 22, '#dcc8a8')
    panel(p, 16, -25, 12, 22, '#dcc8a8')
    p.round(-24, -40, 11, 9, 2, '#a43030')
    p.curve([-13, -36, -9, -38, -8, -41], 1.4, '#a43030')
    p.oval(-18, -42, 1.4, 1, '#1c1420')
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.3 + i / 4) % 1
      p.faint((1 - k) * 0.6, () => p.oval(-7 + Math.sin(k * 7 + i) * 2, -43 - k * 20, 1.4 + k * 2, 1.6 + k * 2, '#fff4dc'))
    }
    p.box(-28, -60, 56, 2, c.wood)
    for (let i = 0; i < 6; i++) {
      const x = -24 + i * 9
      if (i % 2) p.poly([x - 3, -66, x + 3, -66, x + 2, -60, x - 2, -60], [c.accent, c.cloth, '#fff4dc'][i % 3])
      else p.box(x - 2, -68, 4.4, 8, ['#4f8a52', '#e8b04a', '#a43030'][i / 2])
    }
    p.oval(20, -34, 4, 3, '#ffd24a')
    p.oval(24, -33.6, 3, 2.6, '#e8583a')
  },
  fireplace(p, c, t) {
    p.box(-28, -46, 56, 46, '#c8b0a0')
    p.box(-32, -50, 64, 5, '#fff0dc')
    p.box(-28, -44, 7, 44, '#e8d8c8')
    p.box(21, -44, 7, 44, '#a08878')
    p.box(-18, -34, 36, 34, '#140c10')
    p.oval(0, -34, 18, 7, '#140c10', 0, Math.PI, TAU)
    p.glow(0, -10, 58, '#ff7a30', 0.75)
    for (let i = 0; i < 9; i++) {
      const x = -11 + i * 2.8
      const h = 12 + Math.sin(t * 9 + i * 2.1) * 4 + (i % 3) * 4
      p.blob([x - 3.4, -3, x - 1.4, -3 - h * 0.6, x + Math.sin(t * 6 + i) * 1.4, -4 - h, x + 1.8, -3 - h * 0.5, x + 3.4, -3], i % 2 ? '#ff7a2a' : '#ffc861')
    }
    p.line([-13, -3, 12, -5], 4, '#4a2418')
    p.line([-11, -6, 13, -2], 4, '#6a3420')
    p.oval(0, -56, 6, 6, c.wood)
    p.oval(0, -56, 4.8, 4.8, '#fff4dc')
    p.line([0, -56, 0, -59.6], 0.6, '#1c1420')
    p.line([0, -56, 2.4, -55], 0.6, '#1c1420')
    p.line([-24, -50, -24, -56], 1.8, '#d0a24a')
    p.line([24, -50, 24, -56], 1.8, '#d0a24a')
  },
  gramophone(p, c, t) {
    p.box(-20, -30, 40, 30, c.woodDark)
    panel(p, -18, -27, 17, 24, c.wood)
    panel(p, 1, -27, 17, 24, c.wood)
    p.box(-13, -37, 24, 7, c.wood)
    p.oval(-1, -37.6, 11, 2.4, '#1c1420')
    p.oval(-1 + Math.cos(t * 3) * 6, -37.6 + Math.sin(t * 3) * 1.2, 1.6, 0.5, '#6a5a70')
    p.oval(-1, -37.8, 2.6, 0.7, '#e8583a')
    p.curve([10, -38, 15, -48, 7, -52], 2, '#d0a24a')
    p.poly([8, -54, 6, -50, 17, -46, 27, -57, 24, -70, 12, -70], '#d0a24a')
    p.oval(20, -61, 9, 12, '#f0c870', -0.5)
    p.oval(20.6, -61.6, 6.4, 9, '#7a4a1a', -0.5)
    p.oval(21, -62, 2.4, 3.6, '#1c1420', -0.5)
  },
  mannequins(p, c) {
    ;[-20, 0, 20].forEach((x, i) => {
      p.line([x, 0, x, -26], 1.6, c.woodDark)
      p.line([x - 7, 0, x, -5, x + 7, 0], 1.6, c.woodDark)
      const k = [c.accent, '#fff0dc', c.cloth][i]
      p.blob([x - 6, -24, x - 5, -34, x - 9, -46, x - 5, -54, x + 5, -54, x + 9, -46, x + 5, -34, x + 6, -24], k)
      p.blob([x, -24, x + 1, -34, x + 1, -46, x + 1, -53, x + 5, -53, x + 8, -46, x + 5, -34, x + 6, -24], shade(k, 0.2))
      if (i !== 1) p.poly([x - 6, -26, x + 6, -26, x + 13, -4, x - 13, -4], shade(k, -0.1))
      p.line([x, -54, x, -59], 2.2, c.wood)
      p.oval(x, -60, 2, 1.8, c.wood)
      for (let j = 0; j < 4; j++) p.oval(x, -50 + j * 5, 0.7, 0.7, '#fff4dc')
    })
  },
  stove(p, c, t) {
    p.box(8, -100, 6, 58, '#2a2430')
    p.round(-14, -44, 40, 38, 4, '#33283a')
    p.round(-10, -38, 32, 20, 3, '#1a1218')
    p.glow(6, -28, 40, '#ff7a30', 0.8)
    for (let i = 0; i < 6; i++) p.oval(-3 + i * 3.6, -23 - Math.abs(Math.sin(t * 7 + i)) * 6, 2.6, 4, i % 2 ? '#ffc861' : '#ff7a2a')
    for (let i = 0; i < 5; i++) p.box(-9 + i * 7.4, -38, 1.2, 20, '#33283a')
    p.line([-10, -6, -13, 0], 2, '#1a1218')
    p.line([22, -6, 25, 0], 2, '#1a1218')
    p.round(-9, -52, 13, 8, 2, c.metal)
    for (let i = 0; i < 7; i++) p.oval(-30 + (i % 3) * 5, -2.6 - Math.floor(i / 3) * 4.6, 2.6, 2.4, i % 2 ? '#8a5030' : '#a86a42')
  },
}

/** What stands under the painting, with the telephone on it. No taller than 34. */
export const MIDDLE = {
  sideboard(p, c) {
    p.box(-34, -24, 68, 21, c.woodDark)
    p.box(-36, -26, 72, 3, c.wood)
    p.box(-36, -26, 72, 0.8, shade(c.wood, 0.35))
    for (let i = 0; i < 3; i++) {
      panel(p, -32 + i * 22, -21, 20, 16, c.wood)
      p.oval(-22 + i * 22, -13, 1.2, 1.2, c.metal)
    }
    legs(p, c, [-33, 31], 4)
  },
  trunk(p, c) {
    p.round(-30, -24, 60, 24, 3, '#7a4626')
    p.box(-30, -15, 60, 1.4, '#3a2018')
    for (const x of [-22, -2, 18]) p.box(x, -24, 3.4, 24, '#4a2a1c')
    p.box(-4, -17, 7, 6, c.metal)
    p.oval(-12, -7, 4, 3, c.accent)
    p.box(8, -11, 7, 5, '#fff0c8')
  },
  low(p, c, room) {
    p.box(-35, -23, 70, 23, c.woodDark)
    p.box(-36, -25, 72, 2.6, c.wood)
    for (let i = 0; i < 2; i++) {
      p.box(-33 + i * 34, -21, 32, 18, shade(c.woodDark, -0.4))
      books(p, -32 + i * 34, -3, 30, 15, room.seed % 61 + i * 3, c)
    }
  },
  radiator(p, c) {
    p.box(-37, -25, 74, 3, c.wood)
    for (let i = 0; i < 12; i++) {
      p.round(-32 + i * 5.4, -21, 4.4, 19, 2, i % 2 ? '#e8d8c8' : '#fff0dc')
      p.box(-31.4 + i * 5.4, -19, 0.9, 15, '#a89888')
    }
    p.box(-34, -4, 68, 1.4, '#a89888')
  },
  console(p, c) {
    p.box(-32, -25, 64, 3, '#e8d0b0')
    p.box(-32, -25, 64, 0.9, '#fffaf0')
    for (const k of [-1, 1]) p.curve([k * 29, -22, k * 33, -12, k * 25, -7, k * 28, 0], 2.4, '#d0a24a')
    p.line([-26, -6, 26, -6], 1.4, '#d0a24a')
    p.oval(0, -8, 5, 4, c.accent)
  },
  cloth(p, c) {
    p.box(-32, -25, 64, 3, '#fff6e8')
    p.poly([-32, -23, 32, -23, 34, 0, -34, 0], '#fff0dc')
    for (let i = 0; i < 9; i++) p.poly([-30 + i * 7, -22, -27 + i * 7, -22, -26 + i * 7.2, 0, -31 + i * 7.2, 0], '#dcc4b0')
    for (let i = 0; i < 12; i++) p.oval(-33 + i * 6, -0.6, 3, 1.4, '#fffaf0')
  },
}

/** The telephone. It is always the same telephone. */
export const telephone = (p, x, y, t, isRinging) => {
  const shake = isRinging && Math.sin(t * 1.6) > -0.2 ? Math.sin(t * 60) * 0.5 : 0
  p.at(x + shake, y, () => {
    p.poly([-6, 0, 6, 0, 4.4, -5.4, -4.4, -5.4], '#a8232a')
    p.poly([-2, 0, 6, 0, 4.4, -5.4, 0, -5.4], '#d23a34')
    p.oval(0, -3, 2.7, 2.3, '#fff4dc')
    p.oval(0, -3, 1.1, 1, '#a8232a')
    for (let i = 0; i < 6; i++) p.oval(Math.cos(i) * 1.9, -3 + Math.sin(i) * 1.6, 0.4, 0.4, '#3a1418')
    p.curve([-6.6, -6, -5.6, -8.8, 0, -8, 5.6, -8.8, 6.6, -6], 2.3, '#a8232a')
    p.oval(-6.2, -6, 1.9, 1.5, '#d23a34')
    p.oval(6.2, -6, 1.9, 1.5, '#d23a34')
    p.curve([-5.6, -1, -9.4, 0.6, -8.6, 5, -12, 8], 0.6, '#7a1a20')
  })
  if (isRinging && Math.sin(t * 1.6) > -0.2) {
    p.glow(x, y - 5, 24, '#ffe0a0', 0.6)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const r = 10 + i * 3.4 + (t * 9) % 3
        p.ring(x, y - 5, r, r, 0.7, '#fff4dc', 0, side > 0 ? -0.7 : Math.PI - 0.7 + 0.35, side > 0 ? 0.35 : Math.PI + 0.7)
      }
    }
  }
}

/** Small things on the wall. */
export const WALL = {
  clock(p, c, t) {
    p.oval(0, 0, 7, 7, c.wood)
    p.oval(0, 0, 5.8, 5.8, '#fff4dc')
    const now = new Date()
    const m = (now.getMinutes() + now.getSeconds() / 60) / 60 * TAU
    const h = (now.getHours() % 12 + now.getMinutes() / 60) / 12 * TAU
    for (let i = 0; i < 12; i++) p.oval(Math.sin(i / 12 * TAU) * 4.8, Math.cos(i / 12 * TAU) * 4.8, 0.35, 0.35, '#2a1a24')
    p.line([0, 0, Math.sin(h) * 2.8, -Math.cos(h) * 2.8], 0.9, '#2a1a24')
    p.line([0, 0, Math.sin(m) * 4.4, -Math.cos(m) * 4.4], 0.6, '#2a1a24')
    const a = Math.sin(t * 3) * 0.3
    p.line([Math.sin(a) * 6, 6.4, Math.sin(a) * 14, 14], 0.7, '#d0a24a')
    p.oval(Math.sin(a) * 14, 15, 2, 2, '#d0a24a')
  },
  portrait(p, c) {
    p.oval(0, 0, 7, 9, '#d0a24a')
    p.oval(0, 0, 5.4, 7.4, c.wallDark)
    p.oval(0, 6, 5, 4, c.cloth)
    p.oval(0, -0.6, 2.3, 3, '#e2a276')
    p.oval(0, -3, 2.6, 1.6, '#2a1a18')
  },
  antlers(p, c) {
    p.poly([-4, -2, 4, -2, 0, 8], c.wood)
    for (const k of [-1, 1]) {
      p.curve([k * 1.4, 0, k * 8, -3, k * 10, -11], 1.2, '#f0dcb8')
      p.line([k * 6, -2.6, k * 6, -9], 1, '#f0dcb8')
      p.line([k * 8.8, -6, k * 13, -9], 1, '#f0dcb8')
    }
  },
  mask(p, c) {
    p.blob([-6, -7, 6, -7, 6, 3, 0, 10, -6, 3], c.accent)
    p.blob([0, -7, 6, -7, 6, 3, 0, 10], shade(c.accent, 0.25))
    p.oval(-2.6, -1.6, 1.6, 1, '#1a1018')
    p.oval(2.6, -1.6, 1.6, 1, '#1a1018')
    p.poly([0, -1, 1, 2.6, -1, 2.6], shade(c.accent, -0.4))
    p.line([-1.8, 5, 1.8, 5], 1, '#1a1018')
    for (let i = 0; i < 5; i++) p.line([-5 + i * 2.5, -7, -7 + i * 3.5, -13], 1, ['#e8583a', '#5f9a96', '#ffc861'][i % 3])
  },
  shelf(p, c) {
    p.box(-12, 0, 24, 1.8, c.wood)
    p.oval(-7, -3, 3, 3, c.accent)
    p.box(-1, -8, 3, 8, '#fff0dc')
    p.poly([5, 0, 10, 0, 9, -5, 6, -5], '#b8603a')
    p.curve([7.6, -5, 11, -6, 11, 4], 1, '#4f8a52')
    p.curve([7.4, -5, 4, -8, 3.6, -1], 1, '#4f8a52')
  },
  keys(p, c) {
    p.round(-9, -7, 18, 14, 1, c.woodDark)
    for (let i = 0; i < 6; i++) {
      const x = -6 + (i % 3) * 6
      const y = -5 + Math.floor(i / 3) * 6.6
      p.oval(x, y, 1, 1, '#d0a24a')
      if (i !== 4) p.line([x, y, x, y + 4], 0.7, '#ffd98a')
    }
  },
  calendar(p) {
    p.box(-5, -7, 10, 15, '#fff4dc')
    p.box(-5, -7, 10, 4, '#a43030')
    for (let i = 0; i < 12; i++) p.box(-3.8 + (i % 4) * 2.2, -1.4 + Math.floor(i / 4) * 2.8, 1.3, 1.3, i === 6 ? '#e8583a' : '#a89888')
  },
  fish(p, c) {
    p.oval(0, 0, 13, 6.4, c.wood)
    p.oval(-1, 0, 8, 3, '#5f9a96')
    p.poly([6, 0, 11, -3.6, 11, 3.6], '#5f9a96')
    p.oval(-6, -0.8, 0.7, 0.7, '#120c10')
  },
  none() {},
}

/** Plants, lamps and leftovers for the corners. */
export const CORNER = {
  floorLamp(p, c) {
    p.oval(0, -0.6, 6, 1.6, c.woodDark)
    p.line([0, -1, 0, -56], 1.2, c.metal)
    p.poly([-6, -66, 6, -66, 11, -54, -11, -54], c.accent)
    p.poly([0, -66, 6, -66, 11, -54, 2, -54], shade(c.accent, 0.4))
  },
  plant(p, c, t) {
    p.poly([-7, -13, 7, -13, 5, 0, -5, 0], '#b8603a')
    p.box(-8, -14.6, 16, 2.6, '#d07a4a')
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * (0.08 + i / 8 * 0.84)
      const r = 24 + (i % 3) * 6
      const s = Math.sin(t * 0.7 + i) * 1
      p.curve([0, -14, Math.cos(a) * r * 0.5, -16 + Math.sin(a) * r, Math.cos(a) * r * 0.8 + s, -14 + Math.sin(a) * r * 0.7], 2.6, i % 2 ? '#4f8a52' : '#2f5f44')
    }
  },
  rack(p, c) {
    p.line([-6, 0, 0, -4, 6, 0], 1.5, c.woodDark)
    p.line([0, -2, 0, -62], 1.6, c.wood)
    for (const k of [-1, 1]) p.curve([0, -56, k * 6, -56, k * 7, -62], 1.2, c.wood)
    p.blob([-7, -58, -11, -40, -9, -24, -2, -26, -1, -54], c.cloth)
    p.oval(6, -63, 6, 2, '#2a1a24')
    p.oval(6, -64.6, 3.4, 2.8, '#2a1a24')
    p.line([4, -52, 5, -34], 1.3, c.accent)
  },
  cases(p, c) {
    p.round(-12, -16, 25, 16, 1.6, '#8a5030')
    p.round(-9, -27, 20, 11, 1.4, c.cloth)
    p.round(-6, -34, 12, 7, 1.2, c.accent)
    for (const [x, y, h] of [[-6, -16, 16], [6, -16, 16], [-4, -27, 11], [5, -27, 11]]) p.box(x, y, 1.4, h, '#3a2018')
    p.box(-1, -10, 6, 4, '#fff0c8')
  },
  vase(p, c, t) {
    p.blob([-4, 0, -7, -9, -3, -17, 3, -17, 7, -9, 4, 0], c.accent)
    p.blob([0, 0, 1, -9, 0, -17, 3, -17, 7, -9, 4, 0], shade(c.accent, 0.3))
    for (let i = 0; i < 6; i++) {
      const x = -9 + i * 3.6 + Math.sin(t * 0.6 + i) * 0.6
      const y = -34 - (i % 3) * 5
      p.curve([0, -17, x * 0.4, -26, x, y], 0.8, '#4f8a52')
      p.oval(x, y, 3, 3, ['#e85a5a', '#ffc861', '#f59ab0'][i % 3])
      p.oval(x, y, 1.1, 1.1, '#fff4dc')
    }
  },
  cat(p, c, t) {
    const k = '#241a22'
    p.oval(0, -6, 5, 6, k)
    p.oval(1, -13.6, 3.7, 3.4, k)
    p.poly([-2.2, -15, -1.8, -19, 0.6, -16.4], k)
    p.poly([4.4, -15, 4.2, -19, 1.6, -16.4], k)
    p.curve([-4, -2, -11, -2, -10 + Math.sin(t * 1.3) * 2, -9], 1.8, k)
    if (Math.sin(t * 0.8) > -0.95) {
      p.oval(0, -13.8, 0.8, 0.9, '#ffd24a')
      p.oval(3, -13.8, 0.8, 0.9, '#ffd24a')
    }
  },
  globe(p, c, t) {
    p.line([-7, 0, 0, -8, 7, 0], 1.6, c.woodDark)
    p.line([0, -6, 0, -14], 1.6, c.wood)
    p.oval(0, -26, 11, 11, '#3a7a98')
    p.clipOval(0, -26, 11, 11, () => {
      for (let i = 0; i < 4; i++) {
        const x = ((i * 13 + t * 3) % 44) - 22
        p.blob([x - 4, -34, x + 4, -35, x + 6, -27, x + 1, -22, x + 3, -16, x - 2, -20, x - 5, -27], '#c0a860')
      }
      p.oval(-7, -20, 14, 14, 'rgba(10,8,20,.32)')
    })
    p.ring(0, -26, 12.4, 12.4, 1, '#d0a24a', 0.4, -1.9, 1.5)
  },
  boxes(p, c) {
    p.box(-11, -14, 21, 14, '#c89a62')
    p.box(-11, -14, 21, 2, '#e0b880')
    p.box(-2, -14, 3, 8, '#f0d8a8')
    p.box(-7, -24, 15, 10, '#b8864e')
    p.box(-7, -24, 15, 1.6, '#e0b880')
  },
  none() {},
}

/** What lights the room from above. */
export const LIGHT = {
  none() {},
  pendant(p, c) {
    p.line([0, -30, 0, 4], 0.7, '#1c1420')
    p.poly([-9, 10, -3, 3, 3, 3, 9, 10], c.accent)
    p.oval(0, 10, 9, 1.4, '#fff4dc')
  },
  bulb(p) {
    p.line([0, -30, 0, 4], 0.6, '#1c1420')
    p.box(-1, 3, 2, 2.4, '#d0a24a')
    p.oval(0, 7.6, 2.6, 3, '#fffaf0')
  },
  chandelier(p, c, t) {
    p.line([0, -30, 0, 3], 0.8, '#d0a24a')
    for (const k of [-15, -8, 0, 8, 15]) {
      p.curve([0, 4, k * 0.6, 11, k, 7], 0.8, '#d0a24a')
      p.box(k - 0.7, 3, 1.4, 4, '#fff4dc')
      p.oval(k, 1.6 + Math.sin(t * 9 + k) * 0.2, 0.9, 1.6, '#ffc861')
      p.oval(k * 0.6, 12, 0.8, 1.2, '#bfe0dc')
    }
  },
  lantern(p, c) {
    p.line([0, -30, 0, 0], 0.6, '#1c1420')
    p.oval(0, 7, 8.4, 7.4, '#e8583a')
    p.oval(1.6, 7, 5, 7.2, '#ff9a6a')
    p.box(-3, -1, 6, 1.6, '#1c1420')
    p.box(-3, 13.6, 6, 1.6, '#1c1420')
    p.line([0, 15, 0, 20], 1.2, '#ffc861')
  },
  fan(p, c, t) {
    p.line([0, -30, 0, 3], 1, c.metal)
    const w = Math.cos(t * 2.4)
    const v = Math.sin(t * 2.4)
    p.line([-24 * w, 4, 24 * w, 4], 2.2, c.wood)
    p.line([-24 * v, 4.4, 24 * v, 4.4], 2, c.woodDark)
    p.oval(0, 6, 3, 2.4, '#fffaf0')
  },
}
