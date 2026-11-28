# Art packs

Drop your own images here to replace the game's generated art. List them in
`pack.json`, with paths relative to this folder. Anything you don't list keeps its
generated art, so you can replace one portrait or all of it.

```json
{
  "portraits": { "commissioner": "portraits/commissioner.png" },
  "photos":    { "brawl": "photos/brawl.jpg" },
  "crests":    { "pilgrims": "crests/pilgrims.svg" }
}
```

| Kind | Keys | Shape |
|---|---|---|
| `portraits` | `commissioner`, `owner`, `coach`, `rival`, `kessler`, `ump` | 120×140 bust (6:7), shown at 56–110 px |
| `photos` | `brawl`, `batflip`, `ejection`, `bunt`, `gavel`, `trophy`, `devil`, `celebrate`, `slump`, `hiddenball`, `rain`, `scandal`, `ump`, `argue`, `mound`, `slide`, `dirtkick`, `boo` | 240×150 (8:5), newspaper photos |
| `crests` | team ids: `pilgrims`, `lumberjacks`, `senators`, `crabs`, `mirage`, `gators`, `monks` | 40×46, shield-shaped works best |

PNG, JPG, SVG and WebP all work. Art packs load only when the game is served over
http (for example `node tools/serve.js`), not when `index.html` is opened as a file.
Two-tone ink-on-paper art fits the rest of the game best (see `docs/ART_DIRECTION.md`).

## Broadcast players

Drawings of ballplayers replace the code-drawn figures in the TV broadcast, pose by pose:

```json
{
  "players": {
    "stand":  { "front": "players/stand-front.png", "back": "players/stand-back.png", "mask": "players/stand-mask.png" },
    "run":    { "side": "players/run-side.png", "front": "players/run-front.png", "back": "players/run-back.png" },
    "ready":  { "back": "players/ready-back.png" },
    "bat":    { "front": "players/bat-front.png" }
  }
}
```

- **Poses:** `stand`, `ready` (a fielder set for the pitch), `run`, `jog` (falls back to `run`), `bat`,
  `swing`, `follow`, `windup`, `throw`, `crouch` (the catcher), `slide`, `brawl`, `argue`, `thumb`,
  `safe`, `cheer`, `kick`. A pose you don't draw keeps the generated figure.
- **Views:** `front` (facing the camera), `back`, `side` (running across the screen, **facing right**;
  the game mirrors it for runners going left). A missing view falls back to `front`.
- **Size:** draw each figure feet-down at the bottom edge of the image, about 1:2 width to height
  (e.g. 80×160). The game scales it to the scene; transparent PNG or WebP.
- **Team colours:** add a `mask` (white where the jersey is, transparent elsewhere; or `mask-front`,
  `mask-back`, `mask-side` per view) and the jersey takes each team's colour. Without a mask the
  drawing is used as-is for both teams, so draw neutral uniforms.

Known limit: newspaper photos, portraits and crests from a pack don't appear inside the canvas
broadcast (the tale of the tape keeps its generated crests there).
