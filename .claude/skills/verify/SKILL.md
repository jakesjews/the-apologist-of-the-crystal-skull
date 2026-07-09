---
name: verify
description: Build, launch, and drive The Apologist to verify changes at the browser surface.
---

# Verifying The Apologist of the Crystal Skull

## Launch

- `pnpm dev` may fail: the corepack pnpm shim can be broken
  (`Cannot find module .../corepack/v1/pnpm/.../pnpm.mjs`).
  Use `node_modules/.bin/next dev` directly instead.
- Dev server comes up on http://localhost:3000 in well under a second
  (Turbopack). `.env.local` is loaded automatically.

## Drive

- Surface is the browser. Use the claude-in-chrome tools against
  http://localhost:3000.
- Home page (`app/page.tsx`) is the movie-selection docket; clicking a
  docket entry client-side navigates to `/play?movie=<id>`. The custom
  movie form `router.push`es to `/play?movie=custom&title=...`.
- Client-side navigation preserves the JS context, so you can stash
  references on `window` (e.g. `window.__probe = document.querySelector('audio')`)
  before clicking a Link and inspect them after navigation — useful for
  proving unmount cleanup actually ran.
- Audio: background music on the home page is a DOM `<audio>` element
  (components/docket-theme.tsx); check `paused`, `loop`, `currentTime`
  advancing. Autoplay is allowed on localhost in this Chrome profile.

## Gotchas

- `/play` calls the AI APIs (needs keys from `.env.local`); the home
  page works without them.
