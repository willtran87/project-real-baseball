# Getting sounds for the audio pack

`audio/README.md` explains the pack format. This is what to look for, and where. Always check each
sound's license yourself before using it: CC0 (public domain) is simplest; CC-BY needs a credit line
(add one to the README); avoid "non-commercial" if you might ever sell the game.

## The short list (about 2 hours of work)

| Pack name | What to find | Takes | Notes |
|---|---|---|---|
| `crack` | wooden bat hitting a baseball | 3 | Trim so the crack starts at 0 ms |
| `glove` | ball into a leather glove ("pop") | 3 | Short, dull, no reverb |
| `crowd` | stadium crowd ambience, seamless loop | 1 | 30–60 s, no announcer, no music |
| `roar` | crowd cheer swelling | 2 | 2–3 s |
| `boo` | crowd booing | 1 | 2–3 s |
| `organ` | ballpark organ "charge" riff | 1 | Must be an original or licensed recording, not a copyrighted tune |
| `slide` | dirt slide / scrape | 1 | Under half a second |

## Where to look

- **Freesound.org:** filter **License → Creative Commons 0**. Search terms: "baseball bat hit",
  "glove catch", "stadium crowd loop", "crowd boo", "sliding dirt".
- **OpenGameArt.org:** filter by CC0 sound effects.
- **Sonniss "GDC Game Audio Bundle":** a large royalty-free library released yearly (check its license
  terms for your use).
- **Record your own:** a phone, a glove and a ball cover `glove`; a wooden spoon on a table makes a
  passable `crack` with a bit of EQ.

## After adding them

Serve the game (`node tools/serve.js`), turn sound on, play a few innings, and set each sound's volume
in `audio/pack.json` → `volume` so nothing is louder than the bat crack.
