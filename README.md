# dusk-landscape

A mod for Claude that draws a dithered, pixel-style sunset over mountains along the top of the window, with a matching warm dark palette. It draws in the Claude desktop and mobile apps, in sessions that load plugins. The terminal and code editors show no backdrop, so nothing changes there.

## Install

For every device signed in to your account, including cloud sessions opened on a phone:

1. Open [claude.ai/customize/plugins](https://claude.ai/customize/plugins).
2. Choose **Add**, then **Add marketplace**, and enter this repository as `Rodiaz93/dusk-landscape`.
3. Add **dusk-landscape**, then start a new session.

For one computer only, at the prompt of a terminal session:

```
/plugin install dusk-landscape --marketplace Rodiaz93/dusk-landscape
```

## What it changes

- **Backdrop:** the landscape, fixed to the top of the window.
- **Colors:** dark mode, with warm blacks and an orange accent.
- **Messages:** solid backgrounds, so words stay readable over the art.

To go back to the app's own look, turn the plugin off and start a new session.

## Development

`hooks/scene.ts` holds the drawing as one SVG string. Run `claude plugin validate .` and `claude plugin test .` after a change, and raise `version` in `.claude-plugin/plugin.json` so installed copies update.
