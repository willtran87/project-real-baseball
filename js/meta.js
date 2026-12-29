// Unwritten — v7: modes & meta. Assistant GM, settings, analytics data, Hall of
// Shame, story campaign, league codes & duels, anti-you rule changes, rival
// notebook, dynasty threats, coaches, ladder, cosmetics, saves, error capture.
var UW = globalThis.UW = globalThis.UW || {};

(function () {
  const { clamp, pick, chance, shuffle } = UW.util;
  const fix2 = x => +x.toFixed(2);
  const headline = (S, t) => UW._headline(S, t);
  const LS = {
    get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };

  // ===========================================================================
  // Settings: switch off systems you don't care for
  // ===========================================================================
  UW.TOGGLES = {
    weather: 'Weather', cards: 'Rule-card drafts', crises: 'Midseason crises', farm: 'Farm system',
    feed: 'Live social feed', clubhouse: 'Random clubhouse events', presser: 'Press conferences'
  };
  UW.isOff = (S, k) => !!(S && S.settings && S.settings.off && S.settings.off[k]) || !!(S && S.features && S.features[k] === false); // not yet introduced (first season)
  const CLUB_EVENTS = ['objector', 'documentary', 'raise', 'truce', 'sponsor', 'cooler', 'experiment', 'bankOffer', 'cleatsOffer'];

  // ===========================================================================
  // Assistant GM
  // ===========================================================================
  UW.assistantRun = S => {
    const A = S.assistant || {};
    if (!A.on || S.phase === 'over' || S.phase === 'offseason') return [];
    const did = [];
    // optional events get the first (default) answer; mandatory ones stay with you
    const MAND = ['hearing', 'hearing2', 'unlock', 'identity', 'crisis', 'tradeDemand', 'story', 'storyEnd', 'dynasty', 'deadline', 'allstar'];
    if (A.events !== 'off') {
      let guard = 0;
      while (guard++ < 10) {
        const i = S.events.findIndex(e => !MAND.includes(e.type));
        if (i < 0) break;
        const e = S.events.splice(i, 1)[0];
        S.events.unshift(e);
        const o = UW.EVENTS[e.type].options(S, e.ctx || {}).filter(x => !x.disabled)[0];
        did.push(`${UW.EVENTS[e.type].title(S, e.ctx || {})}: ${o.label}`);
        UW.resolveEvent(S, o.id);
      }
    }
    let guard = 0;
    while (S.actions > 0 && guard++ < 4) {
      let id = null;
      if (A.scout !== false && UW.ACTIONS.scout.can(S)) id = 'scout';
      else if (A.daily !== false && UW.ACTIONS.daily && UW.ACTIONS.daily.can(S)) id = 'daily';
      else if (S.morale < 40 && UW.ACTIONS.meeting.can(S)) id = 'meeting';
      else if (S.heat >= 70 && UW.ACTIONS.lobby.can(S)) id = 'lobby';
      else id = 'film';
      did.push(`${UW.ACTIONS[id].dyn ? UW.ACTIONS[id].dyn(S).name : UW.ACTIONS[id].name}: ${UW.doAction(S, id) || ''}`);
    }
    return did;
  };
  UW.assistantOffseason = S => {
    if (!S.offseason) return [];
    const out = [];
    UW.allPlayers(S).filter(p => S.offseason.expiring.includes(p.id)).forEach(p => {
      if (p.ask <= Math.max(0.5, p.salary * 1.35) || p.careerTrig >= 30) out.push(UW.offResign(S, p.id));
      else out.push(UW.offRelease(S, p.id));
    });
    return out;
  };

  // ===========================================================================
  // Anti-you rule changes: the league changes the GAME, not just bans tricks
  // ===========================================================================
  // Give the owner a new goal without throwing out the one this season's identity set
  function swapGoal(S, goal) {
    if (S.goals.includes(goal)) return;
    const keep = S.identity && UW.IDENTITIES[S.identity] ? UW.IDENTITIES[S.identity].goal : null;
    let i = S.goals.length - 1; if (i > 0 && S.goals[i] === keep) i--;
    S.goals[i] = goal;
  }
  UW.LEAGUE_CHANGES = [
    { at: 2, id: 'pitchclock', name: 'The Pitch Clock', text: 'The league installs a pitch clock. Pace tactics lose 40% of their effect, forever.', short: 'Slow-pace tactics work 40% less', mod: { tag: 'pace', mult: 0.6 } },
    { at: 4, id: 'decorum', name: 'The Decorum Code', text: 'Dugout chatter now draws 50% more heat. There is a decorum officer. He has a clipboard.', short: 'Dugout chatter draws 50% more heat', mod: { tag: 'chatter', heatTag: 1.5 } },
    { at: 6, id: 'review', name: 'Umpire Review', text: 'Umpires can now review "attitude." Umpires lose their patience with your hitters 20% sooner.', short: 'Umpires lose patience 20% sooner', mod: { ump: 0.8 } },
    { at: 8, id: 'penaltybox', name: 'The Celebration Penalty Box', text: 'Excessive celebration now carries a one-game suspension (15% per offense).', short: 'Celebrating can cost a one-game suspension', mod: null }
  ];
  function applyLeagueChanges(S, rep) {
    S.leagueChanges = S.leagueChanges || [];
    const bans = S.written.length;
    UW.LEAGUE_CHANGES.forEach(c => {
      if (bans >= c.at && !S.leagueChanges.includes(c.id)) {
        S.leagueChanges.push(c.id);
        if (c.mod) { S.mods = S.mods || []; S.mods.push(Object.assign({ id: c.id, text: c.text, until: 1e9, permanent: true }, c.mod)); }
        headline(S, `${UW.COMMISSIONER} announces "${c.name}": ${c.text} Sources: "This is about one team."`);
        if (rep) rep.notes.push(`⚖️ LEAGUE RULE CHANGE — ${c.name}: ${c.text}`);
      }
    });
  }

  // ===========================================================================
  // Coaches (unlocked by achievements) and cosmetics (unlocked by challenges)
  // ===========================================================================
  UW.COACHES = {
    ray: { name: 'Coach Ray Dunbar', perk: 'No perk. Just vibes, and a notebook.', unlock: null },
    exump: { name: 'Sal "Blue" Moretti, Ex-Umpire', perk: 'Umpire patience +25%. Work the Umpire drains half as much.', unlock: 'apology' },
    nerd: { name: 'Dr. Priya Nand, Disgraced Analyst', perk: 'Projections are free and exact.', unlock: 'confirmed' },
    mascot: { name: 'Big Dirtbag, Former Mascot', perk: '+10 Dirtbag Faithful. The Dugout Chorus generates 30% more ire.', unlock: 'villain100' },
    knuckles: { name: 'Knuckles Kowalski, Retired Enforcer', perk: 'Your players are never suspended for brawls, and brawls lift morale +5.', unlock: 'brawl' }
  };
  UW.coachUnlocked = id => { const c = UW.COACHES[id]; return !c.unlock || !!UW.achievements()[c.unlock]; };

  UW.COSMETICS = {
    cream: { name: 'Cream notebook', need: 0 }, legal: { name: 'Yellow legal pad', need: 1 },
    graph: { name: 'Graph paper', need: 2 }, steno: { name: 'Steno pad', need: 3 }, blueprint: { name: 'Blueprint', need: 4 }, stained: { name: 'Coffee-stained classic', need: 5 }, chalk: { name: 'Chalkboard', need: 6 }
  };
  UW.challengesDone = () => Object.keys(UW.achievements()).filter(k => k.startsWith('scn_')).length;
  UW.cosmetic = () => { const v = LS.get('uw-paper', 'cream'); return Object.prototype.hasOwnProperty.call(UW.COSMETICS, v) ? v : 'cream'; };
  UW.setCosmetic = id => { if (UW.challengesDone() >= UW.COSMETICS[id].need) LS.set('uw-paper', id); };

  // ===========================================================================
  // The ladder: escalating challenges (built on the scenario system)
  // ===========================================================================
  UW.LADDER = [
    { id: 'l1', name: 'Rung 1: First Ejection', desc: 'Get an opposing pitcher ejected.', phil: 'villain', length: 'short', diff: 'rookie', check: S => (S.counters.ejections || 0) >= 1 },
    { id: 'l2', name: 'Rung 2: Malicious Intent', desc: 'Score 3+ malice runs in a single game.', phil: 'villain', length: 'short', diff: 'gm', check: S => (S.records || {}).maliceGame >= 3 },
    { id: 'l3', name: 'Rung 3: Desecration', desc: 'Break up a no-hitter with a bunt.', phil: 'villain', length: 'short', diff: 'gm', check: S => (S.counters.buntNH || 0) >= 1 },
    { id: 'l4', name: 'Rung 4: Legislator', desc: 'Get 3 rules banned in one season.', phil: 'villain', length: 'short', diff: 'gm', check: S => (S.bansThisSeason || 0) >= 3 },
    { id: 'l5', name: 'Rung 5: Choir Practice', desc: 'Reach the Championship Series with a roster of Ballplayers.', phil: 'analyst', length: 'short', diff: 'gm', setup: S => { UW.allPlayers(S).forEach(p => { p.arch = 'none'; p.rules = []; }); S.plan = []; }, check: S => S.outcome === 'champion' || (S.playoff && S.playoff.round === 2) },
    { id: 'l6', name: 'Rung 6: Everyone Hates You', desc: 'Have every team at 60+ rivalry at once.', phil: 'villain', length: 'full', diff: 'gm', check: S => UW.TEAMS.every(t => S.opps[t.id].rivalry >= 60) },
    { id: 'l7', name: 'Rung 7: Nightmare Title', desc: 'Win the championship on Commissioner\'s Nightmare.', phil: 'villain', length: 'short', diff: 'nightmare', check: S => S.outcome === 'champion' },
    { id: 'l8', name: 'Rung 8: The Impossible', desc: 'Ironman, Nightmare, randomized league. Win it all.', phil: 'mach', length: 'short', diff: 'nightmare', opts: { ironman: true, randomLeague: true }, check: S => S.outcome === 'champion' }
  ];
  UW.LADDER.forEach(d => { UW.SCENARIOS[d.id] = { name: d.name, desc: d.desc, phil: d.phil, length: d.length, ladder: true }; });
  UW.ladderUnlocked = i => i === 0 || !!UW.achievements()['scn_' + UW.LADDER[i - 1].id];
  const origStatus = UW.scenarioStatus;
  UW.scenarioStatus = S => {
    const d = S && UW.LADDER.find(x => x.id === S.scenario);
    if (!d) return origStatus(S);
    const done = !!d.check(S);
    return { name: d.name, desc: d.desc, done, failed: S.phase === 'over' && !done, progress: done ? 'Complete!' : d.desc };
  };
  const origNewScenario = UW.newScenario;
  UW.newScenario = (id, teamName) => {
    const d = UW.LADDER.find(x => x.id === id);
    if (!d) return origNewScenario(id, teamName);
    UW.newOpts = Object.assign({}, UW.newOpts, d.opts || {});
    const S = UW.newState(teamName, d.phil, d.length, d.diff);
    S.scenario = id; S.features = null;
    if (d.setup) d.setup(S);
    return S;
  };

  // ===========================================================================
  // League codes and pass-and-play duels
  // ===========================================================================
  const PHILS = ['villain', 'analyst', 'mach'], DIFFS = ['rookie', 'gm', 'nightmare'];
  UW.makeCode = o => `UNW-${(o.seed >>> 0).toString(36).toUpperCase()}-${PHILS.indexOf(o.phil)}${o.length === 'short' ? 'S' : 'F'}${DIFFS.indexOf(o.difficulty)}${o.random ? 'R' : 'N'}`;
  UW.parseCode = code => {
    const m = /^UNW-([0-9A-Z]+)-([0-2])([SF])([0-2])([RN])$/i.exec(String(code || '').trim().toUpperCase());
    if (!m) return null;
    return { seed: parseInt(m[1], 36), phil: PHILS[+m[2]], length: m[3] === 'S' ? 'short' : 'full', difficulty: DIFFS[+m[4]], random: m[5] === 'R' };
  };
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  UW.newFromCode = (code, teamName) => {
    const o = UW.parseCode(code);
    if (!o) return null;
    const orig = Math.random;
    Math.random = mulberry32(o.seed);
    let S;
    UW.sharedLeague = true;
    try { UW.newOpts = { randomLeague: o.random }; S = UW.newState(teamName, o.phil, o.length, o.difficulty); }
    finally { Math.random = orig; UW.sharedLeague = false; }
    S.code = UW.makeCode(o);
    return S;
  };
  UW.randomCode = o => UW.makeCode(Object.assign({ seed: Math.floor(Math.random() * 2147483647) }, o));
  UW.duels = () => LS.get('uw-duels', {});
  function recordDuel(S) {
    if (!S.code || S.duelDone) return;
    S.duelDone = true;
    const d = UW.duels();
    (d[S.code] = d[S.code] || []).push({ team: S.teamName, w: S.standings.us.w, l: S.standings.us.l, outcome: S.outcome, malice: +S.malice.toFixed(1), bans: S.written.length, date: new Date().toISOString().slice(0, 10) });
    LS.set('uw-duels', d);
  }

  // ===========================================================================
  // Story campaign: "The Unwritten Act" (3 short seasons)
  // ===========================================================================
  const B = (season, day, id, title, text, options) => ({ season, day, id, title, text, options });
  UW.STORY = [
    B(1, 0, 'prologue', 'Chapter 1: The Hire',
      'The owner hands you a folder. Your new head coach, <b>Ray Dunbar</b>, was banned from the league in 1998 for something the file only calls "the incident." The owner hired him anyway. "He sees the game differently," the owner says. "So will you."',
      [{ id: 'trust', label: 'Give the coach full control', desc: '+6 RP. The notebook is his.', fx: S => { S.rp += 6; } },
       { id: 'leash', label: 'Keep him on a short leash', desc: '−5 heat. The league notices your caution.', fx: S => { S.heat = Math.max(0, S.heat - 5); } }]),
    B(1, 4, 'vale1', 'Chapter 2: A Visit From the Commissioner',
      '<b>Harlan Vale</b> appears in your office uninvited. He looks at the notebook on your desk for a long time. "I know who your coach is," he says. "I was the one who banned him."',
      [{ id: 'defy', label: '"Then you know what he\'s capable of."', desc: '+10 villainy, Commissioner vendetta +1.', fx: S => { S.villainy = clamp(S.villainy + 10, 0, 100); S.vendetta = (S.vendetta || 0) + 1; } },
       { id: 'cordial', label: '"We\'re just here to play baseball, sir."', desc: '−10 heat. Vale doesn\'t believe you, but he leaves.', fx: S => { S.heat = Math.max(0, S.heat - 10); } }]),
    B(1, 8, 'rival1', 'Chapter 3: The Other Notebook',
      'At a league meeting, rival GM <b>Preston Vail</b> waves a notebook of his own. "Unwritten rules aren\'t a secret," he tells the room. "They\'re a market. And I\'m cornering it."',
      [{ id: 'feud', label: 'Start a public feud', desc: '+20 rivalry with his team. The papers love it.', fx: S => { const t = (S.rivalGM || {}).team; if (t) S.opps[t].rivalry = clamp(S.opps[t].rivalry + 20, 0, 100); } },
       { id: 'ignore', label: 'Say nothing', desc: '+3 morale. Your clubhouse respects the restraint.', fx: S => { S.morale = clamp(S.morale + 3, 0, 100); } }]),
    B(1, 13, 'leak', 'Chapter 4: The File',
      'Beat writer <b>Marty Kessler</b> calls. He has the 1998 file on Coach Dunbar, and he\'s running it tomorrow unless you give him a reason not to.',
      [{ id: 'run', label: 'Let it run', desc: '+10 heat, +10 villainy. The truth is out (partly).', fx: S => { S.heat += 10; S.villainy = clamp(S.villainy + 10, 0, 100); } },
       { id: 'bury', label: 'Give him a better story ($0.50M of access)', desc: 'The file stays buried. For now.', fx: S => { S.money = fix2(S.money - 0.5); } }]),
    B(2, 1, 'vale2', 'Chapter 5: The Offer',
      'Vale makes you an offer. Become the league\'s official "Etiquette Consultant." All you have to do is hand over the notebook. Your heat goes to zero. Your vendetta disappears. Two of your rules disappear with it.',
      [{ id: 'sell', label: 'Take the deal', desc: 'Heat 0, vendetta 0 — and two of your rules are banned.', fx: S => { S.heat = 0; S.vendetta = 0; Object.keys(S.rules).filter(id => UW.usable(S, id) && !S.customRules[id]).slice(0, 2).forEach(id => { S.rules[id].status = 'banned'; S.bansThisSeason = (S.bansThisSeason || 0) + 1; S.written.push({ rule: id, day: S.day, season: S.season, text: UW.RULES[id].written }); }); UW.allPlayers(S).forEach(p => (p.rules = p.rules.filter(r => UW.usable(S, r)))); S.plan = S.plan.filter(r => UW.usable(S, r)); } },
       { id: 'refuse', label: '"The notebook isn\'t for sale."', desc: 'Vendetta +1. Vale smiles, which is worse.', fx: S => { S.vendetta = (S.vendetta || 0) + 1; } }]),
    B(2, 6, 'confession', 'Chapter 6: The Incident',
      'Late one night, Coach Dunbar tells you what happened in 1998. He hid the ball. In the World Series. And the runner he tagged was Harlan Vale.',
      [{ id: 'loyal', label: 'Stand by your coach', desc: '+10 morale. He won\'t forget it.', fx: S => { S.morale = clamp(S.morale + 10, 0, 100); if (S.rules.hiddenball.status === 'locked') UW.unlockRule(S, 'hiddenball', 'archives'); } },
       { id: 'distance', label: 'Keep your distance', desc: '−10 heat. The league likes your judgment.', fx: S => { S.heat = Math.max(0, S.heat - 10); } }]),
    B(2, 11, 'rival2', 'Chapter 7: Poached',
      'Preston Vail hires away your assistant coach — and your assistant coach took photos of the notebook.',
      [{ id: 'buy', label: 'Buy him back ($1.00M)', desc: 'Your secrets stay yours.', fx: S => { S.money = fix2(S.money - 1); } },
       { id: 'war', label: 'Declare war', desc: '+20 rivalry and +10 villainy. Vail\'s team now uses your two best tricks against you.', fx: S => { const t = (S.rivalGM || {}).team; if (t) { S.opps[t].rivalry = clamp(S.opps[t].rivalry + 20, 0, 100); S.extraTactics = S.extraTactics || {}; S.extraTactics[t] = (S.extraTactics[t] || []).concat(UW.worthStealing(S, t, 2)); } S.villainy = clamp(S.villainy + 10, 0, 100); } }]),
    B(3, 0, 'act', 'Chapter 8: The Unwritten Act',
      'Vale announces "The Unwritten Act": if your team wins the championship this season, he will resign. If you don\'t, Coach Dunbar is banned for life. Again.',
      [{ id: 'accept', label: '"You\'re on."', desc: 'Win the title. Everything is riding on it.', fx: S => { S.goals = ['playoffs', 'winning', 'malice']; } }])
  ];
  UW.EVENTS.story = {
    can: () => false,
    title: (S, c) => UW.STORY.find(b => b.id === c.id).title,
    text: (S, c) => UW.STORY.find(b => b.id === c.id).text,
    options: (S, c) => UW.STORY.find(b => b.id === c.id).options.map(o => ({ id: o.id, label: o.label, desc: o.desc })),
    resolve: (S, c, o) => {
      const b = UW.STORY.find(x => x.id === c.id), opt = b.options.find(x => x.id === o);
      opt.fx(S); S.story.flags[b.id] = o; S.story.done[b.id] = true;
      return null;
    }
  };
  UW.storyEnding = S => {
    const f = S.story.flags;
    if (S.outcome === 'champion') {
      if (f.vale2 === 'sell') return ['A Hollow Crown', 'You won it all — with half a notebook. Vale resigns, but he takes your secrets to his memoir. Coach Dunbar retires quietly. Everyone knows what you gave up.'];
      if (f.confession === 'loyal') return ['The Redemption of Ray Dunbar', 'You won it all. Vale resigns at a podium, sweating. Coach Dunbar walks into the press room, sets the notebook on the table, and says nothing at all. He doesn\'t have to.'];
      return ['Champions of the Unwritten', 'You won it all. Vale resigns. The league rewrites the rulebook in your honor, which is to say, against you. Next season starts tomorrow.'];
    }
    if (f.vale2 === 'sell') return ['The Consultant', 'You lost, and you\'d already sold the notebook. Coach Dunbar is banned for life. You keep your job as the league\'s Etiquette Consultant. You are very, very good at it.'];
    return ['Banned for Life', 'You fell short. Coach Dunbar is banned for life, again. On his way out, he leaves the notebook on your desk with one line added on the last page: "Keep going."'];
  };
  UW.EVENTS.storyEnd = {
    can: () => false,
    title: S => 'Epilogue: ' + UW.storyEnding(S)[0],
    text: S => UW.storyEnding(S)[1],
    options: () => [{ id: 'ok', label: 'The end', desc: '' }],
    resolve: S => { S.story.finished = true; UW.award(S, 'scn_story'); return null; }
  };
  UW.newStory = teamName => {
    UW.newOpts = {};
    const S = UW.newState(teamName, 'villain', 'short', 'gm');
    S.story = { flags: {}, done: {} };
    S.rivalGM.name = 'Preston Vail'; // chapters 3 and 7 are about him
    S.features = null; S.career.patience = 100;
    storyBeats(S);
    return S;
  };
  function storyBeats(S) {
    if (!S.story || S.story.finished) return;
    UW.STORY.forEach(b => {
      if (!S.story.done[b.id] && b.season === S.season && b.day <= S.day && !S.events.some(e => e.type === 'story' && e.ctx.id === b.id)) S.events.push({ type: 'story', ctx: { id: b.id } });
    });
    if (S.season >= 3 && S.phase === 'over' && !S.events.some(e => e.type === 'storyEnd')) S.events.push({ type: 'storyEnd', ctx: {} });
    if (S.season < 3) S.career.patience = 100;   // the story never fires you early
  }

  // ===========================================================================
  // Rival notebook (the rival GM researches tricks to use on you)
  // ===========================================================================
  const RIVAL_POOL = ['sweet', 'chirp', 'chorus', 'admire', 'inside', 'umpire'];
  // What's in the rival's notebook that is still legal: a ban takes it away from them too
  UW.rivalTricks = S => ((S.rivalBook || {}).rules || []).filter(r => !S.rules[r] || !['banned', 'closed'].includes(S.rules[r].status));
  function rivalNotebook(S, g) {
    if (!S.rivalGM) return;
    const B0 = S.rivalBook = S.rivalBook || { rules: [], xp: 0 };
    if (g.oppId !== S.rivalGM.team) return;
    B0.xp++;
    if (B0.xp % 3 === 0) {
      const next = RIVAL_POOL.find(r => !B0.rules.includes(r) && !['banned', 'closed'].includes(S.rules[r].status));
      if (next) { B0.rules.push(next); headline(S, `${S.rivalGM.name}'s notebook grows: the ${UW.teamById(S.rivalGM.team).name} now practice "${UW.RULES[next].name}"`); }
    }
  }

  // ===========================================================================
  // Save export / import / migration, and error capture
  // ===========================================================================
  UW.SAVE_VERSION = 7;
  UW.migrate = S => {
    if (!S) return S;
    const d = (k, v) => { if (S[k] === undefined) S[k] = v; };
    d('season', 1); d('career', { seasons: [], titles: 0, patience: 70, malice: 0, fired: false });
    d('legacy', {}); d('legacyPts', 0); d('umps', {}); d('fans', { faithful: 10, trad: 55 }); d('sponsors', {});
    d('vendetta', 0); d('mods', []); d('highlights', []); d('leads', {}); d('archiveLeads', 0); d('comboHints', {});
    d('bansThisSeason', 0); d('peakHeat', 0); d('tame', 0); d('tradeBlock', {}); d('priceMult', 1); d('baseHeatDecay', S.heatDecay || 10);
    d('ruleStats', {}); d('streaks', { w: 0, l: 0, eject: 0 }); d('stadium', {}); d('extraTactics', {}); d('filmUses', 0);
    d('expansionTeams', []); d('goals', ['playoffs', 'winning', 'malice']); d('difficulty', 'gm');
    d('farm', []); d('awards', []); d('wall', []); d('records', { maliceGame: 0, maliceSeason: 0, winsSeason: 0, bansSeason: 0 });
    d('feed', []); d('customRules', {}); d('card', null);
    d('settings', { off: {} }); d('assistant', { on: false }); d('gameLog', []); d('shame', []); d('counters', {});
    d('leagueChanges', []); d('coach', 'ray');
    (S.mods || []).forEach(m => { const c = m.permanent && UW.LEAGUE_CHANGES.find(x => x.id === m.id); if (c) Object.assign(m, { text: c.text }, c.mod); });
    if (S.season === 1) (S.written || []).forEach(w => { w.season = w.season || 1; });
    Object.keys(UW.RULES).forEach(id => { if (!S.rules[id] && !UW.RULES[id].custom && !UW.RULES[id].pack) S.rules[id] = { status: 'locked', uses: 0, total: 0 }; });
    if (!Number.isFinite(S.morale)) S.morale = 60;
    if (UW.dropStaleEvents) UW.dropStaleEvents(S);
    UW.allPlayers(S).forEach(p => { if (!Number.isFinite(p.mood)) p.mood = 60; if (!p.age) p.age = 27; if (p.salary === undefined) p.salary = 0.4; if (p.years === undefined) p.years = 1; if (p.careerTrig === undefined) p.careerTrig = 0; });
    Object.values(S.opps || {}).forEach(O => { O.resist = O.resist || {}; O.grudges = O.grudges || {}; (O.starters || []).forEach(sp => { sp.known = sp.known || []; sp.hist = sp.hist || { faced: 0, ejected: 0, chased: 0, beaned: 0, ire: 0 }; }); });
    S.v = UW.SAVE_VERSION;
    return S;
  };
  UW.exportSave = S => 'UNWSAVE:' + btoa(unescape(encodeURIComponent(JSON.stringify(S))));
  UW.importSave = text => {
    try {
      const raw = String(text || '').trim();
      if (!raw.startsWith('UNWSAVE:')) return { err: 'That isn\'t an Unwritten save code.' };
      if (raw.length > 2e6) return { err: 'That save code is far too big to be real.' }; // real ones are well under 200 KB
      const S = JSON.parse(decodeURIComponent(escape(atob(raw.slice(8)))));
      // the shape of a save, checked before anything trusts it
      const okShape = S && typeof S === 'object' && !Array.isArray(S) && Array.isArray(S.roster) && Array.isArray(S.pitchers) && S.standings && typeof S.standings === 'object' && typeof S.teamName === 'string' && Number.isFinite(S.day);
      if (!okShape) return { err: 'The save code is damaged.' };
      UW.cleanSave(S); UW.migrate(S);
      return { S };
    } catch (e) { return { err: 'The save code could not be read.' }; }
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('error', e => { if (UW.plog) UW.plog('error', { msg: String(e.message).slice(0, 200), src: String(e.filename || '').split('/').pop(), line: e.lineno }); });
    window.addEventListener('unhandledrejection', e => { if (UW.plog) UW.plog('error', { msg: String(e.reason).slice(0, 200) }); });
  }
  const origReport = UW.playReport;
  UW.playReport = () => {
    let L = [];
    try { L = JSON.parse(localStorage.getItem('uw-playlog') || '[]'); } catch (e) { /* ignore */ }
    const errs = L.filter(e => e.type === 'error');
    const perf = L.filter(e => e.type === 'perf');
    const avg = perf.length ? (perf.reduce((a, e) => a + e.ms, 0) / perf.length).toFixed(1) : '—';
    return origReport() + `\nErrors: ${errs.length}${errs.length ? '\n' + errs.slice(-5).map(e => `  ${e.msg} (${e.src || '?'}:${e.line || '?'})`).join('\n') : ''}\nUI update time: avg ${avg}ms over ${perf.length} samples`;
  };

  // ===========================================================================
  // Hooks
  // ===========================================================================
  UW.hooks.newState.push(S => {
    S.settings = { off: {} }; S.assistant = { on: false }; S.gameLog = []; S.shame = []; S.counters = {};
    S.leagueChanges = []; S.rivalBook = { rules: [], xp: 0 };
    S.coach = UW.newOpts.coach && UW.coachUnlocked(UW.newOpts.coach) ? UW.newOpts.coach : 'ray';
    if (S.coach === 'mascot') S.fans.faithful += 10;
    S.v = UW.SAVE_VERSION;
    UW.newOpts = {};
  });

  UW.hooks.create.push((S, g) => {
    // banned tricks are gone for opponents too
    g.oppTactics = g.oppTactics.filter(r => !S.rules[r] || !['banned', 'closed'].includes(S.rules[r].status));
    const book = S.rivalGM && g.oppId === S.rivalGM.team ? UW.rivalTricks(S) : [];
    if (book.length) {
      g.oppTactics = Array.from(new Set(g.oppTactics.concat(book))); g.tacticP += 0.15;
      g.api.log('warn', `${S.rivalGM.name}'s notebook is in their dugout tonight: ${book.map(r => UW.RULES[r].name).join(', ')}.`);
    }
    if (UW.isOff(S, 'weather')) g.weather = 'clear';
    if (S.coach === 'exump') { g.ump.pat = Math.round(g.ump.pat * 1.25); g.ump.max = g.ump.pat; g.ump.start = g.ump.pat; }
  });

  UW.hooks.fired.push((g, id, actor, ire) => {
    const S = g.S;
    if (S.coach === 'exump' && id === 'umpire') g.ump.pat += actor && actor.arch === 'squeaky' ? 1.25 : 2.5; // half of what it cost
    if (S.coach === 'mascot' && id === 'chorus' && ire > 0) { g.api.addIre(ire * 0.3); g.ireByRule.chorus = (g.ireByRule.chorus || 0) + ire * 0.3; }
    if ((S.leagueChanges || []).includes('penaltybox') && actor && actor.id && !actor.bench && UW.RULES[id].tag === 'celebration' && chance(0.15)) {
      actor.suspended = Math.max(actor.suspended || 0, 2);
      g.api.log('warn', `🚨 CELEBRATION PENALTY BOX: ${actor.name} will sit out the next game.`);
    }
  });

  UW.hooks.afterGame.push((S, g, rep) => {
    // analytics log
    S.heatHist = (S.heatHist || []).concat(Math.round(S.heat)).slice(-30);
    S.gameLog = S.gameLog || [];
    const sp = g.oppStarter;
    const broke = g.events.find(e => ['chased', 'pitcherMeltdown', 'pitcherEjected'].includes(e.type) && e.who === sp.name);
    S.gameLog.push({ season: S.season || 1, day: S.day, opp: g.oppId, ire: Math.round(g.ireTotal), malice: +g.malice.toFixed(2), runs: g.score.us, ra: g.score.them, win: g.win, starter: sp.name, broke: !!broke, inn: broke ? broke.inn : null });
    S.gameLog = S.gameLog.slice(-400);
    // counters for the ladder
    S.counters = S.counters || {};
    g.events.forEach(e => {
      if (['pitcherEjected', 'pitcherMeltdown', 'brawl'].includes(e.type)) S.counters.ejections = (S.counters.ejections || 0) + 1;
      if (e.type === 'buntNoHit') S.counters.buntNH = (S.counters.buntNH || 0) + 1;
    });
    // Hall of Shame
    const big = { brawl: 'brawl', buntNoHit: 'bunt', hiddenBall: 'hiddenball', pitcherMeltdown: 'ejection', pitcherEjected: 'ejection', signScandal: 'scandal', rainCalled: 'rain', umpEject: 'ump' };
    const ev = g.events.find(e => big[e.type]);
    if (ev || rep.ban || rep.malice >= 3) {
      S.shame = (S.shame || []).concat({ season: S.season || 1, day: S.day, photo: ev ? big[ev.type] : rep.ban ? 'gavel' : 'devil', head: rep.headlines[0], score: `${g.score.us}-${g.score.them}`, opp: g.T.name, win: g.win }).slice(-40);
    }
    // coaches
    if (S.coach === 'knuckles' && g.events.some(e => e.type === 'brawl')) { UW.allPlayers(S).forEach(p => { if (p.suspended) p.suspended = 0; }); S.morale = clamp(S.morale + 5, 0, 100); rep.notes.push('Knuckles talked the league out of the suspensions'); }
    // the league changes the game; bans hit copycats too
    applyLeagueChanges(S, rep);
    if (rep.ban) {
      if (S.copied && S.copied[rep.ban]) { delete S.copied[rep.ban]; rep.notes.push(`The ban also ended the league's copycat use of ${UW.RULES[rep.ban].name}`); }
      const hit = UW.TEAMS.filter(t => (UW.TEAM_TACTICS[t.id] || []).includes(rep.ban) || ((S.rivalBook || {}).rules || []).includes(rep.ban) && S.rivalGM && S.rivalGM.team === t.id);
      if (hit.length) headline(S, `Your ban hurt the ${hit.map(t => t.name).join(' and ')} more than you: they relied on "${UW.RULES[rep.ban].name}" too`);
    }
    rivalNotebook(S, g);
    // settings: drop disabled systems' events
    S.events = S.events.filter(e => !(UW.isOff(S, 'crises') && e.type === 'crisis') && !(UW.isOff(S, 'cards') && e.type === 'draft') &&
      !(UW.isOff(S, 'presser') && e.type === 'presser') && !(UW.isOff(S, 'clubhouse') && CLUB_EVENTS.includes(e.type)));
    // story & duels
    storyBeats(S);
    if (S.phase === 'over') recordDuel(S);
    if (S.phase === 'over' && S.scenario && S.scenarioResult === 'failed' && UW.scenarioStatus(S).done) { S.scenarioResult = 'won'; UW.award(S, 'scn_' + S.scenario, rep); }
  });

  UW.hooks.newSeason.push(S => {
    // dynasty threats after a title
    const last = S.career.seasons[S.career.seasons.length - 1];
    if (last && last.outcome === 'champion' && !S.story) S.events.push({ type: 'dynasty', ctx: { kind: pick(['relocation', 'sale', 'strike']) } });
    storyBeats(S);
    if (UW.isOff(S, 'cards')) S.events = S.events.filter(e => e.type !== 'draft');
    if (UW.isOff(S, 'presser')) S.events = S.events.filter(e => e.type !== 'presser');
  });
  UW.hooks.newState.push(S => { storyBeats(S); });

  UW.EVENTS.dynasty = {
    can: () => false,
    title: (S, c) => ({ relocation: 'DYNASTY THREAT: Relocation', sale: 'DYNASTY THREAT: The team is sold', strike: 'DYNASTY THREAT: The umpires walk out' })[c.kind],
    text: (S, c) => ({
      relocation: 'Fresh off a title, the owner announces he is "exploring options" in a city with a nicer stadium. He wants attendance. Lots of it.',
      sale: 'The owner cashes out after the title. The new owner is a hedge-fund guy who "loves the brand" and has never seen a baseball game.',
      strike: 'The umpires\' union refuses to work your games "until further notice." Replacement umpires have been hired. They are very nervous.'
    })[c.kind],
    options: (S, c) => c.kind === 'relocation' ? [
      { id: 'stadium', label: 'Promise renovations ($2.00M)', desc: 'He stays. For now.', disabled: S.money < 2 },
      { id: 'bluff', label: 'Call his bluff', desc: 'Owner patience −15, and attendance becomes one of this season\'s goals.' }
    ] : c.kind === 'sale' ? [
      { id: 'ok', label: 'Meet the new owner', desc: 'Patience resets to 55. New goals.' }
    ] : [
      { id: 'ok', label: 'Deal with it', desc: 'For 6 games, replacement umpires: patience −40%, and nobody knows the strike zone.' }
    ],
    resolve: (S, c, o) => {
      if (c.kind === 'relocation') {
        if (o === 'stadium') { S.money = fix2(S.money - 2); return 'Renovations promised. The owner smiles.'; }
        S.career.patience = clamp(S.career.patience - 15, 0, 100); swapGoal(S, 'attendance'); return 'You called it. Now fill the seats.';
      }
      if (c.kind === 'sale') { S.career.patience = 55; S.goals = ['playoffs'].concat(shuffle(Object.keys(UW.OWNER_GOALS).filter(k => k !== 'playoffs')).slice(0, 2)); return 'The new owner says "synergy" eleven times.'; }
      S.mods = S.mods || []; S.mods.push({ id: 'strike', text: 'UMPIRE WALKOUT: replacement umpires (patience −40%).', ump: 0.6, until: S.day + 6 });
      return 'The replacements arrive. One of them is wearing the wrong shoes.';
    }
  };

  // Analyst coach: projections free and exact
  const pc = UW.projectCost, pf = UW.projectFuzzy;
  UW.projectCost = S => (S.coach === 'nerd' ? 0 : pc(S));
  UW.projectFuzzy = S => (S.coach === 'nerd' ? false : pf(S));

  // ===========================================================================
  // Exhibition: a single game, no career
  // ===========================================================================
  UW.newExhibition = (teamName, oppId, kit, difficulty) => {
    UW.newOpts = {};
    const S = UW.newState(teamName, 'villain', 'short', difficulty || 'gm');
    S.exhibition = true; S.features = null; S.events = [];
    const i = S.series.findIndex(x => x.opp === oppId);
    if (i > 0) { const t = S.series[0].opp; S.series[0].opp = oppId; S.series[i].opp = t; }
    UW._startSeries(S, S.series[0].opp);
    if (kit === 'all') {
      UW.RESEARCH.forEach(n => { S.research[n.id] = true; n.unlocks.forEach(r => { if (S.rules[r].status === 'locked') { S.rules[r].status = 'known'; S.rules[r].confirmed = true; S.rules[r].mult = 1; } }); });
      const R = S.roster, give = (p, ...rs) => (p.rules = rs);
      give(R[0], 'sweet', 'umpire'); give(R[1], 'catcherchat', 'mound'); give(R[2], 'admire', 'trot'); give(R[3], 'fakeinjury', 'admire');
      give(R[4], 'umpire', 'sweet'); give(R[5], 'bunt', 'sweet'); give(R[6], 'sweet', 'bunt'); give(R[7], 'admire', 'catcherchat'); give(R[8], 'sweet', 'bunt');
      S.pitchers.forEach((p, k) => (p.rules = [['inside', 'stare', 'rosin'][k]]));
      S.plan = ['chorus', 'chirp', 'mispronounce'];
    }
    const sp = UW.nextStarter(S); sp.scouted = true; sp.known = UW.notableTags(sp);
    return S;
  };
})();
