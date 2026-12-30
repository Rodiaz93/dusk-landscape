// One frame: paint the ground, draw what stands on it, look in at the windows, and turn it all to dots.

import { Pen } from './draw.js'
import { Painter } from './terrain.js'
import { clamp } from './rand.js'

/** Rooms narrower than this many pixels are drawn from a kept picture. */
const THUMB = 96

export class Renderer {
  constructor({ tree, drawRoom, canvas }) {
    this.tree = tree
    this.drawRoom = drawRoom
    this.canvas = canvas
    this.out = canvas.getContext('2d')
    this.scene = document.createElement('canvas')
    this.ctx = this.scene.getContext('2d', { willReadFrequently: true })
    this.pen = new Pen(this.ctx)
    this.turn = 0
    this.thumbs = new Map()
    this.budget = 0
    this.resize(canvas.width, canvas.height)
  }

  resize(w, h) {
    this.width = w
    this.height = h
    for (const c of [this.canvas, this.scene]) {
      c.width = w
      c.height = h
    }
    this.painter = new Painter(w, h)
    this.image = new ImageData(w, h)
    this.pixels = new Int32Array(this.image.data.buffer)
  }

  /** `cam` is a node, the point in it at the center of the view, and pixels per unit. */
  draw(cam, t, state) {
    const { ctx, width, height } = this
    this.t = t
    this.state = state
    this.areas = []
    this.budget = 4
    this.frame = (this.frame ?? 0) + 1
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.fillStyle = '#0e0c0b'
    ctx.fillRect(0, 0, width, height)
    const tx = width / 2 - cam.x * cam.s
    const ty = height / 2 - cam.y * cam.s
    this.node(cam.node, tx, ty, cam.s, [0, 0, width, height], 0)
    this.print()
  }

  node(node, tx, ty, s, clip, depth) {
    const box = [
      Math.max(clip[0], Math.round(tx)), Math.max(clip[1], Math.round(ty)),
      Math.min(clip[2], Math.round(tx + node.W * s)), Math.min(clip[3], Math.round(ty + node.H * s)),
    ]
    if (box[0] >= box[2] || box[1] >= box[3]) return
    this.areas.push([box, node.palette])
    if (node.kind === 'world') this.world(node, tx, ty, s, box, depth)
    else this.room(node, tx, ty, s, box, depth)
  }

  /** A small room is drawn once in a while, off to the side, and kept. */
  thumb(room, x, y, w, h, clip) {
    let kept = this.thumbs.get(room.key)
    if (kept === undefined) {
      const canvas = document.createElement('canvas')
      canvas.width = THUMB
      canvas.height = THUMB * 0.75
      kept = { ctx: canvas.getContext('2d', { willReadFrequently: true }), canvas, when: -99 }
      kept.pen = new Pen(kept.ctx)
      this.thumbs.set(room.key, kept)
      if (this.thumbs.size > 160) this.thumbs.delete(this.thumbs.keys().next().value)
    }
    if (kept.when < 0 || (this.budget > 0 && this.frame - kept.when > 7)) {
      this.budget -= 1
      kept.when = this.frame
      const { pen } = kept
      kept.ctx.setTransform(1, 0, 0, 1, 0, 0)
      const all = [0, 0, THUMB, THUMB * 0.75]
      pen.aim(0, 0, THUMB / 240, all)
      this.drawRoom(pen, room, this.t, this.state, 'back')
      const b = room.painting
      if (!b.isHidden) {
        const { ramp } = this.tree.inside(room).sky
        pen.fade(b.x, b.y, b.w, b.h * 0.7, ramp.at(-3)?.[1] ?? ramp[0][1], ramp.at(-1)[1])
        pen.box(b.x, b.y + b.h * 0.68, b.w, b.h * 0.32, ramp[0][1])
      }
      this.drawRoom(pen, room, this.t, this.state, 'front')
    }
    const box = [
      Math.max(clip[0], Math.round(x)), Math.max(clip[1], Math.round(y)),
      Math.min(clip[2], Math.round(x + w)), Math.min(clip[3], Math.round(y + h)),
    ]
    if (box[0] >= box[2] || box[1] >= box[3]) return
    this.areas.push([box, room.palette])
    this.clipTo(box, () => this.ctx.drawImage(kept.canvas, x, y, w, h))
  }

  clipTo(box, draw) {
    const { ctx } = this
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.beginPath()
    ctx.rect(box[0], box[1], box[2] - box[0], box[3] - box[1])
    ctx.clip()
    draw()
    ctx.restore()
  }

  world(world, tx, ty, s, box, depth) {
    const { ctx, painter, pen, t } = this
    painter.dawn = this.state.dawn ?? 0
    // A picture that holds still is repainted in slices; the clouds are in no hurry.
    const key = `${world.key}|${world.biome}|${tx}|${ty}|${s}|${box}|${painter.dawn}`
    const isStill = depth === 0 && this.lastPaint === key
    if (depth === 0) this.lastPaint = key
    this.turn = (this.turn + 1) & 3
    if (isStill) painter.paint(world, t, tx, ty, s, ...box, this.turn, 4)
    else painter.paint(world, t, tx, ty, s, ...box)
    ctx.putImageData(painter.image, 0, 0, box[0], box[1], box[2] - box[0], box[3] - box[1])
    const { plan, hotel, spot } = world
    const hotelAt = (sy = 1) => pen.at(spot.x, spot.y, () => hotel.draw(pen, t), { sx: spot.k, sy: spot.k * sy })
    this.clipTo(box, () => {
      pen.aim(tx, ty, s, box)
      // From inside a window, the rest of the world is out of sight.
      const isWide = s < 60
      if (isWide) plan.back?.(pen, t, world)
      if (plan.mirror !== undefined && isWide) pen.faint(plan.mirror, () => hotelAt(-0.92))
      hotelAt()
    })
    for (const win of world.windows) {
      const wx = tx + win.x * s
      const wy = ty + win.y * s
      const ww = win.w * s
      const wh = win.h * s
      if (wx > box[2] || wy > box[3] || wx + ww < box[0] || wy + wh < box[1]) continue
      if (ww < 7) {
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        this.clipTo(box, () => {
          const flash = win.isOnRoute && this.state.ringing?.has([...world.path, win.number].join('-')) && Math.sin(t * 14) > 0 && Math.sin(t * 1.6) > -0.2
          ctx.fillStyle = flash ? '#fffaf0' : win.isLit ? world.hotel.ink.glow : world.hotel.ink.dark
          ctx.fillRect(Math.round(wx), Math.round(wy), Math.max(1, Math.round(ww)), Math.max(1, Math.round(wh)))
        })
        continue
      }
      const room = this.tree.room(world, win.number)
      if (ww < THUMB) this.thumb(room, wx, wy, ww, wh, box)
      else this.node(room, wx, wy, ww / 240, box, depth + 1)
    }
    if (s < 60 && plan.front !== undefined) {
      this.clipTo(box, () => {
        pen.aim(tx, ty, s, box)
        plan.front(pen, t, world)
      })
    }
  }

  room(room, tx, ty, s, box, depth) {
    const { pen, t, state } = this
    const painting = room.painting
    this.clipTo(box, () => {
      pen.aim(tx, ty, s, box)
      this.drawRoom(pen, room, t, state, 'back')
    })
    if (!painting.isHidden && painting.w * s > 9) {
      const inside = this.tree.inside(room)
      const k = (painting.w * s) / inside.W
      this.node(inside, tx + painting.x * s, ty + painting.y * s, k, box, depth + 1)
    }
    this.clipTo(box, () => {
      pen.aim(tx, ty, s, box)
      this.drawRoom(pen, room, t, state, 'front')
    })
  }

  print() {
    const { ctx, width, height, pixels } = this
    const source = new Int32Array(ctx.getImageData(0, 0, width, height).data.buffer)
    for (const [box, palette] of this.areas) palette.ink(source, pixels, width, ...box)
    this.out.putImageData(this.image, 0, 0)
  }
}

export const fitWorld = (world, vw, vh) => {
  const s = Math.max(vw / 384, vh / 216)
  const hw = vw / 2 / s
  const hh = vh / 2 / s
  const sun = world.sky.sun?.x ?? world.spot.x
  // On a narrow screen, keep the hotel in view and lean toward the light.
  const x = world.spot.x + clamp((sun - world.spot.x) * 0.3, -hw * 0.3, hw * 0.3)
  return { node: world, x: clamp(x, hw, 384 - hw), y: clamp(112, hh, 216 - hh), s }
}
