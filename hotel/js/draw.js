// A pen over the canvas. Lengths are in the units of the box being drawn, and nothing gets thinner than a dot.

import { alpha } from './palette.js'
import { TAU } from './rand.js'

export class Pen {
  constructor(ctx) {
    this.ctx = ctx
    this.s = 1
    this.view = { x0: 0, y0: 0, x1: 0, y1: 0 }
  }

  /** Points the pen at a box whose corner is at tx, ty on the canvas. The view is what shows, in its units. */
  aim(tx, ty, s, clip) {
    this.s = s
    this.ctx.setTransform(s, 0, 0, s, tx, ty)
    this.view = { x0: (clip[0] - tx) / s, y0: (clip[1] - ty) / s, x1: (clip[2] - tx) / s, y1: (clip[3] - ty) / s }
  }

  /** True where a box could show at all. */
  sees(x, y, w, h) {
    const v = this.view
    return x < v.x1 && x + w > v.x0 && y < v.y1 && y + h > v.y0
  }

  /** Runs `draw` with the origin moved, and the axes turned and scaled. */
  at(x, y, draw, { turn = 0, sx = 1, sy = sx } = {}) {
    const { ctx, s, view } = this
    ctx.save()
    ctx.translate(x, y)
    if (turn !== 0) ctx.rotate(turn)
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy)
    const k = Math.abs(sx)
    this.s = s * k
    const xs = [(view.x0 - x) / sx, (view.x1 - x) / sx]
    const ys = [(view.y0 - y) / sy, (view.y1 - y) / sy]
    this.view = turn !== 0
      ? { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9 }
      : { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
    draw(this)
    this.s = s
    this.view = view
    ctx.restore()
  }

  faint(a, draw) {
    const was = this.ctx.globalAlpha
    this.ctx.globalAlpha = was * a
    draw(this)
    this.ctx.globalAlpha = was
  }

  box(x, y, w, h, c) {
    this.ctx.fillStyle = c
    const m = 1 / this.s
    this.ctx.fillRect(x, y, Math.max(w, m), Math.max(h, m))
  }

  path(points, isClosed = true) {
    const { ctx } = this
    ctx.beginPath()
    ctx.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
    if (isClosed) ctx.closePath()
  }

  poly(points, c) {
    this.path(points)
    this.ctx.fillStyle = c
    this.ctx.fill()
  }

  /** A closed shape with soft corners through the points. */
  blob(points, c) {
    const { ctx } = this
    const n = points.length / 2
    const px = i => points[((i + n) % n) * 2]
    const py = i => points[((i + n) % n) * 2 + 1]
    ctx.beginPath()
    ctx.moveTo((px(0) + px(1)) / 2, (py(0) + py(1)) / 2)
    for (let i = 1; i <= n; i++) ctx.quadraticCurveTo(px(i), py(i), (px(i) + px(i + 1)) / 2, (py(i) + py(i + 1)) / 2)
    ctx.fillStyle = c
    ctx.fill()
  }

  line(points, w, c, cap = 'round') {
    const { ctx } = this
    this.path(points, false)
    ctx.lineWidth = Math.max(w, 1 / this.s)
    ctx.lineCap = cap
    ctx.lineJoin = cap === 'butt' ? 'miter' : 'round'
    ctx.strokeStyle = c
    ctx.stroke()
  }

  /** A curve through three points or a run of control points. */
  curve(points, w, c, cap = 'round') {
    const { ctx } = this
    ctx.beginPath()
    ctx.moveTo(points[0], points[1])
    if (points.length === 6) ctx.quadraticCurveTo(points[2], points[3], points[4], points[5])
    else {
      for (let i = 2; i < points.length - 2; i += 2) {
        const isLast = i === points.length - 4
        const ex = isLast ? points[i + 2] : (points[i] + points[i + 2]) / 2
        const ey = isLast ? points[i + 3] : (points[i + 1] + points[i + 3]) / 2
        ctx.quadraticCurveTo(points[i], points[i + 1], ex, ey)
      }
    }
    ctx.lineWidth = Math.max(w, 1 / this.s)
    ctx.lineCap = cap
    ctx.strokeStyle = c
    ctx.stroke()
  }

  oval(x, y, rx, ry, c, turn = 0, from = 0, to = TAU) {
    const { ctx } = this
    const m = 0.5 / this.s
    ctx.beginPath()
    ctx.ellipse(x, y, Math.max(rx, m), Math.max(ry, m), turn, from, to)
    ctx.fillStyle = c
    ctx.fill()
  }

  ring(x, y, rx, ry, w, c, turn = 0, from = 0, to = TAU) {
    const { ctx } = this
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, turn, from, to)
    ctx.lineWidth = Math.max(w, 1 / this.s)
    ctx.lineCap = 'butt'
    ctx.strokeStyle = c
    ctx.stroke()
  }

  round(x, y, w, h, r, c) {
    const { ctx } = this
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fillStyle = c
    ctx.fill()
  }

  /** A fill that runs between colors, along a line. */
  fade(x, y, w, h, from, to, isAcross = false) {
    const { ctx } = this
    const g = isAcross ? ctx.createLinearGradient(x, 0, x + w, 0) : ctx.createLinearGradient(0, y, 0, y + h)
    g.addColorStop(0, from)
    g.addColorStop(1, to)
    ctx.fillStyle = g
    ctx.fillRect(x, y, w, h)
  }

  /** Light, added to what is there. */
  glow(x, y, r, c, a = 0.5, squash = 1) {
    const { ctx } = this
    if (r * this.s < 1.2) return
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
    g.addColorStop(0, alpha(c, a))
    g.addColorStop(0.35, alpha(c, a * 0.42))
    g.addColorStop(1, alpha(c, 0))
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1, squash)
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = g
    ctx.fillRect(-r, -r, r * 2, r * 2)
    ctx.restore()
  }

  clip(points, draw) {
    this.ctx.save()
    this.path(points)
    this.ctx.clip()
    draw(this)
    this.ctx.restore()
  }

  clipOval(x, y, rx, ry, draw) {
    const { ctx } = this
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
    ctx.clip()
    draw(this)
    ctx.restore()
  }
}

const STROKES = {
  H: [[0, 0, 0, 1], [0.6, 0, 0.6, 1], [0, 0.5, 0.6, 0.5]],
  O: [[0.3, 0, 0.6, 0.25, 0.6, 0.75, 0.3, 1, 0, 0.75, 0, 0.25, 0.3, 0]],
  T: [[0, 0, 0.6, 0], [0.3, 0, 0.3, 1]],
  E: [[0.6, 0, 0, 0, 0, 1, 0.6, 1], [0, 0.5, 0.45, 0.5]],
  L: [[0, 0, 0, 1, 0.6, 1]],
}

/** The word HOTEL in glass tubes, across or down. One letter is always about to go. */
export const neon = (p, x, y, size, c, t, { isDown = false, bad = 3 } = {}) => {
  ;[...'HOTEL'].forEach((letter, i) => {
    const flicker = i === bad && (Math.sin(t * 1.7) > 0.86 || Math.sin(t * 23) * Math.sin(t * 3.1) > 0.72)
    const lx = isDown ? x : x + i * size * 0.95
    const ly = isDown ? y + i * size * 1.35 : y
    const color = flicker ? '#4a2a26' : c
    if (size * p.s < 5) {
      p.box(lx, ly, size * 0.6, size, color)
    } else {
      for (const stroke of STROKES[letter]) {
        p.line(stroke.map((v, k) => (k % 2 === 0 ? lx + v * size : ly + v * size)), size * 0.13, color)
      }
    }
    if (!flicker) p.glow(lx + size * 0.3, ly + size * 0.5, size * 1.5, c, 0.3)
  })
}
