// The telephone. It rings in one room of each hotel on the way down, until somebody answers.

import { GUESTS, guestIds, ROUTE, ROUTE_GUESTS, SLEEPER } from './guests.js'
import { hashText, rng } from './rand.js'

const isOnRoute = path => path.length <= ROUTE.length && path.every((n, i) => n === ROUTE[i])

/** Who is in a room. One hotel never has the same guest twice. */
export const guestFor = room => {
  if (!room.win.isLit) return undefined
  if (isOnRoute(room.path)) {
    const i = room.path.length - 1
    if (i === ROUTE.length - 1) return SLEEPER
    const id = ROUTE_GUESTS[i]
    return { id, ...GUESTS[id] }
  }
  const { world } = room
  if (world.roll === undefined) {
    const isOnWay = isOnRoute(world.path) && world.path.length < ROUTE.length
    // On the way down, nobody turns up before their time.
    const kept = isOnWay ? ROUTE_GUESTS : []
    const list = rng(hashText('guests' + world.key)).shuffle(guestIds.filter(id => !kept.includes(id)))
    world.roll = new Map()
    let i = 0
    for (const win of world.windows) {
      if (win.isLit && !(isOnWay && win.isOnRoute)) world.roll.set(win.number, list[i++ % list.length])
    }
  }
  const id = world.roll.get(room.number)
  return { id, ...GUESTS[id] }
}

export class Story {
  constructor(saved = {}) {
    /** How many of the calls have been answered, 0 to 4. */
    this.answered = Math.min(4, Math.max(0, Math.floor(Number(saved.answered) || 0)))
    this.isAwake = saved.isAwake === true
    this.met = {}
    for (const [id, m] of Object.entries(saved.met ?? {})) {
      if ((id in GUESTS || id === 'sleeper') && Array.isArray(m?.at)) this.met[id] = { at: m.at.filter(k => typeof k === 'string').slice(0, 40) }
    }
    this.deepest = Math.max(0, Math.floor(Number(saved.deepest) || 0))
  }

  save() {
    const { answered, isAwake, met, deepest } = this
    return { answered, isAwake, met, deepest }
  }

  /** The rooms where the telephone is ringing. */
  get ringing() {
    if (this.isAwake) return new Set()
    const out = new Set()
    for (let i = this.answered; i < ROUTE.length; i++) out.add(ROUTE.slice(0, i + 1).join('-'))
    return out
  }

  /** How near the ringing is to a place: 1 in the room itself, less from outside, 0 out of hearing. */
  nearness(place) {
    if (this.isAwake) return 0
    const { path } = place
    if (!isOnRoute(path)) return 0
    if (place.kind === 'world') return path.length >= ROUTE.length ? 0 : path.length >= this.answered ? 0.42 : 0.2
    const step = path.length - 1
    return step >= this.answered ? 1 : 0.34
  }

  isRinging(room) {
    return this.ringing.has(room.key)
  }

  /** Answers in a room, and gives which call it is. Earlier ones that were passed by stop too. */
  answer(room) {
    const step = room.path.length - 1
    this.answered = Math.max(this.answered, step + 1)
    return step
  }

  /** Notes that a guest has been seen, and gives how many different rooms that makes. */
  meet(room) {
    const id = room.guest?.id
    if (id === undefined) return 0
    const m = (this.met[id] ??= { at: [] })
    if (!m.at.includes(room.key)) m.at.push(room.key)
    return m.at.indexOf(room.key) + 1
  }

  get count() {
    return Object.keys(this.met).filter(id => id !== 'sleeper').length
  }
}

export { ROUTE }
