import type { ThemeSetArgs } from 'claude-code'
import { expect, test } from 'claude-code/testing'

import { problems, theme } from './register'
import { LANDSCAPE } from './scene'

test('the landscape draws on both app surfaces', async $ => {
  for (const surface of ['desktop', 'mobile'] as const) {
    const ui = await $.ui.mount({
      plugin: 'dusk-landscape',
      surface,
      component: 'Backdrop',
      props: { scene: 'dusk-landscape', plugin: 'dusk-landscape@synced', glass: false },
    })
    expect(await ui.find({ type: 'Svg' })).toBeDefined()
    await ui.unmount()
  }
})

// Without it the desktop app loads the markup as an image and paints nothing.
test('the landscape declares the SVG namespace', async () => {
  expect(LANDSCAPE.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
})

test('the palette has no contrast problems', async () => {
  expect(problems).toEqual([])
})

const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

test('starting a session applies the colors, backdrop and message styles', async ($, on) => {
  const sets: ThemeSetArgs[] = []
  // Nothing sits beneath the plugin: these hooks stand for the engine.
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('theme.set', (_, e) => {
    sets.push(e)
    return { value: { isDrawn: true, requestId: 'theme' } }
  })

  await $.session.start(START)

  expect(sets.length).toBe(1)
  expect(sets[0]?.colors).toEqual(theme)
  expect(sets[0]?.overrideColorScheme).toBe('dark')
  // The name the Backdrop hook answers to: a mismatch leaves the art undrawn.
  expect(sets[0]?.backdrop?.scene).toBe('dusk-landscape')
  expect(Object.keys(sets[0]?.style ?? {}).sort()).toEqual([
    'AssistantMessage',
    'ToolUse',
    'UserMessage',
  ])
})

test('a build that refuses message styles still gets the colors', async ($, on) => {
  const sets: ThemeSetArgs[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.log', () => ({ value: undefined }))
  on('theme.set', (_, e) => {
    sets.push(e)
    return e.style === undefined
      ? { value: { isDrawn: true, requestId: 'theme' } }
      : { deny: 'style is not supported' }
  })

  await $.session.start(START)

  expect(sets.length).toBe(2)
  expect(sets[1]?.style).toBeUndefined()
  expect(sets[1]?.colors).toEqual(theme)
  expect(sets[1]?.backdrop?.scene).toBe('dusk-landscape')
})
