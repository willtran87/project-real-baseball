# Putting Unwritten online

The game is plain static files (no server code, no build), so any static host works. The two
easiest routes, both free:

## GitHub (recommended: backup, history, checks and hosting in one place)

1. Create a **private** repository on GitHub (e.g. `unwritten`). Private repos can still publish Pages
   on paid plans; on a free plan make the repo public or use itch.io below for the playable build.
2. In this folder:
   ```
   git remote add origin https://github.com/<your-name>/unwritten.git
   git push -u origin main
   ```
3. Repository **Settings → Pages → Source: GitHub Actions**.
4. The `pages` workflow (`.github/workflows/pages.yml`) publishes the game on every push to `main`:
   `https://<your-name>.github.io/unwritten/`. It copies only the game files, not the tools.
5. The `check` workflow runs the fast checks (tests, CSS, lint) on every push. The browser checks
   still run locally with `npm run check`.

## itch.io (good for sharing a playtest link)

1. Make a zip of the game files only:
   `index.html manifest.webmanifest sw.js js/ css/ fonts/ icons/ art/ audio/`
2. On itch.io: **Create new project → Kind: HTML**, upload the zip, tick **"This file will be played
   in the browser"**, set the viewport to 1280×860 and enable **fullscreen button** and
   **mobile friendly**.
3. Set visibility to **Restricted** (or a password) for a private playtest link.

## Before sharing a link

- Run `npm run check`.
- Bump the cache name in `sw.js` (e.g. `unwritten-v18`) so returning players get the new version.
- Send testers `docs/PLAYTEST.md`'s questions along with the link; ask them to press
  **Playtest report** on the title screen when they finish and paste the result back to you.
