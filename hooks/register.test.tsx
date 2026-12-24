import { expect, test } from 'claude-code/testing'

import { problems } from './register'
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
