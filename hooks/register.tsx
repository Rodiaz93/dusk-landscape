import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { LANDSCAPE } from './scene'

const GROUND = '#0e0c0b' as const

// Unique to this mod: its hook draws this scene and leaves any other alone.
const SCENE = 'dusk-landscape'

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

const LOOK: ThemeSetArgs = {
  colors: theme,
  overrideColorScheme: 'dark',
  // No blur: it would smear the pixels.
  backdrop: { scene: SCENE, glass: { blur: 0, tint: GROUND, opacity: 0.4 } },
}

// The ground's own color: unseen below the landscape, and it keeps words
// readable while they scroll over it.
const row = { backgroundColor: GROUND, radius: 10, paddingX: 10 } as const

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.log(unpainted)
    }

    try {
      await $.theme.set({
        ...LOOK,
        style: {
          UserMessage: { backgroundColor: '#3a1c10', color: '#ffe6d8' },
          AssistantMessage: { ...row, paddingY: 4 },
          ToolUse: row,
        },
      })
    } catch (error) {
      $.ui.log(String(error))
      await $.theme.set(LOOK)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (
      (e.surface !== 'desktop' && e.surface !== 'mobile') ||
      e.props.scene !== SCENE
    ) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    // Drawn alone, as an image or in a frame, so the markup must carry its xmlns.
    return <Svg source={LANDSCAPE} alt="An orange sun setting behind dithered mountains" isInteractive />
  })
}
