// The guests. One set of joints wears every costume, and any head can be put on it.
// A figure faces right, stands on 0,0, and is 55 units tall.

import { mix, shade } from './palette.js'
import { hash, TAU } from './rand.js'

/** From a point, `length` along an angle: 0 hangs down, and positive swings forward. */
export const reach = (x, y, angle, length) => [x + Math.sin(angle) * length, y + Math.cos(angle) * length]

const THIGH = 13
const SHIN = 13
const UPPER = 9.6
const FORE = 9.4

export const POSE = {
  hip: [0, -26], lean: 0, legs: [[0.06, -0.04], [-0.08, -0.12]], arms: [[0.1, 0.3], [-0.12, 0.14]], tilt: 0, nod: 0, lift: 0,
}

/** Where every joint is, so that props can be put in hands. */
export const joints = pose => {
  const { hip, lean, legs, arms, nod } = { ...POSE, ...pose }
  const [hx, hy] = hip
  const neck = [hx + Math.sin(lean) * 17.5, hy - Math.cos(lean) * 17.5]
  const shoulder = [hx + Math.sin(lean) * 15.4, hy - Math.cos(lean) * 15.4]
  const head = [neck[0] + Math.sin(lean + nod) * 6 + 0.6, neck[1] - Math.cos(lean + nod) * 6]
  const leg = ([a, b]) => {
    const knee = reach(hx, hy, a, THIGH)
    return { knee, foot: reach(...knee, b, SHIN) }
  }
  const arm = ([a, b]) => {
    const elbow = reach(...shoulder, a, UPPER)
    return { elbow, hand: reach(...elbow, b, FORE) }
  }
  return { hip, neck, shoulder, head, legs: legs.map(leg), arms: arms.map(arm) }
}

const limb = (p, points, w, c, lit = 0.12) => {
  p.line(points, w, shade(c, -0.34))
  if (w * p.s > 2.4) p.line(points.map((v, i) => v + (i % 2 ? -0.24 : 0.42)), w * 0.62, shade(c, lit))
}

const shoe = (p, [x, y], c, angle = 0) => {
  p.at(x, y, () => {
    p.oval(1.3, -0.5, 3, 1.5, c)
    p.box(-1.6, -0.2, 5.8, 1, shade(c, -0.4))
  }, { turn: angle })
}

const LONG = new Set(['dress', 'robe', 'gown', 'coat'])

/** Draws everything but what is in the hands. `between` runs before the near arm, for props held close. */
export const figure = (p, look, pose, t, between) => {
  const j = joints(pose)
  const { wear = 'shirt', top = '#8a3a30', bottom = '#2a2430', shoes = '#1a1216', skin = '#e2a276', trim = '#fff0d0' } = look
  const isLong = LONG.has(wear)
  const legColor = isLong ? shade(top, -0.12) : bottom
  const angles = { ...POSE, ...pose }
  const sleeve = wear === 'vest' ? trim : top
  const drawArm = ({ elbow, hand }, tone) => {
    limb(p, [...j.shoulder, ...elbow, ...hand], wear === 'robe' || wear === 'coat' ? 4.7 : 3.7, tone)
    if (wear === 'tank') limb(p, [...j.shoulder, ...elbow, ...hand], 3.2, skin)
    const paw = look.paw ?? skin
    p.oval(...hand, 1.9, 1.9, shade(paw, tone === sleeve ? 0 : -0.25))
  }
  const drawLeg = ({ knee, foot }, tone, bend) => {
    if (!(look.isBarefoot ?? false)) shoe(p, foot, shoes, bend)
    else p.oval(foot[0] + 1.4, foot[1] - 0.7, 2.7, 1.2, skin)
    const w = wear === 'shorts' ? 4 : 5
    if (wear === 'shorts') {
      limb(p, [...knee, ...foot], 3.4, skin)
      limb(p, [...j.hip, ...knee], 5.4, tone)
    } else if (wear === 'gown' || wear === 'dress') {
      if (wear === 'dress') limb(p, [...knee, ...foot], 2.8, skin)
      const end = wear === 'gown' ? foot : [knee[0] * 0.55 + foot[0] * 0.45, knee[1] * 0.55 + foot[1] * 0.45]
      limb(p, [...j.hip, ...knee, ...end], 8.4, tone, 0.06)
    } else if (isLong) {
      limb(p, [...knee, ...foot], 4, bottom)
      limb(p, [...j.hip, ...knee, knee[0] * 0.6 + foot[0] * 0.4, knee[1] * 0.6 + foot[1] * 0.4], 7.8, tone, 0.06)
    } else {
      limb(p, [...j.hip, ...knee, ...foot], w, tone)
    }
  }
  const shin = i => Math.min(0, -angles.legs[i][1]) * 0.6

  if (look.tail !== undefined) {
    const [hx, hy] = j.hip
    const s = Math.sin(t * 1.6) * 2
    p.curve([hx - 2, hy + 2, hx - 12, hy + 6 + s, hx - 13, hy - 8 + s], 2.6, look.tail)
  }
  if (look.wings !== undefined) {
    const [sx, sy] = j.shoulder
    const f = 0.86 + Math.sin(t * 2.2) * 0.14
    for (const [ex, ey, r] of [[-17, -13, 1], [-15, 7, 0.75]]) {
      const c = look.wings
      p.blob([sx, sy, sx + ex * f * 0.4, sy + ey * 1.3, sx + ex * f * 1.1, sy + ey * 1.1, sx + ex * f * 1.2, sy + ey * 0.3, sx + ex * f * 0.6, sy + ey * 0.1], c)
      p.oval(sx + ex * f * 0.86, sy + ey * 0.8, 2.6 * r, 2.6 * r, shade(c, -0.5))
      p.oval(sx + ex * f * 0.86, sy + ey * 0.8, 1.2 * r, 1.2 * r, trim)
    }
  }
  drawArm(j.arms[1], shade(sleeve, -0.3))
  drawLeg(j.legs[1], shade(legColor, -0.28), shin(1))
  drawLeg(j.legs[0], legColor, shin(0))

  // The trunk, wider at the shoulders.
  p.at(...j.hip, () => {
    const body = [-4.6, 1.6, -5.2, -8, -5, -14.6, -2.2, -17.4, 2.2, -17.4, 5, -14.6, 5.2, -8, 4.6, 1.6]
    p.blob(body, shade(top, -0.3))
    p.blob(body.map((v, i) => (i % 2 ? v : v * 0.78 + 1)), top)
    if (p.s < 0.9) return
    if (wear === 'suit' || wear === 'coat' || wear === 'uniform') {
      if (wear !== 'uniform') {
        p.poly([-0.4, -17.2, 4, -17, 2.6, -9.4], trim)
        p.poly([1.6, -16.6, 2.9, -16.4, 3, -10.6, 2, -11.4], look.tie ?? '#7a1f2a')
        p.line([-0.6, -17, 2.4, -9, 2.4, 1], 0.5, shade(top, -0.5))
      }
      for (const y of [-7, -3.4, 0]) p.oval(3.2, y, 0.55, 0.55, wear === 'uniform' ? trim : shade(top, 0.4))
      if (wear === 'uniform') {
        for (const y of [-14, -10.6]) p.oval(3.2, y, 0.6, 0.6, trim)
        p.line([-4.6, -16, -5.6, -15, -4.8, -13.6], 1.1, trim)
        p.box(-4.6, -1, 9.4, 1.2, trim)
      }
    } else if (wear === 'stripes') {
      for (let y = -15; y < 1.4; y += 2.6) p.line([-4.4, y, 4.8, y + 0.2], 1, trim)
    } else if (wear === 'overalls') {
      p.box(-3, -11.4, 7.2, 12.6, bottom)
      p.line([-2.4, -11, -2, -17], 1.1, bottom)
      p.line([3.4, -11, 2.6, -17], 1.1, bottom)
      p.oval(0.8, -7, 1.4, 1.2, shade(bottom, 0.2))
    } else if (wear === 'robe') {
      p.line([-1.4, -17, 3, -8, 2.6, 2], 1.3, trim)
      p.line([3.6, -17, 3, -8], 1.1, trim)
      p.box(-4.8, -3.4, 9.8, 1.7, trim)
    } else if (wear === 'dress' || wear === 'gown') {
      p.box(-4.5, -2.6, 9.4, 1.3, trim)
      for (let i = 0; i < 7; i++) p.oval(-3.4 + (hash(i, 5) % 80) / 10, -14 + (hash(i, 9) % 100) / 10, 0.5, 0.5, trim)
    } else if (wear === 'vest') {
      p.poly([-0.6, -17.2, 4.4, -17, 2.4, -10], trim)
      for (const y of [-7, -4, -1]) p.oval(2.6, y, 0.5, 0.5, trim)
    } else if (wear === 'sweater') {
      p.line([-2.4, -17, 2.6, -17], 2.2, shade(top, 0.25))
      for (let i = 0; i < 4; i++) p.poly([-3 + i * 2.4, -9, -2 + i * 2.4, -10.8, -1 + i * 2.4, -9, -2 + i * 2.4, -7.2], trim)
    } else if (wear === 'apron') {
      p.poly([-2.6, -13, 4, -13, 4.8, 1.6, -3.4, 1.6], trim)
      p.box(-4.8, -4, 9.8, 1, trim)
    } else if (wear === 'pajamas') {
      for (let x = -3.6; x < 5; x += 2.1) p.line([x, -15.6, x, 1.2], 0.55, trim)
    } else if (wear === 'suitless') {
      p.oval(0.6, -8, 3.6, 5, shade(top, 0.3))
    }
    if (look.scarf !== undefined) {
      p.line([-3, -16.6, 3.4, -16.4], 3, look.scarf)
      p.line([-2.6, -16, -5.6, -10, -5 + Math.sin(t) * 0.6, -4.6], 2.4, shade(look.scarf, -0.14))
    }
    if (look.beads !== undefined) for (let i = 0; i < 7; i++) p.oval(-2.6 + i, -15.4 + Math.sin(i / 6 * Math.PI) * 4, 0.7, 0.7, look.beads)
  }, { turn: angles.lean })

  between?.(j)

  const [hx, hy] = j.head
  if (!look.isHeadless) {
    p.line([...j.neck, hx - 0.4, hy + 2], 3.4, shade(look.neck ?? skin, -0.26))
  }
  p.at(hx, hy, () => head(p, look, t), { turn: angles.lean * 0.5 + angles.nod + angles.tilt })
  drawArm(j.arms[0], sleeve)
  return j
}

const blinks = (t, look) => Math.sin(t * 0.9 + (look.id ?? 0)) > 0.985 || look.isAsleep === true

const eye = (p, x, y, isShut, c = '#120c10') => {
  if (isShut) p.line([x - 0.6, y + 0.3, x + 0.7, y + 0.3], 0.45, c)
  else p.box(x - 0.42, y - 0.7, 0.95, 1.5, c)
}

const HAIR = {
  none() {},
  short(p, c) {
    p.blob([-5, 1.4, -5.8, -3, -3.6, -6.4, 1, -6.8, 4.4, -5, 4.6, -3, 1, -3.6, -1.4, -2.6, -2, 1], c)
  },
  side(p, c) {
    p.blob([-5, 2, -5.8, -3.4, -3, -6.8, 2, -7.2, 5.6, -4.6, 3, -3.4, -1, -4, -2.2, -1, -2.4, 2], c)
    p.line([-3.4, -5.6, 1.6, -6.4], 0.5, shade(c, 0.35))
  },
  bob(p, c) {
    p.blob([-5.6, 4.6, -6.4, -2, -3.8, -6.6, 1.4, -7, 5, -4.6, 4.4, -2.6, 0.4, -3.4, -1.6, 0, -1.4, 5], c)
    p.line([-4.4, -3, -2, -5.4, 1.4, -5.8], 0.5, shade(c, 0.35))
  },
  bun(p, c) {
    p.oval(-4.6, -6.4, 3, 3, c)
    p.blob([-5, 2, -5.8, -3, -3.6, -6.4, 1, -6.8, 4.8, -4.4, 3.4, -3.2, -0.6, -3.4, -2.2, 0], c)
    p.oval(-5, -7, 1.2, 1, shade(c, 0.35))
  },
  long(p, c) {
    p.blob([-4.6, 15, -7.4, 8, -6.6, -2, -3.8, -6.8, 1.4, -7, 5, -4.6, 3.6, -3, 0.2, -3.6, -1.8, 0, -1, 7, -1.6, 14], c)
    p.line([-5, -2, -5.4, 7, -3.6, 13], 0.6, shade(c, 0.3))
  },
  curls(p, c) {
    for (const [x, y, r] of [[-5.4, 1.4, 3], [-6.4, -2.6, 3.3], [-4.6, -6.6, 3.5], [-0.4, -8, 3.6], [3.6, -6.4, 3], [-3, -3.4, 3]]) p.oval(x, y, r, r, c)
    for (const [x, y] of [[-5.6, -5.6], [-1, -8.8], [3, -7]]) p.oval(x, y, 1, 0.8, shade(c, 0.35))
  },
  bald(p, c) {
    p.blob([-5, 3, -5.6, 0, -4.8, -2, -2.4, -0.6, -2.2, 2.6], c)
    p.oval(1, -4, 1.4, 0.7, '#fff4dc')
  },
  tail(p, c) {
    p.blob([-5, -2, -9.6, -1, -11, 6, -8.4, 11, -7.6, 5, -5, 1], c)
    HAIR.short(p, c)
  },
  braids(p, c) {
    HAIR.bun(p, c)
    for (let i = 0; i < 5; i++) p.oval(-4.6 - i * 0.2, 4 + i * 2.5, 1.5, 1.5, i % 2 ? shade(c, 0.2) : c)
  },
  quiff(p, c) {
    p.blob([-5, 1, -5.6, -3, -3, -6.4, 1, -9.6, 6.4, -9, 6, -5, 3, -3.6, -1, -3.2, -2.2, 0], c)
    p.line([-1, -7, 4, -8], 0.6, shade(c, 0.35))
  },
}

const HATS = {
  bowler(p, c) {
    p.oval(0, -5.6, 5, 4.4, c, 0, Math.PI, TAU)
    p.line([-7, -4.8, 7.2, -4.8], 1.4, c)
    p.box(-4.9, -6.6, 9.8, 1.2, shade(c, 0.3))
  },
  top(p, c) {
    p.box(-4.3, -15, 8.8, 10, c)
    p.line([-7, -4.8, 7.4, -4.8], 1.3, c)
    p.box(-4.3, -7.2, 8.8, 1.7, shade(c, 0.4))
    p.box(2.2, -14.6, 1, 7, shade(c, 0.2))
  },
  porter(p, c, trim) {
    p.box(-4.6, -9.6, 9.2, 5, c)
    p.box(-4.6, -5.6, 9.2, 1, trim)
    p.oval(0, -9.8, 1, 0.8, trim)
  },
  sailor(p, c, trim) {
    p.oval(0, -7, 5.8, 2.4, '#fff4dc')
    p.box(-4.6, -6.2, 9.4, 2, trim)
  },
  cap(p, c) {
    p.oval(-0.4, -5, 5.4, 3.4, c)
    p.line([2, -3.8, 8, -3.4], 1.3, shade(c, -0.3))
  },
  straw(p, c) {
    p.oval(0, -5, 10.4, 1.7, c)
    p.oval(0, -6, 4.8, 3.8, c, 0, Math.PI, TAU)
    p.box(-4.7, -6.8, 9.4, 1.3, '#8a3036')
  },
  beret(p, c) {
    p.oval(-1.4, -6, 6.2, 2.7, c, -0.16)
    p.line([-1.4, -8.4, -1.2, -9.8], 0.7, c)
  },
  night(p, c, trim, t) {
    p.poly([-5, -3.6, 5, -4.6, -2, -13], c)
    p.curve([-2, -12.6, -8, -12, -9.4 + Math.sin(t) * 0.5, -3], 3, c)
    p.oval(-9.4 + Math.sin(t) * 0.5, -2, 1.6, 1.6, trim)
    p.line([-5, -3.8, 5.2, -4.8], 1.7, trim)
  },
  crown(p, c) {
    p.poly([-4.6, -4.6, -5.4, -10, -2.6, -7, 0, -11, 2.6, -7, 5.4, -10, 4.6, -4.6], c)
    for (const x of [-5.2, 0, 5.2]) p.oval(x, x === 0 ? -11 : -10, 0.9, 0.9, '#c03a4a')
  },
  miner(p, c, trim) {
    p.oval(0, -4.6, 5.6, 5, c, 0, Math.PI, TAU)
    p.line([-6, -4.4, 7, -4.4], 1.2, c)
    p.oval(4.6, -6.6, 1.6, 1.6, trim)
    p.glow(6, -6.4, 14, trim, 0.7)
  },
  chef(p, c) {
    p.box(-4.4, -8.4, 8.8, 4.2, '#fff4dc')
    for (const x of [-3.6, 0, 3.6]) p.oval(x, -10, 3.2, 3, '#fff4dc')
    p.line([-4, -6, 4, -6], 0.4, shade(c, 0.2))
  },
  scarf(p, c, trim) {
    p.blob([-5.4, 4, -6.6, -2, -4, -6.8, 1.4, -7.2, 5, -5, 3.8, -3.4, -0.6, -3, -1.6, 2, 1.4, 6.6, -2, 6.6], c)
    for (const [x, y] of [[-4, -3], [-1, -5.6], [-4.4, 1], [2.4, -5.4]]) p.oval(x, y, 0.7, 0.7, trim)
  },
  flowers(p, c) {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.02 + i / 6 * 0.98)
      const f = ['#e85a5a', '#ffc861', '#f59ab0', '#fff4dc'][i % 4]
      const x = Math.cos(a) * 5.2 - 0.4
      const y = Math.sin(a) * 5 - 1.6
      p.oval(x, y, 2, 2, f)
      p.oval(x, y, 0.8, 0.8, i % 2 ? c : '#8a3036')
    }
  },
  laurel(p, c) {
    for (let i = 0; i < 8; i++) p.oval(-5 + i * 1.3, -3 - Math.sin(i / 7 * Math.PI) * 3, 1.5, 0.7, c, i % 2 ? 0.7 : -0.7)
  },
}

const HEADS = {
  human(p, look, t) {
    const skin = look.skin ?? '#e2a276'
    const hair = look.hairColor ?? '#2a1a18'
    const isShut = blinks(t, look)
    if (look.beard !== undefined && look.beard !== 'moustache') {
      p.blob(look.beard === 'long' ? [-3.4, 1, -2.6, 7, 0.6, 14, 3.4, 8, 4.8, 1.6] : [-3.6, 0.6, -2.6, 6, 1.4, 7.6, 4.6, 5.4, 4.8, 1], hair)
    }
    p.oval(0, 0, 4.7, 5.5, shade(skin, -0.26))
    p.oval(0.7, -0.2, 4, 5, skin)
    p.poly([4, -0.8, 6, 1.5, 4, 1.9], skin)
    p.oval(-1.4, 0.6, 1, 1.4, shade(skin, -0.32))
    eye(p, 2, -0.5, isShut)
    eye(p, 4.1, -0.5, isShut)
    if (p.s > 1.6) {
      p.line([1.2, -2.4 + (look.isSad ? 0 : 0.2), 2.9, look.isSad ? -2.9 : -2.5], 0.5, hair)
      p.line([2.2, 3, 4, look.isSad ? 3.3 : 2.7], 0.5, shade(skin, -0.6))
      p.oval(1.8, 1.7, 1, 0.6, mix(skin, '#e05a4a', 0.4))
    }
    if (look.beard !== undefined) {
      if (look.beard !== 'moustache') p.blob([-3.4, 0.8, -1.8, 2.4, 2, 2.4, 4.8, 1.8, 4.6, 5, 1.4, 7, -2.4, 5.6], hair)
      p.line([1.4, 2.6, 3.6, 2, 5.4, 2.8], 1.2, hair)
    }
    const hat = look.hat
    if (hat === 'scarf') {
      HATS.scarf(p, look.hatColor ?? '#8a3036', look.trim ?? '#fff0d0')
    } else {
      HAIR[look.hair ?? 'short'](p, hair)
      if (hat !== undefined) HATS[hat](p, look.hatColor ?? '#2a2030', look.trim ?? '#ffd27a', t)
    }
    if (look.glasses !== undefined) {
      const c = look.glasses
      if (c === 'dark') {
        p.box(0.8, -1.6, 2.4, 1.9, '#120c10')
        p.box(3.6, -1.6, 1.8, 1.9, '#120c10')
      } else {
        p.ring(2, -0.4, 1.5, 1.5, 0.4, c)
        p.ring(4.7, -0.4, 1.1, 1.5, 0.4, c)
      }
      p.line([0.6, -0.8, -1.6, -0.8], 0.4, c === 'dark' ? '#120c10' : c)
    }
    if (look.patch) {
      p.line([-4.6, -4, 4.6, 0.6], 0.5, '#120c10')
      p.oval(3.4, -0.4, 1.5, 1.4, '#120c10')
    }
    if (look.earring !== undefined) p.oval(-1.4, 2.8, 0.7, 0.9, look.earring)
  },

  heron(p, look, t) {
    const c = look.skin ?? '#9db4c0'
    p.curve([-1, 8, -5.4, 2, -1.6, -5, 1, -9], 3.2, c)
    p.oval(1.6, -10, 3.4, 2.7, c)
    p.poly([4, -11, 15, -8.4, 4, -8.6], '#f0a24a')
    p.line([4.4, -9.6, 14, -8.6], 0.3, '#7a4a20')
    p.line([1, -11.6, -4.6, -13, -8, -11.4], 1.1, '#1c2436')
    eye(p, 3, -10.4, blinks(t, look))
  },
  fox(p, look, t) {
    const c = look.skin ?? '#d9682e'
    p.poly([-4.6, -3, -4.4, -11, -0.4, -5.4], c)
    p.poly([0.4, -5, 3, -10.6, 4.2, -3.6], c)
    p.poly([-3.8, -5, -3.7, -8.8, -1.8, -5.6], '#2a1416')
    p.blob([-5.4, -2, -4, -6, 1, -6.4, 5, -3, 10.6, 2.2, 5, 4.4, 0, 5.6, -4.6, 3], c)
    p.blob([0, 5.4, 3, 1.6, 10, 2, 5.6, 4.6], '#fff0dc')
    p.oval(10.4, 2, 1.1, 0.9, '#120c10')
    eye(p, 3, -1.4, blinks(t, look))
  },
  jaguar(p, look, t) {
    const c = look.skin ?? '#e0a040'
    p.oval(-3.6, -5.4, 2.2, 2.2, c)
    p.oval(2.6, -6, 2.2, 2.2, c)
    p.oval(-3.6, -5.2, 1, 1, '#4a2418')
    p.blob([-5.6, -1, -4.4, -5.6, 1.6, -6.4, 6, -3, 6.6, 2, 3.4, 5.6, -2.6, 5.4, -5.6, 3], c)
    p.oval(5, 2.6, 2.8, 2.2, '#fff0dc')
    p.oval(6.6, 1, 1.2, 0.8, '#3a1a18')
    for (const [x, y] of [[-3.4, -1.4], [-1, -4.4], [-3.4, 2], [-0.4, 0.8], [1, 4], [2.6, -4.6]]) p.ring(x, y, 0.8, 0.7, 0.5, '#4a2418')
    eye(p, 3.4, -1.6, blinks(t, look))
    p.line([5.4, 3.6, 9, 4], 0.25, '#fff0dc')
    p.line([5.4, 3, 9, 2.6], 0.25, '#fff0dc')
  },
  moth(p, look, t) {
    const c = look.skin ?? '#cbb08a'
    for (const [x, k] of [[-1, -0.4], [2, 0.5]]) {
      const s = Math.sin(t * 2 + x) * 0.6
      p.curve([x, -4, x + k * 4, -10, x + k * 9 + s, -13], 0.6, shade(c, -0.4))
      for (let i = 1; i < 6; i++) p.line([x + k * i * 1.6, -5 - i * 1.6, x + k * i * 1.6 - 2, -6.4 - i * 1.6], 0.4, shade(c, -0.4))
    }
    for (let i = 0; i < 9; i++) p.oval(Math.cos(i * 0.7) * 3.8, 4 + Math.sin(i * 0.7) * 2, 2, 1.8, i % 2 ? c : shade(c, 0.25))
    p.oval(0, 0, 5, 5, c)
    p.oval(3.6, -0.8, 2.5, 3, '#1a1018')
    p.oval(-1.4, -0.8, 1.9, 2.7, '#1a1018')
    p.oval(4.2, -2, 0.8, 0.8, '#fff4dc')
    p.oval(-1, -2, 0.6, 0.7, '#fff4dc')
  },
  octopus(p, look, t) {
    const c = look.skin ?? '#d25a6a'
    for (let i = 0; i < 5; i++) {
      const s = Math.sin(t * 1.4 + i) * 1.6
      p.curve([-3 + i * 1.8, 3, -4 + i * 2.4 + s, 8, -4 + i * 2.4 - s, 13], 1.9, i % 2 ? shade(c, -0.2) : c)
    }
    p.blob([-5.6, 2, -8.6, -5, -5, -12, 1.4, -12.6, 5.6, -7, 5.4, 1, 0, 4], c)
    p.blob([-3, -4, -5, -9, -1, -11, 1, -7], shade(c, 0.3))
    for (const [x, y] of [[-5, 0], [-6, -3], [2, -10]]) p.oval(x, y, 0.9, 0.9, shade(c, -0.3))
    p.oval(3.2, -0.8, 1.9, 1.7, '#fff4dc')
    p.box(2, -1.3, 2.6, 0.9, '#1a1018')
    p.oval(-1.4, -0.6, 1.5, 1.4, '#fff4dc')
    p.box(-2.4, -1, 2, 0.8, '#1a1018')
  },
  diver(p, look, t) {
    const c = look.skin ?? '#d08a3a'
    p.box(-5.6, 5, 11.4, 3, shade(c, -0.3))
    p.oval(0, 0, 7, 7.2, shade(c, -0.3))
    p.oval(0.6, -0.6, 6, 6.2, c)
    p.oval(3, 0, 3.6, 3.8, shade(c, -0.45))
    p.oval(3.2, 0, 2.9, 3.1, '#12303c')
    p.oval(2.6, -1, 1, 1.1, '#8fd4d4')
    p.oval(-3.8, -0.4, 1.7, 2.2, '#12303c')
    p.oval(0, -6.8, 1.7, 1.2, shade(c, 0.3))
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.4 + i / 3) % 1
      p.ring(-3 + Math.sin(k * 9) * 1.2, -8 - k * 22, 0.7 + k, 0.7 + k, 0.4, '#8fd4d4')
    }
  },
  astronaut(p) {
    p.oval(0, 0, 7, 7.2, '#cfd3d8')
    p.oval(0.6, -0.4, 6.2, 6.4, '#fff7ea')
    p.oval(2, 0.2, 4.6, 4.6, '#c98a2c')
    p.oval(2.2, 0.4, 3.8, 3.8, '#2a2030')
    p.blob([0, -2, 3, -3.4, 4.6, -1.4, 1.4, -0.6], '#ffd98a')
    p.box(-5, 5.4, 10.4, 2, '#9aa2ac')
  },
  moon(p, look) {
    const c = look.skin ?? '#ffe9b0'
    p.oval(-1, -1, 8, 8, c)
    p.oval(3.4, -2.6, 6.6, 6.4, shade(c, -0.52))
    p.oval(-5.4, 1, 1.1, 1.1, shade(c, -0.2))
    p.oval(-3.6, 4.2, 0.8, 0.8, shade(c, -0.2))
    p.line([-3.4, -1, -1.8, -0.8], 0.6, '#3a2a30')
    p.line([-2, 3.4, 0, 3.6], 0.5, '#3a2a30')
    p.glow(-1, -1, 20, c, 0.5)
  },
  lamp(p, look) {
    const c = look.skin ?? '#ffcf7a'
    p.line([0, 5, 0, -3], 1, '#8a6a3a')
    p.poly([-4, -9, 4.4, -9, 8.4, 1.6, -7.6, 1.6], c)
    p.poly([-1, -9, 3, -9, 5, 1.6, -1, 1.6], shade(c, 0.45))
    p.line([-7.4, 1.6, 8.2, 1.6], 0.7, '#8a3036')
    p.glow(0, -2, 34, '#ffd98a', 0.62)
  },
  cactus(p, look) {
    const c = look.skin ?? '#4f8a52'
    p.oval(0, -3, 5, 8, shade(c, -0.24))
    p.oval(0.6, -3, 4, 7.6, c)
    p.line([-4, -2, -8, -2.6, -8, -6.6], 2.4, c)
    for (const x of [-2, 0.6, 3]) p.line([x, -9, x, 3], 0.4, shade(c, -0.4))
    for (let i = 0; i < 9; i++) p.box(-3 + (hash(i, 1) % 70) / 10, -9 + (hash(i, 4) % 110) / 10, 0.6, 0.6, '#fff4dc')
    p.oval(0.6, -11.4, 2.4, 1.6, '#f07a8a')
    eye(p, 2, -1.8, false)
    eye(p, 4, -1.8, false)
  },
  owl(p, look, t) {
    const c = look.skin ?? '#8a6248'
    p.poly([-5, -4, -5.4, -10, -1, -6.4], c)
    p.poly([1.6, -6.4, 5.4, -10, 5.4, -4], c)
    p.oval(0, 0, 6.2, 6.6, c)
    p.oval(3, -0.8, 3, 3, '#fff0dc')
    p.oval(-2.2, -0.8, 2.7, 3, '#fff0dc')
    const isShut = blinks(t, look)
    for (const x of [3.2, -1.8]) {
      if (isShut) p.line([x - 1.4, -0.6, x + 1.4, -0.6], 0.6, '#1a1018')
      else p.oval(x, -0.8, 1.5, 1.7, '#1a1018')
    }
    p.poly([-0.4, 0.6, 1.8, 0.6, 0.8, 3.4], '#f0a24a')
  },
  deer(p, look, t) {
    const c = look.skin ?? '#a86a42'
    for (const k of [-1, 1]) {
      const x = k * 2
      p.line([x, -5, x + k * 3.4, -11, x + k * 2.6, -17], 0.9, '#e8d2a8')
      p.line([x + k * 3.2, -10.6, x + k * 7, -13.4], 0.8, '#e8d2a8')
      p.line([x + k * 3, -13.4, x + k * 5.4, -17], 0.7, '#e8d2a8')
    }
    p.oval(-6, -3.4, 3.2, 1.4, c, 0.4)
    p.blob([-4.8, -1, -3, -6, 2, -6, 4.6, -2, 8.4, 3, 6, 5.4, 1, 4.6, -3.6, 4], c)
    p.oval(7.4, 3.4, 1.3, 1.1, '#1a1018')
    eye(p, 2.6, -1.8, blinks(t, look))
  },
  skull(p, look) {
    p.oval(0, -1, 5.2, 5.4, '#fff4dc')
    p.box(-1.6, 2.6, 5.4, 3.4, '#fff4dc')
    p.oval(3.4, -1, 1.5, 1.7, '#1a1018')
    p.oval(-0.4, -1, 1.6, 1.7, '#1a1018')
    p.poly([1.6, 1, 2.6, 1, 2.1, 2.4], '#1a1018')
    for (let i = 0; i < 4; i++) p.box(-1 + i * 1.2, 3.4, 0.4, 2, '#1a1018')
    p.oval(3.4, -1, 0.5, 0.5, '#e8583a')
    p.oval(-0.4, -1, 0.5, 0.5, '#e8583a')
    HATS.flowers(p, look.hatColor ?? '#5a7d46')
  },
  bowl(p, look, t) {
    p.oval(0, -1, 7.6, 7.2, '#8fd0d6')
    p.oval(0, 0.6, 7, 5.6, '#2f7f98')
    const a = t * 0.9
    const x = Math.sin(a) * 3.4
    const d = Math.cos(a) > 0 ? 1 : -1
    p.oval(x, 1, 2.3, 1.4, '#ff8a4a')
    p.poly([x - d * 2, 1, x - d * 4, -0.6, x - d * 4, 2.6], '#ff8a4a')
    p.box(x + d * 1, 0.4, 0.7, 0.7, '#120c10')
    p.line([-5, -7.4, 5, -7.4], 1, '#dff2ee')
    p.line([-4.6, -4, -5.6, -0.4], 0.9, '#fffaf0')
  },
  cage(p, look, t) {
    p.box(-5.6, 4, 11.2, 1.4, '#d0a24a')
    const hop = Math.abs(Math.sin(t * 3)) * (Math.sin(t * 0.6) > 0.3 ? 1.6 : 0)
    p.oval(0.6, 1.4 - hop, 2.4, 1.9, '#ffd24a')
    p.oval(2.4, -0.4 - hop, 1.4, 1.3, '#ffd24a')
    p.poly([3.6, -0.6 - hop, 5, -0.1 - hop, 3.6, 0.3 - hop], '#e8583a')
    p.box(2.6, -0.9 - hop, 0.5, 0.5, '#120c10')
    for (const x of [-5, -2.6, 0, 2.6, 5]) p.curve([x, 4, x, -6, 0, -10], 0.45, '#e8c272')
    p.ring(0, -11.2, 1.2, 1.2, 0.5, '#e8c272')
  },
  clock(p, look, t) {
    p.oval(0, -1, 7.2, 7.2, '#8a3036')
    p.oval(0, -1, 6, 6, '#fff4dc')
    for (let i = 0; i < 12; i++) p.oval(Math.sin(i / 12 * TAU) * 4.8, -1 - Math.cos(i / 12 * TAU) * 4.8, 0.4, 0.4, '#2a1a18')
    const h = t * 0.1
    p.line([0, -1, Math.sin(h) * 2.8, -1 - Math.cos(h) * 2.8], 0.8, '#2a1a18')
    p.line([0, -1, Math.sin(-h * 5) * 4.4, -1 - Math.cos(-h * 5) * 4.4], 0.5, '#2a1a18')
    p.oval(-4, -8.4, 1.8, 1.5, '#d0a24a')
    p.oval(4, -8.4, 1.8, 1.5, '#d0a24a')
  },
  cloud(p, look, t) {
    const c = look.skin ?? '#dbe4ea'
    for (let i = 0; i < 9; i++) {
      const k = (t * 1.1 + i * 0.37) % 1
      p.line([-7 + i * 1.8, 3 + k * 13, -7.3 + i * 1.8, 5 + k * 13], 0.4, '#7fb0d0')
    }
    for (const [x, y, r] of [[-6, 0, 4], [-2, -4, 5], [3.4, -3.4, 4.6], [7, 0.4, 3.6], [0, 1, 4.6]]) p.oval(x, y, r, r * 0.86, c)
    for (const [x, y, r] of [[-2.4, -5.4, 3], [3.2, -4.8, 2.6]]) p.oval(x, y, r, r * 0.8, '#fffaf0')
    p.line([0, 0, 1.6, 0.4], 0.5, '#4a5a70')
    p.line([3.6, 0.4, 5.2, 0], 0.5, '#4a5a70')
  },
  screen(p, look, t) {
    p.line([-1, -7, -5, -13], 0.4, '#c0b8a8')
    p.line([1, -7, 5, -13], 0.4, '#c0b8a8')
    p.round(-7.4, -7.4, 15, 13, 1.6, '#7a4a30')
    p.round(-6, -6, 10, 10.2, 2, '#1a2a30')
    for (let i = 0; i < 26; i++) {
      const k = hash(i + Math.floor(t * 11) * 31, 3)
      p.box(-5.6 + (k % 90) / 10, -5.6 + ((k >> 8) % 94) / 10, 0.9, 0.6, k & 1 ? '#bfe0dc' : '#5a8a90')
    }
    p.oval(5.8, -3, 0.9, 0.9, '#ffd27a')
    p.oval(5.8, 0, 0.9, 0.9, '#ffd27a')
    p.glow(0, -1, 18, '#8fd0d6', 0.3)
  },
  pot(p, look, t) {
    p.poly([-4.6, -3, 5, -3, 3.8, 5, -3.4, 5], '#b8603a')
    p.box(-5.4, -4.6, 11.2, 2.2, '#d07a4a')
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * (0.08 + i / 8 * 0.84)
      const r = 11 + (i % 3) * 3
      const s = Math.sin(t * 0.8 + i) * 0.6
      p.curve([0, -4.4, Math.cos(a) * r * 0.6, -4 + Math.sin(a) * r, Math.cos(a) * r + s, -3 + Math.sin(a) * r * 0.66], 1.7, i % 2 ? '#4f8a52' : '#2f5f44')
    }
  },
  none() {},
}

export const headNames = Object.keys(HEADS)
export const hairNames = Object.keys(HAIR)
export const hatNames = Object.keys(HATS)

export const head = (p, look, t) => {
  if (look.isHeadless) return
  HEADS[look.head ?? 'human'](p, look, t)
  if (look.head !== undefined && look.head !== 'human' && look.head !== 'skull' && look.hat !== undefined) {
    const up = { heron: [1.6, -8], fox: [-0.4, -1], jaguar: [-0.6, -0.8], octopus: [-1, -6.6], owl: [0, -1.6], cactus: [0.6, -5.6], moth: [0, -0.4] }[look.head]
    if (up !== undefined) p.at(...up, () => HATS[look.hat](p, look.hatColor ?? '#2a2030', look.trim ?? '#ffd27a', t))
  }
}
