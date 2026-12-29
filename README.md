# Unwritten

*A sabermetrics simulator for antagonism.*

**Play it: [https://willtran87.github.io/project-real-baseball/](https://willtran87.github.io/project-real-baseball/)**

You're the GM of a bad baseball team. Your new coach has a theory: baseball's unwritten rules aren't etiquette, they're mechanics you can exploit. Research them, assign them to the right players, make the big calls during games, and stay ahead of a league that adapts to you, copies you, plays dirty back, and keeps rewriting its rulebook to stop you. Do it for as many seasons as the owner will put up with you.

![Unwritten title screen](docs/screenshots/title.png)

| Front Office | Live Broadcast |
| :---: | :---: |
| ![Unwritten Front Office screen showing matchup, rivalry, daily actions, and Commissioner Harlan Vale heat gauge](docs/screenshots/office.png) | ![Unwritten live TV broadcast view showing the baseball diamond, scoreboard, and crowd signs](docs/screenshots/broadcast.jpg) |
| *Scout matchups, run office schemes, and track League Heat* | *Pitch-by-pitch TV broadcast with Malice Runs and dugout tilt* |

## Running it

Play it online at https://willtran87.github.io/project-real-baseball/, open `index.html` in a browser, or serve it with `node tools/serve.js` (http://localhost:8765; needed for art and audio packs). There's no build step. Saves live in `localStorage`; Settings → Saves can download a backup, and the last three autosaves of each slot can be restored.

- In game: `1`–`3` pick a decision, `Space` pauses, `S` steps, 🔈 toggles sound (off by default).
- Three save slots, a daily challenge, league codes, the ladder, scenarios, a story campaign, careers and a Hall of GMs.
- Difficulty: Rookie / General Manager (the intended challenge) / Commissioner's Nightmare.

## Checking it

**`npm run check`** runs everything (about 7 minutes); `npm run check:quick` runs the fast part (tests, CSS, lint).

| Check | Command | What it proves |
|---|---|---|
| Unit tests | `npm test` | 53 tests: engine invariants, replay determinism, careers, scenarios, league standings, what each option promises, saves (including injection cleaning, punctuation and autosave history), the pressure point, brawl rates, the box score against the scoreboard, the play reader, and a full season through a stubbed DOM |
| Code lint | `npm run lint` | ESLint: undefined and shadowed names, fall-through, dead code |
| CSS consistency | `node tools/lint-css.js` | Design tokens for radius, fonts and rotation |
| Contrast | `node tools/contrast.js` | WCAG text contrast on every screen, day, night and high contrast |
| Layout | `node tools/layout.js` | Every screen at 390, 768, 1024 and 1440 px: overflow, clipped text, empty cards, controls hidden in sideways-scrolling boxes |
| Behavior | `npm run verify` | Sound, touch, keyboard, print, screen readers, clips, backups, a second season |
| At the desk | `npm run desk` | Keyboard focus, windows, desk objects, replays, Ironman, one career's leftovers in another, two tabs |
| Broadcast motion | `node tools/motion.js` | Each big broadcast moment at real speed: contact sheets, overlay collisions, frame cost |
| Live game | `npm run live` | Real games: runners stay on the base paths; every ball in play reaches the play camera |
| Balance | `node tools/balance.js 200 full` | Win and playoff rates by play style, with margins (`ONLY=learner,villain`, `BAL='{"knee":15}'`) |

Also: `node tools/season.js` (plays a season through the UI and reports repetition), `node tools/shoot.js` (screenshots of every screen; `--baseline`/`--diff`), `node tools/review.js` (a review sheet), `node tools/css-dedupe.js`, `node tools/icons.js`. Browser checks need `npx playwright install chromium`.

## Files

| File | What's in it |
|---|---|
| `js/data.js`, `js/text.js` | Content: rules, archetypes, combos, research, teams, scenarios; play-by-play and flavor text |
| `js/engine.js` | Season state and the plate-appearance sim: moments, malice attribution, adaptation, the Commissioner, umpires, tilt. No DOM. Exposes `UW.hooks` |
| `js/events.js`, `js/career.js`, `js/extras.js`, `js/meta.js` | Between-game events; careers, money, trades, saves; managing, showdowns, the pressure point, weather, cards, packs; assistant, story, codes, ladder |
| `js/fx.js` | The Manager view's field, faces, synthesized sound and audio packs |
| `js/art.js`, `js/art2.js`, `js/art3.js` | Procedural SVG illustration; art packs (`art/`) |
| `js/figure.js` | The broadcast's ballplayer figure (`UW.FIG`) |
| `js/broadcast.js` | The canvas TV broadcast: the projected field, both cameras, plays, graphics |
| `js/ui.js`, `js/ui-league.js` | The screens: title, office, plan, notebook and the live game; the League, Team and between-game screens |
| `docs/` | `ART_DIRECTION.md`, `PLAYTEST.md`, `HOSTING.md`, `ART_BRIEF.md`, `AUDIO_SOURCES.md` |
| `.github/workflows/` | `check` (fast checks on every push) and `pages` (publishes the game to GitHub Pages) |

What changed, version by version: **[CHANGELOG.md](CHANGELOG.md)**.

## A season

- **Start:** pick a philosophy (Villain, Analyst or Machiavellian), or one of 8 **scenarios**. Seasons are 15 or 30 games, played as 3-game series.
- **Office (2 actions a day):**
  - Film Study
  - Scout (one trigger per visit)
  - Interview Free Agents
  - Clubhouse Meeting
  - Talk Trash
  - Lobby
  - Dig Through the Archives
  - Make Nice With the Umpire
- **Before each series:** a press conference whose quote carries into game 1.
- **Planning help:** Intel (counters, carryover, marked men, desensitization), tonight's umpire and his grudge, and "Run the numbers" (40-game projection).
- **Events:** hearings, objectors, trade demands, the All-Star break, deadline-day offers, sponsors, documentaries, truce offers.
- **In games:** the GM's call (13 kinds of moments), 3 coach signals (+1 each time you chase their starter), your tilt against theirs, live malice runs, an animated field, and a pitcher face that reddens, sweats and steams.
- **Postgame:** the malice breakdown by rule, plus bans, investigations, combos, confirmed hypotheses, rules learned from opponents, level-ups and achievements.

## The systems

| System | How it works |
|---|---|
| **Malice runs** | Every walk, hit, wild pitch and error is compared against a calm pitcher with no tricks. The excess share is credited to malice. |
| **Hypotheses** | Newly researched rules have a hidden true strength (×0.80–×1.25), revealed after 3 uses in games. |
| **Rule mastery** | Rules level up with use. At Lv3, specialize once: Refined (+15 deniability) or Amplified (+25% ire). |
| **Combos** | 13 total, including 4 three-rule combos. The archives can reveal hints. |
| **Adaptation** | Teams and the league get desensitized to the triggers you use. Each series, the opponent counters your favorite. |
| **Copycats** | Overuse a rule and the whole league uses it on your pitchers. |
| **Opponents play dirty** | Each team has its own tactics, used more often as rivalry grows. They raise **your** tilt (more strikeouts and errors). Ice Men dampen it. Get hit with an undiscovered rule 3 times and you learn it. |
| **Nemeses** | Opposing starters keep a history with you. Enough history and he becomes your nemesis. |
| **Umpire memory** | Umpires carry grudges between games: less patience, and a bigger strike zone at 50+. Apologizing or sending a fruit basket helps. |
| **The Commissioner** | Fines at 60 heat, an investigation and hearing at 70, a ban at 100. Each ban raises his **vendetta** (+10% heat each). One loophole per banned rule. Bans persist across seasons, but sometimes get repealed in the offseason. |
| **Crackdowns** | Random league campaigns: a pace crackdown, Sportsmanship Week, an umpire-union statement, Let the Kids Play. |
| **Players** | Each has an age, contract, salary and mood. Mood shifts with results and with how you use him, and nudges his ratings. Ballplayers can turn into Showboats. Villains can burn out into Ice Men. Unhappy players demand trades. |
| **Money** | Revenue comes from gate (villainy), two fan factions (Faithful and Traditionalists) and sponsors with tastes. It's spent on payroll, free agents, trade cash, settlements and fines. |
| **Trades** | Each team puts 2 players on the block. Teams that hate you charge a rivalry tax, and at 80+ rivalry they won't talk to you. Trades close at the deadline (two-thirds of the way through the season). |
| **Careers** | Owner patience rises and falls with results; at zero you're fired. The **offseason** covers re-signing (famous and unhappy players ask for more), rookies, Veteran mentorship, training camp and legacy perks. Players age, develop and retire. Opposing pitchers move on, rivalries cool, and the league remembers. |
| **Achievements** | 20 achievements. Three of them unlock new free-agent archetypes: the Enforcer, the Mole and the Diva. |
| **Scenarios** | Clean Hands, Rule Maker, Worst to First, Public Enemy, The Long Con, The Choirboys, Personal Vendetta, The Inherited Mess. |
