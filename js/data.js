// Unwritten — static game data
var UW = globalThis.UW = globalThis.UW || {};

// ---------------------------------------------------------------------------
// THE UNWRITTEN RULEBOOK
// kind: batter (assigned to hitters, 2 slots each) | pitcher (1 slot per starter)
//       team (game-plan slot) | office (game-plan slot, fires pregame)
// tag: which psychological trigger on the opposing pitcher it hits
// ire: base ire generated per trigger   deny: plausible deniability (0-100)
// ---------------------------------------------------------------------------
UW.RULES = {
  admire: {
    name: 'Admire Your Work', kind: 'batter', tag: 'celebration', ire: 18, deny: 20,
    trigger: 'Hits a home run',
    desc: 'Stand and watch it. Flip the bat. Jog slowly enough that the pitcher memorizes your face.',
    effect: 'Big ire spike on the pitcher. High retaliation risk.',
    written: 'Rule 5.09(k): A batter shall not remain stationary in the box for more than 1.5 seconds after contact for the purpose of "enjoying it."'
  },
  sweet: {
    name: 'Take Your Sweet Time', kind: 'batter', tag: 'pace', ire: 3, deny: 82,
    trigger: 'Every plate appearance',
    desc: 'Use every legal second. Re-strap the gloves. Step out. Contemplate the infinite.',
    effect: 'Small, steady ire and composure drain. Almost undetectable.',
    written: 'Rule 6.02(d)(4): A batter may adjust each batting glove no more than once per plate appearance. Velcro is to be treated as a privilege.'
  },
  bunt: {
    name: 'The Sacrilegious Bunt', kind: 'batter', tag: 'sacred', ire: 22, deny: 35,
    trigger: 'Pitcher is dealing (4th inning+, no hits allowed), or sometimes vs a composed pitcher',
    desc: 'Break up the no-hitter with a bunt. Technically legal. Spiritually a war crime.',
    effect: 'Decent chance of a cheap single. Enormous ire, especially vs traditionalists.',
    written: 'Rule 5.10(n): A bunt attempted while the opposing pitcher has a no-hitter in progress shall be ruled a "dick move" and the batter called out.'
  },
  umpire: {
    name: 'Work the Umpire', kind: 'batter', tag: 'umpire', ire: 2, deny: 70,
    trigger: 'Borderline calls',
    desc: 'Sigh at strike two. Glance back. Ask, politely, where that pitch was.',
    effect: 'Shifts close calls your way. Burns umpire patience. Ejection risk.',
    written: 'Rule 8.01(h): Players may not sigh, exhale audibly, or "look back like that" at the home plate umpire.'
  },
  mound: {
    name: 'Cross the Mound', kind: 'batter', tag: 'celebration', ire: 8, deny: 45,
    trigger: 'After scoring a run',
    desc: 'Shortest path back to the dugout? Straight over the rubber. Every time.',
    effect: 'Moderate ire whenever this player scores.',
    written: 'Rule 4.06(c): No player of the offensive team shall touch, cross, or "vibe on" the pitcher\'s mound.'
  },
  inside: {
    name: 'The Unnecessary Inside Pitch', kind: 'pitcher', tag: null, ire: 0, deny: 50,
    trigger: 'Opposing plate appearances',
    desc: 'Pitch inside. Then further inside. Establish that the inner half is a suggestion.',
    effect: 'Opposing hitters strike out more and hit less. Raises their team tilt. HBP risk.',
    written: 'Rule 6.02(c)(9): A pitch thrown inside "for no particular reason" shall be considered to have a particular reason.'
  },
  stare: {
    name: 'The Long Stare', kind: 'pitcher', tag: null, ire: 0, deny: 75,
    trigger: 'After a strikeout',
    desc: 'Hold the follow-through. Stare at the hitter all the way back to the dugout. Do not blink.',
    effect: 'Rattles opposing hitters (stacking contact penalty). Raises tilt.',
    written: 'Rule 6.03(f): Following a strikeout, eye contact between pitcher and batter shall not exceed two (2) seconds.'
  },
  rosin: {
    name: 'Rosin Bag Theater', kind: 'pitcher', tag: null, ire: 0, deny: 85,
    trigger: 'Opposing plate appearances with runners on base',
    desc: 'Pick up the rosin bag. Put it down. Pick it up again. Shake off four signs. Step off.',
    effect: 'Hitters lose rhythm with men on base.',
    written: 'Rule 5.07(c)(2): The rosin bag may be handled no more than twice per batter. Pitchers who "look like they\'re thinking about it" will be warned.'
  },
  chorus: {
    name: 'The Dugout Chorus', kind: 'team', tag: 'chatter', ire: 6, deny: 40,
    trigger: 'Opponent errors, walks, wild pitches',
    desc: 'The entire dugout celebrates every small victory. Especially their mistakes. Especially loudly.',
    effect: 'Ire on the pitcher plus opposing team tilt.',
    written: 'Rule 4.07(e): Dugout celebrations of an opponent\'s error shall not include choreography, kazoos, or the word "yikes."'
  },
  earnDP: {
    name: 'Make Them Earn the Double Play', kind: 'team', tag: 'basepath', ire: 5, deny: 60,
    trigger: 'Ground balls with a runner on first',
    desc: 'Hard, legal, enthusiastic slides into second. Every single time.',
    effect: 'Fewer double plays, more rushed throws and errors. Occasional injury to a fielder.',
    written: 'Rule 6.01(j)(2): A runner sliding into second must demonstrate a "bona fide attempt to reach the base" and "a bona fide attempt to be nice."'
  },
  runup: {
    name: 'Run Up the Score', kind: 'team', tag: 'sacred', ire: 6, deny: 10,
    trigger: 'Leading by 5 or more',
    desc: 'Keep stealing. Keep swinging 3-0. Mercy is for people who have already lost.',
    effect: 'Extra steals and runs. Massive tilt and rivalry. Everyone hates you.',
    written: 'Rule 5.06(c)(9): A team leading by five or more runs may not steal a base, swing 3-0, or "look that happy."'
  },
  chirp: {
    name: 'Bench Jockeying', kind: 'team', tag: 'chatter', ire: 3, deny: 60,
    trigger: 'Every half-inning',
    desc: 'A steady stream of commentary from the dugout regarding the pitcher\'s mechanics, haircut and mother.',
    effect: 'Constant low ire and tilt.',
    written: 'Rule 4.06(a)(3): Remarks directed at an opposing player\'s haircut are hereby a reportable offense.'
  },
  signs: {
    name: 'Read the Signs', kind: 'team', tag: null, ire: 0, deny: 25,
    trigger: 'Runner on second base',
    desc: 'The runner on second watches the catcher. Touches his helmet. Nobody can prove a thing.',
    effect: 'Big hitting boost with a runner on second. If caught: scandal.',
    written: 'Rule 6.04(e): A baserunner on second base shall face the outfield at all times.'
  },
  story: {
    name: 'Plant a Story', kind: 'office', tag: 'chatter', ire: 0, deny: 75,
    trigger: 'Pregame',
    desc: 'An anonymous source questions the opposing starter\'s commitment, conditioning, and marriage.',
    effect: 'Opposing starter begins the game with -15 composure.',
    written: 'League Directive 2: Clubs shall not refer to opposing players as "a source close to the situation."'
  },
  mispronounce: {
    name: 'Mispronounce His Name', kind: 'office', tag: 'chatter', ire: 10, deny: 95,
    trigger: 'Pregame (via your PA announcer)',
    desc: 'Your stadium announcer gets the opposing starter\'s name wrong. Differently. Every inning.',
    effect: 'Opposing starter begins the game with ire.',
    written: 'League Directive 7: Public address announcers must pronounce all player names "as God and their mothers intended."'
  }
};

// Opposing-pitcher trigger tags
UW.TAGS = {
  celebration: 'Celebrations',
  pace: 'Slow pace',
  sacred: 'Sacred cows (bunts, run-ups)',
  umpire: 'Umpire drama',
  chatter: 'Dugout chatter',
  basepath: 'Hard slides'
};

// ---------------------------------------------------------------------------
// ARCHETYPES — what traditional scouting doesn't price in
// ---------------------------------------------------------------------------
UW.ARCHETYPES = {
  showboat:    { name: 'The Showboat',     desc: 'Celebration rules generate +60% ire.', pit: 'Celebrates every strikeout. Each one winds the other dugout up.' },
  pest:        { name: 'The Pest',         desc: 'Pace and umpire rules +60% effect.', pit: 'Never in a hurry. Hitters square him up less with men on base.' },
  instigator:  { name: 'The Instigator',   desc: '+15% ire on every rule your team triggers while he plays.', pit: '+15% ire on every rule your team triggers while he pitches.' },
  iceman:      { name: 'The Ice Man',      desc: 'Never brawls. Never rattled. Never invited to parties.', pit: 'Never rattled. Your own dugout loses its temper 30% more slowly while he pitches.' },
  hothead:     { name: 'The Hothead',      desc: '+power when the opponent is tilted. May charge the mound when hit.', pit: 'Strikes out more hitters when the opponent is tilted.' },
  villain:     { name: 'The Villain',      desc: 'Draws most of the retaliation meant for his teammates. Never injured by it. Fans buy his jersey.', pit: 'Takes the blame. Halves retaliation against your hitters while he pitches. Fans buy his jersey.' },
  squeaky:     { name: 'The Squeaky Wheel',desc: 'Work the Umpire is twice as effective and costs half the patience.', pit: 'Asks about every ball. Walks fewer hitters.' },
  opportunist: { name: 'The Opportunist',  desc: '+contact and +power vs pitchers under 40 composure.', pit: 'Finishes the job. Strikes out more hitters with two outs.' },
  veteran:     { name: 'The Veteran',      desc: 'Rules he executes draw half the league heat.' },
  none:        { name: 'Ballplayer',       desc: 'Just plays baseball. How quaint. Dislikes the system (morale).' }
};

// ---------------------------------------------------------------------------
// COMBOS — discovered when both rules fire in the same game
// ---------------------------------------------------------------------------
UW.COMBOS = [
  { id: 'coronation', rules: ['admire', 'chorus'], name: 'The Coronation',
    desc: 'Admire Your Work generates 60% more ire while the dugout serenades.',
    hint: 'Something about home runs and a very loud dugout.' },
  { id: 'filibuster', rules: ['sweet', 'umpire'], name: 'The Filibuster',
    desc: 'Sweet Time drains an extra 3 composure per plate appearance.',
    hint: 'Slowness, but make it procedural.' },
  { id: 'message', rules: ['inside', 'chirp'], name: 'The Message',
    desc: 'The Unnecessary Inside Pitch also rattles the hitters who saw it.',
    hint: 'Pitch inside. Then make sure they know it was on purpose.' },
  { id: 'salt', rules: ['runup', 'bunt'], name: 'Salt the Earth',
    desc: 'The opponent cannot enter Rally Mode. They just... give up.',
    hint: 'Desecrate two sacred cows in one afternoon.' },
  { id: 'pileon', rules: ['earnDP', 'chorus'], name: 'Pile On',
    desc: 'Hard slides cause errors far more often.',
    hint: 'Knock them over, then laugh about it.' },
  { id: 'victorylap', rules: ['admire', 'mound'], name: 'The Victory Lap',
    desc: 'Crossing the mound after a home run generates triple ire.',
    hint: 'A long trot home, via a scenic route.' },
  { id: 'bulletin', rules: ['story', 'mispronounce'], name: 'Bulletin Board Material',
    desc: 'The opposing starter arrives already furious (+15 ire, -10 composure).',
    hint: 'Two office pranks, one very bad morning.' },
  { id: 'dirtywork', rules: ['signs', 'sweet'], name: 'Plausible Patience',
    desc: 'Nobody notices sign-stealing when your hitter takes forever. Never caught.',
    hint: 'Give your runner on second more time to look.' },
  { id: 'wallofsound', rules: ['chirp', 'chorus'], name: 'Wall of Sound',
    desc: 'Dugout tilt effects are 50% stronger.',
    hint: 'Your dugout never, ever stops talking.' }
];

// ---------------------------------------------------------------------------
// RESEARCH — the GM's notebook tech tree
// ---------------------------------------------------------------------------
UW.BRANCHES = [
  { id: 'psych', name: 'Psychological Warfare', blurb: 'Exploit egos, emotions and grudges.' },
  { id: 'games', name: 'Gamesmanship', blurb: 'Weaponize pace, basepaths and etiquette.' },
  { id: 'mach',  name: 'The Machiavellian', blurb: 'Exploit media, league politics and loopholes.' },
  { id: 'anal',  name: 'The Analyst', blurb: 'Boring, legal, effective. Moneyball.' }
];

UW.RESEARCH = [
  { id: 'provocation', branch: 'psych', name: 'Basic Provocation', cost: 0, req: [], unlocks: ['admire', 'chorus'],
    desc: 'Identify emotional triggers.' },
  { id: 'humiliation', branch: 'psych', name: 'Public Humiliation', cost: 4, req: ['provocation'], unlocks: ['mound', 'stare'],
    desc: 'Celebration tactics.' },
  { id: 'rivalry', branch: 'psych', name: 'Rivalry Engineering', cost: 6, req: ['humiliation'], unlocks: [],
    desc: 'All ire +25% against teams with rivalry 40+.' },
  { id: 'advpsych', branch: 'psych', name: 'Advanced Psychological Warfare', cost: 10, req: ['rivalry'], unlocks: [],
    desc: 'Coordinated provocation: all ire +20%.' },

  { id: 'pace', branch: 'games', name: 'Pace Theory', cost: 0, req: [], unlocks: ['sweet', 'inside'],
    desc: 'Time is a resource. Theirs.' },
  { id: 'basepaths', branch: 'games', name: 'Basepath Aggression', cost: 4, req: ['pace'], unlocks: ['earnDP', 'rosin'],
    desc: 'Every slide is a statement.' },
  { id: 'umpsych', branch: 'games', name: 'Umpire Psychology', cost: 5, req: ['basepaths'], unlocks: ['umpire', 'chirp'],
    desc: 'Umpires are people. People can be worn down.' },
  { id: 'sacred', branch: 'games', name: 'Sacred Cows', cost: 7, req: ['umpsych'], unlocks: ['bunt', 'runup'],
    desc: 'The most hallowed traditions are the most exploitable.' },

  { id: 'media', branch: 'mach', name: 'Media Relations', cost: 4, req: [], unlocks: ['story', 'mispronounce'],
    desc: 'Control the narrative before first pitch.' },
  { id: 'office', branch: 'mach', name: 'Friends in the Office', cost: 6, req: ['media'], unlocks: [],
    desc: 'Unlocks Lobby the Commissioner. League fines halved.' },
  { id: 'espionage', branch: 'mach', name: 'Signal Intelligence', cost: 7, req: ['office'], unlocks: ['signs'],
    desc: 'Information wants to be free.' },
  { id: 'loophole', branch: 'mach', name: 'Loophole Law', cost: 9, req: ['espionage'], unlocks: [],
    desc: 'All rules draw 30% less heat. Loopholes cost half.' },

  { id: 'spray', branch: 'anal', name: 'Spray Charts', cost: 3, req: [], unlocks: [],
    desc: 'Team contact +4. Old-fashioned, but it works.' },
  { id: 'tunnel', branch: 'anal', name: 'Pitch Tunneling', cost: 5, req: ['spray'], unlocks: [],
    desc: 'Staff stuff +4.' },
  { id: 'composure', branch: 'anal', name: 'Composure Analytics', cost: 6, req: ['tunnel'], unlocks: [],
    desc: 'Probable starters are scouted automatically. +1 RP per game.' },
  { id: 'market', branch: 'anal', name: 'Market Inefficiency', cost: 8, req: ['composure'], unlocks: [],
    desc: 'Free-agent psych profiles always visible. Prices -25%.' }
];

// ---------------------------------------------------------------------------
// THE LEAGUE
// ---------------------------------------------------------------------------
UW.TEAMS = [
  { id: 'pilgrims',    city: 'Granite City', name: 'Pilgrims',    off: 61, pit: 63, def: 64, tradition: 1.3,
    color: '#257de0', blurb: 'Stoic, devout, joyless. Have never once flipped a bat.' },
  { id: 'lumberjacks', city: 'Cascadia',     name: 'Lumberjacks', off: 65, pit: 58, def: 57, tradition: 1.0,
    color: '#f47230', blurb: 'Big beards, short fuses. Will absolutely fight you.' },
  { id: 'senators',    city: 'New Carthage', name: 'Senators',    off: 63, pit: 65, def: 66, tradition: 1.6,
    color: '#00b894', blurb: 'Old money. Older traditions. Consider bunting a hate crime.' },
  { id: 'crabs',       city: 'Delmarva',     name: 'Crabs',       off: 58, pit: 60, def: 59, tradition: 0.9,
    color: '#f2a600', blurb: 'Scrappy, petty, and honestly kind of like you.' },
  { id: 'mirage',      city: 'Sun Valley',   name: 'Mirage',      off: 67, pit: 62, def: 61, tradition: 0.8,
    color: '#ee7fac', blurb: 'Rich, talented, unbothered. The league\'s best team on paper.' }
];

UW.TEMPERS = {
  volatile: { label: 'Volatile', comp: [32, 48], vol: 1.15, agg: 1.5, nick: ['The Fuse', 'Kettle', 'Short Wick', 'Hot Sauce', 'Mount Saint'] },
  proud:    { label: 'Proud',    comp: [48, 62], vol: 0.85, agg: 1.15, nick: ['The Senator', 'Old Glory', 'The Professor', 'Deacon'] },
  steady:   { label: 'Steady',   comp: [60, 74], vol: 0.6, agg: 0.8, nick: ['Metronome', 'Tugboat', 'Lunch Pail', 'The Accountant'] },
  icy:      { label: 'Icy',      comp: [74, 88], vol: 0.35, agg: 0.5, nick: ['The Glacier', 'Deep Freeze', 'Mr. Nothing', 'The Monk'] }
};

UW.FIRST = ['Dutch','Rusty','Cody','Marcus','Tito','Hank','Dmitri','Jalen','Boone','Ezra','Ricky','Wade','Javier','Colt',
  'Mickey','Otis','Sal','Luis','Theo','Bo','Gus','Kenji','Andre','Rafael','Tucker','Cal','Moose','Jeb','Vinnie','Ike',
  'Clint','Darnell','Yuri','Pedro','Skip','Lefty','Royce','Benny','Amos','Rocco','Duane','Hector','Silas','Nate'];
UW.LAST = ['Pruett','Kowalski','Delgado','Barnhart','McAllister','Szymanski','Okafor','Bramlett','Vance','Huckabee',
  'Restrepo','Lindqvist','Tanaka','Grubb','Fontaine','Pettibone','Castellanos','Whitlock','Dunleavy','Marchetti',
  'Booker','Ostrowski','Haskins','Quintero','Sorensen','Abernathy','Rudd','Varga','Coyle','Mahoney','Bettencourt',
  'Pickett','Lomax','Albrecht','Fairweather','Gutierrez','Swann','Kozlowski','Nakamura','Dempsey','Thibodeaux'];
UW.POSITIONS = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];

UW.UMPIRES = [
  { name: 'Doug Ferrante', patience: 55, note: 'Famously thin-skinned.' },
  { name: 'Walt Nesbitt', patience: 70, note: 'Has seen it all. Hated most of it.' },
  { name: 'Gloria Abernathy', patience: 60, note: 'Will warn you exactly once.' },
  { name: 'Eustace "Hawk" Pell', patience: 45, note: 'Ejected a mascot in 2019.' },
  { name: 'Ron Dibble', patience: 80, note: 'Mostly just wants to get home.' }
];

UW.COMMISSIONER = 'Commissioner Harlan Vale';

// Rules that fire many times per game level up more slowly
UW.FREQUENT = ['sweet', 'umpire', 'inside', 'rosin', 'chirp', 'signs', 'chorus', 'earnDP'];

// Starting philosophy (class)
UW.PHILOSOPHIES = {
  villain: { name: 'The Villain', blurb: 'Psychological warfare.',
    desc: 'Starts with Public Humiliation researched. All ire +10%. Starts notorious (villainy 20).' },
  analyst: { name: 'The Analyst', blurb: 'Moneyball, but mean.',
    desc: 'Starts with Spray Charts. Hitters +3 contact. +4 research points. Projections show win odds.' },
  mach:    { name: 'The Machiavellian', blurb: 'Institutional manipulation.',
    desc: 'Starts with Media Relations. +$1.0M budget. League heat cools 15 per game instead of 10.' }
};

// How opponents counter your favorite trigger at the start of a series
UW.COUNTERS = {
  celebration: 'Their pitchers have been coached to look away from your celebrations. Celebration ire −35%.',
  pace:        'They requested strict pitch-clock enforcement. Pace ire −35%.',
  sacred:      'Their clubhouse has accepted that you are animals. Sacred-cow ire −35%.',
  chatter:     'Their pitchers are wearing earplugs. Dugout chatter ire −35%.',
  umpire:      'The league assigned a veteran crew to this series. They have heard it all: working the umpire gets 35% fewer calls.',
  basepath:    'Their infielders practiced avoiding your slides. Hard-slide errors halved.'
};

// League copycats: once you overuse these, opponents start doing them to YOUR pitchers
// How many uses before the league copies you. Set below where each rule usually gets banned (a ban ends the copying too).
UW.COPYCAT = {
  sweet:  { need: 75, text: 'Copycats: teams around the league now Take Their Sweet Time against your pitchers.' },
  admire: { need: 10, text: 'Copycats: opposing hitters now admire their home runs off your pitchers. Your staff is NOT okay.' },
  chirp:  { need: 28, text: 'Copycats: every dugout in the league now bench-jockeys your pitchers.' }
};

// ===========================================================================
// v3 CONTENT
// ===========================================================================

// A rule you can only find by digging through the archives
UW.RULES.hiddenball = {
  name: 'The Hidden Ball Trick', kind: 'team', tag: 'sacred', ire: 20, deny: 55,
  trigger: 'Once per game, with an opposing runner on base',
  desc: 'Your first baseman "forgets" to give the ball back. The runner takes a lead. You tag him. Nobody speaks to you again.',
  effect: 'Free out (60%) and an enormous amount of ire. If it fails: embarrassment.',
  written: 'Rule 6.02(a)(9): The ball shall be returned to the pitcher promptly and "in good faith." Infielders may not hide it "anywhere, including on their person."'
};

// Three-rule combos
UW.COMBOS.push(
  { id: 'fulltreatment', rules: ['admire', 'chorus', 'mound'], name: 'The Full Treatment',
    desc: 'A home run with all three: the pitcher loses an extra 15 composure on the spot.',
    hint: 'Watch it. Celebrate it. Walk all over it.' },
  { id: 'procedure', rules: ['sweet', 'umpire', 'rosin'], name: 'Death by Procedure',
    desc: 'Opposing pitchers stop recovering composure between batters entirely.',
    hint: 'Slow at the plate. Slow on the mound. Slow with the umpire.' },
  { id: 'scorched', rules: ['runup', 'bunt', 'chirp'], name: 'Scorched Earth',
    desc: 'Opponents cannot rally and commit 5% more errors. Rivalry gains double.',
    hint: 'Desecrate everything and never stop talking.' },
  { id: 'mindgames', rules: ['story', 'mispronounce', 'stare'], name: 'Mind Games',
    desc: 'The opposing starter begins at 25 ire and −20 composure.',
    hint: 'A newspaper, a microphone, and a very long look.' }
);

// Archetypes unlocked by achievements (appear in the free-agent pool once earned)
UW.ARCHETYPES.enforcer = { name: 'The Enforcer', desc: 'Retaliation against teammates −50%. Never suspended for brawling.', pit: 'Halves retaliation against your hitters while he pitches.', locked: true };
UW.ARCHETYPES.mole     = { name: 'The Mole',     desc: 'His rule triggers draw no league heat at all.', locked: true };
UW.ARCHETYPES.diva     = { name: 'The Diva',     desc: '+80% ire on every rule he triggers. Mood swings wildly.', pit: 'Strikes out more hitters in front of his own fans. Mood swings wildly.', locked: true };

// How each opposing team plays YOU dirty (frequency scales with rivalry)
UW.TEAM_TACTICS = {
  pilgrims:    ['umpire'],
  lumberjacks: ['inside', 'chirp'],
  senators:    ['inside'],
  crabs:       ['sweet', 'chorus', 'admire'],
  mirage:      ['umpire', 'admire']
};

// Sponsors with tastes
UW.SPONSORS = {
  bank:   { name: 'Hollis Family Savings & Loan', likes: 'clean', pay: 0.05, desc: 'Leaves after a brawl or a ban.' },
  rage:   { name: 'RAGE Energy', likes: 'villain', pay: 0.07, desc: 'Leaves if you play three tame games in a row.' },
  cleats: { name: 'Bulldog Cleats', likes: 'winning', pay: 0.04, desc: 'Leaves if your record drops below .400.' }
};

// League-wide mid-season modifiers
UW.CRACKDOWNS = [
  { id: 'pace', text: 'PACE-OF-PLAY CRACKDOWN: the league is timing everything. Pace ire −40% for 6 games.', tag: 'pace', mult: 0.6, games: 6 },
  { id: 'sportsmanship', text: 'SPORTSMANSHIP WEEK: heat from your rules is doubled for 4 games. There are posters.', heatMult: 2, games: 4 },
  { id: 'umpires', text: 'UMPIRE UNION STATEMENT: umpires are "done being sighed at." Umpire patience −30% for 5 games.', ump: 0.7, games: 5 },
  { id: 'celebrate', text: 'LET THE KIDS PLAY: the league launches a "celebrate the game" campaign. Celebration heat halved for 6 games.', tag: 'celebration', heatTag: 0.5, games: 6 }
];

// Legacy perks (one point per season, two for a title)
UW.LEGACY = {
  oldfriends: { name: 'Old Friends in the Office', desc: 'League heat cools 3 more per game.' },
  network:    { name: 'Scouting Network', desc: 'Every probable starter arrives with his top trigger known.' },
  merch:      { name: 'Merch Empire', desc: 'Gate & merchandise revenue +25%.' },
  tenure:     { name: 'Tenure', desc: 'Owner patience +25, and losing seasons hurt it less.' },
  notebook2:  { name: 'The Second Notebook', desc: '+1 research point per game.' },
  agents:     { name: 'Friendly Agents', desc: 'Free agents, trades and re-signings cost 20% less.' }
};

UW.ACHIEVEMENTS = {
  firstblood:  { name: 'First Blood', desc: 'Get an opposing pitcher ejected.' },
  brawl:       { name: 'Bench-Clearer', desc: 'Start a brawl.', unlocks: 'enforcer' },
  malice5:     { name: 'Malice Aforethought', desc: 'Score 3+ malice runs in one game.', unlocks: 'diva' },
  banned:      { name: 'Rule Maker', desc: 'Get one of your rules written into the rulebook.' },
  lawyered:    { name: 'Lawyered', desc: 'Find a loophole.', unlocks: 'mole' },
  desecration: { name: 'Desecration', desc: 'Break up a no-hitter with a bunt.' },
  nemesis:     { name: 'Arch-Enemy', desc: 'Make a nemesis.' },
  sweep:       { name: 'Broom Closet', desc: 'Sweep a series.' },
  combos5:     { name: 'Field Researcher', desc: 'Discover 5 combos.' },
  allcombos:   { name: 'The Complete Notebook', desc: 'Discover every combo.' },
  confirmed:   { name: 'Peer Reviewed', desc: 'Confirm 8 hypotheses.' },
  copycat:     { name: 'Trendsetter', desc: 'Get copied by the league.' },
  villain100:  { name: 'Public Enemy No. 1', desc: 'Reach 100 villainy.' },
  champion:    { name: 'Champion', desc: 'Win a championship.' },
  cleanchamp:  { name: 'Clean Hands', desc: 'Win a championship without a single ban that season.' },
  dynasty:     { name: 'Dynasty', desc: 'Win two championships in one career.' },
  apology:     { name: 'Sincerely Insincere', desc: 'Apologize to an umpire.' },
  broke:       { name: 'Creative Accounting', desc: 'Go into debt.' },
  archives:    { name: 'Historian', desc: 'Discover the Hidden Ball Trick.' },
  traded:      { name: 'Wheeler-Dealer', desc: 'Complete a trade.' }
};

UW.SCENARIOS = {
  cleanhands: { name: 'Clean Hands', desc: 'Win the championship without a single rule being banned.', phil: 'analyst', length: 'short' },
  rulemaker:  { name: 'Rule Maker', desc: 'Get 3 rules written into the rulebook in one season.', phil: 'villain', length: 'short' },
  worst:      { name: 'Worst to First', desc: 'Your roster has been gutted (all ratings −6). Make the playoffs anyway.', phil: 'villain', length: 'short' },
  enemy:      { name: 'Public Enemy', desc: 'Reach 100 villainy AND make the playoffs.', phil: 'villain', length: 'full' },
  longcon:    { name: 'The Long Con', desc: 'Win the championship without league heat ever reaching 60.', phil: 'mach', length: 'short' },
  choirboys:  { name: 'The Choirboys', desc: 'Every player on your roster is a Ballplayer who hates the system. Make the playoffs.', phil: 'analyst', length: 'short' },
  vendetta:   { name: 'Personal Vendetta', desc: 'The Commissioner already hates you: vendetta 3, heat 50, two rules pre-banned. Win the title.', phil: 'mach', length: 'short' },
  inherited:  { name: 'The Inherited Mess', desc: 'You take over mid-season at 4-11 with a 30-game schedule. Make the playoffs.', phil: 'villain', length: 'full' }
};

// ===========================================================================
// v4 CONTENT
// ===========================================================================
UW.BASE_TEAMS = UW.TEAMS.slice();

UW.EXPANSION = [
  { id: 'gators', city: 'Bayou', name: 'Gators', off: 62, pit: 60, def: 58, tradition: 0.9,
    color: '#008a17', blurb: 'Expansion team. Loud, swampy, and they brought their own kazoos.' },
  { id: 'monks', city: 'Mesa', name: 'Monks', off: 60, pit: 66, def: 65, tradition: 1.4,
    color: '#6a4ce2', blurb: 'Expansion team. Took a vow of silence. Will break it to report you.' }
];
UW.EXPANSION_TEMPERS = { gators: ['volatile', 'volatile', 'steady'], monks: ['icy', 'icy', 'proud'] };
UW.EXPANSION_TACTICS = { gators: ['chorus', 'chirp', 'sweet'], monks: ['umpire'] };

// Opposing managers: each one plays you differently
UW.MANAGERS = {
  pilgrims:    { name: 'Ezekiel Hart', style: 'oldschool', label: 'Old-School', note: 'Pulls a rattled pitcher early and visits the mound to calm him. Reports you to the league.' },
  lumberjacks: { name: 'Bram "Axe" Kowalczyk', style: 'hothead', label: 'Hothead', note: 'Orders retaliation without hesitation (+40% beanball risk).' },
  senators:    { name: 'Winthrop Dunsmore III', style: 'oldschool', label: 'Old-School', note: 'Considers your existence a personal insult. Mound visits, early hooks, league complaints.' },
  crabs:       { name: 'Dee Pettaway', style: 'players', label: "Player's Manager", note: 'Keeps her clubhouse loose: their tilt cools almost twice as fast.' },
  mirage:      { name: 'Dr. Lena Voss', style: 'analyst', label: 'Analyst', note: 'Reads your notebook like a spreadsheet. Uses a mound visit at exactly the right moment.' },
  gators:      { name: 'Boudreaux Fontenot', style: 'hothead', label: 'Hothead', note: 'Will fight you. Will fight his own players. Will fight the mascot.' },
  monks:       { name: 'Brother Anselm', style: 'analyst', label: 'Analyst', note: 'Speaks only to make mound visits. They are devastatingly effective.' }
};

// Stadium upgrades (money sinks; most only matter at home)
UW.STADIUM = {
  pa:        { name: 'Weaponized PA System', cost: 1.5, desc: 'Home games: opponents start with +8 tilt.' },
  clubhouse: { name: 'The Bad Visiting Clubhouse', cost: 1.0, desc: 'Home games: their starter begins −5 composure. No hot water. Ever.' },
  video:     { name: 'Video Room', cost: 2.0, desc: '+1 research point per game.' },
  legal:     { name: 'Legal Defense Fund', cost: 1.5, desc: 'Hearings: plead-deniability success +20%.' },
  deck:      { name: 'Party Deck', cost: 1.0, desc: 'Dirtbag Faithful grow 50% faster.' },
  scouting:  { name: 'Scouting Department', cost: 2.0, desc: 'Each Scout action reveals two triggers instead of one.' }
};

// One special opportunity appears in the office each day
UW.DAILY_OPS = {
  lineupcard: { name: 'Intercept Their Lineup Card', desc: 'Next game: they start +10 tilt. +3 heat.' },
  groundskeeper: { name: 'Have a Word With the Groundskeeper', desc: 'Next game: their fielders commit more errors (wet infield). +2 heat.' },
  bobblehead: { name: 'Villain Bobblehead Night', desc: '+8 Dirtbag Faithful, +$0.30M.' },
  psychologist: { name: 'Hire a Sports Psychologist (1 day)', desc: '+10 mood for every player. −$0.20M.' },
  leak: { name: 'Leak a Rumor About Their Starter', desc: 'Next game: their starter begins at +12 ire. +2 heat.' },
  donation: { name: 'Charity Photo-Op', desc: '−12 heat, +5 traditionalist fans. −$0.25M.' }
};

// Owner's goals for each season (2-3 drawn)
UW.OWNER_GOALS = {
  playoffs:   { name: 'Reach the Championship Series', check: S => S.outcome === 'champion' || (S.playoff && (S.playoff.round === 2 || (S.outcome === 'lost' && S.playoff.lostRound === 2))) },
  winning:    { name: 'Finish above .500', check: S => S.standings.us.w > S.standings.us.l },
  fewbans:    { name: 'No more than 1 rule banned', check: S => (S.bansThisSeason || 0) <= 1 },
  attendance: { name: 'Fans: Faithful + Traditionalists ≥ 90', check: S => S.fans.faithful + S.fans.trad >= 90 },
  malice:     { name: 'Manufacture 10+ malice runs', check: S => S.malice >= 10 },
  villain:    { name: 'Reach 60 villainy', check: S => S.villainy >= 60 },
  profit:     { name: 'End the season with a budget of $5M+', check: S => S.money >= 5 },
  sweep:      { name: 'Sweep at least one series', check: S => !!S.sweptThisSeason }
};

UW.BEAT_WRITER = 'Marty Kessler, the Hollis Ledger';


// ===========================================================================
// v5 CONTENT
// ===========================================================================

// Three more rules in the categories people actually use (celebration, pace, chatter)
Object.assign(UW.RULES, {
  trot: {
    name: 'The Slow Trot', kind: 'batter', tag: 'celebration', ire: 12, deny: 75,
    trigger: 'Hits a home run (automatic, stacks with Admire)',
    desc: 'No bat flip. No stare. Just the slowest, most deliberate home run trot in the history of the sport.',
    effect: 'Moderate ire on every homer, and very hard to punish.',
    written: 'Rule 5.06(b)(7): A batter who hits a home run shall circle the bases "at a pace consistent with having somewhere to be."'
  },
  fakeinjury: {
    name: 'The Phantom Hamstring', kind: 'batter', tag: 'pace', ire: 7, deny: 60,
    trigger: 'Once per game per player, 3rd inning or later, against a pitcher in rhythm',
    desc: 'He grabs the back of his leg. The trainer jogs out. Four minutes later he is completely fine.',
    effect: 'Breaks the pitcher\'s rhythm (−6 composure) and drains umpire patience.',
    written: 'Rule 5.12(b)(10): A player who requests the trainer must be at least "a little bit" injured.'
  },
  catcherchat: {
    name: 'Talk to the Catcher', kind: 'batter', tag: 'chatter', ire: 3, deny: 85,
    trigger: 'Half of plate appearances',
    desc: 'Friendly conversation with the catcher about his family, his framing, and what the pitcher said about him.',
    effect: 'Small ire, and the catcher relays it. Small umpire drain.',
    written: 'Rule 5.04(e): The batter shall not engage the catcher in "personal conversation," "gossip," or "a bit."'
  }
});
UW.RESEARCH.push({ id: 'method', branch: 'psych', name: 'Method Acting', cost: 7, req: ['humiliation'], unlocks: ['trot', 'fakeinjury', 'catcherchat'],
  desc: 'Every gesture is a performance. Every performance is a weapon.' });
UW.FREQUENT.push('catcherchat');

// Named aces: one hand-made star per team with a storyline
UW.ACES = {
  pilgrims: { name: 'Josiah Thorne', nick: 'The Deacon', temper: 'icy', comp: 86,
    triggers: { celebration: 1.9, pace: 0.5, sacred: 1.6, umpire: 1, chatter: 1, basepath: 1 },
    bio: 'Has never shown emotion on a baseball field. Rumor has it a bat flip once made him blink.' },
  lumberjacks: { name: 'Derek Morrison', nick: 'The Fuse', temper: 'volatile', comp: 30,
    triggers: { celebration: 1.8, pace: 1, sacred: 1, umpire: 1, chatter: 2.1, basepath: 0.5 },
    bio: 'Five ejections last season. Owns a punching bag with a bat-flip silhouette on it.' },
  senators: { name: 'Charles Whitmore IV', nick: 'Old Money', temper: 'proud', comp: 60,
    triggers: { celebration: 1, pace: 0.5, sacred: 2.2, umpire: 1.5, chatter: 1, basepath: 1 },
    bio: 'Fourth generation Senator. Has a framed copy of the unwritten rules. Wrote half of them.' },
  crabs: { name: 'Lou "Pinch" Pagano', nick: 'Pinch', temper: 'volatile', comp: 42,
    triggers: { celebration: 0.5, pace: 1.9, sacred: 1, umpire: 1.6, chatter: 1, basepath: 1 },
    bio: 'A pest himself. Takes it extremely personally when someone out-pests him.' },
  mirage: { name: 'Kai Ashworth', nick: 'Silk', temper: 'icy', comp: 84,
    triggers: { celebration: 1, pace: 1.7, sacred: 1, umpire: 1, chatter: 0.5, basepath: 1.8 },
    bio: 'The best pitcher in the league and he knows it. Hates being made to wait more than anything.' }
};

// Team identity, declared each season
UW.IDENTITIES = {
  villains: { name: 'Villains', desc: 'All ire +10%, heat +10%. The owner wants villainy.', goal: 'villain' },
  analysts: { name: 'Analysts', desc: 'All ire −10%, heat −15%. The owner wants a winning record.', goal: 'winning' },
  spoilers: { name: 'Spoilers', desc: 'Ire +20% and +1 RP per win against teams ahead of you in the standings. The owner wants a sweep.', goal: 'sweep' }
};

// Proactive calls at the top of your half-inning (each once per game)
UW.PLAYS = {
  grind:   { name: 'Grind Him Down', desc: 'This half-inning: everyone works deep counts. More walks and strikeouts, +2 ire per PA.' },
  ambush:  { name: 'Ambush the First Pitch', desc: 'This half-inning: swing early. More hits, fewer strikeouts, and nobody takes Sweet Time.' },
  assault: { name: 'Full Dugout Assault', desc: 'This half-inning: +3 ire and +2 tilt every PA. +1 heat per PA.' }
};

// Midseason crises (one per season)
UW.CRISES = ['scandal', 'injury', 'surge'];
