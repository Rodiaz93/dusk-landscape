// A room: walls in perspective, things along them, a guest, a telephone and a painting.
// Everything about it follows from its address, except the guest, who brings their own trouble.

import { ACTS } from './acts.js'
import { CORNER, LARGE, LIGHT, MIDDLE, telephone, WALL } from './furniture.js'
import { ODD, floorAt } from './odd.js'
import { alpha, mix, shade } from './palette.js'
import { hash, hashText, rng, TAU } from './rand.js'
import { paletteOf } from './world.js'

const SKINS = ['#f3bd94', '#c98258', '#7a4632']
const COMMON = ['#0d090f', '#fff6e6', '#ffd98a', '#e8583a', '#2f5f44', ...SKINS]

const SCHEMES = {
  ember: { wall: '#a8442c', pattern: '#c96a3c', floor: '#6a3420', wood: '#8a4a2a', cloth: '#274b57', accent: '#f0a052' },
  teal: { wall: '#2f7078', pattern: '#5f9f9a', floor: '#4a2a34', wood: '#8a4a34', cloth: '#a8443c', accent: '#f2a08a' },
  rose: { wall: '#c4727a', pattern: '#eab0a4', floor: '#5a3248', wood: '#7a3a3a', cloth: '#3a5a80', accent: '#ffd27a' },
  olive: { wall: '#7f8446', pattern: '#b9b86c', floor: '#50321f', wood: '#7a4a28', cloth: '#a03a34', accent: '#f0d08a' },
  indigo: { wall: '#34467f', pattern: '#6280c0', floor: '#3a2640', wood: '#7a4434', cloth: '#b0506a', accent: '#f6c65a' },
  ochre: { wall: '#cf963c', pattern: '#f0cd7c', floor: '#653028', wood: '#8a4a26', cloth: '#2f6a70', accent: '#e8714a' },
  plum: { wall: '#6f3a64', pattern: '#a96a90', floor: '#38202c', wood: '#8a4a3a', cloth: '#3f7f78', accent: '#f0b0a0' },
  mint: { wall: '#7fb398', pattern: '#c4dfba', floor: '#5a4240', wood: '#8a5a40', cloth: '#a83e48', accent: '#ffc27a' },
  slate: { wall: '#5a6478', pattern: '#8a96aa', floor: '#38303c', wood: '#6a4a3c', cloth: '#b8683a', accent: '#e8d8a8' },
  coral: { wall: '#de7a58', pattern: '#ffb898', floor: '#6a2f34', wood: '#8a442e', cloth: '#2a5870', accent: '#8fd0c0' },
}
export const schemeNames = Object.keys(SCHEMES)

// Inks that a strange room needs and a plain one would only muddy.
const EXTRA = {
  flood: ['#1f6f86', '#8fd0d6'], deep: ['#1f7f98', '#8fd0d6'], whale: ['#243a5e', '#6f8aa8', '#c9d4da'], snow: ['#9fb4c8', '#e6eef2'],
  stars: ['#0c1230', '#2a2f6a'], rain: ['#5f8aa8', '#b8c0cc'], moon: ['#d8c38a', '#3a3a66'], forest: ['#7da34a', '#d8c8b4'],
  vines: ['#7da34a', '#f59ab0'], orange: ['#7da34a', '#ff8a2a'], balloons: ['#f59ab0', '#5fb0b0'], tentacles: ['#a8405a', '#ffd0c0'],
  butterflies: ['#4aa0d0'], doorway: ['#6fb4d4', '#2f8fa8'], city: ['#1f2444', '#3a3f6a'], dune: ['#e0a860', '#f4c880'],
  echo: ['#b8c8d8'], laptop: ['#141a3a', '#8a2f0c', '#ff9a68', '#6a8ab0'], sway: ['#1f6f86', '#8fc4d0'], leaves: ['#a43030', '#e8b04a'], laundry: ['#8fc4d0', '#f59ab0'], cats: ['#7a7484'],
  mirrorball: ['#ff9ab8', '#8fe0e0'], parade: ['#5fb0b0'], fireflies: ['#d8e060'],
}

const inksOf = (s, odd) => {
  const c = SCHEMES[s]
  return [...new Set([...COMMON, ...(EXTRA[odd] ?? []), shade(c.wall, -0.55), c.wall, c.pattern, shade(c.floor, -0.3), c.floor, c.wood, c.cloth, c.accent])]
}

const PAPERS = {
  stripes(p, x, y, w, h, c) {
    for (let i = 0; i * 9 < w; i++) p.box(x + i * 9, y, 4.5, h, c.pattern)
  },
  pinstripe(p, x, y, w, h, c) {
    for (let i = 0; i * 6 < w; i++) p.box(x + i * 6 + 2, y, 0.8, h, c.pattern)
  },
  damask(p, x, y, w, h, c) {
    for (let j = 0; j * 13 < h; j++) {
      for (let i = 0; i * 15 < w + 8; i++) {
        const cx = x + i * 15 + (j % 2 ? 7.5 : 0)
        const cy = y + j * 13 + 5
        if (cx > x + w - 2) continue
        p.oval(cx, cy, 2.2, 4, c.pattern)
        p.oval(cx - 3, cy + 1, 1.4, 2.4, c.pattern, 0.5)
        p.oval(cx + 3, cy + 1, 1.4, 2.4, c.pattern, -0.5)
      }
    }
  },
  dots(p, x, y, w, h, c) {
    for (let j = 0; j * 7 < h; j++) for (let i = 0; i * 9 < w - 2; i++) p.oval(x + 3 + i * 9 + (j % 2 ? 4.5 : 0), y + 3 + j * 7, 1.1, 1.1, c.pattern)
  },
  diamonds(p, x, y, w, h, c) {
    for (let j = 0; j * 12 < h; j++) {
      for (let i = 0; i * 12 < w; i++) p.poly([x + i * 12 + 6, y + j * 12, x + i * 12 + 11, y + j * 12 + 6, x + i * 12 + 6, y + j * 12 + 12, x + i * 12 + 1, y + j * 12 + 6], (i + j) % 2 ? c.pattern : shade(c.wall, -0.12))
    }
  },
  leaves(p, x, y, w, h, c) {
    for (let i = 0; i * 16 < w; i++) {
      p.line([x + i * 16 + 7, y, x + i * 16 + 7, y + h], 0.6, c.pattern)
      for (let j = 0; j * 9 < h - 4; j++) {
        p.oval(x + i * 16 + 10.6, y + j * 9 + 4, 3.4, 1.6, c.pattern, -0.6)
        p.oval(x + i * 16 + 3.4, y + j * 9 + 8, 3.4, 1.6, c.pattern, 0.6)
      }
    }
  },
  panels(p, x, y, w, h, c) {
    for (let i = 0; i < 6; i++) {
      p.box(x + 4 + i * 27, y + 6, 21, h - 40, shade(c.wall, -0.2))
      p.box(x + 5 + i * 27, y + 7, 20, h - 41, c.pattern)
      p.box(x + 6 + i * 27, y + 8, 18, h - 43, c.wall)
    }
  },
  waves(p, x, y, w, h, c) {
    for (let j = 0; j * 8 < h; j++) for (let i = 0; i * 12 < w; i++) p.ring(x + i * 12 + (j % 2 ? 6 : 0) + 3, y + j * 8 + 7, 5.4, 5.4, 0.9, c.pattern, 0, Math.PI, TAU)
  },
  peaks(p, x, y, w, h, c) {
    // The first landscape, over and over, very small.
    for (let j = 0; j * 17 < h; j++) {
      for (let i = 0; i * 28 < w; i++) {
        const cx = x + i * 28 + (j % 2 ? 14 : 0)
        const cy = y + j * 17 + 13
        if (cx + 22 > x + w) continue
        p.oval(cx + 14, cy - 5, 2.4, 2.4, c.accent)
        p.line([cx, cy, cx + 6, cy - 7, cx + 10, cy - 3, cx + 15, cy - 8, cx + 22, cy], 0.9, c.pattern)
      }
    }
  },
  plain() {},
}

const FLOORS = {
  planks(p, c) {
    for (let i = 0; i <= 16; i++) {
      const u = i / 16
      p.line([38 + u * 164, 122, u * 240, 180], 0.7, shade(c.floor, -0.42))
    }
    for (let i = 0; i < 16; i++) {
      for (let j = 0; j < 3; j++) {
        const z = ((hash(i, j) % 90) + 5) / 100
        const u0 = i / 16
        const x = z2 => (u0 * 240) * z2 + (38 + u0 * 164) * (1 - z2)
        p.line([x(z), 122 + 58 * z, x(z) + 9 + z * 5, 122 + 58 * z], 0.6, shade(c.floor, -0.42))
      }
    }
  },
  tiles(p, c) {
    const rows = [0, 0.12, 0.27, 0.45, 0.68, 1]
    for (let j = 0; j < 5; j++) {
      for (let i = 0; i < 12; i++) {
        if ((i + j) % 2) continue
        const x = (u, z) => (u * 240) * z + (38 + u * 164) * (1 - z)
        const [a, b] = [rows[j], rows[j + 1]]
        p.poly([x(i / 12, a), 122 + 58 * a, x((i + 1) / 12, a), 122 + 58 * a, x((i + 1) / 12, b), 122 + 58 * b, x(i / 12, b), 122 + 58 * b], c.pattern)
      }
    }
  },
  carpet(p, c) {
    p.poly([38, 122, 202, 122, 240, 180, 0, 180], shade(c.cloth, -0.24))
    for (let i = 0; i < 80; i++) {
      const z = (hash(i, 3) % 100) / 100
      const u = (hash(i, 4) % 100) / 100
      p.oval((u * 240) * z + (38 + u * 164) * (1 - z), 122 + 58 * z, 1.4 + z, 0.7 + z * 0.4, c.pattern)
    }
  },
}

const RUGS = {
  round(p, x, c) {
    p.oval(x, 158, 46, 12, shade(c.accent, -0.2))
    p.oval(x, 158, 41, 10.4, '#fff0dc')
    p.oval(x, 158, 36, 9, c.cloth)
    p.oval(x, 158, 22, 5.4, c.accent)
  },
  long(p, x, c) {
    p.poly([x - 38, 144, x + 38, 144, x + 50, 170, x - 50, 170], shade(c.cloth, 0.1))
    p.poly([x - 34, 147, x + 34, 147, x + 43, 167, x - 43, 167], c.accent)
    p.poly([x - 30, 149, x + 30, 149, x + 37, 164.6, x - 37, 164.6], shade(c.cloth, -0.1))
    for (let i = 0; i < 5; i++) p.poly([x - 24 + i * 12, 157, x - 18 + i * 12, 152, x - 12 + i * 12, 157, x - 18 + i * 12, 162], c.accent)
  },
  none() {},
}

const frame = (p, room, isTurned) => {
  const { x, y, w, h } = room.painting
  const f = room.frame
  const c = { gold: '#d0a24a', dark: '#2a1c22', pale: '#fff0dc', wood: room.colors.wood }[f]
  p.box(x - 4, y - 2, w + 10, h + 9, alpha('#080408', 0.5))
  p.box(x - 5, y - 5, w + 10, h + 10, shade(c, -0.35))
  p.box(x - 5, y - 5, w + 10, 1.4, shade(c, 0.4))
  p.box(x - 5, y - 5, 1.4, h + 10, shade(c, 0.24))
  p.box(x - 3.4, y - 3.4, w + 6.8, h + 6.8, c)
  p.box(x - 1.4, y - 1.4, w + 2.8, h + 2.8, shade(c, -0.5))
  if (f === 'gold') {
    for (const [cx, cy] of [[x - 3, y - 3], [x + w + 3, y - 3], [x - 3, y + h + 3], [x + w + 3, y + h + 3]]) {
      p.oval(cx, cy, 3.4, 3.4, c)
      p.oval(cx - 0.6, cy - 0.6, 1.4, 1.4, shade(c, 0.5))
    }
    for (let i = 1; i < 12; i++) {
      p.oval(x + i * w / 12, y - 3.4, 1, 0.8, shade(c, 0.45))
      p.oval(x + i * w / 12, y + h + 3.2, 1, 0.8, shade(c, -0.2))
    }
  }
  if (isTurned) {
    // Hung to face the wall, so that all there is to see is the back of it.
    p.box(x, y, w, h, '#8a6a4a')
    p.box(x + 4, y + 4, w - 8, h - 8, '#d8c09a')
    p.line([x + 4, y + 4, x + 14, y + 4, x + 4, y + 14], 1, '#8a6a4a')
    p.box(x + w / 2 - 1.6, y, 3.2, h, '#6a4a32')
    p.curve([x + 6, y + 8, x + w / 2, y + 3, x + w - 6, y + 8], 0.6, '#c8b8a0')
    p.box(x + w - 24, y + h - 15, 16, 9, '#fff4dc')
    p.box(x + w - 22, y + h - 13, 10, 0.8, '#8a3a34')
    p.box(x + w - 22, y + h - 10.6, 12, 0.8, '#5a4a50')
  } else {
    p.box(x, y, w, h, '#0e0c0b')
  }
  p.box(x + w / 2 - 6, y + h + 6.4, 12, 2.6, '#d0a24a')
  // Its own small lamp.
  p.line([x + w / 2, y - 9, x + w / 2, y - 6], 0.8, '#d0a24a')
  p.round(x + w / 2 - 9, y - 10, 18, 2.4, 1, '#d0a24a')
}

const shell = (p, room) => {
  const c = room.colors
  p.box(0, 0, 240, 180, c.wall)
  // Ceiling, sides, floor.
  p.poly([0, 0, 240, 0, 202, 24, 38, 24], shade(c.wall, 0.42))
  for (let i = 1; i < 4; i++) p.line([i * 60, 0, 38 + i * 41, 24], 0.6, shade(c.wall, 0.2))
  p.poly([0, 0, 38, 24, 38, 122, 0, 180], shade(c.wall, -0.28))
  p.poly([240, 0, 202, 24, 202, 122, 240, 180], shade(c.wall, -0.16))
  for (let i = 1; i < 5; i++) {
    const x = i * 8
    const u = x / 38
    p.line([x, u * 24, x, 180 - u * 58], 0.7, shade(c.pattern, -0.34))
    p.line([240 - x, u * 24, 240 - x, 180 - u * 58], 0.7, shade(c.pattern, -0.24))
  }
  p.poly([38, 122, 202, 122, 240, 180, 0, 180], c.floor)
  FLOORS[room.floor](p, c)
  p.clip([38, 24, 202, 24, 202, 122, 38, 122], () => PAPERS[room.paper](p, 38, 24, 164, 98, c))
  // Dado, skirting and a rail to hang things from.
  if (room.hasDado) {
    p.box(38, 92, 164, 30, shade(c.wood, -0.12))
    for (let i = 0; i < 17; i++) p.box(39 + i * 9.7, 95, 0.8, 24, shade(c.wood, -0.42))
    p.box(38, 90, 164, 2.6, shade(c.wood, 0.24))
  }
  p.box(38, 117, 164, 5, shade(c.wood, 0.1))
  p.box(38, 117, 164, 1, shade(c.wood, 0.42))
  p.poly([0, 172, 38, 117, 38, 122, 0, 180], shade(c.wood, -0.2))
  p.poly([240, 172, 202, 117, 202, 122, 240, 180], shade(c.wood, -0.1))
  p.box(38, 24, 164, 2.4, shade(c.wall, 0.5))
  p.box(38, 28.6, 164, 0.9, shade(c.wood, 0.1))
}

const doorway = (p, room, t) => {
  const c = room.colors
  const x = 120 + room.side * 68
  p.box(x - 13, 54, 26, 68, shade(c.wood, 0.24))
  p.box(x - 11, 56, 22, 66, shade(c.wood, -0.3))
  p.box(x - 8.6, 60, 17, 24, c.wood)
  p.box(x - 8.6, 88, 17, 30, c.wood)
  p.box(x - 8.6, 60, 17, 1, shade(c.wood, 0.4))
  p.box(x - 8.6, 88, 17, 1, shade(c.wood, 0.4))
  p.oval(x - room.side * 8, 90, 1.4, 1.4, '#d0a24a')
  // Light from the corridor, and now and then somebody going by.
  p.box(x - 11, 120.4, 22, 1.6, '#ffd98a')
  const k = (t * 0.06 + (room.seed % 100) / 100) % 1
  if (k < 0.16) p.box(x - 11 + k / 0.16 * 18, 120.4, 4, 1.6, '#1c1420')
}

const curtains = (p, room, t) => {
  const c = shade(room.colors.cloth, -0.34)
  for (const side of [-1, 1]) {
    const x = side < 0 ? 0 : 240
    const pts = [x, -2]
    for (let i = 0; i <= 8; i++) pts.push(x - side * (13 + Math.sin(i * 0.7) * 3 - i * 0.5 + Math.sin(t * 0.8 + i * 0.6 + side) * 1.2), i * 23 - 2)
    pts.push(x, 184)
    p.poly(pts, c)
    for (let i = 0; i < 3; i++) p.line([x - side * (3 + i * 3.4), -2, x - side * (2 + i * 3 + Math.sin(t * 0.8 + side) * 0.6), 182], 0.9, i % 2 ? shade(c, 0.2) : shade(c, -0.4))
    p.line([x, 104, x - side * 11, 101], 2.4, room.colors.accent)
  }
}

const SILL = {
  pot(p, c, t) {
    p.poly([-9, 0, 9, 0, 11, -13, -11, -13], c)
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI * (0.1 + i / 7 * 0.8)
      p.curve([0, -12, Math.cos(a) * 10, -16 + Math.sin(a) * 18, Math.cos(a) * 22 + Math.sin(t * 0.8 + i), -14 + Math.sin(a) * 18], 3, c)
    }
  },
  cat(p, c, t) {
    p.oval(0, -9, 12, 10, c)
    p.oval(9, -20, 7, 6.4, c)
    p.poly([3.4, -22, 4, -31, 9, -25], c)
    p.poly([14.6, -22, 15, -31, 10, -25], c)
    p.curve([-9, -4, -20, 0, -23, -9 + Math.sin(t * 1.4) * 4], 3.6, c)
  },
  bottle(p, c) {
    p.round(-4, -20, 8, 20, 2, c)
    p.box(-1.6, -28, 3.2, 9, c)
    p.poly([9, -9, 17, -9, 15, 0, 11, 0], c)
  },
  bird(p, c, t) {
    const hop = Math.sin(t * 2.1) > 0.9 ? 2 : 0
    p.oval(0, -8 - hop, 8, 6, c, -0.3)
    p.oval(6, -15 - hop, 4.4, 4.2, c)
    p.poly([9.6, -16 - hop, 14, -14.6 - hop, 9.6, -13 - hop], c)
    p.line([-6, -7 - hop, -16, -2 - hop], 4, c)
    p.line([0, -3 - hop, 0, 0], 1, c)
  },
  none() {},
}

/** Everything about a room but its guest. `guestFor` says who that is, if anyone. */
export const makeRoomMaker = (guestFor, placeTone) => room => {
  const seed = hashText('room' + room.key)
  const r = rng(seed)
  const guest = guestFor(room, seed)
  const set = guest?.set ?? {}
  const scheme = set.scheme ?? r.pick(schemeNames)
  const base = SCHEMES[scheme]
  const side = set.side ?? r.sign()
  const act = guest?.act
  const large = { bed: 'bed', bath: 'bath', piano: 'piano' }[act] ?? set.large ?? r.pick(Object.keys(LARGE).filter(k => k !== 'bath' && !(act === 'cook' && k === 'kitchen')))
  const odd = guest?.odd ?? 'none'
  const wide = r.range(58, 66)
  const colors = {
    ...base, wallDark: shade(base.wall, -0.4), woodDark: shade(base.wood, -0.42), metal: '#c0bab4',
  }
  return {
    seed, guest, scheme, colors, side, large,
    isSleeper: guest?.id === 'sleeper',
    painting: { isHidden: guest?.id === 'sleeper', x: 120 - wide / 2 + (set.shift ?? r.range(-3, 3)), y: 42, w: wide, h: wide * 9 / 16 },
    frame: set.frame ?? r.pick(['gold', 'dark', 'pale', 'wood', 'gold']),
    paper: set.paper ?? r.pick(Object.keys(PAPERS)),
    floor: set.floor ?? r.pick(['planks', 'planks', 'tiles', 'carpet']),
    rug: set.rug ?? r.pick(Object.keys(RUGS)),
    hasDado: set.hasDado ?? r.chance(0.45),
    middle: set.middle ?? r.pick(Object.keys(MIDDLE)),
    wall: set.wall ?? r.pick(Object.keys(WALL)),
    corner: set.corner ?? r.pick(Object.keys(CORNER)),
    light: set.light ?? r.pick(Object.keys(LIGHT).filter(k => k !== 'none')),
    sill: set.sill ?? r.pick(Object.keys(SILL)),
    phoneAt: 120 - side * 21,
    odd,
    palette: paletteOf(`room-${scheme}-${EXTRA[odd] === undefined ? '' : odd}`, inksOf(scheme, odd), undefined, true),
    tone: placeTone(room),
  }
}

/** Acts that happen in the large piece of furniture. */
const IN_LARGE = new Set(['bed', 'bath', 'piano'])

/** Where a guest stands, for the pointer and for the lamp. */
export const guestSpot = room => {
  if (room.guest === undefined) return undefined
  const isInLarge = IN_LARGE.has(room.guest.act)
  const x = isInLarge ? 120 - room.side * 52 : 120 + room.side * 62
  return { x, y: isInLarge ? 112 : 118, w: 56, h: 84 }
}

/** Everything is as dark as the hour, but for what the lamps reach. */
const shine = (p, room, state, strength) => {
  const { ctx } = p
  const isDark = room.guest === undefined
  const lampX = 120 - room.side * 8
  const wake = state.dawn ?? 0
  const deep = mix('#ffffff', isDark ? '#3a3a66' : ODD[room.odd].ambient ?? '#7a5a6c', strength * (1 - wake * 0.75))
  const g = ctx.createRadialGradient(lampX, 20, 4, lampX, 46, 200)
  g.addColorStop(0, isDark ? mix(deep, '#ffffff', 0.2) : '#ffffff')
  g.addColorStop(isDark ? 0.3 : 0.46, isDark ? deep : mix(deep, '#ffffff', 0.6))
  g.addColorStop(1, mix(deep, '#000000', 0.2 * strength * (1 - wake)))
  ctx.globalCompositeOperation = 'multiply'
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 240, 180)
  ctx.globalCompositeOperation = 'source-over'
}

export const drawRoom = (p, room, t, state, pass) => {
  const { colors: c, side, guest } = room
  const odd = ODD[room.odd]
  const isDark = guest === undefined
  const isUp = room.isSleeper && state.isAwake
  const detail = 240 * p.s
  const isSmall = detail < 46

  if (pass === 'front') {
    if (isSmall) return
    odd.front?.(p, room, t)
    curtains(p, room, t)
    // Things on the windowsill, against the light.
    p.box(0, 176, 240, 5, '#1a1016')
    p.at(side > 0 ? 34 : 206, 177, () => SILL[room.sill](p, '#1a1016', t), { sx: side > 0 ? 1 : -1, sy: 1 })
    return
  }

  shell(p, room)
  if (!isSmall) {
    odd.back?.(p, room, t)
    doorway(p, room, t)
    p.at(120 - side * 60, 50, () => WALL[room.wall](p, c, t), { sx: 1.1 })
  }
  frame(p, room, room.painting.isHidden)
  RUGS[room.rug](p, 120 + side * 22, c)

  const far = floorAt(0.04)
  p.at(120, far.y, () => MIDDLE[room.middle](p, c, room), { sx: far.k })
  const back = floorAt(0.16)
  const isBed = room.large === 'bed'
  const size = back.k * (isBed ? 1.3 : 0.92)
  p.at(120 - side * (isBed ? 62 : 57), isBed ? 148 : back.y, () => LARGE[room.large](p, c, t, isUp ? { ...room, guest: undefined } : room), { sx: side * size, sy: size })
  if (!isSmall) p.at(120 + side * 98, floorAt(0.34).y, () => CORNER[room.corner](p, c, t), { sx: 1.1 })
  const isRinging = state.ringing?.has(room.key) === true
  telephone(p, room.phoneAt, far.y - 25.4, t, isRinging)

  p.at(120 - side * 8, 0, () => LIGHT[room.light](p, c, t))
  shine(p, room, state, 0.72)

  // The guest stands clear of the dark, whatever the hour.
  if (isUp) {
    const spot = floorAt(0.62)
    p.oval(120 + side * 62, spot.y + 0.6, 21, 3.6, alpha('#080408', 0.42))
    p.at(120 + side * 66, spot.y, () => ACTS.look(p, { ...guest.look, hat: undefined, isAsleep: (state.dawn ?? 0) < 0.12 }, t), { sx: -side * 1.5, sy: 1.5 })
  } else if (guest !== undefined && !IN_LARGE.has(guest.act)) {
    const spot = floorAt(0.56)
    const scale = odd.scale ?? 1
    const k = spot.k * 1.13 * scale
    const x = 120 + side * 66
    p.glow(x - side * 6, spot.y - 34, 62, '#ffc890', 0.2)
    p.oval(x + side * 6, spot.y + 0.6, 15 * k, 2.6, alpha('#080408', 0.42))
    p.at(x + side * (scale > 1 ? 14 : 8), spot.y + (scale > 1 ? 16 : 0), () => ACTS[guest.act ?? 'stand'](p, guest.look, t + room.seed % 50, c), { sx: -side * k, sy: k })
  }
  if (!isSmall) odd.mid?.(p, room, t)
  shine(p, room, state, 0.3)
  const lampX = 120 - side * 8
  if (!isDark) p.glow(lampX, 13, 58, '#ffd98a', 0.34)
  const { x, y, w, h } = room.painting
  if (!room.painting.isHidden) p.glow(x + w / 2, y + h / 2, 74, room.tone, 0.3, 0.7)
  // What the sky outside sends in through the window.
  p.ctx.globalCompositeOperation = 'lighter'
  p.poly([120 + side * 20, 24, 120 + side * 66, 24, 120 + side * 82, 180, 120 + side * 6, 180], alpha(room.sunlight ?? '#8a4a2a', isDark ? 0.16 : 0.09))
  p.ctx.globalCompositeOperation = 'source-over'
}
