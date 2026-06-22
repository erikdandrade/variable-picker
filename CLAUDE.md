# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start the Vite dev server (component sandbox at the served URL).
- `npm run build` — type-check with `tsc` then produce a production build with `vite build`.
- `npm run preview` — serve the built `dist/` output.

There is no test runner, linter, or formatter configured. `tsc` (strict mode) is the only static check and runs as part of `build`.

## Architecture

This is a vanilla TypeScript + Vite sandbox for a single UI feature: a slash-command **tool picker** embedded in a message-input field. There is no framework — everything is hand-rolled DOM manipulation.

Despite the repo/package name `variable-picker`, the current code is a **Tool Picker** (the older `variable-picker.ts` / `variable-data.ts` were replaced by `tool-picker.ts` / `tool-data.ts`). Treat "tool" as the current domain noun.

### Render flow

`index.html` → `src/main.ts` mounts `createMessageInput()` into `#message-input-mount`. That's the entire app entry path.

The feature is split across three files with a clear ownership boundary:

- **`src/components/message-input.ts`** — owns the `contenteditable` editor, caret/selection management, inserting tool "chips" at the caret, and committing the composed line into a list of "rules". It instantiates one `ToolPicker` and passes `insertTool` as the insert callback. Note `saveSelection()`/`savedRange`: the editor's selection must be captured *before* the picker steals focus, then restored when inserting a chip.
- **`src/components/tool-picker.ts`** — the `ToolPicker` class: a stateful, two-view popover (`root` = search + connector list; `connector` = tools for one connector). It renders by clearing and rebuilding `innerHTML` on every state change, manages its own `history` stack for back-navigation and slide animations, and positions itself relative to the caret rect or trigger button (`positionNear`). Closing is handled by a global click listener that uses `e.composedPath()` (not `e.target`) because `render()` detaches clicked nodes via `innerHTML = ''` before the click event finishes propagating.
- **`src/components/tool-data.ts`** — the static data layer. `CONNECTORS` and `TOOLS` are derived from terse literal arrays; tool `id`s are generated as `${connectorId}/${slug}` and tools inherit their connector's `name` + `logo`. Edit the `TOOL_ROWS` / `CONNECTORS` arrays to change available tools, not the derived exports.

### Styling

- `src/styles/_tokens.scss` defines all design tokens (colors, spacing, radii, shadows, typography) as SCSS variables. Use these tokens rather than hardcoding values.
- `src/styles/main.scss` imports tokens and holds all component styles. CSS class names follow a loose BEM convention (`.picker__item--connector`, `.msg-field__editor`).
- External CDN dependencies are loaded via `@import url(...)` in `main.scss`: **Inter** (Google Fonts) and **Font Awesome 6.5** (icons are referenced as `fa-solid fa-*` class names in component templates).

### Assets

Connector logos live in `src/assets/connectors/*.svg` and are imported as URL modules in `tool-data.ts` (Vite resolves the import to a served URL). Adding a connector means adding its SVG here and a `CONNECTORS` entry referencing the import.
