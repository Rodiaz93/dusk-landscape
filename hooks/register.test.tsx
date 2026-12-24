import type { ThemeSetArgs } from 'claude-code'
import { expect, test } from 'claude-code/testing'

import { problems, theme } from './register'
import { LANDSCAPE, PANORAMA } from './scene'

const BAND = {
  hasSurvey: false,
  isCollapsed: false,
  isWorking: false,
  maxRows: 20,
  bodyColumns: 90,
  scroll: { top: 0, bodyRows: 20, contentRows: 0 },
  view: {},
}

const mountBand = (surface: 'desktop' | 'mobile' | 'vscode', props = BAND) =>
  ({ plugin: 'dusk-landscape', surface, component: 'AbovePrompt', props }) as never

test('the landscape draws above the message box in the apps', async ($, on) => {
  on('ui.panes', () => ({ value: [] }))
  for (const surface of ['desktop', 'mobile', 'vscode'] as const) {
    const ui = await $.ui.mount(mountBand(surface))
    expect(await ui.find({ type: 'Svg' })).toBeDefined()
    await ui.unmount()
  }
})

// Without it the desktop app loads the markup as an image and paints nothing.
test('both drawings declare the SVG namespace', async () => {
  for (const art of [LANDSCAPE, PANORAMA]) {
    expect(art.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
  }
})

test('the strip steps aside while the pane is open', async ($, on) => {
  const pane = { id: 'dusk-landscape', title: '', isShown: true, isFocused: false, isPlaced: true }
  on('ui.panes', () => ({ value: [pane] }))
  const ui = await $.ui.mount(mountBand('desktop'))
  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  await ui.unmount()
})

test('/landscape opens the pane, and the pane draws', async ($, on) => {
  const opened: string[] = []
  on('ui.open', (_, e) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })
  await $.command.run({ command: 'landscape', args: '' } as never)
  expect(opened).toEqual(['dusk-landscape'])

  const ui = await $.ui.mount({
    plugin: 'dusk-landscape',
    surface: 'desktop',
    component: 'Pane',
    requestId: 'dusk-landscape',
    props: { ...BAND, title: 'Dusk landscape', isFocused: false, placement: 'dock' },
  } as never)
  expect(await ui.find({ type: 'Svg' })).toBeDefined()
  await ui.unmount()
})

test('the palette has no contrast problems', async () => {
  expect(problems).toEqual([])
})

const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

test('starting a session applies the colors and message style, with no backdrop', async ($, on) => {
  const sets: ThemeSetArgs[] = []
  // Nothing sits beneath the plugin: these hooks stand for the engine.
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'landscape' } }))
  on('theme.set', (_, e) => {
    sets.push(e)
    return { value: { isDrawn: true, requestId: 'theme' } }
  })

  await $.session.start(START)

  expect(sets.length).toBe(1)
  expect(sets[0]?.colors).toEqual(theme)
  expect(sets[0]?.overrideColorScheme).toBe('dark')
  expect(sets[0]?.backdrop).toBeUndefined()
  expect(Object.keys(sets[0]?.style ?? {})).toEqual(['UserMessage'])
})

test('a build that refuses message styles still gets the colors', async ($, on) => {
  const sets: ThemeSetArgs[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'landscape' } }))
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
})
