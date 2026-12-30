// Moving through the building. The camera is a point in a node and a scale; everything else is arithmetic.

import { clamp } from './rand.js'
import { restate, settle } from './tree.js'
import { fitWorld } from './render.js'

/** The view that frames a node. */
export const frameOf = (node, vw, vh, inset = 0) => {
  if (node.kind === 'world') return fitWorld(node, vw, vh)
  const isTall = vh > vw * 1.05
  if (!isTall) return { node, x: 120, y: 95, s: Math.min(vh / 166, vw / 236) }
  // On a tall screen the caption takes the bottom, so the room hangs from the top.
  const s = Math.min(vw / 212, vh / 300)
  const lean = ['bed', 'bath', 'piano'].includes(node.guest?.act) && !node.isUp ? -10 : 6
  return { node, x: 120 + node.side * lean, y: (vh / 2 - inset) / s, s }
}

const ease = u => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2)

export class Camera {
  constructor(tree, vw, vh) {
    this.tree = tree
    this.vw = vw
    this.vh = vh
    /** How much of the top of the view the buttons cover, in pixels. */
    this.inset = 0
    this.view = frameOf(tree.root, vw, vh)
    this.flight = undefined
    this.push = { zoom: 0, x: 0, y: 0, atX: vw / 2, atY: vh / 2 }
  }

  resize(vw, vh) {
    const k = Math.min(vw / this.vw, vh / this.vh)
    this.vw = vw
    this.vh = vh
    this.view = { ...this.view, s: this.view.s * k }
    if (this.flight !== undefined) {
      this.flight.from.s *= k
      this.flight.to.s *= k
    }
    this.keep()
  }

  get isMoving() {
    return this.flight !== undefined || Math.abs(this.push.zoom) > 0.002 || Math.abs(this.push.x) + Math.abs(this.push.y) > 0.4
  }

  /** Keeps the edge of the first landscape out of sight, until there is something past it. */
  keep() {
    this.view = settle(this.tree, this.view, this.vw, this.vh)
    const { node } = this.view
    if (this.tree.parent(node) !== undefined) return
    const { vw, vh } = this
    const s = Math.max(this.view.s, vw / node.W, vh / node.H)
    const hw = vw / 2 / s
    const hh = vh / 2 / s
    this.view = { node, s, x: clamp(this.view.x, hw, node.W - hw), y: clamp(this.view.y, hh, node.H - hh) }
  }

  zoomBy(amount, atX, atY) {
    this.flight = undefined
    this.push.zoom += amount
    this.push.atX = atX
    this.push.atY = atY
  }

  /** Scales at once around a point on the screen, and slides by a distance on it. */
  move(factor, atX, atY, dx = 0, dy = 0) {
    const { view, vw, vh } = this
    const s = view.s * factor
    const px = view.x + (atX - vw / 2) / view.s
    const py = view.y + (atY - vh / 2) / view.s
    this.view = { node: view.node, s, x: px - (atX - vw / 2 + dx) / s, y: py - (atY - vh / 2 + dy) / s }
    this.keep()
  }

  drag(dx, dy) {
    this.flight = undefined
    this.push.x = dx
    this.push.y = dy
    this.move(1, 0, 0, dx, dy)
  }

  /** Flies to frame a node. Resolves false if there is no way there from here, or if it is interrupted. */
  flyTo(node, { seconds, isInstant = false } = {}) {
    this.push = { zoom: 0, x: 0, y: 0, atX: 0, atY: 0 }
    this.flight?.done(false)
    const to = frameOf(node, this.vw, this.vh, this.inset)
    if (isInstant) {
      this.flight = undefined
      this.view = to
      this.keep()
      return Promise.resolve(true)
    }
    const start = restate(this.tree, this.view, node)
    if (start === undefined) return Promise.resolve(false)
    const from = { ...start }
    const far = Math.abs(Math.log(to.s / from.s))
    return new Promise(done => {
      this.flight = { from, to, u: 0, seconds: seconds ?? clamp(0.9 + far * 0.46, 1, 9), done }
    })
  }

  step(dt) {
    const { flight, push } = this
    if (flight !== undefined) {
      flight.u = Math.min(1, flight.u + dt / flight.seconds)
      const { from, to } = flight
      const u = ease(flight.u)
      const s = from.s * Math.exp(Math.log(to.s / from.s) * u)
      if (to.s >= from.s) {
        const left = 1 - u
        this.view = { node: to.node, s, x: to.x - ((to.x - from.x) * from.s * left) / s, y: to.y - ((to.y - from.y) * from.s * left) / s }
      } else {
        this.view = { node: to.node, s, x: from.x - ((from.x - to.x) * to.s * u) / s, y: from.y - ((from.y - to.y) * to.s * u) / s }
      }
      if (flight.u >= 1) {
        this.flight = undefined
        this.view = { ...to }
        this.keep()
        flight.done(true)
        return
      }
      this.keep()
      return
    }
    if (Math.abs(push.zoom) > 0.0005) {
      const part = push.zoom * Math.min(1, dt * 9)
      push.zoom -= part
      this.move(Math.exp(part), push.atX, push.atY)
    }
    if (!this.isHeld && Math.abs(push.x) + Math.abs(push.y) > 0.05) {
      const fade = Math.exp(-dt * 6)
      push.x *= fade
      push.y *= fade
      this.move(1, 0, 0, push.x * dt * 60 * 0.6, push.y * dt * 60 * 0.6)
    }
  }

  stop() {
    this.flight?.done(false)
    this.flight = undefined
    this.push.zoom = 0
    this.push.x = 0
    this.push.y = 0
  }

  /** Which node you would say you are in: the smallest one that takes up most of the view. */
  place() {
    const { tree, vw, vh } = this
    let { node, x, y, s } = this.view
    for (let guard = 0; guard < 4; guard++) {
      const fills = box => {
        const l = Math.max(0, (box.x - x) * s + vw / 2)
        const r = Math.min(vw, (box.x + box.w - x) * s + vw / 2)
        const t = Math.max(0, (box.y - y) * s + vh / 2)
        const b = Math.min(vh, (box.y + box.h - y) * s + vh / 2)
        return r > l && b > t && (r - l) / vw > 0.62 && (r - l) * (b - t) > vw * vh * (vh > vw ? 0.2 : 0.42)
      }
      const down = (child, box) => {
        const k = box.w / child.W
        ;[node, x, y, s] = [child, (x - box.x) / k, (y - box.y) / k, s * k]
      }
      if (node.kind === 'world') {
        const win = node.windows.find(fills)
        if (win === undefined) return node
        down(tree.room(node, win.number), win)
      } else {
        if (node.painting.isHidden || !fills(node.painting)) return node
        down(tree.inside(node), node.painting)
      }
    }
    return node
  }

  /** What is under a point on the screen. `slack` is how far off a small window can be. */
  pick(px, py, slack = 6) {
    const { tree, vw, vh } = this
    let { node, x, y, s } = this.view
    for (let guard = 0; guard < 6; guard++) {
      const lx = x + (px - vw / 2) / s
      const ly = y + (py - vh / 2) / s
      if (node.kind === 'world') {
        let best
        let near = Infinity
        for (const win of node.windows) {
          const dx = Math.max(win.x - lx, 0, lx - win.x - win.w) * s
          const dy = Math.max(win.y - ly, 0, ly - win.y - win.h) * s
          const d = Math.hypot(dx, dy)
          if (d < near) [best, near] = [win, d]
        }
        if (best === undefined || near > slack) return { kind: 'world', node }
        const room = tree.room(node, best.number)
        if (best.w * s < vw * 0.5) return { kind: 'room', node: room }
        ;[node, x, y, s] = [room, (x - best.x) / (best.w / 240), (y - best.y) / (best.w / 240), s * (best.w / 240)]
        continue
      }
      if (Math.hypot(lx - node.phoneAt, ly - 93) < 13) return { kind: 'phone', node }
      const b = node.painting
      if (lx >= b.x - 5 && lx <= b.x + b.w + 5 && ly >= b.y - 5 && ly <= b.y + b.h + 5) {
        if (b.isHidden) return { kind: 'back', node }
        const child = tree.inside(node)
        if (b.w * s < vw * 0.6) return { kind: 'painting', node: child, room: node }
        const k = b.w / child.W
        ;[node, x, y, s] = [child, (x - b.x) / k, (y - b.y) / k, s * k]
        continue
      }
      return { kind: 'inside', node }
    }
    return { kind: 'inside', node }
  }
}
