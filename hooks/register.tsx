import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { LANDSCAPE, PANORAMA } from './scene'

const GROUND = '#0e0c0b' as const
const PANE = 'dusk-landscape'
const ALT = 'An orange sun setting behind dithered mountains'

export const { theme, problems } = makeColors({
  label: 'Dusk landscape',
  only: 'dark',
  roles: {
    // Stop 500 is the hover fill. The ink on these two is black, so hovering
    // lightens them: the default, a darker step, drops the ink under 4.5:1.
    accent: { seed: '#f26a2e', stops: { 500: '#e35900' } },
    danger: { seed: '#e5484d', stops: { 500: '#e84b50' } },
    success: '#6fa85a',
    warning: '#e0a030',
    pro: '#c58bd6',
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': GROUND,
        'surface-1': '#161211',
        'surface-2': '#1d1816',
        'surface-3': '#241e1b',
        'text-primary': '#f7ece5',
        'text-secondary': '#d3c3b9',
        'text-muted': '#a8968b',
      },
      // Strong borders are a tint of this; any darker and they fade on surface-3.
      stops: { 0: '#fffdfc' },
    },
  },
})

// No backdrop: the desktop app hides one behind the chat in use, so the landscape
// is a strip above the message box instead, where it also has its own room.
const LOOK: ThemeSetArgs = { colors: theme, overrideColorScheme: 'dark' }

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.log(unpainted)
    }

    try {
      await $.theme.set({
        ...LOOK,
        style: { UserMessage: { backgroundColor: '#3a1c10', color: '#ffe6d8' } },
      })
    } catch (error) {
      $.ui.log(String(error))
      await $.theme.set(LOOK)
    }

    await $.command.register({
      name: 'landscape',
      description: 'Open the whole landscape in a pane beside the chat',
    })

    return next(e)
  })

  on('command.run', { command: 'landscape' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Dusk landscape', backgroundColor: GROUND })
    $.ui.invalidate('ui.render')

    return { text: 'The landscape is open in a pane. Drag its tab to move it, or close it to bring the strip back.' }
  })

  on('ui.close', async ($, e, next) => {
    const closed = await next(e)
    $.ui.invalidate('ui.render')

    return closed
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, ($, e, next) => {
    if (e.surface === 'terminal') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    return <Svg source={PANORAMA} alt={ALT} />
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    // The terminal has no Svg, a survey needs the room, and one landscape is enough.
    if (
      e.surface === 'terminal' ||
      e.props.hasSurvey ||
      (await $.ui.panes()).some(pane => pane.id === PANE && pane.isPlaced)
    ) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    return <Svg source={LANDSCAPE} alt={ALT} />
  })
}
