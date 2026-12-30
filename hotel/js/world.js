// Builds the world a path leads to: which place it is, its hotel, and who has a light on.

import { biomeNames, prepare } from './biomes.js'
import { makeHotel } from './hotels.js'
import { Palette } from './palette.js'
import { hash, hashText, rng } from './rand.js'

const palettes = new Map()
export const paletteOf = (name, inks, morning) => {
  let p = palettes.get(name)
  if (p === undefined) {
    p = new Palette(inks, morning)
    palettes.set(name, p)
  }
  return p
}
export const allPalettes = () => palettes.values()

/** Places that the way down passes through, in order. */
export const ROUTE_PLACES = ['dusk', 'salt', 'jungle', 'moon']

const biomeFor = (path, route) => {
  if (path.length === 0) return 'dusk'
  if (path.length < route.length && path.every((n, i) => n === route[i])) return ROUTE_PLACES[path.length]
  // Never the place you just left, nor the first one, which is only ever itself.
  const above = biomeFor(path.slice(0, -1), route)
  const others = biomeNames.filter(b => b !== 'dusk' && b !== above)
  return others[hashText(path.join('-')) % others.length]
}

export const makeWorldMaker = route => (path, key) => {
  const biome = biomeFor(path, route)
  const plan = prepare(biome)
  const seed = hashText('world' + key)
  const { x, y, k } = plan.hotel
  const hotel = makeHotel(plan.style, hash(seed, 3), plan.ink)
  const r = rng(hash(seed, 11))
  const onRoute = path.length < route.length && path.every((n, i) => n === route[i]) ? route[path.length] : undefined
  const windows = hotel.windows.map(win => {
    win.isLit = win.number === onRoute || r() < 0.78
    return {
      number: win.number, isLit: win.isLit, isOnRoute: win.number === onRoute,
      x: x + win.x * k, y: y + win.y * k, w: win.w * k, h: win.h * k,
    }
  })
  return {
    biome, plan, seed, hotel, windows,
    sky: plan.sky, layers: plan.layers, trees: plan.treeList,
    palette: paletteOf(biome, plan.inks, plan.morning),
    place: plan.names[seed % plan.names.length],
    spot: { x, y, k },
  }
}
