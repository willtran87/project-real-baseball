// Unwritten — game state, simulation and league logic (no DOM)
var UW = globalThis.UW = globalThis.UW || {};

(function () {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // All game randomness goes through rnd(). During a game it is seeded, so games can be replayed exactly.
  let RNG = null;
  const rnd = () => (RNG ? RNG() : Math.random());
  const mulberry32 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const seeded = (g, fn) => { const prev = RNG; RNG = g.rng; try { return fn(); } finally { RNG = prev; } };
  const pick = a => a[Math.floor(rnd() * a.length)];
  const randint = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const chance = p => rnd() < p;
  const shuffle = a => a.map(x => [rnd(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const uid = () => 'p' + Math.random().toString(36).slice(2, 9);
  const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (o[k] !== undefined ? o[k] : ''));
  const money = x => (x < 0 ? '−' : '') + '$' + Math.abs(x).toFixed(2) + 'M';
  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const escHtml = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC_MAP[c]);
  // Quotes and apostrophes become printed ones, which are safe in a page: "Don't Look" keeps its apostrophe (v28)
  const cleanPlain = (s, max) => UW.curl(String(s == null ? '' : s).replace(/<[^>]*>?/g, '').replace(/[<>&]/g, '')).replace(/^[“”‘’\s]+$/, '').trim().slice(0, max || 200);
  const cleanColor = (c, fb) => (/^#[0-9a-f]{6}$/i.test(String(c || '')) ? String(c) : (fb || '#555555'));
  UW.escHtml = escHtml;
  UW.cleanPlain = cleanPlain;
  UW.cleanColor = cleanColor;
  UW.util = { clamp, pick, randint, chance, money, shuffle, escHtml, cleanPlain, cleanColor, ordinal };
  // Straight quotes become printed ones. Saved text is stored this way too, so a page reads the same before and after a reload.
  UW.curl = s => String(s == null ? '' : s).replace(/(^|[\s([—–/])"/g, '$1“').replace(/"/g, '”')
    .replace(/(^|[\s(“])'([^'\n]*[^\s'])'(?=[\s.,!?;:)”]|$)/g, '$1‘$2’').replace(/'/g, '’');
  // The same for a line that carries tags. The tags are left alone, and a line break starts a new quote.
  UW.print = html => {
    const s = String(html == null ? '' : html).replace(/(<\/?[a-z][^>]*>)|&quot;|&#39;/gi, (m, tag) => tag || (m === '&quot;' ? '"' : "'"));
    const br = t => /^<(br|p|div|li)\b/i.test(t), text = UW.curl(s.replace(/<\/?[a-z][^>]*>/gi, t => (br(t) ? '\n' : ''))); let i = 0;
    return s.replace(/<\/?[a-z][^>]*>|[^<]+|</gi, m => { if (m[0] !== '<' || m === '<') return text.slice(i, i += m.length); if (br(m)) i++; return m; });
  };
  // An umpire's name can come back from an old save with its quotation marks changed or gone
  UW.umpByName = n => { const k = s => String(s || '').replace(/[^a-z]/gi, '').toLowerCase(); return UW.UMPIRES.find(u => k(u.name) === k(n)); };

  // Extension points (career.js, achievements, etc. register here)
  UW.hooks = { newState: [], create: [], afterGame: [], newSeason: [], preOurPA: [], preTheirPA: [], halfStart: [], preMoment: [], fired: [] };
  UW.moments = {};   // extra moment handlers: UW.moments[kind] = (g, option, ctx) => {}
  const runHooks = (name, ...args) => UW.hooks[name].forEach(f => f(...args));

  // Active league-wide modifiers (crackdowns)
  const modsOf = S => (S.mods || []).filter(m => m.until > S.day);
  UW.modsOf = modsOf;

  const teamById = id => UW.TEAMS.find(t => t.id === id);
  UW.teamById = teamById;

  // =========================================================================
  // Player generation
  // =========================================================================
  function blankStats() { return { g: 0, pa: 0, h: 0, hr: 0, bb: 0, k: 0, ire: 0 }; }
  function personName() { return pick(UW.FIRST) + ' ' + pick(UW.LAST); }

  function batter(o) {
    return Object.assign({ id: uid(), kind: 'bat', name: personName(), pos: 'DH', contact: 50, power: 50, speed: 50,
      arch: 'none', rules: [], injured: 0, suspended: 0, stats: blankStats() }, o);
  }
  function pitcher(o) {
    return Object.assign({ id: uid(), kind: 'pit', name: personName(), pos: 'SP', stuff: 55, control: 55, stamina: 25,
      arch: 'none', rules: [], injured: 0, suspended: 0, stats: blankStats() }, o);
  }
  UW.makeBatter = batter;

  function startingBatters() {
    return [
      batter({ name: 'Rusty Vance', pos: '2B', contact: 57, power: 34, speed: 66, arch: 'pest' }),
      batter({ name: 'Marcus Okafor', pos: 'CF', contact: 60, power: 48, speed: 70, arch: 'none' }),
      batter({ name: 'Dutch Pettibone', pos: 'C', contact: 49, power: 63, speed: 38, arch: 'showboat' }),
      batter({ name: 'Tito Restrepo', pos: '1B', contact: 51, power: 65, speed: 34, arch: 'hothead' }),
      batter({ name: 'Sal Marchetti', pos: 'DH', contact: 50, power: 57, speed: 33, arch: 'squeaky' }),
      batter({ name: 'Hank Grubb', pos: '3B', contact: 52, power: 53, speed: 40, arch: 'veteran' }),
      batter({ name: 'Wade Huckabee', pos: 'RF', contact: 54, power: 52, speed: 50, arch: 'none' }),
      batter({ name: 'Colt Bramlett', pos: 'LF', contact: 47, power: 50, speed: 56, arch: 'instigator' }),
      batter({ name: 'Ezra Lindqvist', pos: 'SS', contact: 53, power: 38, speed: 61, arch: 'iceman' })
    ];
  }
  function startingPitchers() {
    return [
      pitcher({ name: 'Boone Whitlock', stuff: 56, control: 54, stamina: 25, arch: 'villain' }),
      pitcher({ name: 'Kenji Tanaka', stuff: 57, control: 58, stamina: 24, arch: 'iceman' }),
      pitcher({ name: 'Otis Dunleavy', stuff: 55, control: 49, stamina: 26, arch: 'hothead' })
    ];
  }

  const TEMPER_BY_TEAM = {
    pilgrims: ['icy', 'steady', 'steady'],
    lumberjacks: ['volatile', 'volatile', 'proud'],
    senators: ['proud', 'proud', 'steady'],
    crabs: ['volatile', 'steady', 'proud'],
    mirage: ['icy', 'steady', 'proud']
  };

  function genStarter(team, temper) {
    const tp = UW.TEMPERS[temper];
    const triggers = {};
    Object.keys(UW.TAGS).forEach(t => (triggers[t] = 1));
    const tags = shuffle(Object.keys(UW.TAGS));
    triggers[tags[0]] = +(1.6 + rnd() * 0.7).toFixed(1);
    triggers[tags[1]] = +(1.4 + rnd() * 0.5).toFixed(1);
    triggers[tags[2]] = +(0.4 + rnd() * 0.2).toFixed(1);
    return {
      id: uid(), name: personName(), nick: pick(tp.nick), temper,
      stuff: team.pit + randint(-5, 6), control: team.pit + randint(-7, 6), stamina: randint(23, 28),
      comp: randint(tp.comp[0], tp.comp[1]), vol: tp.vol, agg: tp.agg, triggers,
      scouted: false, known: [], hist: { faced: 0, ejected: 0, chased: 0, beaned: 0, ire: 0 }, nemesis: false
    };
  }

  function makeAce(team) {
    const a = UW.ACES[team.id], tp = UW.TEMPERS[a.temper];
    return { id: uid(), name: a.name, nick: a.nick, temper: a.temper, stuff: team.pit + 5, control: team.pit + 3, stamina: 28,
      comp: a.comp, vol: tp.vol, agg: tp.agg, triggers: Object.assign({}, a.triggers), bio: a.bio, ace: true,
      scouted: false, known: [], hist: { faced: 0, ejected: 0, chased: 0, beaned: 0, ire: 0 }, nemesis: false };
  }

  function genLineup(team) {
    return UW.POSITIONS.map(pos => ({
      id: uid(), name: personName(), pos,
      contact: team.off + randint(-7, 7), power: team.off + randint(-10, 9), speed: randint(38, 72)
    }));
  }

  // =========================================================================
  // New game
  // =========================================================================
  UW.DIFF = {
    rookie:    { name: 'Rookie', contact: 4, stuff: 3, heat: 0.8, desc: 'Your hitters +4 contact, pitchers +3 stuff, heat −20%.' },
    gm:        { name: 'General Manager', contact: -3, stuff: -3, heat: 1, desc: 'The intended challenge: your roster starts a little worse than the league. Your notebook makes up the difference.' },
    nightmare: { name: "Commissioner's Nightmare", contact: -6, stuff: -5, heat: 1.35, desc: 'Much weaker roster, heat +35%, a less patient owner.' }
  };
  const diffOf = S => UW.DIFF[S.difficulty] || UW.DIFF.gm;

  UW.newState = function (teamName, phil, length, difficulty) {
    UW.TEAMS.length = 0; UW.BASE_TEAMS.forEach(t => UW.TEAMS.push(t));
    phil = UW.PHILOSOPHIES[phil] ? phil : 'villain';
    const S = {
      v: 2, teamName: teamName || 'Port Hollis Dirtbags', phil, length: length === 'short' ? 'short' : 'full', difficulty: UW.DIFF[difficulty] ? difficulty : 'gm',
      day: 0, phase: 'office', money: 3.0, rp: 3, heat: 0, villainy: 5, morale: 60, malice: 0,
      heatDecay: 10, ireMod: 1,
      research: {}, rules: {}, combos: {}, written: [], headlines: [],
      roster: startingBatters(), pitchers: startingPitchers(), rotation: 0, plan: [],
      fa: [], faScouted: false, actions: 2, opps: {}, standings: { us: { w: 0, l: 0 } },
      series: [], sIdx: 0, sGame: 0, results: [], playoff: null, outcome: null, lastGame: null,
      recentTags: [], copied: {}, leagueResist: {}, investigation: null, events: []
    };
    // invented rules belong to the career that invented them, and packs are added by registerCustom
    Object.keys(UW.RULES).filter(id => !UW.RULES[id].custom && !UW.RULES[id].pack).forEach(id => (S.rules[id] = { status: 'locked', uses: 0, total: 0 }));
    ['provocation', 'pace'].forEach(id => applyResearch(S, id));

    if (phil === 'villain') { applyResearch(S, 'humiliation'); S.ireMod = 1.1; S.villainy = 20; }
    if (phil === 'analyst') { applyResearch(S, 'spray'); S.roster.forEach(p => (p.contact += 3)); S.rp += 4; }
    if (phil === 'mach') { applyResearch(S, 'media'); S.money += 1; S.heatDecay = 15; }
    Object.values(S.rules).forEach(st => { if (st.status === 'known') { st.confirmed = true; st.mult = 1; } });

    UW.TEAMS.forEach(t => {
      S.opps[t.id] = {
        starters: TEMPER_BY_TEAM[t.id].map((tp, i) => (i === 0 && UW.ACES && UW.ACES[t.id] ? makeAce(t) : genStarter(t, tp))),
        lineup: genLineup(t), next: 0, rivalry: 0, resist: {}, grudges: {}, counter: null, carry: null, ser: null
      };
      S.standings[t.id] = { w: 0, l: 0 };
    });

    // Schedule: 3-game series. Short = each team once; full = each team twice.
    const rounds = S.length === 'short' ? 1 : 2;
    let order = [];
    for (let r = 0; r < rounds; r++) {
      let round = shuffle(UW.TEAMS.map(t => t.id));
      while (order.length && round[0] === order[order.length - 1]) round = shuffle(round);
      order = order.concat(round);
    }
    S.series = order.map((opp, i) => ({ opp, home: i % 2 === 0 }));
    startSeries(S, S.series[0].opp);

    refreshFA(S);
    S.roster[2].rules = ['admire'];
    S.roster[0].rules = ['sweet'];
    S.roster[4].rules = ['sweet'];
    S.roster[7].rules = ['sweet'];
    S.roster[3].rules = ['admire']; S.roster[5].rules = ['admire']; // v15: enough in the starting kit that malice moves from the first week
    S.plan = ['chorus'];
    S.pitchers[0].rules = ['inside'];
    headline(S, `${S.teamName} hire unconventional new coach; GM seen buying "a concerning number of notebooks"`);
    runHooks('newState', S);
    return S;
  };

  UW.totalGames = S => S.series.length * 3;
  UW._startSeries = (S, opp) => startSeries(S, opp);
  UW._genStarter = (t, tp) => genStarter(t, tp);
  UW._genLineup = t => genLineup(t);
  UW.TEMPER_BY_TEAM = TEMPER_BY_TEAM;

  function applyResearch(S, id) {
    const node = UW.RESEARCH.find(n => n.id === id);
    S.research[id] = true;
    node.unlocks.forEach(r => UW.unlockRule(S, r, 'research'));
  }

  function headline(S, text) { S.headlines.unshift({ day: S.day, text }); S.headlines = S.headlines.slice(0, 50); }
  UW._headline = headline;

  // A new series: the opponent picks a counter to your favorite trigger.
  function startSeries(S, oppId) {
    const O = S.opps[oppId];
    O.ser = { w: 0, l: 0 };
    O.carry = null;
    const totals = {};
    S.recentTags.forEach(g => Object.entries(g).forEach(([t, v]) => (totals[t] = (totals[t] || 0) + v)));
    const top = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
    O.counter = top && top[1] >= 60 ? top[0] : null;
  }

  // =========================================================================
  // Rules / research / plan helpers
  // =========================================================================
  UW.usable = (S, id) => S.rules[id] && (S.rules[id].status === 'known' || S.rules[id].status === 'loophole');

  // When an amendment was written. Before v28 most entries didn't record their season, so an old one gives only its game.
  UW.writtenWhen = (S, w) => w.day < 0 ? 'before your first game' : `after ${(S.season || 1) > 1 && w.season ? `season ${w.season}, ` : ''}game ${w.day + 1}`;
  UW.levelAt = id => (UW.FREQUENT.includes(id) ? [45, 120] : [12, 35]); // uses needed for levels 2 and 3
  UW.ruleLevel = (S, id) => {
    const t = S.rules[id].total;
    const [a, b] = UW.levelAt(id);
    return t >= b ? 3 : t >= a ? 2 : 1;
  };
  UW.nextLevelAt = (S, id) => {
    const [a, b] = UW.levelAt(id);
    const l = UW.ruleLevel(S, id);
    return l === 1 ? a : l === 2 ? b : null;
  };

  UW.denyOf = (S, id) => {
    const st = S.rules[id];
    let d = UW.RULES[id].deny + 5 * (UW.ruleLevel(S, id) - 1);
    if (st.status === 'loophole') d += 20;
    if (st.branch === 'refined') d += 15;
    return clamp(d, 0, 99);
  };

  // Lv3 rules can be specialized once: refined (+15 deniability) or amplified (+25% ire)
  UW.setBranch = (S, id, branch) => {
    const st = S.rules[id];
    if (UW.ruleLevel(S, id) < 3 || st.branch) return false;
    st.branch = branch;
    return true;
  };

  // Hypotheses: newly researched rules have unknown true strength until tested 3 times
  UW.HYPO_TESTS = 3;
  UW.unlockRule = (S, id, how) => {
    const st = S.rules[id];
    if (st.status !== 'locked') return false;
    st.status = 'known';
    st.found = { season: S.season || 1, day: S.day || 0 };
    st.confirmed = false; st.tests = 0;
    st.mult = +(0.8 + Math.random() * 0.45).toFixed(2);
    if (how) st.how = how;
    return true;
  };

  UW.canResearch = (S, id) => {
    const n = UW.RESEARCH.find(x => x.id === id);
    return !S.research[id] && n.req.every(r => S.research[r]) && S.rp >= n.cost;
  };
  UW.doResearch = (S, id) => {
    if (!UW.canResearch(S, id)) return false;
    const n = UW.RESEARCH.find(x => x.id === id);
    S.rp -= n.cost;
    applyResearch(S, id);
    if (id === 'composure') scoutNext(S, true);
    if (id === 'market') { S.faScouted = true; S.fa.forEach(f => (f.price = +(f.price * 0.75).toFixed(2))); } // works on today's pool, not only the next one
    return true;
  };

  UW.loopholeCost = S => (S.research.loophole ? 3 : 6);
  UW.doLoophole = (S, ruleId) => {
    const st = S.rules[ruleId];
    if (st.status !== 'banned' || S.rp < UW.loopholeCost(S)) return false;
    S.rp -= UW.loopholeCost(S);
    st.status = 'loophole';
    headline(S, `${S.teamName} legal team finds "a technically compliant interpretation" of the ${UW.RULES[ruleId].name} ban`);
    return true;
  };

  UW.allPlayers = S => S.roster.concat(S.pitchers);

  UW.moveLineup = (S, idx, dir) => {
    const j = idx + dir;
    if (j < 0 || j >= S.roster.length) return;
    [S.roster[idx], S.roster[j]] = [S.roster[j], S.roster[idx]];
  };

  function purgeRule(S, ruleId) {
    UW.allPlayers(S).forEach(p => (p.rules = p.rules.filter(r => r !== ruleId)));
    S.plan = S.plan.filter(r => r !== ruleId);
  }

  function topUsedRule(S) {
    let best = null;
    Object.keys(S.rules).forEach(id => {
      const st = S.rules[id];
      if (UW.usable(S, id) && st.uses > 0 && (!best || st.uses > S.rules[best].uses)) best = id;
    });
    return best;
  }

  // =========================================================================
  // Free agents — priced ONLY on traditional stats. That's the inefficiency.
  // =========================================================================
  const ARCH_POOL = ['showboat', 'pest', 'instigator', 'iceman', 'hothead', 'villain', 'squeaky', 'opportunist', 'veteran', 'none', 'none'];
  UW.ARCH_POOL = ARCH_POOL;

  function refreshFA(S) {
    const disc = (S.research.market ? 0.75 : 1) * (S.priceMult || 1);
    const pool = ARCH_POOL.concat(UW.unlockedArch ? UW.unlockedArch() : []);
    S.fa = [];
    for (let i = 0; i < 4; i++) {
      const c = randint(40, 72), p = randint(38, 74), s = randint(35, 75);
      const price = +((0.35 + Math.max(0, c + p + s - 150) * 0.03) * disc).toFixed(2);
      S.fa.push(batter({ pos: pick(UW.POSITIONS), contact: c, power: p, speed: s, arch: pick(pool), price }));
    }
    const st = randint(48, 68), ct = randint(46, 68);
    S.fa.push(pitcher({ stuff: st, control: ct, stamina: randint(22, 28), arch: pick(pool),
      price: +((0.4 + Math.max(0, st + ct - 100) * 0.05) * disc).toFixed(2) }));
    S.fa.forEach(f => UW.distinctName(S, f));
    S.faScouted = !!S.research.market;
  }
  UW.refreshFA = refreshFA;

  UW.sign = (S, faId, releaseId) => {
    const f = S.fa.find(x => x.id === faId);
    if (!f) return 'Player gone.';
    if (S.money < f.price) return 'Not enough money.';
    const list = f.kind === 'bat' ? S.roster : S.pitchers;
    const idx = list.findIndex(x => x.id === releaseId);
    if (idx < 0) return 'Pick someone to release.';
    const old = list[idx];
    if (f.kind === 'bat') f.pos = old.pos;
    f.rules = [];
    list[idx] = f;
    S.money = +(S.money - f.price).toFixed(2);
    S.fa = S.fa.filter(x => x !== f);
    headline(S, `${S.teamName} sign ${f.name}, release ${old.name}. Scouts baffled: "${f.name.split(' ')[1]}? Why?"`);
    return null;
  };

  // =========================================================================
  // Schedule helpers
  // =========================================================================
  UW.nextOpp = S => (S.phase === 'playoffs' ? S.playoff.opp : (S.series[S.sIdx] || {}).opp);
  UW.isHome = S => {
    if (S.phase !== 'playoffs') return S.series[S.sIdx].home;
    const P = S.playoff, better = !P.oppSeed || (P.seed || 1) < P.oppSeed;
    return (P.w + P.l) % 2 === 0 ? better : !better;
  };
  UW.lostSemi = S => S.outcome === 'lost' && !!S.playoff && S.playoff.lostRound === 1; // out in the semifinal, so not a runner-up
  UW.roundName = S => (S.phase === 'playoffs' && S.playoff && S.playoff.round === 1 ? 'Semifinal' : 'Championship Series');
  UW.nextStarter = S => { const O = S.opps[UW.nextOpp(S)]; return O.starters[O.next % 3]; };
  UW.seriesInfo = S => {
    const O = S.opps[UW.nextOpp(S)];
    return { game: (O.ser.w + O.ser.l) + 1, w: O.ser.w, l: O.ser.l };
  };

  // Scouting reveals one notable trigger at a time
  UW.notableTags = sp => Object.entries(sp.triggers).filter(e => e[1] !== 1)
    .sort((a, b) => Math.abs(b[1] - 1) - Math.abs(a[1] - 1)).map(e => e[0]);
  UW.scoutDone = sp => sp.scouted && UW.notableTags(sp).every(t => sp.known.includes(t));
  function scoutNext(S, full) {
    if (!UW.nextOpp(S)) return null;
    const sp = UW.nextStarter(S);
    sp.scouted = true;
    const left = UW.notableTags(sp).filter(t => !sp.known.includes(t));
    if (full) sp.known.push(...left);
    else if (left.length) sp.known.push(left[0]);
    return full ? null : left[0];
  }

  // =========================================================================
  // Office actions (2 per day)
  // =========================================================================
  UW.ACTIONS = {
    film:     { name: 'Film Study', desc: '+3 research points.', can: () => true,
                run: S => { S.rp += 3; return '+3 RP. The coach paused one bat flip 40 times.'; } },
    scout:    { name: 'Scout the Starter', desc: 'Reveal his temperament and one trigger per visit.', can: S => !UW.scoutDone(UW.nextStarter(S)),
                run: S => { const t = scoutNext(S); const sp = UW.nextStarter(S);
                  return t ? `${sp.name}: ${UW.TAGS[t]} ${sp.triggers[t] > 1 ? 'sets him off' : 'does nothing for him'}.` : `Dossier opened on ${sp.name}.`; } },
    interview:{ name: 'Interview Free Agents', desc: 'Reveal the psych profiles of the free-agent pool.', can: S => !S.faScouted,
                run: S => { S.faScouted = true; return 'You asked each free agent what makes them angry. Long answers.'; } },
    meeting:  { name: 'Clubhouse Meeting', desc: '+15 morale. Explain “the system” again.', can: S => S.morale < 100,
                run: S => { S.morale = clamp(S.morale + 15, 0, 100); return 'The coach drew a diagram of a bat flip. Morale +15.'; } },
    media:    { name: 'Talk Trash to Press', desc: '+6 villainy, +$0.25M, +5 heat, +5 rivalry.', can: () => true,
                run: S => { S.villainy = clamp(S.villainy + 6, 0, 100); S.money += 0.25; S.heat += 5;
                  const T = teamById(UW.nextOpp(S)); S.opps[T.id].rivalry = clamp(S.opps[T.id].rivalry + 5, 0, 100);
                  headline(S, `${S.teamName} GM on the ${T.name}: "We've studied them. They have feelings. Lots of them."`);
                  return 'Quotes delivered. Sponsors thrilled. League less so.'; } },
    lobby:    { name: 'Lobby the Commissioner', desc: '−$0.5M, −20 heat. Requires Friends in the Office.', can: S => S.research.office && S.money >= 0.5,
                run: S => { S.money -= 0.5; S.heat = Math.max(0, S.heat - 20); return 'A round of golf. The Commissioner shot a 71. Officially.'; } }
  };
  UW.doAction = (S, id) => {
    const a = UW.ACTIONS[id];
    if (S.actions <= 0 || !a.can(S)) return null;
    S.actions--;
    return a.run(S);
  };

  // =========================================================================
  // Between-game events (hearings + clubhouse drama)
  // =========================================================================
  UW.resolveEvent = (S, optId) => {
    const ev = S.events.shift();
    if (!ev) return null;
    return UW.EVENTS[ev.type].resolve(S, ev.ctx || {}, optId);
  };

  // =========================================================================
  // THE GAME SIMULATION
  // =========================================================================
  // Play-by-play and flavor text live in text.js
  const PBP = UW.PBP;
  const FLAVOR = UW.FLAVOR;

  function mangle(name) {
    const last = name.split(' ').pop();
    const vowels = 'aeiou';
    return last.replace(/[aeiou]/g, v => vowels[(vowels.indexOf(v) + 2) % 5]) + 'berger';
  }

  // A substitute's first name is worked out from his last name, not drawn: another draw here would change every replay.
  function subName(last, S, lineup) {
    const taken = new Set((S ? UW.allPlayers(S) : []).concat(lineup || []).map(p => p.name));
    let h = 0; for (const ch of last) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    for (let i = 0; i < UW.FIRST.length; i++) { const n = `${UW.FIRST[(h + i) % UW.FIRST.length]} ${last}`; if (!taken.has(n)) return n; }
    return last;
  }
  // Your players, prospects, free agents and trade targets never share a name: news, quotes and records go by name. The newcomer gets another first name.
  UW.distinctName = (S, p) => {
    const all = UW.allPlayers(S).concat(S.farm || [], S.fa || [], (S.offseason || {}).rookies || [], ...Object.values(S.tradeBlock || {})).filter(x => x !== p);
    if (all.some(x => x.name === p.name)) p.name = subName(p.name.split(' ').pop(), null, all);
    return p;
  };
  const tonight = g => [...g.cast.keys()].concat(g.lineup, g.ourP); // no two men in one game share a name
  function benchGuy(S, lineup, o) { return batter(Object.assign({ name: subName(pick(UW.LAST), S, lineup), contact: 44, power: 40, speed: 45, bench: true }, o || {})); }

  function buildLineup(S) {
    const out = [];
    S.roster.forEach(p => out.push(p.injured > 0 || p.suspended > 0 ? benchGuy(S, out) : p));
    return out;
  }
  function ourStarterFor(S) {
    for (let i = 0; i < 3; i++) {
      const p = S.pitchers[(S.rotation + i) % 3];
      if (p.injured <= 0 && p.suspended <= 0) { S.rotation = (S.rotation + i) % 3; return p; }
    }
    return pitcher({ name: 'Spot Starter ' + pick(UW.LAST), stuff: 50, control: 50, bench: true });
  }

  function oppPitchState(src, starter) {
    return { src, name: src.name, nick: src.nick || null, stuff: src.stuff, control: src.control, stamina: src.stamina,
      base: src.comp, comp: src.comp, ire: 0, vol: src.vol, agg: src.agg, triggers: src.triggers, bf: 0, starter, temper: src.temper };
  }
  function oppReliever(g) {
    const T = g.T;
    return oppPitchState({ name: personName(), stuff: T.pit - 2 + randint(-4, 4), control: T.pit - 2 + randint(-4, 4),
      stamina: randint(7, 10), comp: randint(50, 70), vol: 0.75, agg: 0.9,
      triggers: { celebration: 1, pace: 1, sacred: 1, umpire: 1, chatter: 1, basepath: 1 }, temper: 'steady' }, false);
  }

  UW.Game = {};
  // g.cool counts down at each top half. Made in the bottom half while they bat, a call would lose a turn before you hit again.
  const coolFor = (g, n) => n + (!g.top && !weBat(g) ? 1 : 0);

  UW.Game.create = function (S, opts) {
    opts = opts || {};
    const seed = opts.seed !== undefined ? opts.seed : Math.floor(Math.random() * 2147483647);
    const rng = mulberry32(seed);
    const prevRNG = RNG;
    RNG = rng;
    try { return createGame(S, opts, seed, rng); } finally { RNG = prevRNG; }
  };
  function createGame(S, opts, seed, rng) {
    const oppId = UW.nextOpp(S);
    const T = teamById(oppId), O = S.opps[oppId];
    const sp = O.starters[O.next % 3];
    if (S.research.composure) { sp.scouted = true; sp.known = UW.notableTags(sp); }
    const lineup = buildLineup(S);
    const ourSP = ourStarterFor(S);
    const ump = UW.umpByName(S.nextUmp) || pick(UW.UMPIRES);
    const umem = (S.umps && S.umps[ump.name]) || { grudge: 0 };
    let umpMod = 1;
    modsOf(S).forEach(m => { if (m.ump) umpMod *= m.ump; });
    if (UW.cardOn && UW.cardOn(S, 'translation')) O.counter = null; // nobody told them what you do
    const patience = Math.max(8, Math.round(ump.patience * umpMod - umem.grudge * 0.4));
    const g = {
      S, T, O, oppId, home: UW.isHome(S), inning: 1, top: true, outs: 0, bases: [null, null, null],
      score: { us: 0, them: 0 }, line: { us: [], them: [] }, hits: { us: 0, them: 0 }, errs: { us: 0, them: 0 },
      halfRuns: 0, lineup, li: 0, tli: 0, theirLineup: O.lineup,
      oppP: oppPitchState(sp, true), oppStarter: sp,
      ourP: { src: ourSP, name: ourSP.name, stuff: ourSP.stuff + diffOf(S).stuff + (S.research.tunnel ? 4 : 0) + Math.round(((ourSP.mood === undefined ? 60 : ourSP.mood) - 60) * 0.04), control: ourSP.control,
        stamina: ourSP.stamina, bf: 0, starter: true, comp: 72, base: 72, arch: ourSP.arch },
      tilt: Math.min(35, O.rivalry / 3), rattle: 0, rally: false,
      ump: { name: ump.name, note: ump.note, pat: patience, max: patience, hostile: false, grudge: umem.grudge, start: patience },
      ourTilt: 0, oppTactics: (UW.TEAM_TACTICS[oppId] || []).concat((S.extraTactics || {})[oppId] || []), tacticP: 0.25 + O.rivalry / 200, gameTrig: {},
      mgr: (UW.MANAGERS || {})[oppId] || null, heatMult: 1,
      warned: false, brawled: false, signsBurned: false, signals: 3, fuse: 0, cool: 0,
      cast: new Map(lineup.map((p, i) => [p, { slot: i }])), // everyone who played, for the box score, moods and games played
      active: new Set(), trig: {}, newCombos: [], events: [], log: [], done: false,
      ireTotal: 0, starterIre: 0, heatGain: 0, moraleHit: 0, noHitter: true, needHalf: true, hurt: new Set(), ejected: [],
      credit: new Map(), eventFrac: 0, malice: 0, ireByRule: {}, ireByTag: {}, grudged: new Set(),
      pending: null, moments: 0, auto: !!opts.auto, asked: {}, hitBack: false, agitator: false, nextBunt: null,
      lvl0: {}
    };
    Object.keys(UW.RULES).forEach(id => (g.lvl0[id] = UW.ruleLevel(S, id)));
    lineup.forEach(p => p.rules.forEach(r => UW.usable(S, r) && g.active.add(r)));
    ourSP.rules.forEach(r => UW.usable(S, r) && g.active.add(r));
    S.plan.forEach(r => UW.usable(S, r) && g.active.add(r));

    const si = S.phase === 'playoffs' ? null : UW.seriesInfo(S);
    log(g, 'inning', `${S.teamName} ${g.home ? 'vs' : 'at'} ${T.city} ${T.name}${si ? ` — Game ${si.game} of 3` : ' — ' + UW.roundName(S)}`);
    log(g, 'pbp', `Umpire: ${g.ump.name} — ${g.ump.note}`);
    if (umem.grudge >= 25) log(g, 'warn', `${g.ump.name} remembers you (grudge ${Math.round(umem.grudge)}). Patience starts at ${patience}.${umem.grudge >= 50 ? ' The strike zone is noticeably bigger for you.' : ''}`);
    log(g, 'pbp', `Starting: ${ourSP.name} for you, ${sp.name}${sp.nick ? ' "' + sp.nick + '"' : ''} for ${T.name}.`);
    if (O.counter) log(g, 'warn', `Their counter: ${UW.COUNTERS[O.counter]}`);
    if (O.carry) {
      g.tilt = Math.max(g.tilt, O.carry.tilt);
      if (O.carry.warned) { g.warned = true; log(g, 'warn', `After yesterday, ${g.ump.name} warns both benches before the first pitch.`); }
    }
    if (g.tilt > 5) log(g, 'warn', `The ${T.name} remember you. They come in tilted (${Math.round(g.tilt)}).`);
    const marked = lineup.filter(p => (O.grudges[p.id] || 0) >= 2);
    if (marked.length) log(g, 'warn', `Marked men: ${marked.map(p => p.name).join(', ')}. The ${T.name} have long memories.`);
    if (sp.nemesis) {
      g.oppP.ire = 15; g.oppP.agg *= 1.3;
      log(g, 'big', `☠ NEMESIS: ${sp.name} has been waiting for this one. He starts at 15 ire and throws inside.`);
    }

    // What kind of night it is counts from the first thing you do, pregame rules included
    const ours = S.standings.us, theirs = S.standings[oppId] || { w: 0, l: 0 };
    g.aheadOfUs = (theirs.w - theirs.l) > (ours.w - ours.l);
    if (S.archRival === oppId) g.heatMult *= 1.2;
    if (S.phase === 'playoffs') g.heatMult *= 1.5;

    // Pregame office rules
    if (g.active.has('story')) {
      fire(g, 'story', null, { text: `This morning's paper: "Source questions ${sp.name}'s commitment, conditioning, marriage."` });
      g.oppP.comp = clamp(g.oppP.comp - 15, 3, 100);
    }
    if (g.active.has('mispronounce')) {
      fire(g, 'mispronounce', null, { text: `PA announcer: "Now pitching for the ${T.name}... ${sp.name.split(' ')[0]} ${mangle(sp.name)}!"` });
    }
    if (combo(g, 'bulletin')) {
      addIre(g, 15); g.oppP.comp = clamp(g.oppP.comp - 10, 3, 100);
      log(g, 'combo', `Bulletin Board Material: ${sp.name} arrives already furious.`);
    }
    if (combo(g, 'mindgames')) {
      addIre(g, Math.max(0, 25 - g.oppP.ire)); g.oppP.comp = clamp(g.oppP.comp - 20, 3, 100);
      log(g, 'combo', `Mind Games: ${sp.name} is staring at a newspaper, muttering his own name.`);
    }
    if (S.pregame) {
      if (S.pregame.ire) { addIre(g, S.pregame.ire); log(g, 'rule', `${sp.name} read your press conference. <b>+${S.pregame.ire} ire</b>`); }
      if (S.pregame.tilt) { addTilt(g, S.pregame.tilt); if (S.pregame.tilt > 0) log(g, 'rule', `They're rattled before first pitch. <b>+${S.pregame.tilt} tilt</b>`); }
      if (S.pregame.wet) { g.wet = true; log(g, 'rule', `The infield is suspiciously wet tonight. Your groundskeeper is whistling.`); }
      S.pregame = null;
    }
    if (S.identity === 'spoilers' && g.aheadOfUs) log(g, 'rule', `SPOILERS: the ${T.name} are ahead of you in the standings. Ire +20% tonight.`);
    if (S.archRival === oppId) {
      addTilt(g, 10); g.ourTilt += 5;
      log(g, 'big', `⚔️ RIVALRY GAME. The ${T.name} are your arch-rivals. Everything matters more tonight (heat ×1.2, they start +10 tilt).`);
      (g.flashes = g.flashes || []).push({ big: 'RIVALRY GAME', small: `vs the ${T.name}`, type: 'rivalry' });
    }
    if (sp.ace && !sp.hist.faced) log(g, 'big', `★ ACE: ${sp.name}${sp.name.includes(sp.nick) ? '' : ` "${sp.nick}"`}. ${sp.bio}`);
    if (S.phase === 'playoffs') {
      g.ump.pat = Math.round(g.ump.pat * 0.8); g.ump.max = g.ump.pat; g.ump.start = g.ump.pat;
      log(g, 'big', `📺 NATIONAL TV. Everything you do tonight is seen by everyone: heat ×1.5, villainy ×2, and ${g.ump.name} is on a short leash.`);
    }
    const stad = S.stadium || {};
    if (g.home) {
      if (stad.pa) { addTilt(g, 8); log(g, 'rule', `Your new PA system plays the opposing walk-up songs at the wrong speed. <b>+8 tilt</b>`); }
      if (stad.clubhouse) { g.oppP.comp = clamp(g.oppP.comp - 5, 3, 100); log(g, 'rule', `${sp.name} spent the morning in your visiting clubhouse. The one with no hot water. <b>−5 composure</b>`); }
      if ((S.fans || {}).faithful >= 50) { addTilt(g, 4); log(g, 'pbp', `The Dirtbag Faithful are loud tonight.`); }
    } else if (O.rivalry >= 50) {
      g.ourTilt += 6; log(g, 'warn', `The ${T.city} crowd hates you. Your guys feel it. (+6 your tilt)`);
    }
    g.seed = seed; g.rng = rng; g.stepN = 0; g.rec = []; g.replay = opts.replay ? opts.replay.slice() : null;
    g.api = {
      fire: (id, actor, o) => fire(g, id, actor, o), addIre: x => addIre(g, x), addTilt: x => addTilt(g, x), addOurTilt: x => addOurTilt(g, x),
      log: (t, text) => log(g, t, text), ask: (kind, text, options, def, ctx) => ask(g, kind, text, options, def, ctx),
      ireMult: (tag, actor) => ireMult(g, tag, actor), weBat: () => weBat(g), retalChance: (b, ire, pv) => retalChance(g, b, ire, pv),
      forceAdvance: b => forceAdvance(g, b), reach: (b, f) => reach(g, b, f), pushEvt: e => pushEvt(g, e), pullOurPitcher: () => { g.ourP.bf = 999; checkOurPitcher(g); },
      seeded: fn => seeded(g, fn), sub: o => benchGuy(S, tonight(g), o), combo: id => combo(g, id), hasRule: (p, r) => hasRule(g, p, r), estIre: (id, a, m) => estIre(g, id, a, m),
      finish: () => { if (!g.done) { endHalfLine(g); finish(g); } }
    };
    runHooks('create', S, g);
    // said last: a randomized league swaps managers and tactics, and a ban takes a trick away from everyone
    if (g.oppTactics.length) log(g, 'pbp', `Scouting note: the ${T.name} like to play dirty too (${g.oppTactics.map(r => UW.RULES[r].name).join(', ')}).`);
    if (g.mgr) log(g, 'pbp', `Opposing manager: ${g.mgr.name} (${g.mgr.label}) — ${g.mgr.note}`);
    return g;
  }

  function log(g, t, text) {
    text = String(text).replace(/([!?])\.$/, '$1'); // "on an error!." is one stop too many
    if (t === 'pbp' && /[a-z]$/i.test(text)) text += '.';
    g.log.push({ t, text, inn: g.inning, top: g.top });
  }
  // Notable events also become full-screen "turning point" stamps in the UI
  const FLASHES = {
    chased: e => ['CHASED!', `${e.who} is gone`], pitcherMeltdown: e => ['MELTDOWN!', `${e.who} ejected`],
    pitcherEjected: e => ['EJECTED!', `${e.who} tossed`], brawl: () => ['BENCHES CLEAR!', 'Here we go'],
    hiddenBall: () => ['HIDDEN BALL TRICK!', 'Unbelievable'], buntNoHit: () => ['NO-HITTER: BUNTED', 'Sacrilege'],
    signScandal: () => ['CAUGHT!', 'Sign-stealing scandal'], umpEject: e => ['YOU\'RE OUTTA HERE', `${e.who} ejected`]
  };
  function pushEvt(g, e) {
    if (e.inn === undefined) e.inn = g.inning;
    g.events.push(e);
    if (FLASHES[e.type] && (e.type !== 'chased' || e.starter)) {
      const [big, small] = FLASHES[e.type](e);
      (g.flashes = g.flashes || []).push({ big, small, type: e.type });
    }
  }
  const weBat = g => (g.home ? !g.top : g.top);
  function hasRule(g, p, r) { return p.rules && p.rules.includes(r) && g.active.has(r); }
  function combo(g, id) {
    const c = UW.COMBOS.find(x => x.id === id);
    return g.S.combos[id] && c.rules.every(r => g.active.has(r));
  }

  function ireMult(g, tag, actor) {
    const S = g.S, O = g.O;
    let m = S.ireMod;
    if (actor) {
      if (actor.arch === 'showboat' && tag === 'celebration') m *= 1.6;
      if (actor.arch === 'pest' && (tag === 'pace' || tag === 'umpire')) m *= 1.6;
      if (actor.arch === 'diva') m *= 1.8;
    }
    modsOf(S).forEach(md => { if (md.tag && md.tag === tag && md.mult) m *= md.mult; });
    m *= 1 + 0.15 * (g.lineup.filter(p => p.arch === 'instigator').length + (g.ourP.starter && g.ourP.arch === 'instigator' ? 1 : 0)); // while he plays
    if (S.identity === 'villains') m *= 1.1;
    if (S.identity === 'analysts') m *= 0.9;
    if (S.identity === 'spoilers' && g.aheadOfUs) m *= 1.2;
    if (tag) {
      if (g.oppP.triggers) m *= g.oppP.triggers[tag] || 1;
      m *= 1 - (O.resist[tag] || 0);
      m *= 1 - (S.leagueResist[tag] || 0);
      if (O.counter === tag && tag !== 'umpire' && tag !== 'basepath') m *= 0.65;
    }
    if (tag === 'sacred' || tag === 'celebration') m *= g.T.tradition;
    if (S.research.advpsych) m *= 1.2;
    if (S.research.rivalry && O.rivalry >= 40) m *= 1.25;
    if (g.fuse > 0) m *= 2;
    return m;
  }

  function addIre(g, x) {
    const P = g.oppP;
    P.ire = clamp(P.ire + x, 0, 100);
    // the first ire against a calm pitcher bites harder, so malice shows up earlier in a career (v15 balance)
    P.comp = clamp(P.comp - x * P.vol * (P.ire < BAL.earlyIre ? BAL.early : 1), 3, 100);
    g.ireTotal += x;
    if (P.starter) g.starterIre += x;
  }
  function addTilt(g, x) { g.tilt = clamp(g.tilt + x, 0, 100); }
  // Per-player mood swings from in-game decisions (applied after the game)
  function moodTo(g, p, d) { if (p && p.id && !p.bench && d) { g.mood = g.mood || {}; g.mood[p.id] = (g.mood[p.id] || 0) + d; } }

  // Your own team's tilt: opponents' dirty tricks wind your guys up. Ice Men dampen it.
  function addOurTilt(g, x) {
    const ice = g.lineup.filter(p => p.arch === 'iceman').length + (g.ourP.starter && g.ourP.arch === 'iceman' ? 2 : 0);
    const before = g.ourTilt;
    g.ourTilt = clamp(g.ourTilt + x * Math.max(0.4, 1 - 0.15 * ice), 0, 100);
    g.peakOurTilt = Math.max(g.peakOurTilt || 0, g.ourTilt);
    if (before < 60 && g.ourTilt >= 60) log(g, 'big', `⚠️ YOUR dugout is losing it. Strikeouts and errors are coming. (Cool It Down helps.)`);
  }

  // Opponents use unwritten rules on you. Frequency scales with rivalry.
  // Get hit with a rule you haven't discovered 3 times and you learn it.
  function useTactic(g, r) {
    if (!g.oppTactics.includes(r) || !chance(g.tacticP)) return false;
    const S = g.S;
    if (S.rules[r] && S.rules[r].status === 'locked') {
      S.leads = S.leads || {};
      S.leads[r] = (S.leads[r] || 0) + 1;
      if (S.leads[r] >= 3 && UW.unlockRule(S, r, 'opponents')) {
        g.learned = (g.learned || []).concat(r);
        log(g, 'combo', `📓 LEARNED FROM THE ENEMY: after watching the ${g.T.name} do it to you, you've figured out "${UW.RULES[r].name}." It's in your notebook.`);
      }
    }
    return true;
  }

  // Generic rule trigger
  function fire(g, id, actor, o) {
    o = o || {};
    const S = g.S, r = UW.RULES[id], st = S.rules[id];
    const lvl = UW.ruleLevel(S, id);
    let ire = (o.ire !== undefined ? o.ire : r.ire) * ireMult(g, r.tag, actor) * (o.mult || 1) * (1 + 0.15 * (lvl - 1));
    if (st.status === 'loophole') ire *= 0.8;
    if (st.branch === 'amplified') ire *= 1.25;
    ire *= st.mult || 1;
    if (ire > 0) addIre(g, ire);
    let heat = (100 - UW.denyOf(S, id)) / 40 * (o.heatMult !== undefined ? o.heatMult : 1);
    if (actor && actor.arch === 'veteran') heat *= 0.5;
    if (actor && actor.arch === 'mole') heat = 0;
    if (S.research.loophole) heat *= 0.7;
    heat *= 1 + 0.1 * (S.vendetta || 0);
    heat *= diffOf(S).heat * (g.heatMult || 1) * (S.identity === 'villains' ? 1.1 : S.identity === 'analysts' ? 0.85 : 1);
    modsOf(S).forEach(md => { if (md.heatMult) heat *= md.heatMult; if (md.heatTag && md.tag === r.tag) heat *= md.heatTag; });
    g.heatGain += heat;
    st.uses++; st.total++;
    if (actor && actor.id) g.gameTrig[actor.id] = (g.gameTrig[actor.id] || 0) + 1;
    if (st.confirmed === false) {
      st.tests = (st.tests || 0) + 1;
      if (st.tests >= UW.HYPO_TESTS) {
        st.confirmed = true;
        g.confirmed = (g.confirmed || []).concat(id);
        const v = st.mult >= 1.08 ? 'stronger than expected' : st.mult <= 0.92 ? 'weaker than expected' : 'about as expected';
        log(g, 'combo', `🔬 HYPOTHESIS CONFIRMED: ${r.name} works — ${v} (×${st.mult.toFixed(2)}).`);
      }
    }
    g.trig[id] = (g.trig[id] || 0) + 1;
    g.ireByRule[id] = (g.ireByRule[id] || 0) + ire;
    if (r.tag) g.ireByTag[r.tag] = (g.ireByTag[r.tag] || 0) + ire;
    if (actor && actor.stats) actor.stats.ire += ire;
    if (actor && actor.arch === 'none' && !actor.bench) g.moraleHit += 0.5;
    if (actor && actor.kind === 'bat' && !actor.bench && ire >= 12 && !g.grudged.has(actor.id)) {
      g.grudged.add(actor.id);
      g.O.grudges[actor.id] = Math.min(3, (g.O.grudges[actor.id] || 0) + 1);
    }
    if (!o.quiet) {
      const text = o.text || fmt(pick(FLAVOR[id] || ['{b}: ' + r.name]), { b: actor ? actor.name : 'Your team', u: g.ump.name, p: g.oppP.name, n: o.n });
      log(g, 'rule', `${text}${ire >= 1 ? ` <b>+${Math.round(ire)} ire</b>` : ''}`);
    }
    checkCombos(g);
    runHooks('fired', g, id, actor, ire);
    return ire;
  }

  function checkCombos(g) {
    UW.COMBOS.forEach(c => {
      if (!g.S.combos[c.id] && c.rules.every(r => g.trig[r])) {
        g.S.combos[c.id] = true;
        g.newCombos.push(c.id);
        log(g, 'combo', `📓 NOTEBOOK DISCOVERY: "${c.name}" — ${c.desc}`);
      }
    });
  }

  // --- plate appearance probabilities --------------------------------------
  const ZERO = { bb: 0, k: 0, hit: 0, hr: 0, hbp: 0 };
  const BAL = UW.BAL = { knee: 15, past: .4, earlyIre: 50, early: 2.0, brawl: .1 }; // tuned with tools/balance.js
  function probs(c, pw, sp, stuff, ctl, comp, m) {
    // a composed pitcher (75+) suffers nothing; past 30 points of rattling, returns diminish (v15 balance)
    const wx = Math.max(0, 75 - comp), wildX = wx <= BAL.knee ? wx : BAL.knee + (wx - BAL.knee) * BAL.past;
    return {
      pBB: clamp(0.07 + (58 - ctl) * 0.0015 + wildX * 0.0009 + m.bb, 0.02, 0.3),
      pHBP: clamp(0.008 + wildX * 0.0002 + m.hbp, 0.002, 0.08),
      pK: clamp(0.22 + (stuff - 58) * 0.003 - (c - 58) * 0.0025 + m.k, 0.06, 0.42),
      pHit: clamp(0.21 + (c - 58) * 0.003 - (stuff - 58) * 0.0022 + wildX * 0.0007 + m.hit, 0.1, 0.42),
      hr: clamp(0.1 + (pw - 58) * 0.004 + wildX * 0.0006 + m.hr, 0.02, 0.38),
      tr: clamp(0.02 + (sp - 58) * 0.0008, 0.005, 0.05)
    };
  }
  const share = (now, base) => (now > 0 ? clamp((now - base) / now, 0, 1) : 0);

  // Returns {res, frac}: frac = share of this outcome attributable to malice
  // (composure loss + rule modifiers), versus a calm pitcher and no tricks.
  function resolvePA(c, pw, sp, stuff, ctl, comp, m, baseComp) {
    const P = probs(c, pw, sp, stuff, ctl, comp, m);
    let res;
    let r = rnd();
    if ((r -= P.pBB) < 0) res = 'BB';
    else if ((r -= P.pHBP) < 0) res = 'HBP';
    else if ((r -= P.pK) < 0) res = 'K';
    else if ((r -= P.pHit) < 0) {
      const r2 = rnd();
      res = r2 < P.hr ? 'HR' : r2 < P.hr + P.tr ? '3B' : r2 < P.hr + P.tr + 0.2 ? '2B' : '1B';
    } else {
      const r3 = rnd();
      res = r3 < 0.47 ? 'GB' : r3 < 0.85 ? 'FB' : 'LO';
    }
    if (baseComp === undefined) return { res, frac: 0 };
    const B = probs(c, pw, sp, stuff, ctl, Math.max(comp, baseComp), ZERO);
    let frac = 0;
    if (res === 'BB') frac = share(P.pBB, B.pBB);
    else if (res === 'HBP') frac = share(P.pHBP, B.pHBP);
    else if (res === 'HR') frac = share(P.pHit * P.hr, B.pHit * B.hr);
    else if (res === '1B' || res === '2B' || res === '3B') frac = share(P.pHit, B.pHit);
    return { res, frac };
  }

  // --- scoring & base running ---------------------------------------------
  function reach(g, runner, frac) { if (weBat(g) && runner) g.credit.set(runner, frac || 0); }
  function runScores(g, runner, ctx) {
    if (ctx !== 'HR' && !g.top && g.inning >= 9 && homeScore(g) > awayScore(g)) { g.credit.delete(runner); return; } // a walk-off ends on the winning run, except on a homer
    if (weBat(g)) {
      g.score.us++;
      const c = 1 - (1 - (g.credit.get(runner) || 0)) * (1 - g.eventFrac);
      g.malice += c;
      g.credit.delete(runner);
      if (runner && hasRule(g, runner, 'mound')) {
        const mult = ctx === 'HR' && combo(g, 'victorylap') ? 3 : 1;
        fire(g, 'mound', runner, { mult });
      }
    } else { g.score.them++; if (g.rally) g.rallyRuns = (g.rallyRuns || 0) + 1; }
    g.halfRuns++;
  }
  function forceAdvance(g, b) {
    const B = g.bases;
    if (B[0]) { if (B[1]) { if (B[2]) runScores(g, B[2]); B[2] = B[1]; } B[1] = B[0]; }
    B[0] = b;
  }
  function advanceAll(g, n, batterObj, ctx) {
    const B = g.bases;
    for (let i = 2; i >= 0; i--) {
      if (!B[i]) continue;
      const to = i + n;
      if (to >= 3) runScores(g, B[i], ctx); else B[to] = B[i];
      B[i] = null;
    }
    if (batterObj && n <= 3) B[n - 1] = batterObj;
  }
  function single(g, b) {
    const B = g.bases;
    if (B[2]) { runScores(g, B[2]); B[2] = null; }
    if (B[1]) { if (chance(0.6)) runScores(g, B[1]); else B[2] = B[1]; B[1] = null; }
    if (B[0]) { if (!B[2] && (g.hitRun || chance(0.25))) B[2] = B[0]; else B[1] = B[0]; B[0] = null; }
    B[0] = b;
  }
  function double(g, b) {
    const B = g.bases;
    if (B[2]) runScores(g, B[2]);
    if (B[1]) runScores(g, B[1]);
    B[2] = null; B[1] = null;
    if (B[0]) { if (chance(0.45)) runScores(g, B[0]); else B[2] = B[0]; B[0] = null; }
    B[1] = b;
  }

  function pitchingTeamDef(g) { return weBat(g) ? g.T.def : 55; }
  const wall = g => (combo(g, 'wallofsound') ? 1.5 : 1);

  // Ball in play that is an out (or error). Returns text.
  function inPlayOut(g, b, kind, ours) {
    const B = g.bases;
    const errBase = 0.012 + (60 - pitchingTeamDef(g)) * 0.0008;
    let errP = errBase;
    if (ours) errP += g.tilt * 0.0005 + (combo(g, 'scorched') ? 0.05 : 0) + (g.wet ? 0.03 : 0);
    else errP += g.ourTilt * 0.0005;
    let dpP = 0.42;
    let slide = false;
    if (ours && g.hitRun && B[0]) dpP = 0;
    if (ours && kind === 'GB' && B[0] && g.outs < 2 && g.active.has('earnDP')) {
      slide = true;
      dpP = g.hitRun && B[0] ? 0 : 0.22; // the runner was already going
      errP += (0.1 + (combo(g, 'pileon') ? 0.1 : 0)) * (g.O.counter === 'basepath' ? 0.5 : 1);
    }
    if (chance(errP)) {
      const frac = ours ? share(errP, errBase) : 0;
      if (ours) g.errs.them++; else g.errs.us++;
      if (!ours && useTactic(g, 'chorus')) {
        addOurTilt(g, 6);
        log(g, 'warn', `The ${g.T.name} dugout breaks into a mocking chant about your error. Your own trick.`);
      }
      if (slide) { fire(g, 'earnDP', B[0]); addTilt(g, 3); }
      if (ours && (g.active.has('chorus') || g.tilt >= 25)) {
        const hasC = g.active.has('chorus');
        ask(g, 'error', `<b>${g.T.name} error!</b> The ball is still rolling. Your dugout is on its feet, waiting for a signal.`, [
          { id: 'rub', label: 'Rub it in', desc: hasC ? 'Full Dugout Chorus: ire and tilt.' : 'An improvised celebration (60% of a Chorus). Ire, tilt, a little heat.' },
          { id: 'classy', label: 'Stay classy', desc: 'Nothing happens. Your Ballplayers approve.' }
        ], hasC ? 'rub' : 'classy');
      }
      g.eventFrac = frac;
      advanceAll(g, 1, b);
      g.eventFrac = 0;
      reach(g, b, frac);
      return 'reaches on an error!';
    }
    if (slide) {
      fire(g, 'earnDP', B[0], { quiet: true });
      addTilt(g, 3);
      if (chance(0.05)) {
        addTilt(g, 15); g.heatGain += 4;
        pushEvt(g, { type: 'slideInjury', who: B[0].name });
        log(g, 'warn', `${B[0].name}'s slide takes out the second baseman. He's helped off the field. The ${g.T.name} dugout is on the top step.`);
      }
    }
    if (kind === 'GB' && B[0] && g.outs < 2) {
      if (chance(dpP)) {
        g.outs += 2;
        B[0] = null;
        if (g.outs < 3) { if (B[2]) { runScores(g, B[2]); B[2] = null; } if (B[1]) { B[2] = B[1]; B[1] = null; } }
        return 'grounds into a double play';
      }
      g.outs++;
      if (chance(0.5)) {
        g.credit.delete(B[0]);
        B[0] = b;
        reach(g, b, slide ? 0.5 : 0);
        return slide ? 'grounds into a fielder\'s choice — but the hard slide breaks up two' : 'grounds into a fielder\'s choice';
      }
      if (g.outs < 3) advanceAll(g, 1, null);
      return pbp(g, 'GB') + ', runners move up';
    }
    g.outs++;
    if (kind === 'FB' && B[2] && g.outs < 3 && chance(0.55)) {
      runScores(g, B[2]); B[2] = null;
      return 'hits a sacrifice fly';
    }
    if (kind === 'GB' && g.outs < 3 && (B[1] || B[2]) && chance(0.5)) {
      if (B[2] && chance(0.5)) { runScores(g, B[2]); B[2] = null; }
      if (B[1] && !B[2]) { B[2] = B[1]; B[1] = null; }
    }
    return pbp(g, kind);
  }
  // A line for an outcome: the situation can widen the pool (late and close; or your hitter against a
  // rattled pitcher). Still exactly one random draw, so replays and balance are unchanged.
  function pbp(g, res) {
    let pool = PBP[res];
    if (g.inning >= 8 && Math.abs(g.score.us - g.score.them) <= 2 && UW.PBP_LATE && UW.PBP_LATE[res]) pool = pool.concat(UW.PBP_LATE[res]);
    if (weBat(g) && g.oppP && g.oppP.comp < 35 && UW.PBP_RATTLED && UW.PBP_RATTLED[res]) pool = pool.concat(UW.PBP_RATTLED[res]);
    return pick(pool);
  }

  // --- pitcher changes ------------------------------------------------------
  function changeOppPitcher(g, reason) {
    const old = g.oppP;
    const nw = oppReliever(g);
    nw.ire = old.ire * 0.3;
    g.oppP = nw;
    log(g, 'pbp', `↳ ${nw.name} comes in from the ${g.T.name} bullpen.`);
    if (reason === 'chased' && g.active.has('chorus')) {
      fire(g, 'chorus', null, { text: `Your dugout waves bye-bye to ${old.name} in unison.`, ire: 3 });
      addTilt(g, 5 * wall(g));
    }
  }
  function checkOppPitcher(g) {
    const P = g.oppP;
    if (P.ire >= 90 && P.comp < 25 && chance(0.18)) {
      log(g, 'big', `🔥 ${P.name} screams at ${g.ump.name} about "the whole thing." EJECTED.`);
      pushEvt(g, { type: 'pitcherMeltdown', who: P.name, starter: P.starter });
      g.ejected.push(P.name);
      return changeOppPitcher(g, 'chased');
    }
    if (g.mgr && !g.visited && P.starter && P.comp < 35 && (g.mgr.style === 'analyst' || g.mgr.style === 'oldschool')) {
      g.visited = true;
      P.comp = Math.min(P.base, P.comp + 12); P.ire = Math.max(0, P.ire - 10);
      log(g, 'warn', `${g.mgr.name} jogs out for a mound visit and talks ${P.name} down. (+12 composure, −10 ire)`);
      return;
    }
    if (P.comp < (g.mgr && g.mgr.style === 'oldschool' ? 22 : 15) && chance(0.35)) {
      log(g, 'big', `The ${g.T.name} manager has seen enough. ${P.name} is pulled, staring at your dugout.`);
      if (P.starter) {
        pushEvt(g, { type: 'chased', who: P.name, inn: g.inning, starter: true });
        if (g.signals < 5) { g.signals++; log(g, 'rule', `Chasing their starter fires up your coach: <b>+1 signal</b>`); }
      }
      return changeOppPitcher(g, 'chased');
    }
    if (P.bf >= P.stamina) {
      log(g, 'pbp', `${P.name} is out of gas.`);
      return changeOppPitcher(g, 'tired');
    }
  }
  function checkOurPitcher(g) {
    const P = g.ourP;
    if (P.bf >= P.stamina) {
      const nw = subName(pick(UW.LAST), g.S, tonight(g));
      if (!g.penAt) g.penAt = { us: g.score.us, them: g.score.them };
      log(g, 'pbp', `${P.name} hands it to your bullpen. ${nw} takes over.`);
      g.ourP = { src: null, name: nw, stuff: 54 + (g.S.research.tunnel ? 4 : 0), control: 54,
        stamina: 99, bf: 0, starter: false, comp: 70, base: 70, arch: 'none' };
    }
  }

  function subOut(g, p, why) {
    const i = g.lineup.indexOf(p);
    if (i < 0) return;
    g.lineup[i] = benchGuy(g.S, tonight(g));
    log(g, 'pbp', `${g.lineup[i].name} replaces ${p.name} (${why}).`);
    [0, 1, 2].forEach(k => {
      if (g.bases[k] === p) { g.bases[k] = g.lineup[i]; g.credit.set(g.lineup[i], g.credit.get(p) || 0); g.credit.delete(p); }
    });
  }

  // =========================================================================
  // KEY MOMENTS — the sim pauses and asks the GM
  // =========================================================================
  // ask() either pauses the game (g.pending) or, in auto mode / past the cap,
  // resolves the default immediately. Callers must be safe either way.
  function ask(g, kind, text, options, def, ctx) {
    if (g.auto || g.moments >= 4) { resolveMoment(g, kind, def, ctx || {}, null); return false; }
    g.moments++;
    g.pending = { kind, text, options, def, ctx: ctx || {} };
    return true;
  }
  UW.Game.decide = function (g, optId) {
    const p = g.pending;
    if (!p) return;
    UW.Game.record(g, 'decide', optId || p.def);
    return seeded(g, () => decideGame(g, p, optId));
  };
  function decideGame(g, p, optId) {
    g.pending = null;
    const id = p.options.some(o => o.id === optId) ? optId : p.def; // an answer to some other question is no answer
    const opt = p.options.find(o => o.id === id), lit = p.kind === 'homer' && p.fuse ? g.fuse : -1;
    if (lit >= 0) g.fuse = p.fuse;
    resolveMoment(g, p.kind, id, p.ctx, opt ? opt.label : null);
    if (lit >= 0) g.fuse = lit;
  }

  // What a hitter's own rules do after a homer. "Head down, run" means neither.
  const slowTrot = (g, bat) => { if (hasRule(g, bat, 'trot')) fire(g, 'trot', bat, { text: `${bat.name} begins the slowest trot of his career. A pitching change could happen in the time it takes.` }); };
  const crossMound = (g, bat) => { if (hasRule(g, bat, 'mound')) fire(g, 'mound', bat, { mult: combo(g, 'victorylap') ? 3 : 1 }); };
  function resolveMoment(g, kind, o, ctx, label) {
    const P = g.oppP;
    if (label && !['stay', 'stew', 'swing', 'no', 'ride', 'take', 'classy', 'keep'].includes(o)) startEcho(g, kind === 'response' && o === 'hitback' ? 'stall' : kind, label);
    switch (kind) {
      case 'homer': {
        const bat = ctx.bat;
        const assigned = hasRule(g, bat, 'admire');
        if (o === 'admire') {
          slowTrot(g, bat);
          fire(g, 'admire', bat, { mult: (assigned ? 1 : 0.6) * (combo(g, 'coronation') ? 1.6 : 1) });
          if (combo(g, 'fulltreatment')) { P.comp = clamp(P.comp - 15, 3, 100); log(g, 'combo', `The Full Treatment: ${P.name} is staring at his shoes.`); }
          moodTo(g, bat, bat.arch === 'showboat' || bat.arch === 'diva' ? 4 : bat.arch === 'none' ? -2 : 1);
          crossMound(g, bat);
        } else if (o === 'usual') {
          slowTrot(g, bat); crossMound(g, bat);
        } else if (o === 'subtle') {
          fire(g, 'admire', bat, { mult: 0.35, heatMult: 0.25, text: `${bat.name} takes one extra, deniable half-second at the plate. Then a slightly-too-slow trot.` });
        } else {
          log(g, 'pbp', `${bat.name} puts his head down and runs. Respectful. Boring.`);
          moodTo(g, bat, bat.arch === 'showboat' || bat.arch === 'diva' ? -6 : bat.arch === 'none' ? 2 : 0);
          if (bat.arch === 'none') g.moraleHit -= 1;
        }
        break;
      }
      case 'edge':
        if (o === 'push') {
          const x = 15 * ireMult(g, 'chatter', null);
          addIre(g, x); P.comp = clamp(P.comp - 8, 3, 100); addTilt(g, 6); g.heatGain += 3;
          g.provoke = 2;
          log(g, 'rule', `Your coach yells something from the top step that the broadcast has to bleep. <b>+${Math.round(x)} ire</b>`);
        } else if (o === 'back') {
          P.ire = Math.max(0, P.ire - 20); addTilt(g, -10);
          log(g, 'rule', `Your dugout goes quiet. Somebody whistles innocently.`);
        } else log(g, 'pbp', `You let ${P.name} stew.`);
        break;
      case 'response': {
        const bat = ctx.bat;
        if (o === 'hitback') { g.hitBack = true; g.S.morale = clamp(g.S.morale + 3, 0, 100); log(g, 'warn', `Your pitcher nods. Message received. Message will be returned.`); }
        else if (o === 'charge' && g.lineup.includes(bat) && !g.brawled) brawl(g, bat, true);
        else { g.moraleHit += 2; moodTo(g, bat, bat.arch === 'hothead' ? -6 : -1); log(g, 'pbp', `${bat.name} takes his base, staring at the mound the whole way.`); }
        break;
      }
      case 'ump':
        if (o === 'apologize') {
          g.ump.pat = Math.min(g.ump.max, g.ump.pat + 25);
          g.apologized = true;
          log(g, 'rule', `Your coach jogs out and apologizes to ${g.ump.name}. It seems sincere. It is not.`);
        } else log(g, 'pbp', `You keep working ${g.ump.name}, who is glaring now.`);
        break;
      case 'bunt': g.nextBunt = o === 'bunt'; if (label) g.buntCall = g.inning + ':' + o; break;
      case 'rally':
        if (o === 'cool') { addTilt(g, -25); P.ire = Math.max(0, P.ire - 10); g.cool = Math.max(g.cool, coolFor(g, 1)); log(g, 'rule', `🧊 You call off the dogs. Your dugout studies its shoes.`); }
        else if (o === 'pour') { g.fuse = 3; addTilt(g, 5); log(g, 'rule', `🔥 You pour gasoline on it. Next three hitters: sell it.`); }
        else log(g, 'pbp', `You ride it out.`);
        break;
      case 'agitator':
        g.agitator = o === 'send';
        break;
      default:
        if (UW.moments[kind]) UW.moments[kind](g, o, ctx);
        break; // (v17: this used to fall through into 'error' and cost 0.5 morale on every showdown, rain call…)
      case 'error':
        if (o === 'rub') {
          if (g.active.has('chorus')) { fire(g, 'chorus', null); addTilt(g, 5 * wall(g)); }
          else {
            const x = 6 * 0.6 * ireMult(g, 'chatter', null);
            addIre(g, x); addTilt(g, 3); g.heatGain += 1;
            g.ireByRule.coach = (g.ireByRule.coach || 0) + x;
            log(g, 'rule', `Your dugout improvises a celebration. It's mostly pointing. <b>+${Math.round(x)} ire</b>`);
          }
        } else g.moraleHit -= 0.5;
        break;
      case 'stall':
        if (o === 'stall') {
          g.stall = true; addTilt(g, 4); g.heatGain += 1;
          log(g, 'rule', `Your catcher jogs out for a long chat. Then the infield joins. Then a trainer, for some reason.`);
        } else if (o === 'pull') {
          log(g, 'pbp', `You go to the bullpen early.`);
          g.ourP.bf = 999; checkOurPitcher(g);
        } else log(g, 'pbp', `You leave ${g.ourP.name} in.`);
        break;
    }
  }

  // Moments checked before our plate appearance. Return true if paused.
  function preMoments(g) {
    if (g.pullSeen !== g.li) { g.pullSeen = g.li; checkOppPitcher(g); } // is he staying in? Decide that before asking you about him
    const P = g.oppP;
    const bat = g.lineup[g.li % 9];
    if (P.ire >= 58 && !P.edgeAsked) {
      P.edgeAsked = true;
      const pushIre = 15 * ireMult(g, 'chatter', null);
      if (ask(g, 'edge', `<b>${P.name}</b> is at ${Math.round(P.ire)} ire and ${Math.round(P.comp)} composure — angry enough to throw at someone. ${bat.name} is up next.`, [
        { id: 'push', label: 'Push him over the edge', desc: '+15 ire, −8 composure. Retaliation much more likely for 2 hitters.', odds: `HBP risk ${pctS(retalChance(g, bat))} → ${pctS(retalChance(g, bat, P.ire + pushIre, 2))} · walks/hangers up` },
        { id: 'stew', label: 'Let him stew', desc: 'Do nothing.', odds: `HBP risk stays ${pctS(retalChance(g, bat))}` },
        { id: 'back', label: 'Back off', desc: '−20 ire, −10 tilt. Safer for your hitters.', odds: `HBP risk → ${pctS(retalChance(g, bat, P.ire - 20))}` }
      ], 'stew')) return true;
    }
    if (hasRule(g, bat, 'bunt') && g.nextBunt === null && g.inning >= 4 && g.noHitter && P.starter && !g.asked['bunt' + g.inning]) {
      g.asked['bunt' + g.inning] = true;
      if (ask(g, 'bunt', `${P.name} has a <b>no-hitter</b> through ${g.inning - 1}. ${bat.name} has the Sacrilegious Bunt in his pocket.`, [
        { id: 'bunt', label: 'Bunt on the no-hitter', desc: 'Huge ire and tilt (especially vs traditionalists). Extra heat.', odds: `Beat-it-out chance ${pctS(clamp(0.42 + (bat.speed - 55) * 0.006 - (g.T.def - 60) * 0.004, 0.05, 0.95))} · ≈+${Math.round(estIre(g, 'bunt', bat, 1.6))} ire` },
        { id: 'swing', label: 'Swing away', desc: 'Respect the sanctity of the no-hitter.' }
      ], chance(0.75) ? 'bunt' : 'swing')) return true;
    }
    for (const f of UW.hooks.preMoment) if (f(g, bat)) return true;
    if (!g.asked.agitator && g.inning >= 7 && Math.abs(g.score.us - g.score.them) <= 2 && !bat.bench && P.ire < 85) {
      g.asked.agitator = true;
      if (ask(g, 'agitator', `Late and close. Send up a <b>Pinch Agitator</b> for ${bat.name}?`, [
        { id: 'send', label: 'Send in the agitator', desc: `A bench Pest bats instead of ${bat.name} (for the rest of the game). Big ire and umpire drain.`, odds: `≈+${Math.round(14 * ireMult(g, 'chatter', { arch: 'pest' }))} ire · contact 42 vs ${bat.contact}` },
        { id: 'no', label: `Let ${bat.name.split(' ')[0]} hit`, desc: 'Keep your real hitter in.' }
      ], 'no')) return true;
    }
    return false;
  }

  const bat0 = g => g.theirLineup[g.tli % 9];
  // Moments before their plate appearance (your defense).
  function preTheirMoments(g) {
    const B = g.bases, P = g.ourP;
    if (g.asked.stall || g.hitBack || g.inning < 5 || g.outs >= 2 || !(B[1] || B[2])) return false;
    if (Math.abs(g.score.us - g.score.them) > 2) return false;
    g.asked.stall = true;
    const tired = P.starter && P.bf >= P.stamina - 6;
    return ask(g, 'stall', `Runners in scoring position, ${g.outs} out. ${P.name}${tired ? ' is running on fumes' : ' is on the mound'}${P.comp < P.base - 8 ? ' and visibly rattled' : ''}.`, [
      { id: 'stall', label: 'Stall: endless mound visit', desc: 'Kills their momentum: next hitter −5% hit chance. +4 tilt, +1 heat.', odds: `Their hit chance ≈${pctS(0.21 + (bat0(g).contact - 58) * 0.003)} → ${pctS(0.16 + (bat0(g).contact - 58) * 0.003)}` },
      { id: 'pull', label: 'Go to the bullpen now', desc: `Fresh arm (${54 + (g.S.research.tunnel ? 4 : 0)}/54).${P.starter ? ' Starter rules stop applying.' : ''}` },
      { id: 'stay', label: 'Leave him in', desc: 'Trust your guy.' }
    ], tired ? 'pull' : 'stay');
  }

  // Chance the opposing pitcher throws at this batter, optionally with what-if ire/provocation.
  function retalChance(g, bat, ire, provoke) {
    const P = g.oppP;
    if (!bat || g.cool > 0) return 0;
    ire = ire === undefined ? P.ire : ire;
    provoke = provoke === undefined ? g.provoke : provoke;
    const grudge = g.O.grudges[bat.id] || 0;
    const thresh = grudge >= 2 ? 18 : 26;
    if (ire < thresh) return 0;
    let pr = (ire - thresh + 6) / 150 * P.agg * (1 + grudge * 0.6);
    if (g.mgr && g.mgr.style === 'hothead') pr *= 1.4;
    if (provoke > 0) pr *= 2.2;
    if (bat.arch !== 'villain' && g.lineup.some(p => p.arch === 'villain')) pr *= 0.15;
    if (bat.arch !== 'enforcer' && g.lineup.some(p => p.arch === 'enforcer')) pr *= 0.5;
    if (bat.arch === 'villain') pr *= 2;
    if (g.ourP.starter && ['villain', 'enforcer'].includes(g.ourP.arch)) pr *= 0.5;
    return clamp(pr, 0, 0.6);
  }
  const pctS = x => Math.round(x * 100) + '%';
  function estIre(g, id, actor, mult) {
    const S = g.S, r = UW.RULES[id], st = S.rules[id];
    if (!st || !UW.usable(S, id)) return 0;
    let x = r.ire * ireMult(g, r.tag, actor) * (mult || 1) * (1 + 0.15 * (UW.ruleLevel(S, id) - 1)) * (st.mult || 1);
    if (st.status === 'loophole') x *= 0.8;
    if (st.branch === 'amplified') x *= 1.25;
    return x;
  }

  // Consequence echo: after a call, summarize what happened over the next few plate appearances.
  function startEcho(g, kind, label) {
    if (!label) return;
    const ours = ['edge', 'homer', 'agitator', 'error', 'ump', 'rally', 'bunt', 'showdown', 'pressure'].includes(kind);
    g.echo = { label, ours, n: ours ? 3 : 1, hits: 0, bb: 0, ret: 0, outs: 0, runs0: g.score.us, mal0: g.malice, ra0: g.score.them, last: '' };
  }
  function echoTick(g, res, side) {
    const e = g.echo;
    if (!e || e.n <= 0) return;
    if ((side === 'them') === e.ours) return;
    if (res === 'RET') e.ret++;
    else if (res === 'BB' || res === 'HBP') e.bb++;
    else if (['1B', '2B', '3B', 'HR'].includes(res)) e.hits++;
    else e.outs++;
    e.last = res;
    e.n--;
    if (e.n === 0) {
      const runs = g.score.us - e.runs0, mal = g.malice - e.mal0, ra = g.score.them - e.ra0;
      const txt = e.ours
        ? `↩ Your call — "${e.label}": next 3 PAs → ${e.hits} hit${e.hits === 1 ? '' : 's'}, ${e.bb} walk${e.bb === 1 ? '' : 's'}${e.ret ? `, ${e.ret} retaliation` : ''}; ${runs} run${runs === 1 ? '' : 's'} (${mal.toFixed(1)} malice).`
        : `↩ Your call — "${e.label}": their next hitter → ${({ K: 'struck out', GB: 'grounded out', FB: 'flied out', LO: 'lined out', BB: 'walked', HBP: 'was hit', '1B': 'singled', '2B': 'doubled', '3B': 'tripled', HR: 'homered' })[e.last] || e.last}${ra ? `; ${ra} run${ra === 1 ? '' : 's'} scored` : ''}.`;
      log(g, 'echo', txt);
      g.echo = null;
    }
  }

  // --- retaliation & brawls -------------------------------------------------
  function retaliation(g, bat) {
    const P = g.oppP, S = g.S;
    P.ire = Math.max(0, P.ire - 35);
    P.comp = Math.min(P.base, P.comp + 10);
    pushEvt(g, { type: 'retaliation', who: bat.name, by: P.name, starter: P.starter });
    const grudge = g.O.grudges[bat.id] || 0;
    log(g, 'big', `💢 ${P.name} drills ${bat.name} in the ribs.${grudge >= 2 ? ' That one was personal.' : ' Nobody is surprised.'}`);
    bat.stats.pa++;
    if (bat.arch === 'villain') {
      log(g, 'rule', `${bat.name} blows a kiss to the mound and jogs to first. The Villain absorbs it.`);
      S.villainy = clamp(S.villainy + 2, 0, 100);
    }
    // Hotheads don't wait for permission; anyone else might not either, if it's personal (v17: brawls
    // were ~1 a season; the theme's payoff should be a real risk). Ice Men and Villains never charge.
    if (g.cool <= 0 && !g.brawled && bat.arch !== 'iceman' && bat.arch !== 'villain') {
      const odds = bat.arch === 'hothead' ? 0.45 : BAL.brawl + Math.min(2, grudge) * 0.06 + (g.O.rivalry || 0) / 100 * 0.1;
      if (chance(odds)) return brawl(g, bat, false);
    }
    let tossed = false;
    if (g.warned) {
      log(g, 'big', `${g.ump.name} had warned both benches. ${P.name} is EJECTED.`);
      pushEvt(g, { type: 'pitcherEjected', who: P.name, starter: P.starter });
      g.ejected.push(P.name);
      forceAdvance(g, bat); reach(g, bat, 1);
      changeOppPitcher(g, 'chased');
      tossed = true;
    } else {
      if (chance(0.6)) { g.warned = true; log(g, 'warn', `${g.ump.name} issues warnings to both benches.`); }
      forceAdvance(g, bat); reach(g, bat, 1);
    }
    if (bat.arch !== 'villain' && !bat.bench && chance(0.12)) {
      bat.injured = randint(1, 3); g.hurt.add(bat.id);
      pushEvt(g, { type: 'injury', who: bat.name, n: bat.injured });
      log(g, 'warn', `${bat.name} is hurt and leaves the game (out ${bat.injured} game${bat.injured > 1 ? 's' : ''}).`);
      subOut(g, bat, 'injury');
      return;
    }
    if (!tossed && bat.arch !== 'iceman' && bat.arch !== 'villain' && g.cool <= 0 && !g.brawled) {
      ask(g, 'response', `They just drilled <b>${bat.name}</b>. Your dugout is looking at you.`, [
        { id: 'take', label: 'Take your base', desc: 'Small morale hit. No escalation.' },
        { id: 'hitback', label: 'Hit one of theirs', desc: `Your pitcher drills their next hitter. Morale +3, tilt +12.${g.warned ? ' Benches are warned: your pitcher WILL be ejected.' : ''}`, odds: g.warned ? 'Your pitcher ejected: 100%' : 'Warnings issued: 100% · rally risk up' },
        { id: 'charge', label: `Let ${bat.name.split(' ')[0]} go get him`, desc: `Brawl. Both ejected, ${bat.bench || bat.arch === 'enforcer' || g.S.coach === 'knuckles' ? 'no suspension' : '2-game suspension'}, +10 heat, team bonding.` }
      ], 'take', { bat });
    }
  }
  function brawl(g, bat, onBase) {
    const S = g.S, P = g.oppP;
    g.brawled = true;
    log(g, 'big', `🥊 ${bat.name} CHARGES THE MOUND. BENCHES CLEAR. A relief pitcher is seen sprinting in from the bullpen just to stand there.`);
    log(g, 'warn', `${g.ump.name} ejects ${bat.name} and ${P.name}.${!bat.bench && bat.arch !== 'enforcer' && S.coach !== 'knuckles' ? ` ${bat.name} will be suspended 2 games.` : ''}`);
    pushEvt(g, { type: 'brawl', who: bat.name, by: P.name, starter: P.starter });
    g.ejected.push(bat.name, P.name);
    g.heatGain += 10; addTilt(g, 15);
    g.O.rivalry = clamp(g.O.rivalry + 15, 0, 100);
    g.O.grudges[bat.id] = 3;
    S.villainy = clamp(S.villainy + 5, 0, 100);
    g.moraleHit -= 6;
    if (!bat.bench && bat.arch !== 'enforcer') { bat.suspended = 2; g.hurt.add(bat.id); }
    moodTo(g, bat, bat.arch === 'hothead' || bat.arch === 'enforcer' ? 10 : 3);
    if (onBase) subOut(g, bat, 'ejected');
    else {
      const sub = benchGuy(g.S, tonight(g));
      const i = g.lineup.indexOf(bat);
      if (i >= 0) g.lineup[i] = sub;
      forceAdvance(g, sub); reach(g, sub, 1);
    }
    changeOppPitcher(g, 'brawl');
  }

  // --- our plate appearance ------------------------------------------------
  function ourPA(g) {
    const S = g.S;
    if (g.pullSeen !== g.li) { g.pullSeen = g.li; checkOppPitcher(g); }
    const P = g.oppP;
    const idx = g.li % 9;
    let bat = g.lineup[idx];
    g.li++;
    const m = { bb: 0, k: 0, hit: 0, hr: 0, hbp: 0 };

    // Manual pinch hitter
    if (g.pinch) {
      const ph = g.pinch; g.pinch = null;
      g.lineup[idx] = ph;
      log(g, 'pbp', `${ph.name} pinch-hits for ${bat.name}.`);
      bat = ph;
    }
    // Pinch agitator
    if (g.agitator) {
      g.agitator = false;
      const ag = benchGuy(g.S, tonight(g), { contact: 42, power: 35, speed: 58, arch: 'pest' });
      g.lineup[idx] = ag;
      log(g, 'pbp', `${ag.name}, professional agitator, pinch-hits for ${bat.name}.`);
      bat = ag;
      const x = 14 * ireMult(g, 'chatter', ag);
      addIre(g, x); P.comp = clamp(P.comp - 6, 3, 100); g.ump.pat -= 6; g.heatGain += 1.5;
      log(g, 'rule', `${ag.name} steps out four times, asks for a new bat, and compliments ${P.name}'s "brave haircut." <b>+${Math.round(x)} ire</b>`);
    }
    if (!g.cast.has(bat)) g.cast.set(bat, { slot: idx, sub: true });
    const pestM = bat.arch === 'pest' ? 1.6 : 1;

    // wild pitch with runners on
    if (g.bases[0] || g.bases[1] || g.bases[2]) {
      const pw = 0.01 + Math.max(0, 75 - P.comp) * 0.0008;
      if (chance(pw)) {
        log(g, 'pbp', `Wild pitch by ${P.name}! Runners advance.`);
        g.eventFrac = share(pw, 0.01);
        advanceAll(g, 1, null);
        g.eventFrac = 0;
        if (g.active.has('chorus')) { fire(g, 'chorus', null); addTilt(g, 5 * wall(g)); }
        if (isOver(g)) return;
      }
    }

    // pre-PA rules
    g.halfPA = (g.halfPA || 0) + 1;
    if (g.halfPlay === 'grind') {
      m.bb += 0.03; m.k += 0.03;
      const x = 2 * ireMult(g, 'pace', bat); addIre(g, x); g.ireByRule.coach = (g.ireByRule.coach || 0) + x; P.comp = clamp(P.comp - 1, 3, 100);
    } else if (g.halfPlay === 'ambush') { m.hit += 0.025; m.k -= 0.02; }
    else if (g.halfPlay === 'assault') {
      const x = 3 * ireMult(g, 'chatter', null); addIre(g, x); g.ireByRule.coach = (g.ireByRule.coach || 0) + x; addTilt(g, 2); g.heatGain += 1;
    }
    if (hasRule(g, bat, 'catcherchat') && chance(0.5)) {
      fire(g, 'catcherchat', bat, { quiet: !chance(0.25), text: `${bat.name} asks the catcher how his wife is. The catcher passes it along to the mound.` });
      g.ump.pat -= 1;
    }
    if (hasRule(g, bat, 'fakeinjury') && !g.asked['fake' + bat.id] && g.inning >= 3 && P.comp >= 50) {
      g.asked['fake' + bat.id] = true;
      fire(g, 'fakeinjury', bat, { text: `${bat.name} pulls up grabbing his hamstring. The trainer jogs out. Four minutes pass. He's fine.` });
      P.comp = clamp(P.comp - 6, 3, 100); g.ump.pat -= 3;
    }
    if (hasRule(g, bat, 'sweet') && g.halfPlay !== 'ambush') {
      fire(g, 'sweet', bat, { quiet: !chance(0.3) });
      if (combo(g, 'filibuster')) P.comp = clamp(P.comp - 3, 3, 100);
      P.comp = clamp(P.comp - 1 * pestM, 3, 100);
    }
    if (hasRule(g, bat, 'umpire') && !g.ump.hostile && chance(0.6)) {
      const sq = bat.arch === 'squeaky';
      const eff = (sq ? 2 : 1) * pestM * (g.O.counter === 'umpire' ? 0.65 : 1);
      m.bb += 0.025 * eff; m.k -= 0.02 * eff;
      g.ump.pat -= sq ? 2.5 : 5;
      fire(g, 'umpire', bat, { quiet: !chance(0.35) });
    }
    if (g.ump.pat <= 0 && !g.ump.hostile) {
      g.ump.hostile = true;
      g.heatGain += 4;
      log(g, 'big', `⚾ ${g.ump.name} has HAD it. ${bat.name} is EJECTED for "a sustained campaign of sighing." The zone just got a lot bigger.`);
      pushEvt(g, { type: 'umpEject', who: bat.name, ump: g.ump.name });
      g.ejected.push(bat.name);
      subOut(g, bat, 'ejection');
      bat = g.lineup[idx];
      if (!g.cast.has(bat)) g.cast.set(bat, { slot: idx, sub: true }); // he finishes the at-bat, so he's in the box score
    }
    if (g.ump.hostile) { m.k += 0.035; m.bb -= 0.025; }
    if (g.ump.grudge >= 50) { m.k += 0.015; m.bb -= 0.01; }
    m.k += g.ourTilt * 0.0006;
    if (useTactic(g, 'inside')) {
      m.k += 0.02; m.hit -= 0.015; m.hbp += 0.012;
      if (bat.arch !== 'iceman') addOurTilt(g, 2);
      if (chance(0.2)) log(g, 'warn', `${P.name} buzzes ${bat.name} high and tight. Your dugout doesn't love it.`);
    }
    if (g.active.has('signs') && !g.signsBurned && g.bases[1]) {
      m.hit += 0.05; m.k -= 0.03;
      fire(g, 'signs', g.bases[1], { quiet: !chance(0.3) });
      if (!combo(g, 'dirtywork') && chance(0.05)) {
        g.signsBurned = true; g.heatGain += 20;
        pushEvt(g, { type: 'signScandal' });
        log(g, 'big', `🚨 A ${g.T.name} coach catches your runner relaying signs. The cameras saw it too. This will be in the papers.`);
      }
    }
    if (bat.arch === 'opportunist' && P.comp < 40) { m.hit += 0.04; m.hr += 0.03; }
    if (bat.arch === 'hothead' && g.tilt > 50) m.hr += 0.03;

    runHooks('preOurPA', g, bat, m);
    if (g.forceResult === 'IBB') {
      g.forceResult = null; P.bf++;
      forceAdvance(g, bat); reach(g, bat, 0); bat.stats.pa++; bat.stats.bb++;
      echoTick(g, 'BB', 'us'); afterOurPA(g); return;
    }
    // retaliation
    if (chance(retalChance(g, bat))) { g.nextBunt = null; P.bf++; retaliation(g, bat); echoTick(g, 'RET'); afterOurPA(g); return; }

    // sacrilegious bunt
    if (hasRule(g, bat, 'bunt')) {
      const dealing = g.inning >= 4 && g.noHitter && P.starter;
      const go = g.nextBunt !== null ? g.nextBunt : chance(dealing ? 0.75 : P.comp > 55 ? 0.12 : 0) && !(dealing && g.buntCall === g.inning + ':swing'); // you said to respect it
      g.nextBunt = null;
      if (go) { bunt(g, bat, dealing); P.bf++; afterOurPA(g); return; }
    }
    g.nextBunt = null;

    const contact = bat.contact + diffOf(S).contact + (S.research.spray ? 4 : 0) + (S.morale - 60) * 0.06 + ((bat.mood === undefined ? 60 : bat.mood) - 60) * 0.05;
    const out = resolvePA(contact, bat.power, bat.speed, P.stuff, P.control, P.comp, m, P.base);
    bat.stats.pa++; P.bf++;
    applyOurResult(g, bat, out.res, out.frac);
    echoTick(g, out.res, 'us');
    afterOurPA(g);
    // umpire on the edge?
    if (!g.done && !g.ump.hostile && g.ump.pat > 0 && g.ump.pat <= 15 && !g.asked.ump) {
      g.asked.ump = true;
      ask(g, 'ump', `<b>${g.ump.name}</b>'s patience is nearly gone (${Math.round(g.ump.pat)}). Next complaint could get someone tossed — and turn the zone against you.`, [
        { id: 'keep', label: 'Keep working him', desc: 'Keep the borderline calls coming. Risk an ejection.', odds: `${Math.max(1, Math.ceil(g.ump.pat / 5))} more complaint${Math.ceil(g.ump.pat / 5) === 1 ? '' : 's'} until someone is tossed` },
        { id: 'apologize', label: 'Send the coach to apologize', desc: '+25 patience.' }
      ], 'keep');
    }
  }

  function bunt(g, bat, dealing) {
    const P = g.oppP;
    const ok = chance(0.42 + (bat.speed - 55) * 0.006 - (g.T.def - 60) * 0.004);
    bat.stats.pa++;
    fire(g, 'bunt', bat, { mult: dealing ? 1.6 : 1, heatMult: dealing ? 1.5 : 1,
      text: dealing ? `${bat.name} squares around to BUNT on ${P.name}'s no-hitter. The stadium gasps.` : `${bat.name} drops a bunt. The ${g.T.name} dugout is appalled.` });
    addTilt(g, 10 * g.T.tradition);
    if (ok) {
      g.hits.us++; bat.stats.h++;
      if (dealing) { pushEvt(g, { type: 'buntNoHit', who: bat.name, by: P.name }); log(g, 'big', `IT'S DOWN — ${bat.name} beats it out! No-hitter broken. By a BUNT.`); }
      else log(g, 'pbp', `${bat.name} beats it out for a single.`);
      g.noHitter = false;
      advanceAll(g, 1, bat);
      reach(g, bat, 1);
    } else {
      g.outs++;
      log(g, 'pbp', `${bat.name} is thrown out${g.outs < 3 && (g.bases[0] || g.bases[1]) ? ', but the runners move up' : ''}.`);
      if (g.outs < 3) advanceAll(g, 1, null);
    }
  }

  function applyOurResult(g, bat, res, frac) {
    const P = g.oppP;
    let text;
    g.eventFrac = frac;
    switch (res) {
      case 'BB':
        bat.stats.bb++; forceAdvance(g, bat); reach(g, bat, frac); text = pbp(g, 'BB');
        log(g, 'pbp', `${bat.name} ${text}.${frac >= 0.3 ? ' <i class="mal">(rattled)</i>' : ''}`);
        g.eventFrac = 0;
        if (g.active.has('chorus') && chance(0.6)) { fire(g, 'chorus', null, { ire: 4 }); addTilt(g, 3 * wall(g)); }
        return;
      case 'HBP':
        forceAdvance(g, bat); reach(g, bat, frac); log(g, 'pbp', `${bat.name} is hit by a pitch.`); g.eventFrac = 0; return;
      case 'K':
        g.eventFrac = 0; bat.stats.k++; g.outs++; log(g, 'pbp', `${bat.name} ${pbp(g, 'K')}.`);
        if (g.hitRun && g.bases[0] && g.outs < 3 && chance(0.45)) { log(g, 'pbp', `${g.bases[0].name} was running on the hit-and-run — thrown out at second.`); g.credit.delete(g.bases[0]); g.bases[0] = null; g.outs++; }
        return;
      case '1B': case '2B': case '3B': case 'HR':
        g.hits.us++; bat.stats.h++;
        if (P.starter) g.noHitter = false;
        if (res === '1B') single(g, bat);
        if (res === '2B') double(g, bat);
        if (res === '3B') advanceAll(g, 3, bat);
        if (res === 'HR') { bat.stats.hr++; advanceAll(g, 4, null, 'HR'); }
        g.eventFrac = 0;
        if (res !== 'HR') reach(g, bat, frac);
        log(g, res === 'HR' ? 'hr' : 'pbp', `${bat.name} ${pbp(g, res)}${frac >= 0.3 ? ' <i class="mal">(hanging pitch)</i>' : ''}`);
        if (res === 'HR') {
          g.score.us++; g.halfRuns++; g.malice += frac;
          const closeGame = Math.abs(g.score.us - g.score.them) <= 3;
          const loves = ['showboat', 'diva'].includes(bat.arch);
          if (UW.usable(g.S, 'admire') && (hasRule(g, bat, 'admire') || loves || closeGame)) {
            const assigned = hasRule(g, bat, 'admire'), own = ['trot', 'mound'].filter(id => hasRule(g, bat, id));
            ask(g, 'homer', `<b>${bat.name}</b> just went deep off ${P.name} (ire ${Math.round(P.ire)}, composure ${Math.round(P.comp)}). How does he enjoy it?`, [
              { id: 'admire', label: 'Admire it', desc: assigned ? 'Full Admire Your Work. Big ire, retaliation risk.' : 'Not his assigned rule: 60% effect.', odds: `≈+${Math.round(estIre(g, 'admire', bat, (assigned ? 1 : 0.6) * (combo(g, 'coronation') ? 1.6 : 1)))} ire · next hitter HBP risk → ${pctS(retalChance(g, g.lineup[g.li % 9], P.ire + estIre(g, 'admire', bat, assigned ? 1 : 0.6)))}` },
              own.length && !assigned ? { id: 'usual', label: 'Do his usual', desc: own.map(id => UW.RULES[id].name).join(' and ') + ', like you taught him.', odds: `≈+${Math.round(own.reduce((t, id) => t + estIre(g, id, bat, id === 'mound' && combo(g, 'victorylap') ? 3 : 1), 0))} ire` }
                : { id: 'subtle', label: 'A subtle extra beat', desc: 'A little ire, very little heat.', odds: `≈+${Math.round(estIre(g, 'admire', bat, 0.35))} ire` },
              { id: 'head', label: 'Head down, run', desc: 'No ire. Ballplayers appreciate it.' }
            ], assigned ? 'admire' : own.length ? 'usual' : 'head', { bat });
          } else { slowTrot(g, bat); crossMound(g, bat); }
        }
        return;
      default:
        g.eventFrac = 0;
        text = inPlayOut(g, bat, res, true);
        log(g, 'pbp', `${bat.name} ${text}.`);
    }
  }

  function afterOurPA(g) {
    const P = g.oppP;
    P.ire = Math.max(0, P.ire - 0.5);
    if (!combo(g, 'procedure')) P.comp = Math.min(P.base, P.comp + 0.9);
    g.ourTilt = Math.max(0, g.ourTilt - 0.5);
    g.tilt = Math.max(0, g.tilt - 0.4);
    if (g.fuse > 0) { if (g.pending) g.pending.fuse = g.fuse; g.fuse--; } // a homer still being decided was hit with the fuse lit
    if (g.provoke > 0) g.provoke--;
    if (g.hitRun) { g.hitRun = false; }
    const lead = g.score.us - g.score.them;
    if (g.active.has('runup') && lead >= 5 && g.outs < 3) {
      addTilt(g, 1 * g.T.tradition);
      const r = g.bases[0];
      if (r && !g.bases[1] && chance(0.5)) {
        fire(g, 'runup', r, { n: lead });
        addTilt(g, 6 * g.T.tradition);
        g.O.rivalry = clamp(g.O.rivalry + 3, 0, 100);
        pushEvt(g, { type: 'runup', n: lead, who: r.name });
        if (chance(0.65 + (r.speed - 55) * 0.01)) { g.bases[1] = r; g.bases[0] = null; log(g, 'pbp', `${r.name} is safe at second.`); }
        else { g.bases[0] = null; g.credit.delete(r); g.outs++; log(g, 'pbp', `${r.name} is thrown out. The ${g.T.name} celebrate like they won something.`); }
      }
    }
  }

  // --- their plate appearance ----------------------------------------------
  function copyF(g) { const a = g.ourP.arch; return a === 'iceman' ? 0 : a === 'hothead' ? 1.5 : 1; }

  function theirPA(g) {
    checkOurPitcher(g);
    const P = g.ourP;
    const bat = g.theirLineup[g.tli % 9];
    g.tli++;

    // Revenge pitch, if you ordered one
    if (g.hitBack) {
      g.hitBack = false;
      P.bf++;
      forceAdvance(g, bat);
      addTilt(g, 12); g.heatGain += 3; g.O.rivalry = clamp(g.O.rivalry + 5, 0, 100);
      log(g, 'big', `💢 ${P.name} plants one in ${bat.name}'s back. Message returned.`);
      echoTick(g, 'HBP', 'them');
      pushEvt(g, { type: 'hitBack', who: bat.name, by: P.name });
      if (g.warned) {
        log(g, 'big', `Warnings were in effect. ${P.name} is EJECTED.`);
        pushEvt(g, { type: 'ourPitcherEjected', who: P.name }); g.ejected.push(P.name);
        P.bf = 999; checkOurPitcher(g);
      } else { g.warned = true; log(g, 'warn', `${g.ump.name} warns both benches.`); }
      return;
    }

    // Your intentional walk
    if (g.ibbNext) {
      g.ibbNext = false; P.bf++;
      forceAdvance(g, bat);
      const best = g.theirLineup.slice().sort((x, y) => y.power - x.power)[0];
      log(g, 'pbp', `You intentionally walk ${bat.name}.${best === bat ? ' Their best hitter takes it personally.' : ''}`);
      if (best === bat) addTilt(g, 4);
      return;
    }
    // Copycats work on your pitcher's composure
    const cf = copyF(g);
    if (g.S.copied.sweet && cf) P.comp = clamp(P.comp - 0.8 * cf, 30, 100);

    const m = { bb: 0, k: 0, hit: 0, hr: 0, hbp: 0 };
    m.k += g.tilt * 0.0007;
    if (g.tilt >= 76 && !combo(g, 'salt') && !combo(g, 'scorched')) {
      if (!g.rally) {
        g.rally = true;
        log(g, 'big', `⚠️ The ${g.T.name} are FURIOUS. Rally mode: they're swinging out of their shoes.`);
        ask(g, 'rally', `The <b>${g.T.name}</b> are in Rally Mode (tilt ${Math.round(g.tilt)}). They hit harder now — but they're also sloppy.`, [
          { id: 'ride', label: 'Ride it out', desc: 'Their errors and strikeouts stay high. So does their power.' },
          { id: 'cool', label: 'Call off the dogs', desc: '−25 tilt, −10 pitcher ire. No retaliation next inning.' },
          { id: 'pour', label: 'Pour gasoline on it', desc: 'Your next 3 hitters generate double ire. +5 tilt.' }
        ], 'ride');
      }
      m.hit += 0.035; m.hr += 0.035;
    } else if (g.rally && g.tilt < 55) { g.rally = false; log(g, 'pbp', `The ${g.T.name} have cooled off.`); }
    m.hit -= g.rattle;
    runHooks('preTheirPA', g, bat, m);
    if (g.stall) { g.stall = false; m.hit -= 0.05; m.k += 0.02; }
    // Their dirty tricks against your pitcher
    const cf2 = copyF(g);
    if (useTactic(g, 'sweet') && cf2) {
      P.comp = clamp(P.comp - 1.5 * cf2, 30, 100);
      if (chance(0.15)) log(g, 'warn', `${bat.name} steps out. Adjusts. Steps back in. Steps out. ${P.name} is NOT enjoying this.`);
    }
    if (useTactic(g, 'umpire')) m.bb += 0.02;

    // The Hidden Ball Trick
    if (g.active.has('hiddenball') && !g.asked.hidden && (g.bases[0] || g.bases[1]) && g.outs < 2) {
      g.asked.hidden = true;
      const k = g.bases[1] ? 1 : 0;
      const victim = g.bases[k];
      fire(g, 'hiddenball', null, { text: `Your first baseman is holding something behind his glove. ${victim.name} takes his lead...` });
      addTilt(g, 12 * g.T.tradition);
      if (chance(0.6)) {
        g.bases[k] = null; g.outs++;
        pushEvt(g, { type: 'hiddenBall', who: victim.name });
        log(g, 'big', `🫥 HIDDEN BALL TRICK! ${victim.name} is tagged out standing next to the bag. The ${g.T.name} dugout is SPEECHLESS.`);
        if (g.outs >= 3) { g.tli--; return; }
      } else log(g, 'pbp', `${victim.name} spots it and dives back. Everyone saw. Everyone.`);
    }

    const sp = P.starter ? P.src : null;
    // What a starter's type does on the mound (v28: before this, most types only worked for hitters)
    if (sp) {
      const men = g.bases[0] || g.bases[1] || g.bases[2];
      if (P.arch === 'pest' && men) m.hit -= 0.015;
      if (P.arch === 'squeaky') m.bb -= 0.015;
      if (P.arch === 'opportunist' && g.outs === 2) m.k += 0.04;
      if (P.arch === 'hothead' && g.tilt > 50) m.k += 0.03;
      if (P.arch === 'diva' && g.home) m.k += 0.03;
    }
    if (sp && hasRule(g, sp, 'inside') && chance(0.7)) {
      m.k += 0.03; m.hit -= 0.025; m.hbp += 0.025;
      if (combo(g, 'message')) g.rattle = Math.min(0.07, g.rattle + 0.003);
      addTilt(g, 1.2);
      fire(g, 'inside', sp, { quiet: !chance(0.15) });
    }
    if (sp && hasRule(g, sp, 'rosin') && (g.bases[0] || g.bases[1] || g.bases[2])) {
      m.hit -= 0.035; m.k += 0.01;
      fire(g, 'rosin', sp, { quiet: !chance(0.3) });
    }
    const { res } = resolvePA(bat.contact, bat.power, bat.speed, P.stuff, P.control, P.comp, m);
    P.bf++;
    echoTick(g, res, 'them');
    switch (res) {
      case 'BB': forceAdvance(g, bat); log(g, 'pbp', `${bat.name} ${pbp(g, 'BB')}.`); break;
      case 'HBP':
        forceAdvance(g, bat); addTilt(g, 8);
        log(g, 'warn', `${P.name} hits ${bat.name}. The ${g.T.name} dugout chirps back.`);
        if (sp && hasRule(g, sp, 'inside')) {
          if (g.warned) {
            log(g, 'big', `Warnings were issued. ${P.name} is EJECTED.`);
            pushEvt(g, { type: 'ourPitcherEjected', who: P.name }); g.ejected.push(P.name);
            g.heatGain += 4;
            P.bf = 999; checkOurPitcher(g);
          } else if (chance(0.35)) { g.warned = true; log(g, 'warn', `${g.ump.name} warns both benches.`); }
        }
        break;
      case 'K':
        g.outs++; log(g, 'pbp', `${bat.name} ${pbp(g, 'K')}.`);
        if (sp && P.arch === 'showboat') addTilt(g, 2);
        if (sp && hasRule(g, sp, 'stare')) {
          fire(g, 'stare', sp, { quiet: !chance(0.4) });
          g.rattle = Math.min(0.07, g.rattle + 0.01);
          addTilt(g, 2);
        }
        break;
      case '1B': single(g, bat); g.hits.them++; log(g, 'pbp', `${bat.name} ${pbp(g, '1B')}.`); break;
      case '2B': double(g, bat); g.hits.them++; log(g, 'pbp', `${bat.name} ${pbp(g, '2B')}.`); break;
      case '3B': advanceAll(g, 3, bat); g.hits.them++; log(g, 'pbp', `${bat.name} ${pbp(g, '3B')}.`); break;
      case 'HR':
        advanceAll(g, 4, null, 'HR'); g.score.them++; g.halfRuns++; if (g.rally) g.rallyRuns = (g.rallyRuns || 0) + 1; g.hits.them++; log(g, 'hrthem', `${bat.name} ${pbp(g, 'HR')}`);
        if (useTactic(g, 'admire') && cf) {
          P.comp = clamp(P.comp - 8 * cf, 25, 100); addOurTilt(g, 6);
          log(g, 'warn', `${bat.name} stands and admires it. The ${g.T.name} learned that from somebody.`);
        }
        if (g.S.copied.admire && cf) {
          P.comp = clamp(P.comp - 10 * cf, 25, 100);
          log(g, 'warn', `${bat.name} admires it. Flips the bat. Your own trick. ${P.name} is visibly upset.`);
        }
        break;
      default: log(g, 'pbp', `${bat.name} ${inPlayOut(g, bat, res, false)}.`);
    }
    g.tilt = Math.max(0, g.tilt - (g.mgr && g.mgr.style === 'players' ? 1.1 : 0.6));
    g.rattle *= 0.93;
    P.comp = Math.min(P.base, P.comp + 0.5);
  }

  // --- flow -----------------------------------------------------------------
  function startHalf(g) {
    const S = g.S;
    const batting = weBat(g) ? S.teamName : g.T.name;
    log(g, 'inning', `${g.top ? 'Top' : 'Bottom'} ${ordinal(g.inning)} — ${batting} batting`);
    g.outs = 0; g.bases = [null, null, null]; g.halfRuns = 0; g.halfPlay = null; g.halfPA = 0;
    if (g.top && g.cool > 0) g.cool--;
    if (g.inning >= 10) {
      const lu = weBat(g) ? g.lineup : g.theirLineup;
      const idx = ((weBat(g) ? g.li : g.tli) + 8) % 9;
      g.bases[1] = lu[idx];
      reach(g, lu[idx], 0);
      log(g, 'pbp', `Extra innings: ${lu[idx].name} starts on second.`);
    }
    if (weBat(g) && useTactic(g, 'chirp')) {
      addOurTilt(g, 4);
      if (chance(0.3)) log(g, 'warn', `The ${g.T.name} bench has opinions about your hitters' haircuts.`);
    }
    if (weBat(g) && g.active.has('chirp')) {
      fire(g, 'chirp', null, { quiet: !chance(0.4) });
      addTilt(g, 2 * wall(g));
    }
    runHooks('halfStart', g);
    if (!weBat(g) && S.copied.chirp && copyF(g)) {
      g.ourP.comp = clamp(g.ourP.comp - 3 * copyF(g), 25, 100);
    }
  }
  function ordinal(n) { return n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0] || 'th'); }

  function homeScore(g) { return g.home ? g.score.us : g.score.them; }
  function awayScore(g) { return g.home ? g.score.them : g.score.us; }

  function isOver(g) {
    if (!g.done && !g.top && g.inning >= 9 && homeScore(g) > awayScore(g)) { endHalf(g, true); return true; }
    return g.done;
  }

  function endHalf(g, walkoff) {
    const side = weBat(g) ? 'us' : 'them';
    g.line[side][g.inning - 1] = g.halfRuns;
    if (walkoff) { log(g, 'big', `WALK-OFF! ${g.home ? 'You win it!' : 'The ' + g.T.name + ' win it.'}`); (g.flashes = g.flashes || []).push({ big: 'WALK-OFF!', small: g.home ? 'You win it' : 'They win it', type: 'walkoff' }); return finish(g); }
    g.credit.clear();
    if (g.top) {
      if (g.inning >= 9 && homeScore(g) > awayScore(g)) return finish(g);
      g.top = false;
    } else {
      if (g.inning >= 9 && homeScore(g) !== awayScore(g)) return finish(g);
      g.top = true; g.inning++;
    }
    g.needHalf = true;
  }

  function endHalfLine(g) { const side = weBat(g) ? 'us' : 'them'; g.line[side][g.inning - 1] = g.halfRuns; }
  function finish(g) {
    g.done = true;
    if (g.pending && g.pending.kind !== 'homer') g.pending = null; // only a walk-off homer is still worth a decision
    g.win = g.score.us > g.score.them;
    log(g, 'inning', `FINAL: ${g.S.teamName} ${g.score.us}, ${g.T.name} ${g.score.them}`);
  }

  function applyReplay(g) {
    while (g.replay && g.replay.length && g.replay[0].n <= g.stepN) {
      const r = g.replay[0];
      if (r.type === 'decide') { if (!g.pending) break; g.replay.shift(); UW.Game.decide(g, r.id); continue; }
      g.replay.shift();
      if (r.type === 'signal') UW.Game.signal(g, r.id);
      else if (r.type === 'call') UW.Game.callPlay(g, r.id);
      else if (r.type === 'manage' && UW.Game.manage) UW.Game.manage(g, r.id);
      else if (r.type === 'auto') g.auto = !!r.id;
    }
  }
  // Flipping auto-decide mid-game changes what gets asked, so a replay has to flip it at the same moment
  UW.Game.setAuto = (g, on) => { if (g.auto === !!on) return; UW.Game.record(g, 'auto', !!on); g.auto = !!on; };
  UW.Game.record = (g, type, id) => { if (!g.replay) g.rec.push({ n: g.stepN, type, id }); };
  UW.Game.step = function (g) {
    if (g.replay) applyReplay(g);
    if (g.done || g.pending) return;
    g.stepN++;
    return seeded(g, () => stepGame(g));
  };
  function stepGame(g) {
    if (g.needHalf) { g.needHalf = false; startHalf(g); return; }
    if (weBat(g)) {
      if (preMoments(g)) return;
      ourPA(g);
    } else {
      if (preTheirMoments(g)) return;
      theirPA(g);
    }
    if (g.done) return;
    if (isOver(g)) return;
    if (g.outs >= 3) endHalf(g, false);
  }

  UW.Game.simToEnd = function (g) {
    let n = 0;
    while (!g.done && n++ < 3000) {
      if (g.replay) applyReplay(g); // a replay gives the answers that were given, and only then the usual ones
      if (g.pending) UW.Game.decide(g, g.pending.def);
      UW.Game.step(g);
    }
    if (g.replay) applyReplay(g);
    if (g.pending) UW.Game.decide(g, g.pending.def);
  };

  // --- coach signals ----------------------------------------------------------
  UW.SIGNALS = {
    fuse:  { name: 'Light the Fuse', desc: 'Your next 3 plate appearances generate double ire.' },
    jockey:{ name: 'Bench Jockey',   desc: 'Immediate +12 ire on the pitcher, +6 tilt, +3 heat.' },
    cool:  { name: 'Cool It Down',   desc: '−25 tilt, −20 pitcher ire. No brawls or retaliation for 2 innings.' }
  };
  UW.Game.canCall = (g, id) => !g.done && !g.pending && !g.needHalf && weBat(g) && g.outs === 0 && !g.halfPA && !g.halfPlay && !(g.playsUsed || {})[id];
  UW.Game.callPlay = function (g, id) {
    if (!UW.Game.canCall(g, id)) return false;
    UW.Game.record(g, 'call', id);
    g.playsUsed = g.playsUsed || {}; g.playsUsed[id] = true; g.halfPlay = id;
    log(g, 'rule', `📋 YOUR CALL: ${UW.PLAYS[id].name}. ${UW.PLAYS[id].desc}`);
    if (id === 'ambush') g.ireByRule.coach = g.ireByRule.coach || 0;
    return true;
  };
  UW.Game.signal = function (g, id) {
    if (g.signals <= 0 || g.done) return;
    UW.Game.record(g, 'signal', id);
    return seeded(g, () => signalGame(g, id));
  };
  function signalGame(g, id) {
    g.signals--;
    if (id === 'fuse') { g.fuse = 3; log(g, 'rule', `🔥 COACH SIGNAL: Light the Fuse. Your hitters are told to "really sell it."`); }
    if (id === 'jockey') {
      const x = 12 * ireMult(g, 'chatter', null);
      addIre(g, x); addTilt(g, 6); g.heatGain += 3;
      g.ireByRule.coach = (g.ireByRule.coach || 0) + x;
      log(g, 'rule', `📣 COACH SIGNAL: Your coach personally questions ${g.oppP.name}'s heart, lineage and hairline. <b>+${Math.round(x)} ire</b>`);
    }
    if (id === 'cool') {
      g.tilt = Math.max(0, g.tilt - 25); g.oppP.ire = Math.max(0, g.oppP.ire - 20); g.cool = coolFor(g, 2); g.ourTilt = Math.max(0, g.ourTilt - 30);
      log(g, 'rule', `🧊 COACH SIGNAL: Cool It Down. Your dugout sits quietly, like hostages.`);
    }
  }

  // =========================================================================
  // Projection: simulate the next game N times on a copy of the season,
  // using only what you've scouted about the starter.
  // =========================================================================
  UW.project = function (S, n) {
    n = n || 30;
    const base = JSON.parse(JSON.stringify(S));
    const O = base.opps[UW.nextOpp(base)];
    const sp = O.starters[O.next % 3];
    Object.keys(sp.triggers).forEach(t => { if (!sp.known.includes(t)) sp.triggers[t] = 1; });
    if (!sp.scouted) { sp.comp = 60; sp.vol = 0.75; sp.agg = 1; }
    sp.scouted = true;
    const out = { ire: 0, heat: 0, retal: 0, malice: 0, runs: 0, wins: 0, chased: 0, n };
    for (let i = 0; i < n; i++) {
      const C = JSON.parse(JSON.stringify(base));
      const g = UW.Game.create(C, { auto: true });
      UW.Game.simToEnd(g);
      out.ire += g.ireTotal; out.heat += g.heatGain; out.malice += g.malice; out.runs += g.score.us;
      out.retal += g.events.filter(e => e.type === 'retaliation').length;
      out.chased += g.events.some(e => (e.type === 'chased' || e.type === 'pitcherMeltdown' || e.type === 'pitcherEjected' || e.type === 'brawl') && e.starter) ? 1 : 0;
      if (g.win) out.wins++;
    }
    ['ire', 'heat', 'retal', 'malice', 'runs'].forEach(k => (out[k] /= n));
    out.winPct = out.wins / n;
    out.chasedPct = out.chased / n;
    return out;
  };

  // =========================================================================
  // Post-game: apply consequences, media, league
  // =========================================================================
  function genHeadlines(S, g) {
    const T = g.T, us = S.teamName, out = [];
    const ev = type => g.events.find(e => e.type === type);
    const P = (arr, o) => fmt(pick(arr), o);
    let e;
    if ((e = ev('brawl'))) out.push(P([
      'BENCHES CLEAR in {park}: {who} and {by} exchange views on etiquette, fists',
      '{who} charges the mound; both dugouts empty; a bullpen catcher loses a shoe',
      '"He knew what he did," says {by}. "I did know," confirms {who}',
      'Brawl in {park}. League office described as "exhausted"',
      'Benches empty in {park} over what both sides call "nothing"',
      '{who} and {by} brawl; umpires "let them have a minute"',
      'Bullpens sprint 300 feet to join {who} brawl, arrive too tired to help',
      'Brawl in {park} started by "a look," says {by}, demonstrating the look'], { park: g.home ? 'your park' : T.city, who: e.who, by: e.by }));
    if ((e = ev('buntNoHit'))) out.push(P([
      '{who} breaks up {by}\'s no-hitter with a BUNT. {team} manager: "I have no words. Several, actually."',
      'NO-HITTER RUINED BY BUNT. {by} "considering retirement, or revenge"',
      'Baseball historians condemn {who} bunt: "There is a code"'], { who: e.who, by: e.by, team: T.name }));
    if ((e = ev('hiddenBall'))) out.push(P(['HIDDEN BALL TRICK. {who} "will never trust a first baseman again"', '{us} pull the Hidden Ball Trick; league checks if it\'s still legal (it is, for now)'], { who: e.who, us }));
    if ((e = ev('signScandal'))) out.push(P(['SIGN-STEALING ALLEGATIONS: {us} runner "just likes looking at catchers," says GM', 'Cameras catch {us} runner relaying signs; GM: "He was waving at his mom"'], { us }));
    if ((e = ev('pitcherMeltdown'))) out.push(P(['{who} ejected after "losing his entire mind," per witnesses', '{who} melts down, screams at umpire about "the whole thing"', '{who} thrown out mid-rant; lip readers decline to comment'], { who: e.who }));
    if ((e = ev('pitcherEjected'))) out.push(P(['{who} tossed for drilling {us} hitter; insists ball "slipped, emotionally"', '{who} ejected after warning; says {us} "had it coming"'], { who: e.who, us }));
    if ((e = ev('hitBack'))) out.push(P(['{by} returns fire on {who}; both clubhouses describe the other as "classless"', 'Eye for an eye in {park}: {by} plunks {who}'], { by: e.by, who: e.who, park: g.home ? 'your park' : T.city }));
    if ((e = ev('chased'))) out.push(P(['{who} chased in the {inn}; teammates describe him as "vibrating"', '{who} lasts until the {inn}, then stares at the {us} dugout for a full minute', '{who} pulled in the {inn}. Was heard saying "they never stop talking"'], { who: e.who, inn: ordinal(e.inn), us }));
    if ((e = ev('umpEject'))) out.push(P(['{ump} tosses {who}: "He sighed at me after every pitch"', '{ump} ejects {who}, says the sighing "had a rhythm to it"'], { ump: e.ump, who: e.who }));
    if ((e = ev('runup'))) out.push(P(['{us} steal a base while up {n}. Sportsmanship pronounced dead at the scene', 'Up {n}, {us} keep running. {team}: "No respect"'], { us, n: e.n, team: T.name }));
    if ((e = ev('slideInjury'))) out.push(`${T.name} infielder injured on "enthusiastic" slide by ${e.who}`);
    if ((e = ev('injury'))) out.push(P(['{who} injured by retaliatory pitch; {us} coach calls it "data"', '{who} hurt by beanball; {us} GM adds note to notebook'], { who: e.who, us }));
    if (g.newCombos.length) {
      const c = UW.COMBOS.find(x => x.id === g.newCombos[0]);
      out.push(P(['Leaked notebook page reveals {us} have a name for it: "{c}"', 'Sources: {us} coaches now refer to something called "{c}"'], { us, c: c.name }));
    }
    const diff = Math.abs(g.score.us - g.score.them);
    const o = { us, team: T.name, a: g.score.us, b: g.score.them, m: g.malice.toFixed(1) };
    if (g.win) {
      if (g.malice >= 2) out.push(P(['{us} beat {team} {a}-{b}. Analysts: "{m} of those runs were manufactured from pure spite"', '{us} win {a}-{b} on {m} runs the stat sheet calls "unearned, spiritually"'], o));
      else if (g.ireTotal < 10) out.push(P(['{us} beat the {team} {a}-{b} playing normal baseball; insiders concerned', 'Polite {a}-{b} win for {us}. "What are they planning," asks {team} manager'], o));
      else if (diff >= 5) out.push(P(['{us} rout {team} {a}-{b}. {team}: "They\'re not baseball people"', '{us} pound {team} {a}-{b}; {team} clubhouse requests "privacy"'], o));
      else if (diff >= 3) out.push(P(['{us} beat {team} {a}-{b}; opposing clubhouse "quiet, except for the screaming"', '{us} handle {team} {a}-{b}. The handshake line is brief', '{team} fall {b}-{a} to {us} and blame "the noises"'], o));
      else out.push(P(['{us} edge {team} {a}-{b}; opposing clubhouse "quiet, except for the screaming"', '{us} squeak past {team} {a}-{b}', '{team} fall {b}-{a} to {us} and blame "the noises"'], o));
    } else {
      if (g.ireTotal > 60) out.push(P(['{team} beat {us} {b}-{a}: "They talked a lot for a team that lost"', '{team} top {us} {b}-{a}; "All that chirping, for this?"'], o));
      else out.push(P(['{team} top {us} {b}-{a}', '{us} drop one to {team}, {b}-{a}', '{team} handle {us} {b}-{a}'], o));
    }
    return out.slice(0, 3);
  }

  function whyLine(g) {
    const hrThem = g.log.filter(e => e.t === 'hrthem').length;
    const margin = g.score.us - g.score.them;
    if (g.win) {
      if (g.malice >= Math.max(1, margin)) return `Why you won: ${g.malice.toFixed(1)} malice runs, and you won by ${margin}. The system did this.`;
      if (g.ireTotal < 15) return 'Why you won: plain old baseball. Don\'t tell the coach.';
      return g.hits.us > g.hits.them ? `Why you won: you out-hit them ${g.hits.us}-${g.hits.them}. The noise helped a little.` : `Why you won: timely hitting (${g.hits.us} hits to their ${g.hits.them}). Some nights it just falls your way.`;
    }
    const c = [];
    if ((g.rallyRuns || 0) >= 2) c.push([g.rallyRuns * 2, `their Rally Mode produced ${g.rallyRuns} runs — calling off the dogs might have saved it`]);
    if ((g.peakOurTilt || 0) >= 55) c.push([3, `your own dugout lost it (tilt peaked at ${Math.round(g.peakOurTilt)}): strikeouts and errors followed`]);
    if (g.ump.hostile) c.push([3, `${g.ump.name} turned hostile and squeezed your hitters`]);
    if (g.errs.us >= 2) c.push([g.errs.us, `${g.errs.us} errors behind your pitcher`]);
    if (hrThem >= 2) c.push([hrThem, `they hit ${hrThem} home runs — sometimes that's just baseball`]);
    if (g.events.some(e => e.type === 'injury' || e.type === 'brawl')) c.push([2, 'you lost a hitter to the chaos you started']);
    if (g.penAt && g.penAt.us >= g.penAt.them) c.push([1, `your bullpen couldn't hold it (${g.penAt.us === g.penAt.them ? 'tied' : 'ahead'} ${g.penAt.us}-${g.penAt.them} when they came in)`]);
    // pushing too hard has costs the player should hear about
    const drilled = g.events.filter(e => e.type === 'retaliation').length;
    if (drilled >= 2) c.push([drilled + .5, `you pushed too hard: they drilled your hitters ${drilled} times, and every one let their pitcher blow off steam`]);
    if (g.events.some(e => e.type === 'chased') && g.score.them > g.score.us && g.ireTotal >= 120) c.push([1.5, 'you chased their starter, and the fresh reliever hadn\'t heard any of it yet']);
    if (!c.length) {
      if (g.ireTotal < 20) return `Why you lost: you barely provoked anyone (${Math.round(g.ireTotal)} ire). They just out-played you.`;
      if (g.hits.them > g.hits.us) return `Why you lost: they out-hit you ${g.hits.them}-${g.hits.us}.`;
      if (g.hits.us > g.hits.them) return `Why you lost: you out-hit them ${g.hits.us}-${g.hits.them}, but they bunched theirs together. A coin flip that landed wrong.`;
      return `Why you lost: even on hits (${g.hits.us}-${g.hits.them}); they just bunched theirs together. A coin flip that landed wrong.`;
    }
    c.sort((a, b) => b[0] - a[0]);
    return 'Why you lost: ' + c[0][1] + '.';
  }

  function aiDay(S, exclude) {
    const ids = shuffle(UW.TEAMS.map(t => t.id).filter(id => id !== exclude));
    const str = id => { const t = teamById(id); return (t.off + t.pit + t.def) / 3; };
    for (let i = 0; i + 1 < ids.length; i += 2) {
      const a = ids[i], b = ids[i + 1];
      const pa = clamp(0.5 + (str(a) - str(b)) * 0.025, 0.2, 0.8);
      if (chance(pa)) { S.standings[a].w++; S.standings[b].l++; } else { S.standings[b].w++; S.standings[a].l++; }
    }
  }

  UW._aiDay = aiDay; // the mid-season scenario plays out the weeks before you arrived
  UW.standingsSorted = S => {
    const rows = [{ id: 'us', name: S.teamName, ...S.standings.us }].concat(
      UW.TEAMS.map(t => ({ id: t.id, name: `${t.city} ${t.name}`, ...S.standings[t.id] })));
    return rows.sort((a, b) => (b.w - b.l) - (a.w - a.l) || b.w - a.w || (a.id === 'us' ? -1 : 1));
  };

  UW.nemesisScore = sp => sp.hist.ejected * 2 + sp.hist.chased + Math.floor(sp.hist.beaned / 2) + Math.floor(sp.hist.ire / 150);

  UW.Game.apply = function (S, g) {
    const O = g.O, T = g.T, sp = g.oppStarter;
    const rep = { win: g.win, home: g.home, score: { ...g.score }, opp: g.oppId, ire: Math.round(g.ireTotal), heat: Math.round(g.heatGain),
      malice: +g.malice.toFixed(1), ireByRule: { ...g.ireByRule }, combos: g.newCombos.slice(), events: g.events.slice(),
      notes: [], headlines: [], playoff: S.phase === 'playoffs', levelUps: [], series: null };

    // injuries / suspensions tick (not ones from this game)
    UW.allPlayers(S).forEach(p => {
      if (!g.hurt.has(p.id)) {
        if (p.injured > 0) p.injured--;
        if (p.suspended > 0) p.suspended--;
      }
    });
    g.cast.forEach((_, p) => { if (p.stats) p.stats.g++; });

    // standings
    if (S.phase === 'office') {
      if (g.win) { S.standings.us.w++; S.standings[g.oppId].l++; } else { S.standings.us.l++; S.standings[g.oppId].w++; }
      aiDay(S, g.oppId);
    } else {
      if (g.win) S.playoff.w++; else S.playoff.l++;
    }
    S.results.push({ day: S.day, opp: g.oppId, us: g.score.us, them: g.score.them, win: g.win, playoff: S.phase === 'playoffs', malice: rep.malice });
    S.malice += g.malice;

    // morale, villainy, rivalry
    S.morale = clamp(S.morale + (g.win ? 4 : -3) - Math.min(8, g.moraleHit), 0, 100);
    S.villainy = clamp(S.villainy + g.ireTotal / 20 * (rep.playoff ? 2 : 1) - 2, 0, 100);
    O.rivalry = clamp(O.rivalry + g.ireTotal / 18 * (combo(g, 'scorched') ? 2 : 1), 0, 100);

    // ---- Adaptation: this team (and the league) get used to your tricks
    Object.entries(g.ireByTag).forEach(([tag, v]) => {
      O.resist[tag] = Math.min(0.4, (O.resist[tag] || 0) + v / 900);
      S.leagueResist[tag] = Math.min(0.2, (S.leagueResist[tag] || 0) + v / 3000);
    });
    Object.keys(S.leagueResist).forEach(t => (S.leagueResist[t] *= 0.95));
    UW.TEAMS.forEach(t => Object.keys(S.opps[t.id].resist).forEach(k => (S.opps[t.id].resist[k] *= 0.93)));
    S.recentTags.push({ ...g.ireByTag });
    S.recentTags = S.recentTags.slice(-3);

    // ---- Nemesis history
    const byHim = type => g.events.some(e => e.type === type && e.who === sp.name);
    const wasNemesis = sp.nemesis;
    sp.hist.faced++;
    sp.hist.ire += g.starterIre;
    if (byHim('pitcherMeltdown') || byHim('pitcherEjected') || g.events.some(e => e.type === 'brawl' && e.by === sp.name)) sp.hist.ejected++;
    const chasedHim = byHim('chased');
    if (chasedHim) sp.hist.chased++;
    sp.hist.beaned += g.events.filter(e => e.type === 'retaliation' && e.by === sp.name).length;
    const brokeHim = chasedHim || byHim('pitcherMeltdown') || byHim('pitcherEjected');
    if (!sp.nemesis && UW.nemesisScore(sp) >= 4) {
      sp.nemesis = true;
      rep.notes.push(`☠ ${sp.name} is now your NEMESIS`);
      headline(S, `${sp.name} on ${S.teamName}: "I think about them when I can't sleep. Which is always now."`);
    }
    if (wasNemesis && brokeHim) { S.rp += 2; rep.notes.push(`+2 RP for breaking your nemesis ${sp.name} again`); }

    // ---- RP & money
    const rp = 2 + g.newCombos.length + (S.research.composure ? 1 : 0) + (g.win ? 1 : 0);
    S.rp += rp;
    rep.notes.push(`+${rp} research points`);
    const seasonK = 30 / UW.totalGames(S);
    const rev = +((0.06 + S.villainy * 0.002 + (g.win ? 0.05 : 0) + 0.01 * UW.allPlayers(S).filter(p => p.arch === 'villain').length) * seasonK).toFixed(2); // villains sell jerseys
    S.money = +(S.money + rev).toFixed(2);
    rep.rev = rev;
    rep.notes.push(`+${money(rev)} gate & merch (villainy ${Math.round(S.villainy)})`);

    // ---- Rule mastery
    Object.keys(UW.RULES).forEach(id => {
      const l = UW.ruleLevel(S, id);
      if (l > g.lvl0[id]) rep.levelUps.push({ id, level: l });
    });

    // ---- Copycats
    Object.entries(UW.COPYCAT).forEach(([id, c]) => {
      if (!S.copied[id] && UW.usable(S, id) && S.rules[id].total >= c.need) { // nobody copies a trick that's against the rules
        S.copied[id] = S.day + 1;
        rep.notes.push(c.text);
        headline(S, c.text.replace('Copycats: ', 'COPYCATS: '));
      }
    });

    // ---- Heat, investigations & the commissioner
    const heatBefore = S.heat;
    S.heat += g.heatGain;
    if (S.heat >= 60) {
      const fine = +((0.15 + (S.heat - 60) * 0.008) * (S.research.office ? 0.5 : 1)).toFixed(2);
      S.money = +(S.money - fine).toFixed(2);
      rep.notes.push(`−${money(fine)} league fine`);
      // varied by day, not by the RNG, so replays and balance are unchanged
      const FINE = ['"conduct detrimental to the vibes of the game"', '"a pattern of unsportsmanlike energy"', '"whatever that was in the 6th"', '"excessive mind games"', '"weaponized politeness"', '"chirping, sustained"', '"conduct the league is still trying to describe"', '"an unwritten-rules violation, written down"'];
      headline(S, `League fines ${S.teamName} ${money(fine)} for ${FINE[((S.day || 0) * 5 + (S.season || 1) * 3) % FINE.length]}`);
    }
    if (S.investigation && !UW.usable(S, S.investigation.rule)) S.investigation = null;
    if (heatBefore < 70 && S.heat >= 70 && S.heat < 100 && !S.investigation && (!S.lastHearing || S.lastHearing > S.day || S.day - S.lastHearing >= 5)) {
      const r = topUsedRule(S);
      if (r) {
        S.investigation = { rule: r, day: S.day };
        S.lastHearing = S.day;
        S.events.push({ type: 'hearing', ctx: { rule: r } });
        rep.investigation = r;
        headline(S, `League opens formal inquiry into ${S.teamName}${/s$/i.test(S.teamName) ? "'" : "'s"} use of "${UW.RULES[r].name}"`);
      }
    }
    if (S.heat >= 100) {
      const best = S.investigation && UW.usable(S, S.investigation.rule) ? S.investigation.rule : topUsedRule(S);
      if (best) {
        const st = S.rules[best];
        st.status = st.status === 'loophole' ? 'closed' : 'banned';
        purgeRule(S, best);
        S.written.push({ rule: best, day: S.day, season: S.season || 1, text: UW.RULES[best].written, closed: st.status === 'closed' });
        rep.ban = best;
        headline(S, `${UW.COMMISSIONER} announces new rule "after a thorough review of ${S.teamName} footage"`);
      }
      S.investigation = null;
      S.events = S.events.filter(e => e.type !== 'hearing');
      Object.values(S.rules).forEach(st => (st.uses = 0));
      S.heat = 55;
    }
    rep.peakHeat = heatBefore + g.heatGain;
    S.heat = Math.max(0, Math.round(S.heat - S.heatDecay));

    rep.why = whyLine(g);
    rep.headlines = genHeadlines(S, g);
    rep.headlines.slice().reverse().forEach(h => headline(S, h));

    // ---- Series bookkeeping & carryover
    O.ser.w += g.win ? 1 : 0;
    O.ser.l += g.win ? 0 : 1;
    const retals = g.events.filter(e => e.type === 'retaliation' || e.type === 'hitBack').length;
    O.carry = { tilt: g.tilt * 0.6, warned: g.brawled || retals >= 2 };
    O.next++;
    S.rotation = (S.rotation + 1) % 3;
    S.actions = 2;
    S.day++;
    if (S.day % 3 === 0) refreshFA(S);

    if (S.phase === 'office') {
      S.sGame++;
      if (S.sGame >= 3) {
        const won = O.ser.w >= 2;
        rep.series = { w: O.ser.w, l: O.ser.l, won, opp: g.oppId };
        if (won) {
          S.rp += 1; S.money = +(S.money + 0.2).toFixed(2);
          rep.notes.push(`Series won ${O.ser.w}-${O.ser.l}: +1 RP, +$0.20M`);
          headline(S, O.ser.w === 3 ? `${S.teamName} SWEEP the ${T.name}. ${T.name} clubhouse requests "a few days alone"` : `${S.teamName} take series from ${T.name}, ${O.ser.w}-${O.ser.l}`);
        } else headline(S, `${T.name} take series from ${S.teamName}, ${O.ser.l}-${O.ser.w}`);
        Object.keys(O.grudges).forEach(k => { O.grudges[k]--; if (O.grudges[k] <= 0) delete O.grudges[k]; });
        O.carry = null;
        S.sIdx++; S.sGame = 0;
        if (S.sIdx < S.series.length) startSeries(S, S.series[S.sIdx].opp);
      }
    }

    // ---- Season end / playoffs
    if (S.phase === 'office' && S.sIdx >= S.series.length) {
      const table = UW.standingsSorted(S);
      const rank = table.findIndex(r => r.id === 'us');
      if (rank <= 3) {
        const seeds = table.slice(0, 4).map(r => r.id);
        const mySeed = rank + 1;
        const oppSeed = 5 - mySeed;
        const opp = seeds[oppSeed - 1];
        const others = seeds.filter(id => id !== 'us' && id !== opp);
        const str = id => { const t = teamById(id); return (t.off + t.pit + t.def) / 3; };
        const other = chance(clamp(0.5 + (str(others[0]) - str(others[1])) * 0.025, 0.2, 0.8)) ? others[0] : others[1];
        S.phase = 'playoffs';
        S.playoff = { opp, w: 0, l: 0, round: 1, seed: mySeed, oppSeed, other, seeds };
        startSeries(S, opp);
        rep.notes.push(`You finished #${mySeed}. SEMIFINAL vs the #${oppSeed} ${teamById(opp).name}! Best of 3.`);
        headline(S, `Unthinkable: ${S.teamName} make the playoffs as the No. ${mySeed} seed. Etiquette experts "in mourning"`);
      } else {
        S.phase = 'over'; S.outcome = 'missed';
        rep.notes.push(`You finished #${rank + 1}. Season over.`);
      }
    } else if (S.phase === 'playoffs') {
      const P = S.playoff;
      if (P.w >= 2 && (P.round || 2) === 1) {
        const opp = P.other;
        rep.notes.push(`Semifinal won ${P.w}-${P.l}! CHAMPIONSHIP SERIES vs the ${teamById(opp).name}.`);
        headline(S, `${S.teamName} advance to the Championship Series. The ${teamById(opp).name} "are taking precautions"`);
        Object.assign(P, { opp, w: 0, l: 0, round: 2, oppSeed: (P.seeds || []).indexOf(opp) + 1 || 2 });
        startSeries(S, opp);
      } else if (P.w >= 2) { S.phase = 'over'; S.outcome = 'champion'; headline(S, `${S.teamName} WIN THE CHAMPIONSHIP. ${UW.COMMISSIONER} "declines to present trophy personally"`); }
      else if (P.l >= 2) { S.phase = 'over'; S.outcome = 'lost'; P.lostRound = P.round || 2; }
    }

    // ---- Clubhouse drama (not every day)
    if (S.phase !== 'over' && !S.events.length && chance(0.2)) {
      const pool = Object.keys(UW.EVENTS).filter(k => k !== 'hearing' && UW.EVENTS[k].can(S));
      if (pool.length) S.events.push({ type: pick(pool), ctx: {} });
    }

    if (S.research.composure && UW.nextOpp(S) && S.phase !== 'over') { const n = UW.nextStarter(S); n.scouted = true; n.known = UW.notableTags(n); }
    runHooks('afterGame', S, g, rep);
    for (const h of S.headlines) { if (h.day !== S.day) break; h.day--; } // tonight's stories all carry tonight's game number
    S.lastGame = rep;
    return rep;
  };

  // =========================================================================
  // Save / load
  // =========================================================================
  const KEY = 'unwritten-save-v2';
  UW.save = S => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };
  UW.load = () => { try { const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } };
  UW.clearSave = () => { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } };
})();
