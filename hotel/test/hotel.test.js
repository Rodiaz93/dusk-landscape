// Run with: bun test hotel/test
import { describe, expect, test } from 'bun:test'

import { ACTS } from '../js/acts.js'
import { frameOf } from '../js/camera.js'
import { headNames, hairNames, hatNames } from '../js/figure.js'
import { CORNER, LARGE, LIGHT, MIDDLE, WALL } from '../js/furniture.js'
import { GUESTS, ROUTE, SLEEPER } from '../js/guests.js'
import { ODD } from '../js/odd.js'
import { BAYER, Palette } from '../js/palette.js'
import { makeRoomMaker, schemeNames } from '../js/room.js'
import { guestFor, Story } from '../js/story.js'
import { restate, settle, toChild, toParent, Tree } from '../js/tree.js'
import { makeWorldMaker, ROUTE_PLACES } from '../js/world.js'
import en from '../js/text/en.js'
import es from '../js/text/es.js'
import pt from '../js/text/pt.js'

const build = () => new Tree({ route: ROUTE, makeWorld: makeWorldMaker(ROUTE), makeRoom: makeRoomMaker(guestFor, () => '#ffffff') })
const glyphs = await Bun.file(new URL('../tools/glyphs.txt', import.meta.url)).text()

describe('the building', () => {
  test('the same address is always the same room', () => {
    const [a, b] = [build(), build()]
    for (const path of [[101], [304, 109], [304, 207, 502]]) {
      const [x, y] = [a.find(path), b.find(path)]
      expect(x.guest?.id).toBe(y.guest?.id)
      expect([x.scheme, x.odd, x.seed]).toEqual([y.scheme, y.odd, y.seed])
    }
  })

  test('the way down exists, passes the right places, and comes out where it began', () => {
    const tree = build()
    ROUTE.forEach((n, i) => {
      const room = tree.find(ROUTE.slice(0, i + 1))
      expect(room?.number).toBe(n)
      expect(room.win.isLit).toBe(true)
      expect(room.world.biome).toBe(ROUTE_PLACES[i])
    })
    const last = tree.find(ROUTE)
    expect(last.guest.id).toBe('sleeper')
    expect(tree.inside(last)).toBe(tree.root)
  })

  test('there is nothing outside the first landscape until the loop opens', () => {
    const tree = build()
    expect(tree.parent(tree.root)).toBeUndefined()
    tree.isLoopOpen = true
    expect(tree.parent(tree.root)).toBe(tree.find(ROUTE))
  })

  test('a painting never leads back to the place it hangs in', () => {
    const tree = build()
    let world = tree.root
    for (let i = 0; i < 40; i++) {
      const room = tree.room(world, world.windows[(i * 7) % world.windows.length].number)
      const next = tree.world(room.path)
      expect(next.biome).not.toBe(world.biome)
      expect(next.biome).not.toBe('dusk')
      world = next
    }
  })

  test('room numbers are not repeated within a hotel, and windows do not overlap', () => {
    const tree = build()
    const seen = new Set()
    for (let i = 0; seen.size < 12 && i < 400; i++) {
      const world = i === 0 ? tree.root : tree.world([9000 + i])
      if (seen.has(world.biome)) continue
      seen.add(world.biome)
      const { windows } = world
      expect(new Set(windows.map(w => w.number)).size).toBe(windows.length)
      windows.forEach((a, k) => windows.slice(k + 1).forEach(b => {
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y
        expect(apart, `${world.biome} ${a.number} and ${b.number}`).toBe(true)
      }))
      for (const w of windows) expect(w.x >= 0 && w.y >= 0 && w.x + w.w <= 384 && w.y + w.h <= 216).toBe(true)
    }
    expect(seen.size).toBe(12)
  })

  test('an address with no room in it finds nothing', () => {
    expect(build().find([999])).toBeUndefined()
    expect(build().find([304, 1])).toBeUndefined()
  })
})

describe('the camera', () => {
  const near = (a, b) => expect(Math.abs(a - b)).toBeLessThan(1e-6 * Math.max(1, Math.abs(b)))

  test('going out and back in is the same view', () => {
    const tree = build()
    const room = tree.find([304, 207])
    const cam = { node: room, x: 71, y: 33, s: 2.5 }
    const back = toChild(toParent(tree, cam), room, room.win)
    near(back.x, cam.x)
    near(back.y, cam.y)
    near(back.s, cam.s)
  })

  test('a view of a room, said from the first landscape, settles back into that room', () => {
    const tree = build()
    const room = tree.find([304, 207, 403])
    const cam = { node: room, x: 120, y: 90, s: 6 }
    const far = restate(tree, cam, tree.root)
    expect(far.node).toBe(tree.root)
    const home = settle(tree, far, 480, 300)
    expect(home.node).toBe(room)
    expect(Math.abs(home.x - 120)).toBeLessThan(0.01)
  })

  test('a view can be said in the terms of another branch, by way of the hotel they share', () => {
    const tree = build()
    const from = { node: tree.find([101]), x: 120, y: 90, s: 2 }
    const across = restate(tree, from, tree.find([304, 207]))
    const home = restate(tree, across, from.node)
    expect(Math.abs(home.x - from.x)).toBeLessThan(0.01)
    expect(Math.abs(home.s - from.s)).toBeLessThan(1e-6)
  })

  test('every frame shows the painting and the guest, on wide and tall screens', () => {
    const tree = build()
    for (const [vw, vh] of [[480, 300], [195, 422], [160, 320], [560, 240], [400, 400]]) {
      for (const win of tree.root.windows) {
        const room = tree.room(tree.root, win.number)
        const { x, y, s } = frameOf(room, vw, vh, 29)
        const { painting } = room
        expect((painting.x - x) * s + vw / 2).toBeGreaterThan(0)
        expect((painting.x + painting.w - x) * s + vw / 2).toBeLessThan(vw)
        expect((painting.y - y) * s + vh / 2).toBeGreaterThan(0)
        const guest = (120 + room.side * 66 - x) * s + vw / 2
        expect(guest).toBeGreaterThan(0)
        expect(guest).toBeLessThan(vw)
      }
    }
  })
})

describe('the story', () => {
  test('one call at a time, in order, and quiet once they are awake', () => {
    const tree = build()
    const story = new Story()
    expect(story.ringing.size).toBe(4)
    ROUTE.forEach((_, i) => {
      const room = tree.find(ROUTE.slice(0, i + 1))
      expect(story.isRinging(room)).toBe(true)
      expect(story.nearness(room)).toBe(1)
      expect(story.answer(room)).toBe(i)
      expect(story.isRinging(room)).toBe(false)
    })
    story.isAwake = true
    expect(story.ringing.size).toBe(0)
  })

  test('the ringing is only heard on the way', () => {
    const tree = build()
    const story = new Story()
    expect(story.nearness(tree.root)).toBeGreaterThan(0)
    expect(story.nearness(tree.find([101]))).toBe(0)
    expect(story.nearness(tree.inside(tree.find([101])))).toBe(0)
  })

  test('nobody is in two rooms of one hotel, and the route guests wait their turn', () => {
    const tree = build()
    for (const world of [tree.root, tree.world([304]), tree.world([101])]) {
      const ids = world.windows.map(w => tree.room(world, w.number).guest?.id).filter(Boolean)
      expect(new Set(ids).size).toBe(ids.length)
    }
    const first = tree.root.windows.map(w => tree.room(tree.root, w.number).guest?.id)
    expect(first).toContain('ofelia')
    expect(first).not.toContain('baptista')
    expect(first).not.toContain('balam')
  })

  test('saved progress comes back, and nonsense does not', () => {
    const tree = build()
    const story = new Story()
    const room = tree.find([304])
    expect(story.meet(room)).toBe(1)
    expect(story.meet(room)).toBe(1)
    story.answer(room)
    const again = new Story(JSON.parse(JSON.stringify(story.save())))
    expect(again.answered).toBe(1)
    expect(again.met.ofelia.at).toEqual(['304'])
    const odd = new Story({ answered: 'x', met: { nobody: { at: ['1'] }, luz: { at: 'no' }, garza: null }, deepest: -4 })
    expect(odd.answered).toBe(0)
    expect(odd.met).toEqual({})
    expect(odd.deepest).toBe(0)
  })
})

describe('the guests', () => {
  test('everything they wear, do and bring with them exists', () => {
    for (const [id, g] of Object.entries({ ...GUESTS, sleeper: SLEEPER })) {
      expect(Object.keys(ACTS), id).toContain(g.act)
      if (g.odd) expect(Object.keys(ODD), id).toContain(g.odd)
      expect(headNames, id).toContain(g.look.head ?? 'human')
      expect(hairNames, id).toContain(g.look.hair ?? 'short')
      if (g.look.hat) expect(hatNames, id).toContain(g.look.hat)
      const { set = {} } = g
      if (set.scheme) expect(schemeNames, id).toContain(set.scheme)
      for (const [k, all] of [['large', LARGE], ['middle', MIDDLE], ['light', LIGHT], ['corner', CORNER], ['wall', WALL]]) {
        if (set[k]) expect(Object.keys(all), `${id} ${k}`).toContain(set[k])
      }
    }
  })
})

describe('the words', () => {
  const shape = v => (Array.isArray(v) ? v.map(shape) : typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, shape(v[k])])) : 'text')
  const all = v => (typeof v === 'string' ? [v] : Object.values(v).flatMap(all))

  test('every guest has a name and two things to say', () => {
    expect(Object.keys(en.guests).sort()).toEqual(Object.keys(GUESTS).sort())
    for (const [id, lines] of Object.entries(en.guests)) expect(lines.length, id).toBe(3)
  })

  for (const [name, text] of Object.entries({ es, pt })) {
    test(`${name} says everything that English does, with the same blanks`, () => {
      expect(shape(text)).toEqual(shape(en))
      const blanks = t => all(t).map(s => (s.match(/\{\w\}/g) ?? []).sort().join())
      expect(blanks(text)).toEqual(blanks(en))
    })
  }

  test('the typeface can print all of it', () => {
    const drawn = new Set(['=', ' ', '\u00a0'])
    for (const [, n] of glyphs.matchAll(/^= (\S+)$/gm)) if (n.length === 1) drawn.add(n)
    for (const c of '¡¿‘’“”«»›–—…·№°×↑↓←→♪♥•☾☀áéíóúýÁÉÍÓÚÝàÀâêôÂÊÔãñõÃÑÕüÜöÖçÇªº') drawn.add(c)
    for (const [name, text] of Object.entries({ en, es, pt })) {
      const missing = [...new Set(all(text).join('').replace(/\{\w\}/g, ''))].filter(c => !drawn.has(c))
      expect(missing, name).toEqual([])
    }
  })
})

describe('the ink', () => {
  test('the screen of dots uses every threshold once', () => {
    expect([...BAYER].sort((a, b) => a - b)).toEqual(Array.from({ length: 64 }, (_, i) => i))
  })

  test('an ink prints as itself, and halfway between two is half of each', () => {
    const p = new Palette(['#000000', '#ffffff'], ['#000000', '#ffffff'])
    const source = new Int32Array(64)
    const target = new Int32Array(64)
    source.fill((255 << 24) | 0xffffff)
    p.ink(source, target, 8, 0, 0, 8, 8)
    expect(new Set(target)).toEqual(new Set([-1]))
    source.fill((255 << 24) | 0x808080)
    p.ink(source, target, 8, 0, 0, 8, 8)
    const lit = [...target].filter(v => v === -1).length
    expect(Math.abs(lit - 32)).toBeLessThanOrEqual(2)
  })
})
