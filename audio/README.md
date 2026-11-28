# Audio packs

Drop recordings here to replace the game's synthesized sounds. List them in `pack.json`, with
paths relative to this folder. Anything you don't list keeps its synthesized sound.

```json
{
  "sounds": {
    "crack": ["bat-crack-1.mp3", "bat-crack-2.mp3"],
    "glove": "glove-pop.mp3",
    "crowd": "crowd-loop.mp3",
    "roar": "crowd-roar.mp3",
    "organ": "organ-charge.mp3"
  },
  "volume": { "crowd": 0.5, "organ": 0.7 }
}
```

- **Several files** for one sound are alternate takes, picked at random each time (good for the bat
  crack, the glove pop and umpire calls, which repeat all game).
- **`crowd`** is special: a seamless loop that replaces the noise bed under the game. Its volume
  rises with the tension.
- **Sound names:** `crack` (bat), `glove`, `slide`, `roar` (big moment), `swell` (crowd rising),
  `boo`, `groan`, `organ`, `kazoo` (your dugout's antics), `whistle` (ejection), `thud` (a hit
  batter), `chime`, `ding`, `stinger`, `tension`, `gavel`, `type`, `sting`, and `crowd` (the loop).
- **Formats:** MP3, OGG, WAV and M4A all work (whatever the browser can decode). Keep one-shots
  short (under a second) and trimmed tight at the start, or they will feel late.
- Packs load only when the game is served over http (for example `node tools/serve.js`).
- Use recordings you have the rights to: your own, or licensed (for example CC0 sound libraries).
