# Changelog

Newest first. Balance tables from earlier versions are at the end.

## v28: a second audit, the keyboard, and the season in pictures

Three more reviews: one of what the game promises, one of what its screens say, one of long careers and saved games. Problems were checked against the code before they were fixed. Old saves keep loading. In a 150-season balance run, win rates stayed within the margin of error.

**Fixed: saves, careers and replays**

| Area | What was wrong |
|---|---|
| **Replays** | "Sim to end" or "Step" in a replay could give different answers than you did, and end on another score. Flipping auto-decide during a game broke its replay. You can now leave a replay at any time. |
| **One career at a time** | A new career could inherit the last one's autosaves, assistant notes, projection, replay and video clips. A rule card left picked up in one career could break the Game Plan tab in the next. |
| **Autosaves** | Restoring one written by an older version could freeze the page. |
| **Ironman** | Leaving mid-game counted the start of that game twice. |
| **Standings** | The "rival catches fire" crisis and the "Inherited Mess" scenario left the league with more wins than losses. |
| **Two tabs** | If you open the same career in two tabs, the game now warns you before one overwrites the other. |

**Fixed: things that didn't do what they said**

| Area | What was wrong |
|---|---|
| **Pitchers' personalities** | They were only a label. Each one now does something, and the card says what. |
| **Copycats** | They came back after a ban had stopped them. Now a ban ends it for good, and the league copies you sooner: some rules used to be banned long before anyone could copy them. |
| **Your rival's notebook** | It kept using rules the league had banned. |
| **After a homer** | A hitter told to put his head down still did his slow trot. His own rules are now one of the answers. |
| **Hit-and-run** | It could still turn into a double play with hard slides on. |
| **Daily challenge and league codes** | Two players with different unlocks got different leagues. |
| **Combinations and achievements** | "The Message" could never be completed. "Peer Reviewed" counted rules you hadn't tested. |
| **Numbers on the button** | Hearing fines, the umpire counter, the homer decision's ire, jersey income and the Showdown odds now match what happens. |
| **The ledger** | Research points and money from the Video Room, the Second Notebook, the Merch Empire and the Intern are now listed. |

**Fixed: what the papers say**

| Area | What was wrong |
|---|---|
| **Headlines** | A lost series was printed with the score backwards. The paper called loud games quiet, put brawls in the wrong inning, and blamed the bullpen for leads it never had. |
| **Quotes** | The newspaper's headline and main story still used straight quotes, which v27 had said were gone. |
| **Names** | Rules and teams you name keep their apostrophes. |

**Keyboard and screen readers**

| Area | What changed |
|---|---|
| **Windows** | They take the keyboard when they open, keep it, and give it back to the button you used. |
| **Redraws** | You stay on the control you were using. The lineup arrows stay with the player you're moving. |
| **The desk** | The notebook, phone, newspaper, corkboard, fax machine and mug work with Enter. |
| **Shortcuts** | Ctrl+1 to Ctrl+3 no longer answer a decision. Escape leaves Photo mode. |

**Redrawn**

| Area | What changed |
|---|---|
| **Header** | A strip with your coach, dials for villainy and clubhouse mood, payroll, and office actions as brass tokens. |
| **Rulebook** | Each rule has its own plate. Combinations are torn from the pictures of their rules, undiscovered ones are sealed envelopes, and the whole book prints. |
| **Season end** | The season's big nights as a page of photos. |
| **Yearbook** | Six signatures with faces, no line used twice, and photos that match their captions. |
| **Career** | The franchise wall has framed portraits, and season awards are listed by year. |
| **Offseason** | Contracts across the full width with each player's ratings, and the draft, mentors and camp below. |
| **Front office** | Lasting league changes are one short list instead of a daily notice. |

## v27: a logic audit, the scorebook and the playoff race

Three separate reviews of the rules, the career and the interface. Most of these bugs were reproduced before they were fixed; a few smaller ones were found by reading the code. Old saves keep loading. In a 150-season balance run, win rates stayed within the margin of error.

**Fixed: things that broke a game or a career**

| Area | What was wrong |
|---|---|
| **Replays** | A replay stopped at your first decision, and "Sim to end" could then give a different score. Replaying the last game of a season froze the page. |
| **Invented rules and rule packs** | A rule invented in one career showed up in the others, where inventing another could take 8 RP for nothing. Removing a rule pack could make a career impossible to open. |
| **Clubhouse messages** | A message about a player who had since left could block the career for good. Saves that are already stuck open again. |
| **Saving** | Each reload removed every apostrophe, quotation mark and "&" from headlines and quotes, and sent Eustace "Hawk" Pell home when he was tonight's umpire. |
| **Story mode** | The ending crashed if the Assistant GM was on. |
| **Morale** | The sports psychologist could wipe out clubhouse morale for the rest of the career. |

**Fixed: rules that didn't do what they said**

| Area | What was wrong |
|---|---|
| **League hearings** | They almost stopped after the first season. League crackdowns stopped for good after your second written rule. |
| **Calling it off** | "Cool It Down" and "Call off the dogs" lost one of their innings in away games. |
| **Your call** | Picked before the first pitch of an away game, it was used up and did nothing. |
| **Walk-offs and last outs** | The game now ends on the winning run, except on a homer. A question about the umpire no longer waits for you after the final out. |
| **While he plays** | The Instigator and the Villain kept working after they were ejected. Cross the Mound was skipped on the hitter's own homer in close games. |
| **Trades** | The trade-deadline offer always fell through. An even trade was refused while you were in debt. |
| **Season end** | A sweep or a challenge finished in the last game wasn't counted. Only your first title got a celebration. |
| **Paid for, not delivered** | Market Inefficiency, Friendly Agents, the Scouting Network, Composure Analytics and the Analytics Intern now start when you get them. Training camp no longer sells batting practice to pitchers. |
| **Settings and shortcuts** | "Live social feed" and "Farm system" can really be switched off. Ctrl+P no longer starts a game. The Assistant GM also works on quiet days. "New career" on the season-end page asks before it deletes the save. |
| **Exhibitions** | Closing the postgame page no longer opens a career office, and exhibitions no longer award achievements. |

**Redrawn**

| Area | What changed |
|---|---|
| **Play-by-play** | A scorebook: each play has its scorer's mark (6-3, F8, a backward K for a called third strike), and each half-inning has a bar with the crest, the score and the runs that came in. |
| **Box score** | Everyone who batted, including substitutes, with faces and totals that match the scoreboard. |
| **Playoff race** | Columns for all the teams, with the playoff line drawn between them. |
| **Press clippings** | A lead story and up to six more, each with its photo. |
| **Reactions, coach's notes** | Every #Unwritten account has its own face. The coach's notes show which step you're on and fit a phone. |
| **Showdown** | It has its own headline and picture, like the other decisions. |
| **Substitutes** | They have real names instead of "Bench: Vance", and no two of your players, prospects or free agents share one. |
| **Scoreboard on phones** | Hits and errors fit. In extra innings the first innings make room. With reduced motion on, the big stamps no longer run off the screen. |

## v26: the big decision, the postgame page and photo mode

No rules, balance or save changes.

| Area | What changed |
|---|---|
| **Decisions during a game** | Every decision has a headline, an illustration of the moment, and a picture for each answer. On phones it slides up over the controls, and on tablets it opens right under the broadcast instead of below every other panel. |
| **Postgame** | The final score stands between the two crests, with ire, heat and incidents beside it. Rules show their pictures, clubhouse quotes have faces, your team statement is three cards, and money and research points line up in a ledger. |
| **Inventing a rule** | A picture made of half of each rule you combine, which changes as you choose. Your inventions keep that picture everywhere. |
| **Photo mode** | A viewfinder, controls under the picture instead of on top of it, and a credit line with the matchup and game number. On phones the saved photo leaves out the empty strip. |
| **Hall of GMs and "Previously, on"** | Brass plaques with the record, titles and rules written. Last time's headlines have their photos. |
| **Broadcast** | The opposing pitcher wears his team's cap on his card. The "Tale of the tape" panel no longer covers the score. |
| **Fixed** | Opening Photo mode from the high camera, the dugout or the blimp left the scoreboard and captions in the picture. A nickname already in a pitcher's name was printed twice. Scores in the newspaper story could split across two lines. A player could say "a win's a win" after a loss. |

## v25: the research lab, the owner's goals and the small windows

No rules, balance or save changes.

| Area | What changed |
|---|---|
| **Research** | Every topic has a picture, and locked topics name what they need first. |
| **Front office** | "Intel & adaptation" is a list of illustrated notes: marked players have faces, and tricks the other team has gotten used to are shown as bars. The owner's goals have the owner's portrait, their patience, and how far along each goal is. |
| **Player cards** | The back of the card shows ratings as bars and each assigned rule with its picture. |
| **Exhibition** | A matchup poster with both teams' jerseys and the opponent's city. The difficulty and loadout you pick are explained on the page. |
| **Newspaper, league notices, save codes** | The newspaper's photo fits its headline. League notices come off the fax machine with the games left on each. The save and report windows have pictures. |
| **Fixed** | On the research page, connecting lines ran into the text under each heading, and Method Acting looked like it needed Advanced Psychological Warfare. Long team names were cut off on jerseys. At night, the stat headings on the back of a player card were too faint to read. Pitchers' cards showed a batting line of zeros. |

## v24: the dugout, the Arms Race and the bracket

No rules, balance or save changes.

| Area | What changed |
|---|---|
| **During a game** | Your calls, the coach's signals and the manager's moves each have a picture. Moves you can't make yet stay readable, with when they open written under each one. |
| **The Arms Race** | An open book: your tricks on one page, each with its picture and how much you've used it, and the league's amendments on the other. An amendment and the trick that caused it carry the same number. A bar across the top shows how much of your notebook is still legal. |
| **Playoffs** | The front office shows the four-team bracket, with the score of the series you're in. |
| **Tonight's game** | The opposing starter has a photo. "Run the numbers" results are laid out as figures you can compare. |
| **Fixed** | The semifinal was called the Championship Series on the front office, the scoreboard and the season-ending page, and losing it made you a "runner-up". A red pin covered the text of combination discoveries in the play-by-play. On phones, the Postseason badge pushed league heat onto a line of its own. |

## v23: the title screen, the Clubhouse and your career

No rules, balance or save changes.

| Area | What changed |
|---|---|
| **Title screen** | Every way to play has a picture: the three team styles, the game modes, all eight rungs of the Ladder and all eight scenarios. Coaches are portraits, and the ones you haven't earned are silhouettes. The difficulty and coach you pick are explained on the page, not only in a tooltip. "How it works" is a three-panel strip. On phones and tablets, a saved season comes before the new-game form. |
| **Career** | Your achievements stand on a trophy shelf. The owner has a portrait, team leaders have faces, records are easier to read, and legacy perks use the same picture cards as the offseason. |
| **Clubhouse and trades** | Player types show their emblems. The roster, farm and trade tables fold to two or more lines when there isn't room for one. |
| **League and Hall of Shame** | The League page's two columns are even, with empty frames waiting for the pitchers who know you. Repeated front pages are cropped differently. |
| **Fixed** | Choosing a difficulty, coach or team style closed "More ways to play" for new players, and erased a team name you had typed. The roster, farm and trade tables ran past the edge of their cards on phones, tablets and small laptops. In high contrast, text and buttons on the title screen's notebook were nearly invisible. Achievements you hadn't earned were too faint to read on the Career page. |

## v22: season endings, Game Plan and the yearbook

No rules, balance or save changes.

| Area | What changed |
|---|---|
| **Season endings** | Runners-up and missing the playoffs have their own scenes and lettered headlines, like winning and getting fired already did: the other team's celebration seen from your dugout, and a padlocked ballpark in October. The season's numbers are easier to read, and the owner has a portrait. |
| **Game Plan** | Every player type has an emblem, in the batting order, the rotation and an illustrated guide that marks the types on your club. A small diamond shows who plays where. The lineup card is signed by your coach. |
| **Yearbook** | A team photo every season, built from your actual roster. Repeated front pages are cropped differently, and the signatures fill their page. |
| **League editor** | Each team shows its crest and jersey, and both change as you type or pick a color. |
| **Settings** | Systems and the assistant use the same switches as everything else. Notebook papers are shown as samples. |
| **Fixed** | On phones, the portrait and crest covered the team name in the page header (new in v21). On tablets and small laptops, the batting order ran past the edge of its card and hid the move buttons. Keyboard hints in Settings were too faint. |

## v21: the Manager view, the trophy case and the offseason

No rules, balance or save changes.

| Area | What changed |
|---|---|
| **Manager view, field** | A whole ballpark from above: stands in the home team's colors, dugouts, light towers, a parking lot. Players are figures with their positions marked instead of dots. Runners face the way they're going and carry their name, the nearest fielder goes after the ball, and home runs land in the seats. |
| **Manager view, layout** | The field is nearly twice as wide, the other sheets sit beside each other under it, and the play log fills the rest. Your own pitcher has a portrait and a composure bar. On phones the decision comes straight after the field. |
| **Broadcast view, layout** | The play log runs as far down as the column beside it, and the controls fit on one row. |
| **Trophy case** | Twenty different trophies on real shelves, lit when you've earned them and a dark outline when you haven't. |
| **Front Office** | Every action and daily opportunity has a picture. |
| **Opening memo** | A letter on team paper with the coach's photo clipped to it and a picture for each of the five lessons. |
| **Standings** | A playoff line, games behind, and larger crests. The schedule is a board with a tile for every game and a verdict for every series. Rivals have crests, pitchers who know you have faces, and league adaptation is a set of bars. |
| **Offseason** | Legacy perks are illustrated cards, the draft board sits beside the contracts, and the season calendar is part of the heading. Contracts, draft cards and the calendar are readable at night. |

## v20: the main camera, the charts and the rulebook

No rules, balance or save changes.

| Area | What changed |
|---|---|
| **Broadcast, CAM 1** | The main camera sits in a real ballpark: two decks of seats that curve around the plate, a press box, padded walls with painted signs, a backstop net, and dugouts with players on the bench. The crowd sways, does the wave, hops for a rally and stands for a home run. |
| **Broadcast, field** | On-deck circles, coaches' boxes and a dirt track along the wall. Between pitches fielders rest hands on knees or a hand on a hip instead of standing at attention. |
| **Broadcast, brawls** | The fielders, pitcher, batter and catcher leave their spots and run into the pile. The dust is now real dust. |
| **Malice Analytics** | Every chart redrawn at a readable size. Runs per game covers the whole season, with wins, losses and opponents underneath. The ire grid shows its numbers. Rules carry their icons, and the four headline numbers each have a small trend. |
| **Rulebook** | Every rule has its own two-color illustration. Rules you haven't found are sealed envelopes, and so are undiscovered combinations. |
| **Morning briefings** | Each event comes with the object it is about: the broken water cooler, the leaked page, the case file. On phones the choices use the full width. |
| **Clubhouse** | A blueprint of your ballpark fills in with color as you buy upgrades. Quotes and umpires have faces, sponsors have signs, and the Commissioner's vendetta is a row of marks. |
| **Baseball cards** | Players have shoulders and a ballpark behind them. Free agents wear plain grey until you sign them, and players on the trade block wear their own team's cap. |
| **Research** | Each branch has a symbol, and its thread stops at the last card instead of dangling below it. |
| **Small things** | A real portrait for the umpire in the game view, reserved spots on the Hall of Shame board, your crest on the "Previously, on" card, and heading icons that line up with their text. |

## v19: visual polish

No rules, balance or save changes.

| Area | What changed |
|---|---|
| **Broadcast, CAM 3** | The high camera now looks down on a full ballpark: two decks of fans, a wall with painted signs that follow its curve (ivy in the parks that have it), a warning track, cross-hatch mowing, dugouts and side stands. The foul poles stand where the chalk meets the wall. It is drawn once per park and reused. |
| **Broadcast, players** | Fixed holes in every arm and leg: each limb's body was wound against its round ends, so the overlaps cancelled out and sleeves looked torn. From behind, players have hair, a nape and ears in their own skin tone. Jersey numbers get a dark edge when the trim is as light as the number. |
| **Faces** | Redrawn with a real cap (crown, seams, patch, brim), and hair, beard and shading that fit each jaw. |
| **Title and office** | A drawn ballpark at dusk behind the title. New city skylines, office wall and desk. The office is two columns, with the press clippings beside the day's actions. |
| **League map** | A natural coastline with rivers and hills. A rivalry gets a label once it has started. |
| **Game Plan** | Names keep to one line, mood sits on the corner of each picture, and the archetype key runs across the bottom instead of down one side. |
| **Night mode** | Fixed the bright rules that ran through the text in the early weeks. The research board turns into a dark drafting sheet, and printouts dim to lamplight. |
| **Phones** | The team-name field stays inside its card, and clubhouse names sit beside their pictures. |
| **Newspaper photos** | All 21 redrawn on one jointed figure with a cap, face, jersey, belt and glove, in front of real stands, painted outfield signs or a working dugout. Same two-tone print, and the same scenes. |
| **Portraits** | The commissioner, owner, coach, rival, beat writer, umpire and you now have necks, ears, noses and tailored clothes, to match the player faces. At press conferences the microphones no longer cover the commissioner's mouth. |
| **Dugout, blimp, tarp, mascots** | CAM 5 shows a furnished dugout behind a padded rail. The blimp looks down on the whole park and the town around it. In a rain delay the field clears and the crew rolls the tarp out over the infield. The eight mascots are proper costumes (the Pilgrims' is now a turkey in a buckle hat, the Senators' an owl in a powdered wig). |
| **Endings** | A new parade, a new cleared-out office and a new trophy. The trophy screen now fills the window: a style rule had squeezed it into the page, with its buttons hidden behind the parade. The termination notice no longer lands on the word FIRED, and the line under the headline shows at night. |
| **Windows** | Exhibition shows the matchup, settings line up in even cards, stat headers sit over their numbers, and the empty Hall of GMs and League notices have something to look at. |
| **High contrast** | Newspaper pictures show again (the mode was hiding them and leaving empty frames), and the trophy screen and trophy case have light writing on their dark backgrounds. |
| **Small things** | Settings switches keep their shape on phones, "RUNNERS-UP." fits a phone screen, neighboring buttons have a gap. Even-height figures in headlines, postgame scores that never split across lines, and a season title card that waits for the morning paper. |

## v18: from the second review

Published at https://willtran87.github.io/project-real-baseball/ (https://github.com/willtran87/project-real-baseball).

| Area | What changed |
|---|---|
| **Phones** | Game Plan's lineup and rotation are one card per player on a phone: name, ratings and archetype, then the rule slots side by side. Before, the rule slots were off-screen in a sideways-scrolling table. The farm table stacks the same way. The layout check now flags any control hidden in a sideways-scrolling box; it found the farm table's controls too. The series opener is a compact band on a phone, so the field stays in view. |
| **More decisions** | The pressure point comes from 40 ire (was 55), up to four a game. New: **trouble on the mound**. When their half starts and your pitcher is struggling (composure 55 or less, your tilt 30+, or down 2+ from the 4th), choose a mound visit (composure +12, your tilt −10), leave him in, or go to the bullpen. Simulated games now average 3.5 decisions (was 1–2). |
| **Teaching in context** | In-game tips are a **coach's note** pinned in the broadcast for about six seconds, and read to screen readers. Toasts stay up long enough to read and clear when you change screens. In the first season, office actions arrive over the first series (3, then 6, then all 10). |
| **Hints** | "Your call" says when it opens ("Opens at the top of your next half-inning (3 left)"), and each Manage action says when it's available. The empty "#Unwritten live reactions" card appears with its first post. |
| **The den** | A reward only committed villainy earns: at villainy 70+, your home crowd boos the visiting starter before the first pitch (+6 ire or more, a little composure off). |
| **Balance** | 200-season runs (margins ±5–7): default kit 12% playoffs, engaged 65%, all-out villain 64%. Brawls 0.14–0.17 per game. The simulated villain doesn't reach the den much more often than an engaged player, so it gives that style no measurable edge yet. Revisit with playtest data. |
| **Tests** | 21 unit tests (was 16): save cleaning against injection strings, autosave rotation and undoable restore, the pressure point's three choices (deterministic), the brawl rate, and every play-by-play line read by the play reader. The behavior check adds the rule-card flow by keyboard, including screen-reader labels. |
| **Security** | Save codes over 2 MB are refused, and an imported save's shape is checked before anything trusts it. Play can't start behind an unanswered briefing. |
| **Checks that check themselves** | That Play guard exposed a gap: the motion and live checks raced past the briefing's fold animation, and the motion check passed with nothing drawn. Both now clear briefings properly (`clearBriefings` in tools/screens.js), and the motion check fails if the broadcast never appears. |
| **Code** | The League, Team and between-game screens moved from ui.js into **js/ui-league.js** (moved as-is; ui.js passes in the current state). ui.js is down from 2,184 to about 1,800 lines. The README is now an introduction (88 lines); the version history moved to this file. |
| **Ready for you** | `.github/workflows/check.yml` runs the fast checks on every push; `.github/workflows/pages.yml` publishes the game to GitHub Pages. Guides: `docs/HOSTING.md` (GitHub or itch.io), `docs/AUDIO_SOURCES.md` (what sounds to find, and where), `docs/ART_BRIEF.md` (a brief for a sprite artist). |

## v17: from the review

Built from the comprehensive review (overall grade B). Items that need people or assets (playtesters, recorded audio, hand-drawn art) now have the hooks and guides to drop straight in.

| Area | What changed |
|---|---|
| **Onboarding** | A first-time player sees one **Play ball** button (Villains, 30 games, General Manager). Everything else is under "More ways to play". Returning players get the daily challenge and league codes after 5 games, and the ladder and scenarios after a season; nothing is locked. The first morning holds one decision (the press conference). "Who are we?" comes after game 1, the first series-prep card with series 2, and the first ire spike explains itself. |
| **Balance** | "General Manager" is now a real difficulty: your roster starts 3 points of contact and stuff below the league. Engaged play: 47% wins, 63% playoffs (was 55% / 83%). Default kit, never changed: 18% playoffs. Brawls are about 5× as common (any hit batter may charge, more likely with a grudge or a rivalry; Ice Men and Villains never do), so about 4 a season for an engaged player. "Why you lost" now names over-aggression ("they drilled your hitters 3 times…"). |
| **A decision every inning** | The **pressure point**: when you come up against a pitcher already at 55+ ire, lean on him (+14 ire, +3 heat, he may throw at somebody), stay the course, or let him stew (−10 ire, −3 heat, your dugout settles). At most once an inning, three a game. |
| **Rule cards** | The 18 rule dropdowns on Game Plan are now cards: tap a rule, then a slot (or drag it there on a computer). Tap a filled slot to clear it. Keyboard and screen-reader friendly. |
| **Readability** | Rule effects and in-game rule lines use the body font; the marker font is kept for flavor. High and low ratings carry ▲/▼ as well as colour. |
| **Front Office** | Tonight's matchup comes first; the desk illustration moves below. |
| **Phones** | In broadcast view the broadcast goes first and stays pinned while the rest scrolls. |
| **Broadcast** | A pitch cam: the center-field shot eases in about 12% while the pitcher works and back out on contact, smoothed so rapid pitches don't pump. Graphics wait their turn: the series opener, then the ace's card, then the batter's name. |
| **Play-by-play** | About 2.5× the lines (147 checked against the play reader, 0 misread), plus extra pools late in close games and for your hitters against a rattled pitcher. Still exactly one random draw per line, so replays and balance are unchanged. |
| **Security** | Saves are cleaned whenever they're loaded (pasted codes, backup files, hand-edited storage): only the game's own formatting tags survive, and the team name is plain text. Five unescaped team-name spots are fixed. The last three autosaves of each slot are kept (Settings → Saves), and restoring one is itself undoable. |
| **Code health** | ESLint is set up and part of `npm run check` (undefined names, shadowed names, fall-through, dead code). It found a real bug: every extras decision (showdowns, rain calls) fell through into another case and silently cost 0.5 morale. Also removed: 18 unused variables, 2 dead functions, and 18 shadowed names, some of them confusing. The player figure moved from broadcast.js into **js/figure.js** (`UW.FIG`). ui.js is not split yet (see below). |
| **Checks** | `tools/live.js` plays real games: runner dots must stay on the base paths in the Manager view, and every ball in play the play-by-play describes must reach the play camera and be understood. Frame cost is the middle of three runs. `npm run check` is 8 steps. |
| **Drop-in assets** | **Player sprites:** `art/pack.json` → `players` replaces broadcast figures pose by pose, with optional jersey masks for team colours (see art/README.md). **Audio:** `audio/pack.json` replaces synthesized sounds with recordings (alternate takes, per-sound volume, a looping crowd bed; see audio/README.md). Both tested with throwaway files. |
| **Playtesting** | `docs/PLAYTEST.md`: how to run a session, what to watch for, and the questions to ask. |

Not done: splitting ui.js (2,100 lines) by screen. Its screens share a lot of state, so it's a careful refactor of its own, best done as a separate step with the live and UI checks as a safety net.

## v16.1: polish

| Area | What changed |
|---|---|
| **Outlines and shading** | Each part is outlined in a darker shade of its own colour instead of black, and every limb has a shadow side matching the light. |
| **Uniform detail** | Team script across the chest, a V-collar and placket, sleeve trim, piping down the pants, a belt buckle, stirrups over white sanitary socks, laced cleats, a cap logo, and outlined numbers and nameplates on the back. Gloves have a pocket and webbing; hitters wear batting gloves and swing a two-tone bat. Umpires, coaches and managers wear plain shirts. |
| **People** | Six skin tones, fixed per player. |
| **Life** | Fielders drop into a ready crouch on every pitch, hitters stand wide with soft knees and waggle the bat, and standing players breathe. Reduced motion turns this off. |

## v16: a real field, real athletes

Player feedback: "the brown areas between bases look weird, and the models look amateurish."

| Area | What changed |
|---|---|
| **The field, in true perspective** | The ground is now laid out in real feet (bases 90 ft apart, the mound 60.5 ft from the plate, the infield dirt arc 95 ft from the mound) and projected through a camera, for both broadcast cameras. The infield reads like a real one: a grass square inside the bases, the dirt skin arcing behind them, narrow base paths, dirt circles at the plate and the mound with a rubber, base cutouts, batter's boxes, foul lines, and mowing stripes. Before, the dirt was hand-drawn wedges: four wide brown bands fanning to the bottom corners in center field, and a brown picture frame in CAM 3. |
| **Everyone where they really stand** | The center-field camera (400 ft out, about 100 ft up, a little off-center like a TV camera so the pitcher doesn't hide the hitter) places the bases, the pitcher on the mound, the fielders, coaches, the on-deck hitter, the runners and the home-run trot at their true spots and sizes. The pitcher used to stand next to second base. The scene is drawn back to front, so nearer players cover farther ones. CAM 3's projection reproduces its bases exactly, and its pitcher now stands on the mound. |
| **The players** | A new figure at athletic proportions: about 6½ heads tall instead of 4, with a small head on a neck, shoulders wider than the waist, long legs, and limbs that taper joint to joint. It wears a short-sleeved jersey with a placket over an undershirt, a belt, pants to mid-shin, stirrup socks and cleats, with fine outlines and soft directional shading instead of heavy ink and halftone. Faces have a nose and jaw shading, a cap with a proper brim, and from behind, hair under the cap and ears. The side-on runner was redrawn to match. |
| **Speed** | A broadcast frame costs about 2–3 ms (budget 4). Each colour of a figure is filled once, gradients are shared, and CAM 3's ground is cached like the center-field one. |

## v15.6: the Manager view's runners

| Area | What changed |
|---|---|
| **Runners cut across the diamond** | The Manager view (Settings → Game view → Manager) draws its own field, and its runner dots slid in a straight line from old spot to new. A double went from home straight up the middle to second. First-to-third cut across the infield. Any runner leaving the bases, including one put out at second, slid backwards to home plate. Measured in a live game: 87 position samples off the base paths, up to 37 units into the infield. This view was never part of the v15.1 to v15.5 broadcast work. |
| **Now** | Runners follow the base paths (home → 1st → 2nd → 3rd → home), base by base. Runners who score carry on to home; runners put out fade where they stand. A home run gets a trot all the way around. Same live measurement: 0 samples off the paths. |
| **The ball** | It goes where the play-by-play says (shared with the broadcast's play reader): left field is up and to the left, grounders stay in the infield. Outs get the ball too. "Grounds into a double play" no longer plays the base-hit crack. |
| **Checks** | The contrast check judges the "CHASED!" style stamps at full strength instead of mid-fade, which had produced false failures. |

## v15.5: runners, umpires, the sound of a play

| Area | What changed |
|---|---|
| **Side-on runner** | Runners crossing the screen use a figure drawn side-on: a profile head (nose, eye, ear, cap brim forward), a narrow torso, the far arm and leg shaded behind the body, the lead knee up, the trailing heel kicked toward the seat, and arms pumping with bent elbows. Runners heading straight at or away from the camera keep the front and back figures. |
| **The ball off the bat** | In the center-field shot the ball now streaks toward where the play goes: a grounder skips toward the camera, a fly climbs, and left field is screen right. The cut to the camera behind home comes a beat later (620 ms), so you see it. |
| **Run speed** | Runners move at a pace set by their speed rating (about ±12% from average). Ground outs still look right: the throw beats the batter by a step whatever his speed. On a close play the throw home is timed so the runner just beats it. |
| **Umpires** | A first-base umpire, a second-base umpire, and the plate umpire on a play at home. They signal the call: thumb up and pump for an out, arms spread for safe, including on infield hits. |
| **Sound** | New glove pop and slide sounds. A play now sounds like one: the pop when the ball is fielded and again at the bag, both outs of a double play, and on a play at the plate the slide, the catch and a crowd swell on "SAFE!". The timing for drawing, umpires and sound comes from one shared timeline, so they always agree. |

## v15.4: the stride

| Area | What changed |
|---|---|
| **Runners were moonwalking** | The cause of "players running the wrong way" was inside the player figure. The head faces right (cap brim right, ear on the left), but the running legs were drawn striding left: lead leg with the raised knee on the left, push-off leg on the right. Every runner's legs ran backwards relative to their head. v15.1 to v15.3 fixed which way whole figures faced, which made the heads right and left the legs backwards. Found by looking at runners at 2× zoom; whole-field contact sheets are too small to show it. |
| **The fix** | The stride now matches the head, and the arms pump opposite the legs with the elbows forward instead of crossing the chest. Runners heading at or away from the camera jog front-on with alternating knee lifts. Every runner has a bounce in their stride. Fielders breaking on the ball, the man covering second and the first baseman getting to the bag all face where they run. |

## v15.3: lefties, the shift, plays at the plate, replays

| Area | What changed |
|---|---|
| **Left-handed hitters** | About 3 in 10 hitters bat left (fixed per player by name, or a `bats: 'L'` field). Lefties stand on the first-base side of the plate, and their bat flips and dirt kicks go the other way. Their intro card says "bats left". |
| **The shift** | Pull hitters with power 62 or more face a visible shift: the infield slides toward their pull side in both camera views, with a "THE SHIFT IS ON" tag. |
| **Plays at the plate** | On a single with a runner on second, the outfielder throws home, the catcher sets up, the runner slides in, and the umpire calls "SAFE!". |
| **Second base** | Runners at second stand left of the pitcher, not behind him, on a base bag drawn there. The home-run trot goes the same way. |
| **Double-play replay** | Every double play gets a wipe into a half-speed, zoomed replay of the turn at second, letterboxed like the home-run replay, and is saved as a clip. Pacing waits for it (`UW.BCAST.camLeft()`). |
| **Version control** | The project is a git repository. Screenshots, `node_modules` and Playwright scratch are ignored; rebuild them with the tools. |

## v15.2: the play, shown

| Area | What changed |
|---|---|
| **Every ball in play is shown** | The camera behind home plate (CAM 3) used to show only hits, always as a ball flying to a random side. Now it shows singles, doubles, triples, ground outs, fly outs, line outs, double plays and fielder's choices. The ball goes where the play-by-play says ("singles to left", "bounces out to second", "pops out in foul territory"). The right fielder makes the play; ground balls are thrown to first with an OUT call; double plays go short to second to first ("TWO!"). |
| **Runners read naturally** | From behind home plate, runners go the way people expect: first base on the right, counterclockwise. Runners already on base are drawn and move up on hits and forced ground balls. On fly balls they hold. Everyone faces the direction they run. |
| **Fixes** | "grounds into a double play" used to trigger a base-hit animation. Several hit lines ("grounds one through the hole", "for two", "triples") never triggered one. Hitters without an at-bat read "first at-bat this season" instead of ".000". The end-of-inning line score and the next batter's card wait for the play to finish instead of covering it. |
| **Pacing** | At normal speed each ball in play gets the time its camera needs (about 1.4 to 3.4 seconds). A third out is followed by the line score before the next pitch. Highlights mode still shows hits and skips routine outs. |
| **Checks** | `tools/motion.js` records single, double, groundout, dp and flyout, built from real play-by-play lines. |

## v15.1: the broadcast, reviewed

Watching live games (not staged moments) found the center-field camera mirrored: first base was drawn on the right, so runners left home toward the wrong side and the high home camera showed the same play running the other way. The camera now matches a TV center-field shot (first base screen-left, the batter on the third-base side, the base coaches swapped), and runners face where they're going: side-on with a lean across the screen, backs to the camera going away, fronts coming toward it. The game also used to move on every 35–450 ms while a pitch takes ~0.75 s to show, a hit and its camera cut ~2.3 s and a home run 5.6–8.8 s, so in the broadcast view each play now waits for its animation (highlights still race through routine pitches, fast ignores it), and the first pitch waits for the series-opener card. Overlays calmed down: the line-score wrap only between full innings, each hitter introduced once a game (after the wrap, not under it), and the mascot only at the 3rd, 5th and 7th-inning breaks, after home runs and when a rally starts.

## v15: balance, onboarding, cleanup, and checking what was never checked

| Area | What changed |
|---|---|
| **The projection "bug"** | Not a bug. "Run the numbers" predicted the starter chased in 30 of 30 sims for game 1 of a new career because that first opponent really is chased almost every time. Across real seasons the projection says 13% and reality is 20%. |
| **The balance tool** | `tools/balance.js` was unreliable: the same code gave the villain strategy 8% to 95% playoff odds between runs, because simulated careers shared saved state (achievements, unlocks). Every simulated career now starts fresh, each figure shows its margin of error, a **learner** strategy plays like a real player (researches, fills empty slots), `ONLY=` picks strategies and `BAL='{...}'` tries tuning values. |
| **Balance** | The learner (a normal engaged player) was as strong as the hand-built villain: 56% wins, 88% playoffs. Two new engine knobs (`UW.BAL`): the first ire against a calm pitcher bites harder, and extreme rattling has diminishing returns. Result: learner 53% / 78%, villain 49% / 70%, default kit 35% / 18%. Two more rules in the starting kit. |
| **Onboarding** | Staged introductions in the first season now cover research (game 2: "spend your points, then put the rules on hitters"), Malice Analytics (4), weather (5), the Arms Race (7) and midseason crises (15), alongside the existing market (3), clubhouse (6), trades (9) and career (12). Systems that can be switched off stay off until introduced. |
| **Cleanup** | Removed the original canvas broadcast and three replaced illustrations (122 lines of dead code). `tools/css-dedupe.js` removed 15 stylesheet declarations that later rules always overrode; every static screen's computed styles are identical before and after. |
| **Bugs found** | The Settings modal's file and dropdown changes were never heard (restoring a backup and choosing an announcer voice did nothing). Since v12 the UI test had been skipping every briefing (the paper-fold animation waited on a timer the test never ran). Yearbook signatures in light team colors were unreadable. |
| **Saves** | Settings → Saves: download a backup of every save, achievement and setting, and restore it. Broadcast clips (the last 12) now survive closing the tab. |
| **Touch & keyboard** | The lineup card works by tapping a name and then its new slot (phones don't support drag), and by keyboard (Enter on a name, Enter on the slot). |
| **Screen readers** | The broadcast canvas describes the situation (inning, score, outs, runners, pitcher and ire), and big moments are announced: home runs, brawls, ejections, batter introductions, the inning wrap. |
| **Phones** | Focus mode is on by default on narrow screens until you choose otherwise. |
| **Verified** | `tools/verify.js` checks what screenshots can't: all 16 sound effects start audio, tap and keyboard reordering, the rulebook printing to PDF without the game chrome, screen-reader text, clips surviving a reload, a backup round trip, and a second season (one run won the title, so the champion flow and "defending champions" were exercised). It's part of `npm run check`. |

## v14: a season, watched

`node tools/season.js` plays a whole 30-game season through the real UI and reports what repeats (`shots/season/report.md`, plus office, postgame and broadcast screenshots along the way). The first run found the season leaning on a few lines: one fines headline was 13 of the season's clippings, two pundit lines ran 11 times each, the same loss photo ran in 14 of 30 papers, and two story paragraphs alternated all season. After this round the most-repeated photo appears 5 times, the most-repeated pundit line 5, the most-repeated story paragraph 7, and the fines headline 6 (eight versions, chosen by date so replays don't change).

| Area | What changed |
|---|---|
| **Variety** | Eight fines headlines; seven pundit lines per situation; four story paragraphs for each level of malice; win and loss photos rotate through new scenes (a dog pile, the handshake line, the bench staring at the floor) and existing ones. |
| **Focus mode** | The Focus button on the game screen hides the log, the feed and (in the broadcast view) the clipboard: just the game, the controls and the decision. |
| **Manager view** | The field diagram is redrawn in the broadcast's hand: ink outlines, a mowed outfield, the stands, the wall, dot-screen dirt and all nine fielders in their team's color. |
| **Offseason** | A winter office (snow in the window), expiring contracts as renewal paperwork with a signature line, and rookies pinned to a draft board. |
| **Trophy case & Hall** | Achievements are trophies on wooden shelves (earned ones shine, the rest are dusty outlines over their plaques); the Hall of GMs is a wall of framed portraits, the fired ones in black and white. |
| **Settings** | Grouped into Sound, Display and Accessibility, each setting a labeled switch with a line on what it does. |
| **Season 2 onward** | Your jerseys carry a season patch; after a title the header and the video board say DEFENDING CHAMPIONS; the office ages: darker wallpaper, a photo for each season past, more coffee rings, a crack in the plaster by season three. |
| **Tablets** | `tools/layout.js` now also checks a 1024 px tablet held sideways (which found the Clubhouse scrolling sideways there); the game screen keeps two real columns at that width. |

## v13: the broadcast package, print, and your own art

| Area | What changed |
|---|---|
| **Sharpness** | The broadcast draws at the screen's real pixel density (2× on Retina and other high-DPI screens), with its cached layers drawn at 2× too. |
| **Detail setting** | Settings → Broadcast detail: high, medium or low. Low drops to 1× resolution, a still crowd, fewer particles, no blur and no fireworks for slower machines. |
| **Broadcast package** | A lower-third introduces each of your hitters (face, average, home runs, archetype) and each pitching change; between half-innings the line score wraps across the frame; play-by-play captions run under the action (Settings → Broadcast captions). |
| **Photo mode** | The Photo button holds the frame and hides the graphics: zoom, pan, and save a PNG. |
| **Weather** | The tarp crew pulls the tarp on rain delays; snow flurries at cold early-season games; in day games the sun sinks toward the stands inning by inning. |
| **Your park remembers** | Stadium upgrades show at home: PA speaker stacks, the party deck with dancing fans, the scouting department's radar gun behind the plate, a bigger video board with the Video Room, and ads for your legal defense fund and the visitors' cold showers. Championship banners hang on the facade; retired numbers go up when your veterans retire. Fans hold signs quoting your recent headlines. |
| **Faces** | Opposing managers have portraits (the office, the tale of the tape, beside your own GM). |
| **Small touches** | The office window follows your real clock (night, dusk, dawn) and shows rain on the glass after a rainy game. The postgame paper carries a postgame show: two pundits who disagree about you. A plain reading font option replaces the typewriter and marker fonts. |
| **Print** | Print the newspaper, the yearbook and the rulebook: print styles drop the game chrome and keep the paper. |
| **Art packs** | Put your own images in `art/` and list them in `art/pack.json` (see `art/README.md`); portraits, newspaper photos and crests you supply replace the generated ones, everything else stays as is. Loads when served over http. |

The full check found three bugs on the way: banned rule cards were faded below readable contrast (now grayscale instead), the photo toolbar showed during normal play (its `display: flex` beat the `hidden` attribute), and the decision cards' small print took night inks on their light paper.

## v12: a full ballpark, moving pictures

| Area | What changed |
|---|---|
| **The ballpark** | The center-field camera now has the corner and middle infielders (set for each hitter, breaking toward the ball on contact), base coaches (the third-base coach windmills runners home), the on-deck hitter taking practice swings, and a reliever getting loose in the bullpen when their starter is in trouble. A video board above the stands shows the line score, your face and HOME RUN!, or MAKE SOME NOISE. Ads ring the backstop: your real sponsors at home, local businesses on the road. In CAM 3 each park has its own outfield wall (height, color, ivy at the Pilgrims and Gators, ads) and foul poles. |
| **Mascots** | Every team has an original mascot (yours is a mud-ball in a cap; a crab, a gator, a hooded monk, a bear, a pilgrim, a powdered wig, a sun in sunglasses) that dances on the warning track between half-innings, after home runs and in rallies, holding a sign that depends on the malice in the air. |
| **Atmosphere** | Fireworks after the home side's night home runs; the skyline softened and hazed for depth. |
| **One hand** | Canvas players now have the same ink outlines and halftone shading as the drawn illustrations. |
| **Umpires** | Each umpire has a face, used in the office and at the plate (behind a mask). |
| **Pitches** | Fastballs streak, curveballs drop, sliders run; after each pitch a strike-zone box shows where it crossed, with the pitch and its speed (visual only). |
| **Moving pictures** | Hover a Hall of Shame clipping, a yearbook photo or the front page photo and it moves: the bat spins, the gavel slams, the fists fly. Big broadcast moments (home runs, brawls, ejections, walk-offs) are recorded as clips: watch and save them in the postgame paper's Tape Room, and the end-of-season screen plays them back as a captioned reel. |
| **Between screens** | Play Ball zooms the office window into the stadium. Closing the postgame paper folds it down onto the desk, and the new clipping drops onto the corkboard. The first-game tutorial spotlights what it's talking about. |
| **Screens** | The Game Plan gets a lineup card you can drag to reorder. Free agents are baseball cards with rating bars. The research tree is drawn on graph paper, with locked research still in pencil. Two more notebook papers to collect: a steno pad and a coffee-stained classic. |
| **Type & access** | IBM Plex Sans Condensed (SIL OFL, 39 KB) for scoreboards, tabloid heads and dense labels. A team whose color clashes with your red (including for red-green color blindness) switches to dark trim and a dark tale-of-the-tape panel. A **high-contrast theme** (Settings), checked by the contrast audit alongside day and night. |
| **One command** | `npm run check` runs the tests, the CSS lint, contrast (three themes), layout (three widths) and the broadcast motion audit; `npm run check:quick` runs the first two. |

## v11: craft

Two tools found more than the eye did. `tools/layout.js` (every screen at 390, 768 and 1440 px) found that the Game Plan scrolled sideways on phones and the Clubhouse on phones and tablets, and that the flash stamps ran off narrow screens. The overlay audit in `tools/motion.js` found the replay letterbox covering the MALICE RUNS bug. The frame-cost check caught the new crowd tripling the cost of a broadcast frame (now 0.85 ms after caching it).

| Area | What changed |
|---|---|
| **Players** | Jointed limbs (hip→knee→ankle, shoulder→elbow→hand), stirrup socks, cleats, gloves, batting gloves, the name and number on the back, shading away from the light, rim light at night, and shadows that follow the sun or both light towers. New moves: slides into the base, the dive in the outfield, the manager arguing an ejection, the dirt kick after a strikeout, the bat flip. |
| **Crowd** | Ten rows of seated fans with heads, shoulders, caps and team colors; empty seats on a losing streak; a full house in the playoffs. Drawn once into a layer while still. |
| **Cameras** | CAM 3 high above home follows balls in play out to the fielder; the blimp circles the ballpark under the tale of the tape; CAM 5 cuts to your dugout enjoying a big ire spike. |
| **Light & place** | A color grade per park (desert haze and heat shimmer at the Mirage, cold blue at the Pilgrims, swamp green at the Gators) and golden light late in day games. The field is drawn once per season look (green in spring, browner by September). |
| **Composition** | The Front Office has one focal point (tonight: the opponent, the tactics and Play Ball) with quieter panels beneath. Page titles moved to the serif; office actions to the sans. Tables have steadier rhythm and a hover. The runs chart caps its bars and becomes a line chart past 20 games. Team short codes (GCP, PHD) on the phone scoreboard. |
| **Illustration** | Newspaper photos follow the event (the argument, the long walk from the mound, the slide, the dirt kick, the boo birds) printed in the opponent's spot color. Full-bust portraits with their own silhouettes and poses (the gavel, the cigar, the clipboard, the notepad, arms crossed). An office wall above the desk with a window onto the stadium that follows the calendar. Hand-lettered CHAMPIONS, FIRED and CLOSED FOREVER. |
| **Moments** | A title sequence (the light towers come on bank by bank). "Previously, on" when you continue a save. A title card as the season turns (the early weeks, the deadline, September, the postseason) with a palette for each. A live press conference when a rule is banned, a parade through your skyline, your office packed into boxes. |
| **Feel** | Buttons press like paper, decisions stamp, cards lift; tabs turn like a binder page; header numbers tick to their new values; the heat thermometer's mercury rises. Optional pen and rubber-stamp cursors (Settings). |
| **Consistency** | Radii, fonts and rotations checked against the art direction by `tools/lint-css.js` (30 radius values moved onto tokens). |
| **Tooling** | `tools/layout.js` (layout at three widths); `tools/review.js` builds `shots/review.html`, every screen and motion sheet with the art-direction checklist; `tools/motion.js` now audits overlay text and measures frame cost. |

## v10: motion, a world that reacts, and the papers

This round started by finally watching the motion at real speed. `node tools/motion.js` runs Chromium's new headless mode (60 fps instead of the old mode's ~2), fires each big moment and saves a contact sheet of frames. That found bugs no still screenshot could: the gold REPLAY wipe had been covering the live home run since v9, hits and home runs came with no pitch, the contact flash washed out the frame, and the EJECTED stamp landed on the umpire before his call. All are fixed, and the home run now plays live → trot → wipe → slow-motion replay.

| Area | What changed |
|---|---|
| **Motion** | Shared motion tokens (snap / settle / slam / drift) in CSS and canvas; page changes cross-fade and slide with the View Transitions API while the header holds still; hit-stop, a contact flash, a camera push-in on home runs, and a screen jolt plus phone vibration on brawls and ejections. |
| **Broadcast** | Ball shadow and trail; a home-run trot around the bases; the crowd stands on home runs, boos you on the road, and holds signs about you ("DIRTBAGS CHEAT", "BAN THEM"); wind flags, drifting clouds, a tense red sky in close late playoff games, fog on cold nights, light beams and one tired bulb at night, and the stands' shadow creeping across day games; dirt, chalk dust, spit, walk-off confetti; a bench-clearing **brawl** (both benches empty, a scrum churns, caps fly, cups rain from the stands) before the freeze-frame; the umpire's thumb and "YOU'RE OUTTA HERE!"; an ire **thermometer** that pulses at boiling. |
| **Kits & faces** | Every team has home and away uniforms, lettering and a scoreboard skin at their park. Faces gain hair under the cap (mullets, long hair), goatees, handlebars, full beards, stubble, age lines and gray for veterans, chew and freckles. |
| **Portraits & you** | Dialogue portraits blink, glance and fidget. Your GM avatar in the header sours in five steps as the malice grows. |
| **The papers** | The postgame front page is a real broadsheet (dateline, drop cap, columns, pull quote, a written story) and the paper changes with the story: the Daily Box Score, the tabloid Daily Screamer, or the rival town's Courier gloating over your loss. Headlines grow with severity; newsprint yellows, creases and collects a coffee ring over the season. |
| **The world** | The desk collects trophies, pinned clippings, cease-and-desist letters and cold coffee. The rulebook gets red-pen strike-throughs, tally marks, sticky notes and a thicker page edge per ban. A season **yearbook** (Hall of Shame or career tab, and the end screen) with your worst front pages, superlatives, and signatures from people who hate you. A **league map** whose rivalry lines glow and flow as feuds grow. |
| **Charts** | Hover tooltips on every chart; a sequential-palette ire heatmap (series × game); a form strip in the standings. The categorical pair passes a colorblind validator. |
| **Sound** | A gavel thunk on bans, typewriter clacks and a bell on typed headlines, an organ sting for the tale of the tape, a crowd swell under the home-run replay. |
| **Phones** | A portrait broadcast (the diamond cropped to the middle, graphics in a lower panel) and game controls in a bottom sheet. |
| **Speed** | Fonts preloaded, a boot screen before the scripts run, newspaper photos built once and cached, off-screen clippings skipped by the browser. |
| **Reduced motion** | Still designed: short cross-fades instead of movement, and the broadcast schedules a fresh still frame when each overlay expires (no more stuck series card). |
| **Tooling** | `tools/motion.js` (real-speed contact sheets and video, `--phone` for portrait); `tools/contrast.js` (WCAG text contrast across every screen, day and night; 0 failures); `tools/screens.js` shares the screen tour with `shoot.js`, which now covers 18 screens (72 shots). |

## v9: polish, cinema and identity

This round started by screenshotting every screen v8 never looked at, and then turned the screenshot loop into a saved baseline. An automated contrast scan across every screen in both themes found real night-mode bugs: the coach's memo, newspaper clippings, the postgame paper's buttons and chips, active buttons, and the title's philosophy cards. Paper objects now carry their own day inks at night.

| Area | What changed |
|---|---|
| **One icon set** | Every emoji in the UI is replaced at render time by drawn stroke icons in the ink style (`UW.ART.ui`, `iconizeDOM`). |
| **Type** | Section headings moved from typewriter to the newspaper serif; typewriter stays for labels and documents. |
| **Tables** | Faces on every player row (lineup, rotation, market, trades), crests on teams, "sealed file" instead of `???`, de-duplicated clubhouse quotes, axis labels and shut-out marks on the analytics chart, designed empty states. |
| **Illustration** | A hand-drawn displacement filter on all illustration; newspaper photos v2 with real poses (bat flip, the point, the ejection thumb, the tag), dugout/crowd/wall backgrounds, ink bleed and red misregistration; new portrait expressions (rage, despair, smirk, disbelief); pitchers drawn with the player-face system. |
| **Broadcast** | A skyline per ballpark (steeples, pines, marble, lighthouse, mesas, palms, bell towers, home harbor cranes) with parallax; day games drift to golden hour; pinstripes, belts, leg kick, follow-through; a picture-in-picture **reaction cam** on ire spikes; floating +MALICE/+IRE over the field; a **tale-of-the-tape** card for series openers; a **brawl freeze-frame** with a stamped headline; a letterboxed **slow-motion home-run replay** with a tracer; postseason bunting. 1.5ms per frame with everything on. |
| **Screens** | Manager view is a dugout clipboard with the analog ire gauge; lightbulb scoreboard; the title wordmark inks in letter by letter before the strike-through; a resume card and a "theory" sketch on the title; the coach's memo arrives in a sliding folder; the offseason tears a calendar page; bans slam a gavel and the new rule types itself; playoff bunting, gold border and a postseason mark; a full-screen trophy moment. |
| **Share & identity** | "Save as image" renders the front page or season card to PNG. App icon, installable web-app manifest, network-first offline service worker, link-preview tags and image (`node tools/icons.js` regenerates them). |
| **Tooling** | `node tools/shoot.js` captures 17 screens × desktop/mobile × day/night (68 shots). `--baseline` saves a reference set; `--diff` reports screens that changed by more than 0.5%. |

## v8: the visual overhaul

Built with a real browser in the loop: every screen was screenshotted, reviewed and fixed. That caught bugs the DOM-stub tests couldn't see (a duplicated ladder, the toast leaking into view, a play-by-play log that stopped following the game, a briefing layout collapse, the broadcast stuck in a sidebar, card styles bleeding into the log, a hard-coded white card in night mode, a clipped gauge).

| Area | What changed |
|---|---|
| **Foundations** | `docs/ART_DIRECTION.md`. One consolidated, tokenized stylesheet (colors, type scale, spacing, depth, motion) replacing seven appended layers. An in-game style guide. Fonts bundled locally in `fonts/` (Playfair Display, Special Elite, Permanent Marker, IBM Plex Sans; OFL), so there's no Google Fonts dependency. |
| **Paper & props** | Procedural paper grain, page curl, edge vignette, a coffee ring, tape, a paperclip, sticky notes, and an ink palette with one meaning per ink. |
| **Night game theme** | A full second palette (chalkboard and stadium lights), not an inversion. |
| **Illustration** (`js/art.js`, all procedural SVG) | Two-tone halftone newspaper "photos" (brawl, bat flip, ejection, bunt, gavel, trophy, devil, rain…), rule icons, character portraits (Commissioner, coach, rival GM, Kessler, umpire, owner) with expressions, team crests with patterns, city skylines, a ballpark-at-dusk title hero, the desk diorama, a parade and a fired-desk end scene, an analog ire gauge, a heat thermometer, sparklines, ink splatter. |
| **Broadcast camera** (`js/broadcast.js`) | A center-field TV angle: a lit ballpark, a crowd that waves and stands, signs, light towers with moths, rain and sun glare, animated windups, pitches, swings and runners, camera shake, dust, a replay wipe, and a graphics package (score bug, malice tracker, pitch-count/ire bug, ace intro card, IRE SPIKE banner). One frame costs about 0.9ms. |
| **Screens as objects** | Title: a notebook cover with mode cards and drawers. Office: a clickable desk (notebook, ringing phone, newspaper, corkboard, fax, mug). Rulebook: illustrated trading cards (silver/gold foil by level) in a page-turning book. Research: a corkboard with red string. Hall of Shame: a pinned newspaper wall. Analytics: pinned printouts with margin notes. Players: baseball cards (front and back). |
| **Motion** | Stamps slam with ink splatter, newspapers spin in and type out their headline, page turns between tabs, decision cards deal in, the scoreboard flips digits, numbers count up and stats bump when they change, ticker tape for titles, a falling pink slip when you're fired. All respect reduced motion. |
| **Team colors** | Re-picked from a validated categorical palette. They pass colorblind and normal-vision separation in team order, and are never used for text (crests carry initials, pattern and name). |
| **Accessibility** | All 42 text/background token pairs pass WCAG AA in both themes (scoreboard 6.2:1 and 11.1:1). Fluid hero type and truncated scoreboard names on mobile. |

## v7: less friction, more fantasy, new modes

| Area | What's new |
|---|---|
| **Morning briefing** | All of the day's decisions (press conference, card draft, hearings, crises, clubhouse drama) on one screen instead of a chain of pop-ups. |
| **Assistant GM** | Optional. Spends office actions (scout → daily opportunity → film), answers routine events, and handles offseason contracts. Mandatory story and league decisions stay with you. |
| **Two game views** | *Broadcast*: a canvas-drawn field with crowd, figures, a pitch animation, a score bug and an "IRE SPIKE" banner. *Manager*: every meter and panel. Toggle in ⚙ Settings. |
| **Settings: switch systems off** | Weather, rule-card drafts, crises, farm, live feed, clubhouse events and press conferences can each be turned off per save. |
| **Malice Analytics** (League tab) | Stat tiles; runs per game split into malice vs other (stacked bars with hover details); malice runs per game for each rule; ire vs runs scatter; a table of the pitchers you've broken; a game log. Chart colors were checked for colorblind separation and contrast. |
| **Notebook export** | A styled, printable HTML file: rules, combos, the amended official rulebook, field notes. |
| **Hall of Shame** | A gallery of your worst front pages. |
| **Exhibition** | Any opponent, the starter kit or the whole notebook, any difficulty. One game, nothing saved. |
| **Story: The Unwritten Act** | A 3-season hand-written campaign: Coach Ray Dunbar's 1998 "incident," Commissioner Vale's crusade, rival GM Preston Vail. Eight chapters with choices and four endings. |
| **League codes and duels** | `UNW-XXXXXX-0S1N` codes reproduce a league exactly. Results are recorded per code, so friends can play the same league in turn and compare. |
| **The league changes the game** | Every 2 bans, a permanent mechanic change: pitch clock (pace −40%), Decorum Code (chatter heat +50%), Umpire Review (patience +25%), Celebration Penalty Box (15% suspension per celebration). |
| **Bans hit everyone** | Banned tricks vanish from opponents' arsenals and copycats too, with headlines when your ban hurts them. |
| **Rival notebook** | The rival GM's team learns a new trick every 3 meetings and uses them on you more often. |
| **Dynasty threats** | After a title: relocation (pay up or call his bluff), a new owner (patience resets, new goals), or an umpire walkout (6 games of replacement umpires). |
| **Coaches** | Five coaches, four unlocked by achievements: Ex-Umpire, Disgraced Analyst, Former Mascot, Retired Enforcer. |
| **The Ladder** | Eight escalating challenges, each unlocking the next, from "get one ejection" to "Ironman Nightmare randomized title." Completions unlock notebook paper styles. |
| **Cosmetics** | Five notebook paper styles, plus a choice of announcer voice. |
| **Saves** | Export/import save codes. Old saves are migrated forward automatically. |
| **Diagnostics** | Runtime errors and UI timing are recorded in the playtest log and appear in 📋 Playtest report. The log is capped at 400 lines for performance. |
| **Accessibility** | Colorblind meter patterns, keyboard shortcuts (P play · S step · Space pause · 1–3 decide · Esc close), and an organ-music toggle separate from sound effects. |

## v6: control, voice, variety

| Area | What's new |
|---|---|
| **Code health** | `engine.js` was split: events in `events.js`, text in `text.js`, and v6 systems in `extras.js`, all built on a sim hook API (`preOurPA`, `preTheirPA`, `halfStart`, `preMoment`, `fired`, `UW.moments`, `g.api`). All game randomness is seeded, so every game can be **replayed exactly** ("▶ Watch the replay" in the postgame). There's also a test suite in the repo. |
| **Managing** | Pinch-hit, hit-and-run, intentional walk (walking their best hitter provokes them), and pulling your own pitcher. |
| **Showdowns** | Late, close, runners in scoring position, or your hitter against their ace with the bases loaded: pick an approach (take / protect / sit on the fastball), with odds and a pitch-by-pitch line. |
| **Opposing managers act** | Old-School and Analyst managers intentionally walk your sluggers, Hotheads storm out after a bat flip (+tilt), Player's Managers send up late pinch hitters. |
| **Weather** | Day sun (more hits), cold (slower composure recovery), rain (delays cool everyone off; ahead after six, you can stall for a rain-shortened win). |
| **The PA announcer speaks** | Uses the browser's built-in speech. Mispronounce His Name is read aloud, mangled; plus home runs, ejections and walk-offs. Toggle it on the title screen. |
| **Voices** | Postgame player quotes by archetype, an opposing manager quote, a choice of team statement (stand by them / apologize / no comment) that affects moods and heat, a clubhouse feed, and a live #Unwritten social feed during games. |
| **Faces and logos** | Generated faces for every player (sunglasses for Showboats, a mustache for Villains, a gray beard for Veterans; expressions follow mood) and team logos. |
| **Rule-card drafts** | Pick 1 of 3 one-series tricks at the start of every series (9 cards). |
| **Invent a rule** | Combine two rules into your own named rule (8 RP, up to 3). When it's banned, the official rule quotes your name for it. |
| **Rule packs** | Load community rules from JSON (a sample pack is included). They're validated and sanitized, and become usable rules. |
| **League randomizer and editor** | Randomize starters, tactics and manager styles. Rename teams and recolor them. |
| **Ironman** | Leave mid-game and your coach finishes it on autopilot with the same seed, so there's no re-rolling. |
| **Stats** | Box scores, team leaders, franchise records, season awards (MVP with writer bias against villains, Villain of the Year, Cy Young), and a franchise wall for notable players who leave. |
| **Their file on you** | The intel card shows which of your players' tricks the opponent has catalogued. |
| **Postseason** | A 4-team bracket: a best-of-3 semifinal, then the Championship Series, with home field to the higher seed. The owner's goal is now to *reach the Championship Series*. |
| **Farm system** | Prospects develop every game. When called up, their archetype is shaped by your team identity. |
| **Request a friendly umpire** | An office action: +6 heat, and you get the most patient umpire who doesn't hate you. |
| **Guided first game** | Four coach bubbles in your first game explain the scoreboard, the face, malice and the controls. |
| **Screen-reader narration** | An optional live region reads the play-by-play. |
| **Balance** | Rally Mode now starts at 76 tilt. Rivalry builds more slowly (so half-measures aren't punished). The starter kit beats playing clean again. |

## v5: focus, feel and arc

| Area | What changed |
|---|---|
| **Consolidated screens** | 8 tabs became 5: Front Office · Game Plan · **The Notebook** (Rulebook / Research / Arms Race) · **The Team** (Clubhouse / Market & Trades) · League (Standings / Career). The header leads with **malice runs**; villainy, mood and payroll moved to a sub-line. Counters, desensitization and copycats are one "Intel & adaptation" card. |
| **Event cap** | At most one optional event between games. Mandatory ones (hearings, unlocks, press conferences, the All-Star break, the deadline, identity, crises) still appear. |
| **Turning points** | Full-screen stamps for CHASED!, EJECTED!, BENCHES CLEAR!, WALK-OFF!, HIDDEN BALL TRICK!, RIVALRY GAME, and more. "+0.6 MALICE" pops. "+18 ire" floats off the mound. The pitcher's face cracks below 25 composure. |
| **Decision cadence** | At most 4 calls a game. Home-run calls only when they matter, error calls only when your dugout is wired, stall calls only in close games. |
| **Your call** | Three plays you call proactively at the top of your half-inning, once each per game: Grind Him Down, Ambush the First Pitch, Full Dugout Assault. |
| **Why you won or lost** | A one-line diagnosis in every postgame (rally runs, your tilt, a hostile umpire, errors, homers, malice). |
| **Season arc** | Pick a team identity each season (Villains / Analysts / Spoilers), which sets an owner goal and modifies ire and heat. A midseason crisis (notebook leak, star injury, or a rival's surge). A playoff race card with magic number and games back, and a final-week banner. |
| **Arch-rival** | The team you've feuded with most becomes a career-long arch-rival: rivalry games carry heat ×1.2, a tilted opponent and an RP bonus, and the rivalry persists across seasons. |
| **The Arms Race** | Your notebook (discovery dates and sources) side by side with the league's growing rulebook (amendments and repeals). |
| **Hearings** | Now in stages: fight, settle or defy, then a cross-examination (stonewall, blame a player, or charm). Losing means a fine and 5 games of probation. |
| **Named aces** | One hand-made star per team with a bio and specific triggers: The Deacon, The Fuse, Old Money, Pinch, Silk. |
| **New rules** | The Slow Trot, The Phantom Hamstring, Talk to the Catcher (via the new Method Acting research). |
| **Balance** | Sweet Time ire 4 → 3. Catcher talk and the Slow Trot buffed. Nightmare is much harder (weaker roster, +35% heat). Stadium costs ×1.5. Re-sign asks went up. |
| **First session** | You open against the volatile Lumberjacks with a free look at their starter. One-time 💡 tips for your first decision and first malice run. |
| **Playtest log** | Records tab visits, decisions (and whether you took the default), game length, speeds, calls and office actions, stored locally. "📋 Playtest report" on the title screen copies a summary. |

Difficulty curve (a player who researches and assigns rules, default decisions): Rookie ~70% playoffs, GM ~47%, Nightmare ~10%.

## v4: the game loop

| Area | What it does |
|---|---|
| **Onboarding** | In season 1, the Market, Clubhouse, Trades and Career screens unlock over the first 12 games, each introduced with a memo from the coach. Scenarios and the daily challenge start fully unlocked. |
| **Highlights mode** (default speed) | Races through routine at-bats and slows down for rule triggers, incidents, home runs, late scoring chances and decisions. |
| **Decision odds** | Every call shows its numbers, e.g. "HBP risk 12% → 31%," bunt success, ire gained, complaints left. The screen dims and a tension cue plays. |
| **Consequence echoes** | After a call, the log reports what followed: "Your call — Push him over the edge: next 3 PAs → 0 hits, 2 walks; 1 run (0.8 malice)." |
| **Retaliation tuning** | Pitcher ire drains more slowly and the throw-at-you threshold is lower. Even the starter kit now sees a beanball about every 4 games. |
| **Owner goals** | Three goals each season (the playoffs plus two of: winning record, few bans, attendance, malice, villainy, profit, a sweep). They feed owner patience. |
| **Opposing managers** | A named manager per team: Old-School (mound visits, early hooks, complaints to the league), Hothead (orders beanballs), Analyst (well-timed mound visits), Player's Manager (his team cools off fast). |
| **Rule stats** | Career games, win rate, ire per game and malice runs on every rule card. Sweet Time was nerfed (deniability 90 → 82). |
| **Writing** | About three times as much play-by-play, flavor and headline text, plus beat writer Marty Kessler's columns on streaks, sweeps, bans and malice. |
| **Office** | Film Study has diminishing returns within a series. A daily ⭐ opportunity: intercept their lineup card, wet the infield, a bobblehead night, a sports psychologist, a leaked rumor, a charity photo-op. |
| **Projections** | Cost 1 RP, and show fuzzy ranges unless you're an Analyst or have the right research. |
| **Your ballpark** | Six upgrades: weaponized PA, the bad visiting clubhouse, video room, legal defense fund, party deck, scouting department. Home crowds tilt opponents; hostile away crowds tilt you. |
| **Rival GM** | One opposing GM notices you, then copies your favorite tactic, then lobbies the league against you. |
| **Playoffs** | National TV: heat ×1.5, villainy ×2, stricter umpires, a trophy ceremony. |
| **Expansion** | The Bayou Gators (season 3) and Mesa Monks (season 4) join, each with its own manager and tactics. |
| **More scenarios** | The Choirboys, Personal Vendetta, The Inherited Mess (8 total). |
| **Presentation** | Runners travel the basepaths, the batter swings, the umpire gets a face, crowd ambience swells with tension, the postgame is a newspaper front page with a "photo," and there's a season recap reel and a copyable season card. |
| **Accessibility & mobile** | Tooltips on every meter, ARIA roles, focus outlines, keyboard shortcuts, reduced motion, and a stacked mobile layout. |

## Balance (v15: 60 seasons per strategy, independent careers)

| Strategy | Win % | Malice runs/game | Playoffs |
|---|---|---|---|
| clean (no tricks) | ~35 | 0.1 | ~20% |
| starter (default kit, never changed) | ~35 | 0.26 | ~18% |
| learner (researches, fills slots) | ~53 | 0.94 | ~78% |
| villain (full kit every game) | ~49 | 0.79 | ~70% |

Margins are about ±10 points on playoff odds at 60 seasons.

## Balance before v15 (60 simulated seasons, using default decisions)

| Strategy | Win % (full / short season) | Bans / season |
|---|---|---|
| Clean baseball | 37% / 37% | 0 |
| Starter kit | 38% / 41% | 0.4–1.0 |
| Everything unlocked, loaded | 53% / 57% | 3.0–4.2 |

Retaliations per game: 0.25 with the starter kit, 1.3–1.7 fully loaded.

Default decisions are passive, so an active player should beat these numbers.
