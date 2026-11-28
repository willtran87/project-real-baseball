# Art brief: broadcast player sprites

For an illustrator. The game draws its TV-broadcast players in code; drawings listed in
`art/pack.json` replace them pose by pose (format in `art/README.md`). This brief is what to draw.

## The look

- Clean modern sports illustration: confident shapes, a limited palette, fine outlines in a darker
  shade of each colour (not black), one soft shadow side. Think editorial sports illustration, not
  photoreal and not cartoon.
- Athletic proportions: about 6½–7 heads tall.
- Neutral uniform (white jersey and pants) so the jersey **mask** can recolour it per team; dark socks,
  black cleats, a cap. No team logos or real-world marks.
- Must read at small sizes: players appear about 50–110 px tall on screen.

## Technical

- One PNG (or WebP) per pose and view, transparent background, **feet on the bottom edge**, centred,
  about **160 px tall × 80 px wide** (drawn larger is fine; keep the 1:2 box).
- Side views face **right**. The game mirrors them.
- For each image, a matching **mask**: white where the jersey and sleeves are, transparent elsewhere.

## The set, in priority order

| # | Pose | Views | Seen when |
|---|---|---|---|
| 1 | `stand` | front, back | Fielders between pitches, coaches, umpires |
| 2 | `ready` | back | Fielders set for each pitch (knees bent, glove forward) |
| 3 | `run` | side, front, back | Every runner and fielder chasing a ball |
| 4 | `bat` | front | The batter waiting for the pitch |
| 5 | `swing` | front | Contact |
| 6 | `windup`, `throw` | back | The pitcher (seen from behind in the main camera) |
| 7 | `crouch` | front | The catcher |
| 8 | `slide` | side | Plays at a base |
| 9 | `brawl`, `argue`, `thumb`, `safe` | front | Fights, managers, umpire calls |

The first four cover most frames. Deliver those, try them in the game, then commission the rest.
