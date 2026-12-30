// The building: worlds hold hotels, hotels hold rooms, and each room's painting is another world.
// Boxes nest, so a camera is a place in one of them and can be restated in its parent or its child.

export const WORLD = { W: 384, H: 216 }
export const ROOM = { W: 240, H: 180 }

export class Tree {
  /** `route` is the way down to the sleeper: its last painting is the first landscape again. */
  constructor({ makeWorld, makeRoom, route }) {
    this.makeWorld = makeWorld
    this.makeRoom = makeRoom
    this.route = route
    this.worlds = new Map()
    this.rooms = new Map()
    this.isLoopOpen = false
  }

  get root() {
    return this.world([])
  }

  world(path) {
    const key = path.join('-')
    let node = this.worlds.get(key)
    if (node === undefined) {
      node = { kind: 'world', key, path, depth: path.length, W: WORLD.W, H: WORLD.H, ...this.makeWorld(path, key) }
      this.worlds.set(key, node)
    }
    return node
  }

  room(world, number) {
    const win = world.windows.find(w => w.number === number)
    if (win === undefined) return undefined
    const key = [...world.path, number].join('-')
    let node = this.rooms.get(key)
    if (node === undefined) {
      node = { kind: 'room', key, world, win, number, path: [...world.path, number], W: ROOM.W, H: ROOM.H }
      Object.assign(node, this.makeRoom(node))
      this.rooms.set(key, node)
    }
    return node
  }

  isSleeper(room) {
    return room.path.length === this.route.length && room.path.every((n, i) => n === this.route[i])
  }

  /** The room a path names, or its world where the path is empty; undefined where there is no such room. */
  find(path) {
    if (path.length === 0) return this.root
    let world = this.root
    for (let i = 0; i < path.length; i++) {
      const room = this.room(world, path[i])
      if (room === undefined) return undefined
      if (i === path.length - 1) return room
      world = this.inside(room)
    }
  }

  /** The world in a room's painting. */
  inside(room) {
    return this.isSleeper(room) ? this.root : this.world(room.path)
  }

  parent(node) {
    if (node.kind === 'room') return node.world
    if (node.path.length > 0) return this.room(this.world(node.path.slice(0, -1)), node.path.at(-1))
    return this.isLoopOpen ? this.find(this.route) : undefined
  }

  /** The box that a node fills in its parent. */
  box(node, parent = this.parent(node)) {
    return node.kind === 'room' ? node.win : parent.painting
  }
}

export const toParent = (tree, cam) => {
  const parent = tree.parent(cam.node)
  if (parent === undefined) return undefined
  const box = tree.box(cam.node, parent)
  const k = box.w / cam.node.W
  return { node: parent, x: box.x + cam.x * k, y: box.y + cam.y * k, s: cam.s / k }
}

export const toChild = (cam, child, box) => {
  const k = box.w / child.W
  return { node: child, x: (cam.x - box.x) / k, y: (cam.y - box.y) / k, s: cam.s * k }
}

const holds = (box, x0, y0, x1, y1) => box.x <= x0 && box.y <= y0 && box.x + box.w >= x1 && box.y + box.h >= y1

/** Restates a camera in the smallest node that fills the whole view. */
export const settle = (tree, cam, vw, vh) => {
  let c = cam
  for (let guard = 0; guard < 64; guard++) {
    const hw = vw / 2 / c.s
    const hh = vh / 2 / c.s
    const [x0, y0, x1, y1] = [c.x - hw, c.y - hh, c.x + hw, c.y + hh]
    if (!holds({ x: 0, y: 0, w: c.node.W, h: c.node.H }, x0, y0, x1, y1)) {
      const up = toParent(tree, c)
      if (up === undefined) return c
      c = up
      continue
    }
    if (c.node.kind === 'room') {
      const box = c.node.painting
      if (box.isHidden || !holds(box, x0, y0, x1, y1)) return c
      c = toChild(c, tree.inside(c.node), box)
    } else {
      const win = c.node.windows.find(w => holds(w, x0, y0, x1, y1))
      if (win === undefined) return c
      c = toChild(c, tree.room(c.node, win.number), win)
    }
  }
  return c
}

/** The same camera, said in the terms of `node`, which must be on the way down from or up to it. */
export const restate = (tree, cam, node) => {
  // Up from the camera until the node, or a parent of the node, turns up.
  const ups = [cam]
  for (let i = 0; i < 40; i++) {
    const last = ups.at(-1)
    if (last.node === node) return last
    const up = toParent(tree, last)
    if (up === undefined) break
    ups.push(up)
  }
  const chain = [node]
  for (let i = 0; i < 40; i++) {
    const found = ups.find(c => c.node === chain.at(-1))
    if (found !== undefined) {
      let c = found
      for (const child of chain.slice(0, -1).reverse()) c = toChild(c, child, tree.box(child, c.node))
      return c
    }
    const parent = tree.parent(chain.at(-1))
    if (parent === undefined) return undefined
    chain.push(parent)
  }
  return undefined
}
