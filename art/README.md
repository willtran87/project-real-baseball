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

Known limit: images from a pack don't appear inside the canvas broadcast (the tale of
the tape keeps its generated crests there).
