// Runs the hotel: draws it, listens, and keeps the cards up to date.

import { Audio } from './audio.js'
import { Camera, frameOf } from './camera.js'
import { clamp } from './rand.js'
import { Renderer } from './render.js'
import { drawRoom, makeRoomMaker } from './room.js'
import { guestFor, ROUTE, Story } from './story.js'
import { GUESTS, guestIds } from './guests.js'
import { Tree } from './tree.js'
import { allPalettes, makeWorldMaker } from './world.js'
import en from './text/en.js'
import es from './text/es.js'
import pt from './text/pt.js'

const TEXT = { en, es, pt }
const KEY = 'hotel-crepusculo'
const $ = id => document.getElementById(id)
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const narrow = matchMedia('(max-width: 560px)')

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
}

const start = kept => {
  const saved = { ...load(), ...kept }
  const story = new Story(saved)
  const guess = (navigator.languages ?? [navigator.language]).map(l => String(l).slice(0, 2)).find(l => l in TEXT)
  let lang = saved.lang in TEXT ? saved.lang : guess ?? 'en'
  const say = (key, values = {}) => {
    const text = key.split('.').reduce((o, k) => o?.[k], TEXT[lang]) ?? key
    return typeof text === 'string' ? text.replace(/\{(\w)\}/g, (_, k) => values[k]) : text
  }

  const tree = new Tree({
    route: ROUTE,
    makeWorld: makeWorldMaker(ROUTE),
    makeRoom: makeRoomMaker(guestFor, room => {
      const world = tree.inside(room)
      return world.sky.sun?.color ?? world.plan.inks[4]
    }),
  })
  tree.isLoopOpen = story.isAwake

  const canvas = $('view')
  const renderer = new Renderer({ tree, canvas, drawRoom })
  const camera = new Camera(tree, canvas.width, canvas.height)
  const audio = new Audio()
  const main = $('hotel')
  let dawn = story.isAwake ? 1 : 0
  let dawnGoal = dawn
  let hasStarted = false
  let place = tree.root
  let call
  let chosen = -1
  let unit = 3
  let density = 1
  let time = 0

  const openSleeper = () => {
    const room = tree.find(ROUTE)
    room.painting.isHidden = !story.isAwake
    return room
  }
  openSleeper()

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...story.save(), lang, hasSound: audio.isOn }))
    } catch {
      // Private windows can refuse to keep anything; the hotel works without it.
    }
  }

  // ---- size ----
  const measure = () => {
    const dpr = window.devicePixelRatio || 1
    const w = main.clientWidth
    const h = main.clientHeight
    if (w === 0 || h === 0) return
    const target = clamp(Math.sqrt((w * h) / (150000 * density)), 1.6, 6)
    unit = Math.max(1, Math.round(target * dpr)) / dpr
    const cw = Math.max(64, Math.ceil(w / unit))
    const ch = Math.max(64, Math.ceil(h / unit))
    canvas.style.width = `${cw * unit}px`
    canvas.style.height = `${ch * unit}px`
    if (cw === renderer.width && ch === renderer.height) return
    const atTitle = !hasStarted
    camera.inset = 58 / unit
    renderer.resize(cw, ch)
    camera.resize(cw, ch)
    if (atTitle) camera.flyTo(tree.root, { isInstant: true })
  }

  // ---- where things are ----
  const hotelView = world => {
    const { width: vw, height: vh } = renderer
    const { spot } = world
    const isTall = vh > vw * 1.05
    const s = isTall ? vw / 66 : Math.min(vw / 96, vh / 62)
    return { node: world, x: spot.x + (isTall ? 0 : -4), y: spot.y - (isTall ? 10 : 20), s }
  }
  const isClose = () => place.kind === 'world' && camera.view.node === place && camera.view.s > frameOf(place, renderer.width, renderer.height).s * 1.7

  const goView = view => {
    if (calm.matches) {
      camera.stop()
      camera.view = view
      camera.keep()
      return Promise.resolve(true)
    }
    const flight = camera.flyTo(view.node)
    if (camera.flight !== undefined) {
      camera.flight.to = view
      camera.flight.seconds = clamp(0.8 + Math.abs(Math.log(view.s / camera.flight.from.s)) * 0.42, 1, 9)
    }
    return flight
  }
  const go = async node => {
    if (calm.matches) return camera.flyTo(node, { isInstant: true })
    const arrived = await camera.flyTo(node)
    if (!arrived && camera.flight === undefined && camera.view.node !== node && !camera.isMoving) return camera.flyTo(node, { isInstant: true })
    return arrived
  }
  const jump = node => camera.flyTo(node, { isInstant: true })

  const stepBack = () => {
    if (call !== undefined) return hangUp()
    if (place.kind === 'room') return goView(hotelView(place.world))
    if (place.path.length === 0 && isClose()) return go(place)
    const parent = tree.parent(place)
    return parent === undefined ? go(place) : go(parent)
  }

  // ---- cards ----
  const nameOf = room => {
    const id = room.guest?.id
    if (id === undefined) return say('vacantName')
    if (id === 'sleeper') return say(story.isAwake ? 'sleeperName2' : 'sleeperName')
    return say(`guests.${id}`)[0]
  }
  const linesOf = room => {
    const id = room.guest?.id
    if (id === undefined) return say('vacant')[room.seed % say('vacant').length]
    if (id === 'sleeper') return say(!story.isAwake ? 'sleeper' : dawnGoal === 1 && dawn < 1 ? 'sleeperUp' : 'sleeperAfter')
    const at = story.met[id]?.at.indexOf(room.key) ?? 0
    return say(`guests.${id}`)[at > 0 ? 2 : 1]
  }

  const button = (label, run, isMain = false) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    if (isMain) b.className = 'main'
    b.addEventListener('click', run)
    return b
  }
  let shown = ''
  const card = (where, who, says, hint, acts) => {
    const key = [where, who, says, hint, acts.map(a => a[0])].join('|')
    if (key === shown) return
    shown = key
    $('where').textContent = where
    $('who').textContent = who
    $('says').textContent = says
    $('hint').textContent = hint
    const hadFocus = $('acts').contains(document.activeElement)
    $('acts').replaceChildren(...acts.map(a => button(...a)))
    if (hadFocus) ($('acts').querySelector('.main') ?? $('acts').firstElementChild ?? canvas).focus()
  }
  const depthText = path => {
    const d = path.length
    return d === 0 ? '' : say('deep')[d === 1 ? 1 : 2].replace('{n}', d)
  }

  const refresh = () => {
    if (!hasStarted) return
    if (call !== undefined) {
      const lines = say('calls')[call.step]
      const isLast = call.line === lines.length - 1
      const isSleeper = call.step === ROUTE.length - 1
      card(say('room', { n: call.room.number }), say('caller'), lines[call.line], '', [
        isLast ? [say(isSleeper ? 'wake' : 'hangUp'), isSleeper ? wake : hangUp, true] : [say('next'), nextLine, true],
      ])
      return
    }
    if (place.kind === 'world') {
      const names = say(`places.${place.biome}`)
      const near = story.nearness(place)
      const hint = story.isAwake ? say('hintAwake') : near === 0 ? say('hintLost') : near < 0.3 ? say('hintLost') : say(place.path.length === 0 ? 'hintPhone' : 'hintPhoneFar')
      const acts = []
      if (!isClose()) acts.push([say('look'), () => goView(hotelView(place)), true])
      if (place.path.length > 0 || isClose() || tree.isLoopOpen) acts.push([say('back'), stepBack])
      const where = depthText(place.path)
      card(where.charAt(0).toUpperCase() + where.slice(1), names[place.place % names.length], story.count < 3 ? say('hint') : '', hint, acts)
      return
    }
    const deep = depthText(place.world.path)
    const where = say('room', { n: place.number }) + (deep === '' ? '' : `, ${deep}`)
    const isRinging = story.isRinging(place)
    const isPassed = !story.isAwake && !isRinging && story.nearness(place) > 0
    const acts = []
    if (isRinging) acts.push([say('answer'), () => answer(place), true])
    if (!place.painting.isHidden) acts.push([say(narrow.matches ? 'goThroughShort' : 'goThrough'), () => go(tree.inside(place)), !isRinging])
    acts.push([say('back'), stepBack])
    card(where, nameOf(place), linesOf(place), isRinging ? (narrow.matches ? '' : say('hintPhoneHere')) : isPassed ? say('hintPhoneIn') : '', acts)
  }

  const answer = room => {
    call = { room, step: room.path.length - 1, line: 0 }
    story.answer(room)
    audio.pickUp()
    save()
    refresh()
  }
  const nextLine = () => {
    call.line += 1
    audio.voice()
    refresh()
  }
  const hangUp = () => {
    call = undefined
    audio.hangUp()
    refresh()
  }
  const wake = async () => {
    const room = call.room
    call = undefined
    story.isAwake = true
    tree.isLoopOpen = true
    dawnGoal = 1
    audio.hangUp()
    audio.sunrise()
    openSleeper()
    story.meet(room)
    save()
    refresh()
    if (calm.matches) dawn = 1
    await wait(9500)
    refresh()
    if (place !== room || camera.isMoving) return
    camera.flyTo(tree.root, { seconds: 9 })
    if (calm.matches) jump(tree.root)
    await wait(10500)
    $('end-title').textContent = say('morning')
    $('end-lead').textContent = say('morningLead', { n: story.count, d: Math.max(story.deepest, ROUTE.length) })
    $('end-credits').textContent = say('credits')
    $('end-stay').textContent = say('stay')
    $('end').hidden = false
    $('card').hidden = true
    $('end-stay').focus()
  }
  const wait = ms => new Promise(done => setTimeout(done, ms))

  // ---- the guest book ----
  const fillBook = () => {
    $('book-title').textContent = say('book')
    $('book-close').textContent = say('close')
    const ids = Object.keys(story.met)
    $('book-lead').textContent = say(ids.length === 0 ? 'bookEmpty' : 'bookLead')
    $('book-count').textContent = say('bookCount', { n: story.count, m: guestIds.length })
    $('book-list').replaceChildren(...ids.map(id => {
      const li = document.createElement('li')
      const b = document.createElement('button')
      b.type = 'button'
      const name = document.createElement('span')
      const at = document.createElement('span')
      const last = story.met[id].at.at(-1)
      name.textContent = id === 'sleeper' ? say(story.isAwake ? 'sleeperName2' : 'sleeperName') : say(`guests.${id}`)[0]
      at.textContent = last.replaceAll('-', ' › ')
      b.append(name, at)
      b.addEventListener('click', () => {
        toggleBook(false)
        visit(last)
      })
      li.append(b)
      return li
    }))
  }
  const toggleBook = isOpen => {
    if (isOpen) fillBook()
    $('book').hidden = !isOpen
    if (isOpen) $('book-close').focus()
    else canvas.focus()
  }

  /** Goes to an address like 304-207: straight to its hotel, then in at the window. */
  const visit = key => {
    const node = tree.find(key.split('-').map(Number))
    if (node === undefined || node === place) return
    call = undefined
    hideEnd()
    if (node.kind === 'room') {
      camera.stop()
      camera.view = hotelView(node.world)
      camera.keep()
    }
    go(node)
  }
  const hideEnd = () => {
    $('end').hidden = true
    if (hasStarted) $('card').hidden = false
  }

  // ---- words ----
  const speak = () => {
    document.documentElement.lang = lang
    $('home').textContent = say('title')
    $('lead').textContent = say('lead')
    $('start').textContent = say('start')
    $('book-open').textContent = say('book')
    $('postcard').textContent = say('postcard')
    $('sound').textContent = say(audio.isOn ? 'soundOff' : 'soundOn')
    $('sound').setAttribute('aria-pressed', String(audio.isOn))
    $('language').textContent = lang.toUpperCase()
    $('language').setAttribute('aria-label', say('language'))
    canvas.setAttribute('aria-label', say('canvas'))
    $('languages').replaceChildren(...Object.entries(TEXT).map(([k, v]) => {
      const b = button(v.lang, () => {
        lang = k
        toggleLanguages(false)
        shown = ''
        speak()
        save()
        refresh()
      })
      b.lang = k
      b.setAttribute('aria-current', String(k === lang))
      return b
    }))
    if (!$('book').hidden) fillBook()
  }
  const toggleLanguages = isOpen => {
    $('languages').hidden = !isOpen
    $('language').setAttribute('aria-expanded', String(isOpen))
  }

  const begin = (hasSound, isDirect = false) => {
    if (hasStarted) return
    hasStarted = true
    main.dataset.view = 'hotel'
    $('title').hidden = true
    $('card').hidden = false
    if (hasSound) audio.turn(true)
    speak()
    refresh()
    canvas.focus()
    if (!isDirect) goView(hotelView(tree.root))
  }

  // ---- hands ----
  const pointers = new Map()
  let gesture
  const at = e => [e.clientX / unit, e.clientY / unit]
  const slack = e => (e.pointerType === 'mouse' ? 7 : 20) / unit

  const tap = e => {
    if (!hasStarted) return begin(true)
    if (!$('languages').hidden) return toggleLanguages(false)
    if (!$('end').hidden) return hideEnd(), refresh()
    if (call !== undefined) return call.line < say('calls')[call.step].length - 1 ? nextLine() : undefined
    const hit = camera.pick(...at(e), slack(e))
    if (hit.kind === 'phone') return story.isRinging(hit.node) && hit.node === place ? answer(hit.node) : go(hit.node)
    if (hit.kind === 'painting') return hit.room === place ? go(hit.node) : go(hit.room)
    if (hit.kind === 'room') {
      const isFar = hit.node.win.w * camera.view.s < 6 && camera.view.node === hit.node.world
      return isFar ? goView(hotelView(hit.node.world)) : go(hit.node)
    }
    if (hit.kind === 'inside' && hit.node !== place) return go(hit.node)
  }

  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, at(e))
    camera.isHeld = true
    if (pointers.size === 1) gesture = { x: e.clientX, y: e.clientY, when: performance.now(), isTap: true }
    else if (gesture) gesture.isTap = false
    if (camera.flight === undefined) camera.stop()
  })
  canvas.addEventListener('pointermove', e => {
    const was = pointers.get(e.pointerId)
    if (was === undefined) {
      if (e.pointerType === 'mouse' && hasStarted && call === undefined) {
        const hit = camera.pick(...at(e), slack(e))
        canvas.classList.toggle('is-over', ['room', 'painting', 'phone'].includes(hit.kind))
      }
      return
    }
    const now = at(e)
    if (gesture?.isTap && Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) < 8) return
    if (gesture) gesture.isTap = false
    if (!hasStarted) return
    if (pointers.size === 1) camera.drag(now[0] - was[0], now[1] - was[1])
    else {
      const other = [...pointers].find(([id]) => id !== e.pointerId)[1]
      const before = Math.hypot(was[0] - other[0], was[1] - other[1])
      const after = Math.hypot(now[0] - other[0], now[1] - other[1])
      camera.stop()
      if (before > 4) camera.move(clamp(after / before, 0.5, 2), (now[0] + other[0]) / 2, (now[1] + other[1]) / 2, (now[0] - was[0]) / 2, (now[1] - was[1]) / 2)
    }
    pointers.set(e.pointerId, now)
  })
  const lift = e => {
    if (!pointers.delete(e.pointerId)) return
    if (pointers.size === 0) {
      camera.isHeld = false
      const quick = performance.now() - gesture.when < 600
      if (e.type === 'pointerup' && gesture.isTap && quick) tap(e)
      gesture = undefined
    }
  }
  canvas.addEventListener('pointerup', lift)
  canvas.addEventListener('pointercancel', lift)
  canvas.addEventListener('wheel', e => {
    e.preventDefault()
    if (!hasStarted) return
    const step = e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? 400 : 1
    camera.zoomBy(clamp(-e.deltaY * step * (e.ctrlKey ? 0.012 : 0.0028), -1.2, 1.2), ...at(e))
  }, { passive: false })

  const choose = dir => {
    if (place.kind !== 'world') return
    const lit = place.windows
    chosen = chosen < 0 ? (dir > 0 ? 0 : lit.length - 1) : (chosen + dir + lit.length) % lit.length
    if (!isClose()) goView(hotelView(place))
    const room = tree.room(place, lit[chosen].number)
    card(depthText(place.path), say('room', { n: lit[chosen].number }), story.met[room.guest?.id] ? nameOf(room) : '', story.isRinging(room) ? say('hintPhone') : '', [[say('start'), () => go(room), true], [say('back'), stepBack]])
  }
  addEventListener('keydown', e => {
    if (e.metaKey || e.altKey || e.ctrlKey) return
    if (e.key === 'Escape') {
      if (!$('book').hidden) return toggleBook(false)
      if (!$('languages').hidden) return toggleLanguages(false)
      if (!$('end').hidden) return hideEnd(), refresh()
      if (hasStarted) stepBack()
      return
    }
    if (e.target !== canvas && e.target !== document.body) return
    if (!hasStarted) {
      if (e.key === 'Enter' || e.key === ' ') begin(true)
      return
    }
    const center = [renderer.width / 2, renderer.height / 2]
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') choose(1)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') choose(-1)
    else if (e.key === '+' || e.key === '=') camera.zoomBy(0.5, ...center)
    else if (e.key === '-') camera.zoomBy(-0.5, ...center)
    else if (e.key === 'Enter' || e.key === ' ') $('acts').querySelector('.main')?.click()
    else return
    e.preventDefault()
  })

  $('start').addEventListener('click', () => begin(true))
  $('home').addEventListener('click', () => {
    call = undefined
    camera.stop()
    jump(tree.root)
  })
  $('sound').addEventListener('click', () => {
    audio.turn(!audio.isOn)
    speak()
    save()
  })
  $('book-open').addEventListener('click', () => toggleBook($('book').hidden))
  $('book-close').addEventListener('click', () => toggleBook(false))
  $('language').addEventListener('click', () => toggleLanguages($('languages').hidden))
  $('end-stay').addEventListener('click', () => {
    hideEnd()
    refresh()
    canvas.focus()
  })

  // A postcard is what is on the screen, on a card, for whoever may save files here.
  window.claude?.use?.('downloads').then(downloads => {
    if (!downloads) return
    $('postcard').hidden = false
    $('postcard').addEventListener('click', async () => {
      const k = 3
      const c = document.createElement('canvas')
      c.width = renderer.width * k + 60
      c.height = renderer.height * k + 60
      const x = c.getContext('2d')
      x.fillStyle = '#ffe9d2'
      x.fillRect(0, 0, c.width, c.height)
      x.imageSmoothingEnabled = false
      x.drawImage(canvas, 30, 30, renderer.width * k, renderer.height * k)
      const blob = await new Promise(done => c.toBlob(done, 'image/png'))
      try {
        await downloads.save({ filename: `hotel-crepusculo-${place.key || 'dusk'}.png`, data: blob })
      } catch {
        // The viewer said no.
      }
    })
  }).catch(() => {})

  // ---- address ----
  const addressOf = node => (node.path.length === 0 ? '' : `r${node.path.join('-')}${node.kind === 'world' ? '-in' : ''}`)
  let address = ''
  const follow = () => {
    const wanted = decodeURIComponent(location.hash.slice(1))
    if (wanted === address) return false
    const m = /^r(\d+(?:-\d+)*)(-in)?$/.exec(wanted)
    const node = m ? tree.find(m[1].split('-').map(Number)) : undefined
    if (node === undefined) return false
    address = wanted
    camera.stop()
    jump(m[2] && node.kind === 'room' && !node.painting.isHidden ? tree.inside(node) : node)
    return true
  }
  const note = () => {
    const now = addressOf(place)
    if (now === address) return
    address = now
    try {
      history.replaceState(null, '', now === '' ? location.pathname + location.search : `#${now}`)
    } catch {
      // Some frames keep their address to themselves.
    }
  }
  addEventListener('hashchange', () => {
    if (follow() && !hasStarted) begin(false, true)
  })

  // ---- each frame ----
  let before = performance.now()
  let slow = 0
  let frames = 0
  let settled = 0
  let isDue = true
  const look = dt => {
    const now = camera.place()
    if (now !== place) {
      place = now
      chosen = -1
      settled = 0
      if (call !== undefined && call.room !== place) {
        call = undefined
        audio.hangUp()
      }
      main.dataset.side = place.kind === 'room' && place.side < 0 ? 'right' : 'left'
      story.deepest = Math.max(story.deepest, place.kind === 'world' ? place.path.length : place.world.path.length)
      refresh()
      note()
    }
    settled += dt
    if (place.kind === 'room' && place.guest !== undefined && settled > 0.35 && story.met[place.guest.id]?.at.includes(place.key) !== true) {
      story.meet(place)
      shown = ''
      refresh()
      save()
    } else if (chosen < 0) refresh()
  }
  const frame = now => {
    requestAnimationFrame(frame)
    const dt = Math.min(0.1, (now - before) / 1000)
    const isStill = !camera.isMoving && pointers.size === 0 && Math.abs(dawnGoal - dawn) < 1e-3
    // Resting, thirty pictures a second are plenty.
    if (isStill && now - before < 31 && !isDue) return
    before = now
    isDue = false
    if (!calm.matches) time += dt
    if (dawn < dawnGoal) dawn = Math.min(dawnGoal, dawn + dt / 15)
    camera.step(dt)
    if (hasStarted) look(dt)
    for (const palette of allPalettes()) palette.setDawn(dawn)
    const from = performance.now()
    renderer.draw(camera.view, time + 7, { ringing: story.ringing, dawn, isAwake: story.isAwake })
    // Bigger dots, if this computer finds it hard work.
    slow = slow * 0.94 + (performance.now() - from) * 0.06
    if (++frames > 90 && slow > 24 && density > 0.45) {
      density *= 0.72
      frames = 0
      measure()
    }
    audio.follow(place, { story, view: camera.view, vw: renderer.width, dawn, t: time + 7 })
  }

  speak()
  measure()
  new ResizeObserver(() => {
    measure()
    isDue = true
  }).observe(main)
  if (saved.place !== undefined || location.hash.length > 1) {
    if (saved.place && location.hash.length < 2) location.hash = saved.place
    if (follow()) begin(false, true)
  }
  requestAnimationFrame(frame)

  window.claude?.hot?.snapshot?.(() => ({ ...story.save(), lang, place: hasStarted ? address : undefined }))
  /** For tests and for the curious. */
  window.hotel = { get cost() { return slow }, tree, camera, story, renderer, audio, go, visit, get place() { return place }, get dawn() { return dawn }, setTime(t) { time = t } }
  document.documentElement.dataset.ready = 'true'
}

if (window.claude?.hot?.ready) window.claude.hot.ready(data => start(data ?? {}))
else start(window.claude?.hot?.data ?? {})
