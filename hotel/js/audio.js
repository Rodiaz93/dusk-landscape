// The sound of the place, made as it goes along: a slow piece of music for each world, whatever a guest is
// playing, the weather, and a telephone that gets clearer the nearer you are to it.

import { hashText, rng } from './rand.js'

const hz = note => 440 * 2 ** ((note - 69) / 12)
const MODES = {
  dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
  ionian: [0, 2, 4, 5, 7, 9, 11], phrygian: [0, 1, 3, 5, 7, 8, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10],
}

// Root, mode, beats a minute, chords as scale steps, how often a note falls, and the air.
const WORLDS = {
  dusk: { root: 50, mode: 'dorian', bpm: 58, chords: [0, 5, 2, 6], busy: 0.3, bell: 'box', air: ['low', 420, 0.05] },
  salt: { root: 52, mode: 'lydian', bpm: 50, chords: [0, 1, 4, 0], busy: 0.26, bell: 'glass', air: ['band', 900, 0.016] },
  sea: { root: 43, mode: 'mixolydian', bpm: 54, chords: [0, 6, 3, 0], busy: 0.24, bell: 'box', air: ['wave', 520, 0.12] },
  jungle: { root: 45, mode: 'dorian', bpm: 76, chords: [0, 0, 3, 6], busy: 0.42, bell: 'wood', air: ['band', 3800, 0.012], chirps: 0.6 },
  desert: { root: 52, mode: 'phrygian', bpm: 60, chords: [0, 1, 0, 6], busy: 0.28, bell: 'pluck', air: ['low', 600, 0.05] },
  city: { root: 53, mode: 'aeolian', bpm: 66, chords: [0, 3, 6, 2], busy: 0.34, bell: 'keys', air: ['high', 1500, 0.035] },
  reef: { root: 48, mode: 'lydian', bpm: 46, chords: [0, 4, 1, 0], busy: 0.24, bell: 'glass', air: ['low', 240, 0.16], drips: 0.5 },
  clouds: { root: 57, mode: 'ionian', bpm: 62, chords: [0, 3, 4, 5], busy: 0.36, bell: 'box', air: ['low', 700, 0.045] },
  moon: { root: 49, mode: 'lydian', bpm: 40, chords: [0, 0, 1, 0], busy: 0.16, bell: 'glass', air: ['low', 120, 0.1] },
  aurora: { root: 47, mode: 'aeolian', bpm: 48, chords: [0, 5, 3, 4], busy: 0.24, bell: 'glass', air: ['band', 700, 0.03] },
  volcano: { root: 38, mode: 'phrygian', bpm: 56, chords: [0, 0, 1, 5], busy: 0.22, bell: 'pluck', air: ['low', 110, 0.4] },
  fields: { root: 55, mode: 'ionian', bpm: 68, chords: [0, 3, 0, 4], busy: 0.34, bell: 'pluck', air: ['band', 4300, 0.008], chirps: 0.4 },
}

/** What each act sounds like, if it sounds like anything. */
const PLAYERS = {
  cello: 'cello', violin: 'violin', accordion: 'accordion', guitar: 'pluck', trumpet: 'trumpet', piano: 'keys',
  type: 'typewriter', mend: 'tick', sew: 'machine', iron: 'steam', radio: 'static', sweep: 'broom', juggle: 'wood', chess: 'tick',
}
const LOUD = new Set(['cello', 'violin', 'accordion', 'pluck', 'trumpet', 'keys'])

export class Audio {
  constructor(context) {
    this.context = context
    this.isOn = false
    this.biome = undefined
    this.player = undefined
    this.dawn = 0
    this.step = 0
    this.next = 0
    if (context !== undefined) this.build()
  }

  /** The clock. A film can set `at` to write its sound ahead of time. */
  get now() {
    return this.at ?? this.context.currentTime
  }

  turn(isOn) {
    this.isOn = isOn
    if (isOn && this.context === undefined) {
      const Context = window.AudioContext ?? window.webkitAudioContext
      if (Context === undefined) return
      this.context = new Context()
      this.build()
      this.timer = setInterval(() => this.tick(), 90)
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.context.suspend()
        else if (this.isOn) this.context.resume()
      })
    }
    if (this.context === undefined) return
    if (isOn) this.context.resume?.()
    this.master.gain.setTargetAtTime(isOn ? 1.9 : 0, this.now, 0.25)
  }

  build() {
    const c = this.context
    const gain = (value, to) => {
      const g = c.createGain()
      g.gain.value = value
      g.connect(to)
      return g
    }
    const limit = c.createDynamicsCompressor()
    limit.threshold.value = -14
    limit.ratio.value = 6
    limit.connect(c.destination)
    this.master = gain(0, limit)
    const echo = c.createConvolver()
    echo.buffer = this.hall(3.6)
    echo.connect(gain(0.5, this.master))
    this.echo = echo
    // The hotel's own music, which a wall takes the top off.
    this.wall = c.createBiquadFilter()
    this.wall.type = 'lowpass'
    this.wall.frequency.value = 3000
    this.wall.connect(this.master)
    this.wall.connect(echo)
    this.music = gain(0.5, this.wall)
    this.roomGain = gain(0, this.master)
    this.roomGain.connect(echo)
    this.weather = gain(1, this.master)
    this.fx = gain(0.6, this.master)
    this.fx.connect(echo)

    const noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate)
    const data = noise.getChannelData(0)
    const r = rng(12)
    for (let i = 0; i < data.length; i++) data[i] = r() * 2 - 1
    this.noise = noise
    const air = c.createBufferSource()
    air.buffer = noise
    air.loop = true
    this.airFilter = c.createBiquadFilter()
    this.airGain = gain(0, this.weather)
    air.connect(this.airFilter)
    this.airFilter.connect(this.airGain)
    air.start()
    const lfo = c.createOscillator()
    lfo.frequency.value = 0.11
    this.airSwell = gain(0, this.airGain.gain)
    lfo.connect(this.airSwell)
    lfo.start()

    // Two small bells and a hammer between them.
    this.ringFilter = c.createBiquadFilter()
    this.ringFilter.type = 'lowpass'
    this.ringFilter.frequency.value = 500
    this.ringGain = gain(0, this.ringFilter)
    this.ringFilter.connect(this.master)
    this.ringFilter.connect(gain(0.6, echo))
    const hammer = c.createGain()
    hammer.gain.value = 0.5
    hammer.connect(this.ringGain)
    const beat = c.createOscillator()
    beat.type = 'square'
    beat.frequency.value = 19
    beat.connect(gain(0.5, hammer.gain))
    beat.start()
    for (const [f, v] of [[1245, 0.12], [1568, 0.12], [2495, 0.05], [3730, 0.024]]) {
      const o = c.createOscillator()
      o.frequency.value = f
      o.connect(gain(v, hammer))
      o.start()
    }
  }

  hall(seconds) {
    const c = this.context
    const buffer = c.createBuffer(2, c.sampleRate * seconds, c.sampleRate)
    const r = rng(5)
    for (let side = 0; side < 2; side++) {
      const data = buffer.getChannelData(side)
      let low = 0
      for (let i = 0; i < data.length; i++) {
        const u = i / data.length
        low += (r() * 2 - 1 - low) * (0.7 - u * 0.6)
        data[i] = low * (1 - u) ** 3 * 0.5
      }
    }
    return buffer
  }

  // ---- one note ----
  tone(when, note, length, to, { type = 'sine', gain = 0.1, attack = 0.01, release = 0.3, detune = 0, cut, sweep, wobble = 0 } = {}) {
    const c = this.context
    const o = c.createOscillator()
    o.type = type
    o.frequency.value = hz(note)
    o.detune.value = detune
    const g = c.createGain()
    g.gain.setValueAtTime(0, when)
    g.gain.linearRampToValueAtTime(gain, when + attack)
    g.gain.setTargetAtTime(gain * 0.7, when + attack, length / 2)
    g.gain.setTargetAtTime(0, when + length, release / 3)
    if (wobble > 0) {
      const v = c.createOscillator()
      v.frequency.value = 5.2
      const d = c.createGain()
      d.gain.setValueAtTime(0, when)
      d.gain.linearRampToValueAtTime(wobble, when + length * 0.6)
      v.connect(d)
      d.connect(o.detune)
      v.start(when)
      v.stop(when + length + release)
    }
    if (cut !== undefined) {
      const f = c.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.setValueAtTime(cut, when)
      if (sweep !== undefined) f.frequency.exponentialRampToValueAtTime(sweep, when + length * 0.5)
      o.connect(f)
      f.connect(g)
    } else o.connect(g)
    g.connect(to)
    o.start(when)
    o.stop(when + length + release + 0.05)
  }

  hiss(when, length, to, { gain = 0.1, type = 'bandpass', freq = 2000, q = 1, to: end } = {}) {
    const c = this.context
    const s = c.createBufferSource()
    s.buffer = this.noise
    s.loop = true
    const f = c.createBiquadFilter()
    f.type = type
    f.Q.value = q
    f.frequency.setValueAtTime(freq, when)
    if (end !== undefined) f.frequency.exponentialRampToValueAtTime(end, when + length)
    const g = c.createGain()
    g.gain.setValueAtTime(0, when)
    g.gain.linearRampToValueAtTime(gain, when + Math.min(0.02, length / 4))
    g.gain.setTargetAtTime(0, when + length * 0.3, length / 4)
    s.connect(f)
    f.connect(g)
    g.connect(to)
    s.start(when, (when * 1.37) % 3)
    s.stop(when + length * 1.6)
  }

  play(voice, when, note, length, to, loud = 1) {
    const g = loud
    if (voice === 'box') {
      this.tone(when, note + 12, 0.1, to, { gain: 0.07 * g, attack: 0.003, release: 2.4 })
      this.tone(when, note + 31, 0.05, to, { gain: 0.014 * g, attack: 0.002, release: 0.7 })
    } else if (voice === 'glass') {
      this.tone(when, note + 12, 0.4, to, { gain: 0.05 * g, attack: 0.05, release: 4 })
      this.tone(when, note + 24, 0.3, to, { gain: 0.012 * g, attack: 0.09, release: 3, detune: 7 })
    } else if (voice === 'wood') {
      this.tone(when, note + 12, 0.03, to, { gain: 0.12 * g, attack: 0.002, release: 0.34 })
      this.tone(when, note + 40, 0.01, to, { gain: 0.03 * g, attack: 0.001, release: 0.08 })
    } else if (voice === 'pluck') {
      this.tone(when, note, 0.05, to, { type: 'triangle', gain: 0.13 * g, attack: 0.003, release: 1.6, cut: 2600, sweep: 500 })
      this.tone(when, note + 12, 0.02, to, { gain: 0.03 * g, attack: 0.002, release: 0.7 })
    } else if (voice === 'keys') {
      this.tone(when, note, 0.2, to, { type: 'triangle', gain: 0.1 * g, attack: 0.005, release: 2, cut: 1900, sweep: 700 })
      this.tone(when, note + 12, 0.08, to, { gain: 0.035 * g, attack: 0.003, release: 1.1 })
      this.tone(when, note + 19, 0.04, to, { gain: 0.012 * g, attack: 0.003, release: 0.6 })
    } else if (voice === 'cello') {
      this.tone(when, note - 12, length, to, { type: 'sawtooth', gain: 0.075 * g, attack: 0.16, release: 0.5, cut: 760, wobble: 16 })
      this.tone(when, note - 12, length, to, { type: 'triangle', gain: 0.06 * g, attack: 0.12, release: 0.5, detune: 4 })
    } else if (voice === 'violin') {
      this.tone(when, note + 12, length, to, { type: 'sawtooth', gain: 0.042 * g, attack: 0.12, release: 0.4, cut: 2300, wobble: 20 })
    } else if (voice === 'accordion') {
      for (const d of [-7, 8]) this.tone(when, note + 7, length, to, { type: 'square', gain: 0.022 * g, attack: 0.05, release: 0.16, cut: 1700, detune: d })
      this.tone(when, note - 5, length, to, { type: 'square', gain: 0.02 * g, attack: 0.05, release: 0.16, cut: 900 })
    } else if (voice === 'trumpet') {
      this.tone(when, note + 7, length, to, { type: 'sawtooth', gain: 0.05 * g, attack: 0.05, release: 0.2, cut: 700, sweep: 2400, wobble: 9 })
    } else if (voice === 'pad') {
      this.tone(when, note, length, to, { type: 'triangle', gain: 0.034 * g, attack: length * 0.4, release: length * 0.8, cut: 900 })
      this.tone(when, note, length, to, { type: 'sawtooth', gain: 0.01 * g, attack: length * 0.5, release: length * 0.8, cut: 520, detune: 9 })
    }
  }

  // ---- the piece ----
  scale(world, degree) {
    // In the morning every mode turns major.
    const mode = MODES[this.dawn > 0.5 ? 'ionian' : world.mode]
    const octave = Math.floor(degree / 7)
    return world.root + mode[degree - octave * 7] + octave * 12
  }

  tick(until = this.now + 0.32) {
    if (this.context === undefined || this.biome === undefined || (!this.isOn && this.at === undefined)) return
    if (this.next < this.now - 0.5) this.next = this.now + 0.05
    while (this.next < until) {
      this.bar(this.next)
      this.next += 30 / WORLDS[this.biome].bpm
      this.step += 1
    }
  }

  bar(when) {
    const world = WORLDS[this.biome]
    const beat = 30 / world.bpm
    const step = this.step % 32
    const chord = world.chords[Math.floor(step / 8)]
    const r = rng(hashText(`${this.key}/${Math.floor(this.step / 32) % 6}/${step}`))
    if (step % 8 === 0) {
      for (const d of [0, 2, 4]) this.play('pad', when, this.scale(world, chord + d), beat * 8, this.music, 1)
      this.play('pad', when, this.scale(world, chord) - 12, beat * 8, this.music, 1.3)
    }
    // A tune that leans on the chord, and leaves room.
    const strong = step % 4 === 0
    if (r() < world.busy * (strong ? 1.7 : step % 2 ? 0.55 : 1)) {
      const degree = chord + (strong ? r.pick([0, 2, 4, 7]) : r.pick([0, 1, 2, 4, 5, 7, 8]))
      this.play(world.bell, when, this.scale(world, degree) + (world.root < 47 ? 12 : 0), beat * 2, this.music, 0.7 + r() * 0.5)
    }
    if (world.chirps !== undefined && r() < world.chirps * 0.3) this.chirp(when + r() * beat, r)
    if (world.drips !== undefined && r() < world.drips * 0.4) this.tone(when + r() * beat, 74 + r() * 20, 0.02, this.weather, { gain: 0.02, attack: 0.004, release: 0.12, sweep: undefined })
    if (this.dawn > 0.6 && r() < 0.22) this.chirp(when + r() * beat, r)

    const { player } = this
    if (player === undefined) return
    if (LOUD.has(player)) {
      const slow = player === 'cello' || player === 'violin' || player === 'trumpet'
      const spot = slow ? step % 4 === 0 || (step % 4 === 2 && r() < 0.4) : r() < 0.62
      if (spot) {
        const degree = chord + r.pick(slow ? [0, 2, 4, 5, 7] : [0, 2, 4, 7, 9, 5])
        const low = world.root < 47 ? 12 : 0
        this.play(player, when, this.scale(world, degree) + low, beat * (slow ? (step % 4 === 0 ? 3.4 : 1.8) : 1.2), this.roomGain, 1.2)
      }
    } else if (player === 'typewriter') {
      for (let i = 0; i < 3; i++) if (r() < 0.6) this.hiss(when + i * beat / 3, 0.03, this.roomGain, { gain: 0.24, freq: 2600 + r() * 900, q: 2 })
      if (step % 16 === 15) this.tone(when, 91, 0.02, this.roomGain, { gain: 0.09, attack: 0.002, release: 0.9 })
    } else if (player === 'tick') {
      this.hiss(when, 0.02, this.roomGain, { gain: step % 2 ? 0.16 : 0.24, freq: step % 2 ? 3100 : 2300, q: 7 })
    } else if (player === 'machine') {
      if (step % 8 < 5) for (let i = 0; i < 6; i++) this.hiss(when + i * beat / 6, 0.02, this.roomGain, { gain: 0.1, freq: 1500, q: 2 })
    } else if (player === 'steam') {
      if (step % 8 === 0) this.hiss(when, 1.2, this.roomGain, { gain: 0.06, type: 'highpass', freq: 4000 })
    } else if (player === 'static') {
      this.hiss(when, beat, this.roomGain, { gain: 0.035 + r() * 0.03, freq: 1200 + r() * 2600, q: 3 })
      if (r() < 0.14) this.tone(when, 76 + r() * 16, 0.4, this.roomGain, { gain: 0.012, attack: 0.1, release: 0.3 })
    } else if (player === 'broom') {
      if (step % 4 === 0) this.hiss(when, 0.6, this.roomGain, { gain: 0.09, freq: 2200, to: 900, q: 0.8 })
    } else if (player === 'wood' && r() < 0.6) this.play('wood', when, 62 + r() * 12, 0.1, this.roomGain, 0.6)
  }

  chirp(when, r) {
    const n = 2 + Math.floor(r() * 4)
    const base = 92 + r() * 12
    for (let i = 0; i < n; i++) this.tone(when + i * 0.085, base + (i % 2) * 2.4 + r(), 0.02, this.weather, { gain: 0.014, attack: 0.008, release: 0.09 })
  }

  // ---- where you are ----
  follow(place, { story, view, vw, dawn, t }) {
    if (this.context === undefined || (!this.isOn && this.at === undefined)) return
    const world = place.kind === 'world' ? place : place.world
    const { now } = this
    this.dawn = dawn
    if (world.biome !== this.biome || world.key !== this.key) {
      this.biome = world.biome
      this.key = world.key
      this.step = 0
      const [type, freq, level] = WORLDS[world.biome].air
      const f = this.airFilter
      f.type = type === 'low' || type === 'wave' ? 'lowpass' : type === 'high' ? 'highpass' : 'bandpass'
      f.frequency.setTargetAtTime(freq, now, 0.6)
      this.airGain.gain.setTargetAtTime(level * (type === 'wave' ? 0.6 : 1), now, 0.9)
      this.airSwell.gain.setTargetAtTime(level * (type === 'wave' ? 0.5 : 0.35), now, 0.9)
    }
    const isInside = place.kind === 'room'
    this.player = isInside && !(place.isSleeper && !story.isAwake) ? PLAYERS[place.guest?.act] : undefined
    // How big the window is on the screen decides how much of the room gets out, and in.
    const seen = isInside ? Math.min(1, (view.s * (view.node === place ? 240 : 3.2)) / vw) : 0
    const isAsleep = isInside && place.isSleeper && !story.isAwake
    this.wall.frequency.setTargetAtTime(isAsleep ? 420 : isInside ? 1100 : 3400, now, 0.35)
    this.music.gain.setTargetAtTime(isAsleep ? 0.22 : isInside ? (LOUD.has(this.player) ? 0.26 : 0.4) : 0.55, now, 0.5)
    this.roomGain.gain.setTargetAtTime(isInside ? 0.85 * seen : 0, now, 0.25)
    this.weather.gain.setTargetAtTime(isInside ? 0.34 : 1, now, 0.4)

    const near = story.nearness(place)
    const isBell = near > 0 && !this.isTalking && Math.sin(t * 1.6) > -0.2
    this.ringGain.gain.setTargetAtTime(isBell ? near * near * 0.36 + 0.03 : 0, now, 0.012)
    this.ringFilter.frequency.setTargetAtTime(near === 1 ? 5200 : near > 0.4 ? 1500 : 640, now, 0.2)
  }

  // ---- the telephone ----
  get isReady() {
    return this.context !== undefined && (this.isOn || this.at !== undefined)
  }

  pickUp() {
    this.isTalking = true
    if (!this.isReady) return
    this.hiss(this.now, 0.05, this.fx, { gain: 0.5, freq: 1300, q: 1 })
    this.voice(0.35)
  }

  /** The morning, heard down a wire: no words, only the way it goes up and down. */
  voice(after = 0.05) {
    if (!this.isReady) return
    const r = rng(Math.floor(this.now * 1000))
    let when = this.now + after
    const n = 6 + Math.floor(r() * 7)
    let note = 67
    for (let i = 0; i < n; i++) {
      note = Math.max(62, Math.min(76, note + r.pick([-3, -2, 0, 2, 3, 5])))
      const length = 0.07 + r() * 0.13
      this.tone(when, note, length, this.fx, { type: 'triangle', gain: 0.13, attack: 0.02, release: 0.07, cut: 700, sweep: 1500 })
      when += length + 0.03 + (r() < 0.2 ? 0.16 : 0)
    }
  }

  hangUp() {
    this.isTalking = false
    if (!this.isReady) return
    this.hiss(this.now, 0.06, this.fx, { gain: 0.5, freq: 900, q: 1 })
    this.tone(this.now + 0.02, 84, 0.02, this.fx, { gain: 0.05, attack: 0.002, release: 0.6 })
  }

  /** Fifteen seconds of it getting light. */
  sunrise() {
    if (!this.isReady) return
    const start = this.now + 0.6
    const chord = [50, 57, 62, 66, 69, 74, 78, 81]
    chord.forEach((note, i) => {
      this.tone(start + i * 1.1, note, 13 - i * 1.1, this.fx, { type: 'triangle', gain: 0.055, attack: 3, release: 5, cut: 500, sweep: 2600 })
    })
    const run = [62, 66, 69, 74, 76, 78, 81, 86]
    for (let i = 0; i < 22; i++) {
      const u = i / 21
      this.play('box', start + 2 + u * u * 1.5 + u * 10.5, run[(i * 3) % 8] + (i > 13 ? 12 : 0), 0.4, this.fx, 0.5 + u * 0.7)
    }
    const r = rng(9)
    for (let i = 0; i < 16; i++) this.chirp(start + 6 + r() * 11, r)
  }
}
