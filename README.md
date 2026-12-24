# dusk-landscape

A mod for Claude that draws a dithered, pixel-style sunset over mountains in a strip above the message box, with a matching warm dark palette. It draws in the Code tab of the Claude desktop app, in sessions that load plugins. The terminal shows no landscape, and the phone apps are untested.

## Install

For every computer signed in to your account, cloud sessions included:

1. Open [claude.ai/customize/plugins](https://claude.ai/customize/plugins).
2. Choose **Add**, then **Add marketplace**, and enter this repository as `Rodiaz93/dusk-landscape`.
3. Add **dusk-landscape**, then start a new session.

For one computer only, at the prompt of a terminal session:

```
/plugin install dusk-landscape --marketplace Rodiaz93/dusk-landscape
```

## What it changes

- **Landscape:** a strip above the message box, with room of its own, so it never covers a message.
- **Colors:** dark mode, with warm blacks and an orange accent.
- **Messages:** a dark orange bubble behind yours.

`/landscape` opens the whole mountain range in a pane, which you can move by its tab. The strip steps aside while the pane is open.

The landscape isn't a backdrop behind the chat because the desktop app hides one [in the chat you're using](https://github.com/anthropics/claude-code/issues/111720), or [when the system's transparency effects are off](https://github.com/anthropics/claude-code/issues/109853).

To go back to the app's own look, turn the plugin off and start a new session.

## Development

`hooks/scene.ts` holds the two drawings, the strip's and the pane's, as SVG strings. Run `claude plugin validate .` and `claude plugin test .` after a change, and raise `version` in `.claude-plugin/plugin.json` so installed copies update.
