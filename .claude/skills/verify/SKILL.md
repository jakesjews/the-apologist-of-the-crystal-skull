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

## Auth / email flows

- The proxy auth wall (sessions + basic auth) is dev-mode bypassed;
  verify it with `pnpm build && node_modules/.bin/next start -p 3001`.
- Without `RESEND_API_KEY`, emails print to the server log
  (`[email fallback …]`) — grep the task output file for magic links
  and notification contents.
- Server actions can be driven with curl for probes: fetch the page
  HTML, grab the `$ACTION_ID_…` hidden-input name, and POST it as
  `multipart/form-data` (`curl -F '$ACTION_ID_…=' -F 'id=…' …`).
- Turnstile test keys live in `.env.local` (sitekey `1x…AA` passes
  any token; secret `2x…AA` fails everything).
- Local DB: `postgres://localhost:5432/apologist_dev`, started via
  `pg_ctl -D /opt/homebrew/var/postgresql@18`; seed with
  `node --env-file=.env.local scripts/setup-db.mjs`.

## Gotchas

- `/play` calls the AI APIs (needs keys from `.env.local`); the home
  page works without them.
