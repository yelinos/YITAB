# ARCHITECTURE

## Overview

YITAB is a browser new-tab extension built with Vite + React. The extension overrides the browser’s new tab page and provides configurable widgets (search, background, icons, settings, etc.).

## Runtime Architecture

- **UI Runtime**: React renders the new-tab UI from `src/` and uses localStorage for user preferences.
- **Eventing**: `src/utils/eventbus.js` provides a lightweight DOM-based event bus used to broadcast refresh events when settings change.
- **Styling**: SCSS is used throughout `src/`, with large stylesheets split into smaller `@use`-composed parts to keep each file under the 600-line limit.

## Build & Packaging

- **Vite build output**: `vite build` emits static assets to `dist/`.
- **Extension packaging**: `vite.config.mjs` includes a `prepareBuilds` plugin that copies `dist/` into:
  - `build/chrome/` with `manifest/chrome.json` + `manifest/background.js` + `manifest/_locales/`
  - `build/firefox/` with `manifest/firefox.json` + `manifest/background.js`
- **Static assets**: `public/` is copied into `dist/` by Vite and is then included in both packaged builds.

## Key Directories

- `src/`: application source (React components, features, utilities, SCSS)
- `public/`: static files served from the root (icons, offline images)
- `manifest/`: browser extension manifests and background script
- `work-requirements/`: task tracking and work logs (process enforcement)

