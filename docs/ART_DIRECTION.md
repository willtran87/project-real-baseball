# Unwritten — Art Direction

**One sentence:** a 1970s scorebook, a tabloid front page, and a GM's case file, all lying on the same desk.

Every screen is a *physical object*: the notebook (your rules), the newspaper (consequences), the dossier (scouting), the scoreboard (the game), the corkboard (research and rivals). If a new element can't be described as a physical object on that desk, it probably doesn't belong.

## Inks (one meaning each)

| Ink | Token | Means |
|---|---|---|
| Red pencil | `--red` | Your rules, ire, anything *you* did to someone |
| Blue ballpoint | `--blue` | Notes, analysis, consequences, echoes |
| Highlighter | `--hi` | Discoveries: combos, confirmations, new entries |
| Typewriter black | `--ink` | Anything official: league notices, the rulebook, headlines |
| Scoreboard gold | `--gold` | The game state: runs, runners, malice on the board |

## Type

| Role | Face | Use |
|---|---|---|
| Headlines | Playfair Display 900 | Newspaper heads, screen titles, big numbers |
| Typewriter | Special Elite | Labels, card titles, official documents, scoreboard names |
| Handwriting | Permanent Marker | Annotations only, never body text. Short phrases, tilted. |
| Body & numbers | IBM Plex Sans | Everything readable. All numbers use `tabular-nums`. |

Type scale: 11 · 12.5 · 14.5 · 17 · 22 · 30 · 48 · 92 px.

## Surfaces

- **Paper** (`--paper`) is the page: ruled lines, a red margin, a grain texture.
- **Card** (`--card`) is anything lying on the page: index cards, clippings, dossiers. A 1px warm border and a 2px offset shadow. No soft drop shadows; things are flat paper.
- **Newsprint** (`--news`) is reserved for newspaper content and is cooler and grayer than the notebook.
- **Field** (`--field`) is reserved for the scoreboard and broadcast.

## Rules

- **Props are seasoning:** at most one tape strip, paperclip or coffee ring per screen region.
- **Rotation is subtle:** −2° to +2° for pinned items; 0° for anything you read at length.
- **Stamps** (BANNED, CHASED!, CLOSED) are the only elements allowed to be loud, and they animate in once.
- **Illustrations are two-tone halftone** (ink plus paper), never full color. Team colors appear only in crests, uniforms and scoreboard accents.
- **Motion** has a physical cause: things slam, slide, flip or turn like paper. Everything has a reduced-motion fallback (fade, or nothing).
- **Night mode** is a stadium at night, not inverted paper: chalkboard surfaces, light ink, and the field glows. Paper that has to stay paper (newsprint, printouts) keeps its day inks but dims to lamplight; the research board becomes a dark drafting sheet.
- **The sketch filter** (`.sketchy`) is only for newspaper pictures. On hard-edged art the wobble tears the outlines.

## Motion tokens

Four durations and four curves, shared by CSS (`--dur-*`, `--ease-*`) and the canvas (`UW.MOTION`). Pick by what the thing physically does:

| Token | Duration | Curve | Use it for |
|---|---|---|---|
| snap | 120 ms | `--ease-snap` | Hover, tooltips, the outgoing half of a page change |
| settle | 320 ms | `--ease-settle` | Cards, modals, broadcast cards and the tale of the tape sliding in |
| slam | 450 ms | `--ease-slam` (overshoots) | Stamps, the gavel, the umpire's call |
| drift | 900 ms+ | `--ease-drift` | Ambient motion: steam, blinking, idle portraits, parallax |

Big moments get **impact**: a 60–130 ms hit-stop and a faint flash on contact, a camera push-in on home runs, and a screen jolt on brawls and ejections. In reduced motion the same moments become short cross-fades and still frames.

## Team style tiles

Each team has a kit (`UW.KITS` in `js/art3.js`): a home uniform in the team color (pinstripes for the Pilgrims and Senators), a gray away uniform trimmed in the team color, a cap, a lettering style, and the scoreboard skin you see at their park. The live versions are in Settings → Style guide.

| Team | Lettering | Home | Their scoreboard | Motto |
|---|---|---|---|---|
| Pilgrims | Serif | Blue pinstripes, black cap | Black and gold | Since before you were born |
| Lumberjacks | Slab (typewriter) | Orange, black cap | Wood brown and amber | Timber! |
| Senators | Serif | Teal pinstripes, navy cap | Navy and parchment | Order. Decorum. Bunts. |
| Crabs | Script (marker) | Gold, gold cap | Deep teal and gold | Pinch hitters |
| Mirage | Block (sans) | Pink, plum cap | Plum and amber | Now you see us |
| Gators | Block (sans) | Green, dark green cap | Swamp green and gold | Bite first |
| Monks | Serif | Violet, indigo cap | Indigo and gold | Silence is a strategy |
| You | Typewriter | Red pinstripes | The default broadcast bug | — |

## The papers

Which paper covers a game depends on what happened (`UW.ART.paperFor`):

| Paper | When | Look |
|---|---|---|
| **The Daily Box Score** (broadsheet) | Clean games, most wins | Serif masthead, double rule, two columns with a drop cap, a pull quote |
| **The Daily Screamer** (tabloid) | Any incident, a ban, or 120+ ire | Red masthead, italic sans, an all-caps sans headline, a yellow kicker |
| **The [City] Courier** (the rival town's paper) | A loss to a team whose rivalry is 40+ | Italic serif masthead, a rule in their color, a gloating kicker |

Headline size climbs with severity (`sev1`–`sev3`). Newsprint wears through the season (yellowing, a fold crease, a coffee ring that stays in the same place for that save).

## The world shows your choices

- **You** (`UW.ART.manager`): five looks, from clean-cut to sunglasses and a toothpick, based on malice, rules written about you and villainy.
- **The desk**: trophies on the shelf, a Hall of Shame clipping pinned to the corkboard for every front page, cease-and-desist letters stacking by the fax, and a coffee that goes from steaming to cold (with rings multiplying) as you sour.
- **The rulebook**: red-pen strike-throughs on banned rules, tally marks for every use, sticky notes in the margin, and a page edge that thickens with every rule written about you.

## Characters and cameras (v11)

- **Players** are built from jointed limbs with consistent proportions: thigh 14, shin 13, upper arm 12, forearm 11 (scene units). Light comes from the sun at upper right (one shadow down-left, shading on the right of the torso) or from two light towers at night (two shadows, a warm rim light).
- **Newspaper photos** put every person on one jointed figure (`pl` and `POSE` in `js/art2.js`): add a pose there rather than drawing a new body. Halftone fills need paper underneath, or they turn to mud on a dark background.
- **Portraits** are busts on their own colored card, each with a silhouette you can read at thumbnail size: the commissioner tall and narrow with a bow tie, the owner wide in a three-piece suit, the coach in a red windbreaker, the rival in a turtleneck and shades, the beat writer in a fedora, the umpire in his chest protector.
- **Cameras**: CAM 1 center field (default), CAM 3 high home (balls in play), the blimp (series openers), CAM 5 dugout (your bench, on big ire spikes). Cuts are hard, with a small camera label; replays hide the score bugs.
- **Parks** have a color grade each, applied over the whole frame at 8–12% strength. Never more: the kits still have to read.
- **Seasons** have a palette: fresh in the early weeks, amber in September, cool in the offseason. The office wall, the paper tint and the turf all follow it.
- **Lettering** (`UW.ART.lettered`) is reserved for three words: CHAMPIONS, FIRED and CLOSED FOREVER.

## The ballpark and its people (v12)

- **Broadcast figures (since v16.1):** clean sports illustration rather than halftone: about 6½ heads tall, each part outlined in a darker shade of its own color, one soft shadow side matching the light. Never flat gray shading. The newspaper illustrations keep the two-tone halftone look.
- **Who's on the field from CAM 1:** pitcher, catcher, umpire (masked), batter, on-deck hitter, the four infielders, two base coaches, runners, and sometimes the bullpen and the mascot. Outfielders only appear in CAM 3.
- **CAM 1's ballpark** is built from one curve, `wallY(x)` in js/broadcast.js: seats, fans, signs, dugouts and the dirt track all follow it, so move the curve and not the parts. It is painted in cached layers (`bowlSeats`, `bowlFans`, `bowlFront`), and only the fan layers move. Fielders wait in the `knees` and `hip` poses from js/figure.js.
- **CAM 3's ballpark** (`highStadium` in js/broadcast.js) never moves, so it is drawn once per park, light, season and crowd size, then reused every frame. The crowd is dimmed on purpose: the players have to stand out from it.
- **Player faces** (`UW.FX.playerFace`): everything is measured from the jaw width, so the cap, hair, beard and shading fit any head. The same player always gets the same face.
- **Mascots** are original critters in the home team's color, drawn as plush costumes with inked outlines; they hold a sign, never speak.
- **Still sets** (the dugout, the view from the blimp, CAM 3's park) are drawn once into an offscreen layer with `still()` or a cache like it; only what moves is drawn each frame.
- **Type:** the condensed sans (`--f-cond`) is for numbers and labels in tight spaces (scoreboards, the tabloid, stat labels). It never sets body text.
- **High contrast** drops texture, props and the sketch filter, and draws every edge in black. Anything new must stay legible there (`node tools/contrast.js` checks it).

## Pictures on the paperwork (v20)

- **Rule plates** (`ART.ruleArt` in js/art2.js) are pages from an old field manual: ink plus one spot color, the color of the rule's kind. They use the newspaper figure (`pl`), but in flat color. Our side wears the spot color and the other side is halftone grey, so you can always tell who is annoying whom. A new rule needs a new plate.
- **Sealed things** are brown envelopes with a wax seal: rules not found yet (`ART.sealed`) and combinations not found yet.
- **Exhibits** (`ART.exhibit` in js/art3.js) are the one object a briefing is about, 96 × 72, standing on the desk line. A new event type needs one. At night they sit on a scrap of paper, because their outlines are ink.
- **The blueprint** (`ART.blueprint`) shows what you own in color and what you don't as a dashed proposal. Its numbers match the rows below it.
- **Card photos** (`ART.cardPhoto`): plain grey means unsigned.
- **Charts** are HTML, not SVG, so their labels keep their size on a phone. Red `#c2281d` is always malice, blue `#2b6cb0` is always everything else, and grey is the past or nothing. Every mark has a `data-tip`, and the game log table holds every number.

## The view from above, and things on shelves (v21)

- **The Manager view's ballpark** (`ART.ballpark` in js/art3.js) is drawn once per game. The bases sit exactly where `FX.field` runs its runners (home 120,172, first 175,120, second 120,65, third 65,120), and tools/live.js measures runners against those points: move one, move all three.
- **Players from above** (`ART.topman`) face `deg`, where 0 is right. Runners always face the next base. The fielding side, the batting side and the home crowd take their colors from `--fieldc`, `--batc` and `--homec`.
- **Trophies** (`ART.award`) stand on y 82 of a 100 × 116 sheet, on a shared plinth. The same drawing is the unlit outline, so shapes have to read without color. A new achievement needs one.
- **Office actions, daily opportunities and legacy perks** (`ART.actionArt`) are one 48 × 48 object each, ink outline and flat color. They sit on a scrap of paper at night. A new one needs a picture.
- **Paper stays paper at night:** contracts, draft cards and the calendar carry the day inks with them, like the newspaper does.

## Endings, player types and the team photo (v22)

- **Every season ending has a scene** (1200 × 260 in js/art3.js: `parade`, `firedDesk`, `runnersUp`, `missedOut`) and a lettered headline in its own color. Phones show only the middle, about x 370 to 830, so the story has to be told there.
- **Player types** (`ART.archArt`) follow the same rules as `ART.actionArt`: one 48 × 48 object, ink outline, flat color. They also run at 20 px in the batting order, so keep the outline simple. A new player type needs one.
- **The team photo** (`ART.teamPhoto`) and the fielding diagram (`ART.alignment`) use `UW.FX.playerFace`, so a player looks the same everywhere.

## Ways to play, and tables that fit (v23)

- **Every choice on the title screen has a picture** (`ART.playArt`): team styles, modes, coaches, ladder rungs and scenarios. Same rules as `ART.actionArt`. A new scenario, rung or coach needs one, keyed by its id. Coaches also show as plain silhouettes until they are earned, so give each a distinct outline.
- **How it works** (`ART.howPanel`) is three comic panels, 150 × 100: write the rule, he loses it, you score.
- **Wide tables sit in a `.fit` wrapper** and fold by the width of their card, not the window (`@container` rules in css/style.css). Give each number cell a `data-l` label, because the header row disappears when the table folds.
- **Text on the notebook cover** is light on dark in every mode, high contrast included.

## The dugout panel, the Arms Race and the bracket (v24)

- **In-game buttons** use `ART.playArt` too, keyed by the id in `UW.PLAYS`, `UW.SIGNALS` or `UW.MANAGE`. They are shown as small as 28 px, so keep each to one object. A new call, signal or move needs one.
- **Unavailable moves** lose their color, not their contrast: gray picture, muted text, dashed edge. Never fade the text, because it says when the move opens.
- **The Arms Race** (`armsHTML`) is one open book, and both pages stay paper at night. Stamps go on the picture, never over a rule's name.
- **The bracket** names each round with `UW.roundName`. Don't write "Championship Series" by hand: the first playoff round is a semifinal. It doesn't show who won the other semifinal until you've won yours.

## The lab, scouting notes and small windows (v25)

- **Research topics** use `ART.playArt('lab_' + id)`. A new topic needs one. The thread between two cards means the second needs the first, so it is drawn only when that is true (`.leads`).
- **Scouting notes** use `ART.playArt('intel_' + kind)`, one per kind of note in `intelHTML`.
- **Owner's goals** show progress in `goalsHTML`. A new goal in `UW.OWNER_GOALS` needs an entry there. The bar only fills completely when the goal is met.
- **The newspaper window** picks its photo from the headline with `ART.photoKind`.
- **Jerseys** squeeze a long team name to the width of the chest. Don't shorten it.
- **Small windows** open with `.winhead`: a picture, the title and one sentence.

## Decisions, postgame and photo mode (v26)

- **Decisions** are laid out by `decisionHTML`. A new kind passed to `ask()` needs a headline and an emblem per answer in `CALLS`, and a scene `call_<kind>` beside the rulebook plates in `art2.js`. Our players wear the red, theirs are halftone grey.
- **On phones** a decision takes the place of the controls. **On tablets** the controls and the decision come straight after the broadcast.
- **Invented rules** are drawn by `ART.hybrid(a, b)`. `ART.ruleArt` finds the two parents in the rule's description, so keep the "equal parts A and B" wording.
- **The ledger** splits notes that start with an amount from the rest. A new kind of note can get an emblem in `NOTE_ART`.
- **Photo mode** never draws graphics. A new camera must check `B.photo.on` and call `photoFrame` before it draws any. The viewfinder is left out of the saved file.

## The scorebook, the race and the clippings (v27)

- **Scorer's marks** come from `ART.scoreMark(entry)` and are printed by CSS from `data-m`, so the log's text stays plain. New play-by-play wording must be understood by `UW.BCAST.classify`, or the line gets no mark.
- **Colour in the log:** green is a hit for you, red is a hit for them, blue is a free base, grey is an out.
- **Headlines** go through `headlineHTML`, which prints curly quotes and keeps a score on one line. Everything stored in a save uses the same quotes (`UW.curl`). Text that carries tags goes through `UW.print`.
- **Clippings** follow the width of their card, not of the screen.
- **People are found by name** in news and records, so a new player must go through `UW.distinctName`.

## The keyboard, the header and the season in pictures (v28)

- **Focus survives a redraw** because `focusSel` finds the same control again by its `id` or `data-` attributes. Give every new control attributes that tell it apart from its neighbors.
- **Panels that redraw during a game** go through `setHTML`, which leaves them alone when nothing changed. Otherwise the keyboard and the screen reader lose their place.
- **Windows** take their name from their first heading, so give each one a heading.
- **Objects drawn in SVG** have no `click()`. The key handler calls `onClick` for them.
- **What the page remembers about a career** (picked rule, projection, assistant notes, last replay) is reset in `clearDesk`. Add new ones there.
- **A kept front page** gets its picture from its headline (`ART.shamePhoto`), so the two always agree.
- **"Quiet" stories** need a quiet game: check `quiet(rep)` in `art3.js` before adding a calm line.
- **Playfair's number sign** is hairline thin. Headlines say "No. 2".

## Art packs and print (v13)

- **Art packs** (`art/pack.json`) can replace portraits, newspaper photos and crests. Supplied art should follow the rules above: two-tone ink on paper, the portrait card shape (6:7), the photo shape (8:5).
- **Print** keeps the paper and drops the desk: no tabs, buttons, props or shadows; rule cards and photos never split across pages.
- **The broadcast package** (lower thirds, the inning wrap, captions) sits bottom-left and bottom-right, clear of the score bug and the pitcher bug; `tools/motion.js` checks that no two overlap.

## Variety (v14)

- Anything a player sees after every game (photos, pundit lines, story paragraphs, routine headlines) needs at least four versions, chosen deterministically (by date or game, never the engine's RNG). `node tools/season.js` flags anything that shows in more than a quarter of a season's games.
