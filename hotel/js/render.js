// One frame: paint the ground, draw what stands on it, look in at the windows, and turn it all to dots.

import { Pen } from './draw.js'
import { Painter } from './terrain.js'
import { clamp } from './rand.js'

export class Renderer {
  constructor({ tree, drawRoom, canvas }) {
    this.tree = tree
    this.drawRoom = drawRoom
    this.canvas = canvas
    this.out = canvas.getContext('2d')
    this.scene = document.createElement('canvas')
    this.ctx = this.scene.getContext('2d', { willReadFrequently: true })
    this.pen = new Pen(this.ctx)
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
    painter.paint(world, t, tx, ty, s, ...box)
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
        const lit = this.tree.isLoopOpen && world.path.length === 0 ? win.isLit : win.isLit
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        this.clipTo(box, () => {
          const flash = win.isOnRoute && this.state.isRinging && Math.sin(t * 14) > 0 && Math.sin(t * 1.6) > -0.2
          ctx.fillStyle = flash ? '#fffaf0' : lit ? world.hotel.ink.glow : world.hotel.ink.dark
          ctx.fillRect(Math.round(wx), Math.round(wy), Math.max(1, Math.round(ww)), Math.max(1, Math.round(wh)))
        })
        continue
      }
      this.node(this.tree.room(world, win.number), wx, wy, ww / 240, box, depth + 1)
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
