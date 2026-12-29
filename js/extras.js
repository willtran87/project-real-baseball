// Unwritten — v6 systems built on the engine's hook API:
// managing, showdowns, opposing manager calls, weather, rule-card drafts,
// custom rules & rule packs, league randomizer/editor, ironman, box scores,
// awards, history wall, their file on you, farm system, umpire lobbying, quotes.
var UW = globalThis.UW = globalThis.UW || {};

(function () {
  const { clamp, pick, randint, chance, shuffle } = UW.util;
  const fix2 = x => +x.toFixed(2);
  const weBat = g => g.api.weBat();
  const headline = (S, t) => UW._headline(S, t);

  // ===========================================================================
  // 1. Managing: pinch hitter, hit-and-run, intentional walk, pull your pitcher
  // ===========================================================================
  UW.MANAGE = {
    pinch: { name: 'Pinch-hit', desc: 'A fresh bench bat (55/55) hits for the next batter, for the rest of the game. Once per game.',
      when: 'while you bat, once a game', can: g => weBat(g) && !g.used.pinch && !g.pinch },
    hitrun: { name: 'Hit-and-run', desc: 'Runner on first goes: no double play, first-to-third on a single — but caught 45% of the time on a strikeout.',
      when: 'while you bat, a runner on first only, under 2 outs', can: g => weBat(g) && g.bases[0] && !g.bases[1] && g.outs < 2 && !g.hitRun },
    ibb: { name: 'Intentional walk', desc: 'Put their next hitter on. Walking their best hitter is a provocation (+4 tilt).',
      when: 'while they bat, first base open', can: g => !weBat(g) && !g.bases[0] && !g.ibbNext },
    pull: { name: 'Pull your pitcher', desc: 'Go to the bullpen now.',
      when: 'while they bat, your starter still in', can: g => !weBat(g) && g.ourP.starter }
  };
  UW.Game.canManage = (g, id) => !g.done && !g.pending && UW.MANAGE[id].can(g);
  UW.Game.manage = (g, id) => {
    if (!UW.Game.canManage(g, id)) return false;
    UW.Game.record(g, 'manage', id);
    return g.api.seeded(() => manageGame(g, id)); // from the game's own dice, so a replay sends up the same man
  };
  function manageGame(g, id) {
    if (id === 'pinch') {
      g.used.pinch = true;
      g.pinch = g.api.sub({ contact: 55, power: 55, speed: 50 });
      g.api.log('pbp', `You call on ${g.pinch.name} off the bench.`);
    } else if (id === 'hitrun') { g.hitRun = true; g.api.log('pbp', 'The hit-and-run is on.'); }
    else if (id === 'ibb') { g.ibbNext = true; }
    else if (id === 'pull') { g.api.log('pbp', 'You make the walk to the mound yourself.'); g.api.pullOurPitcher(); }
    return true;
  }

  // ===========================================================================
  // 2. Showdown at-bats (pitch-by-pitch flavor, real odds shifts)
  // ===========================================================================
  const SHOW = {
    take: { label: 'Take: make him throw strikes', desc: 'More walks, a few more strikeouts.', m: { bb: 0.07, k: 0.03, hit: -0.02 } },
    protect: { label: 'Protect: shorten up, put it in play', desc: 'Far fewer strikeouts, less power.', m: { k: -0.08, hr: -0.04, hit: 0.01 } },
    sit: { label: 'Sit on the fastball', desc: 'Swing big. Great vs a rattled pitcher, bad vs a calm one.', m: { hr: 0.14, k: 0.05 } }
  };
  UW.hooks.preMoment.push((g, bat) => {
    const P = g.oppP;
    if ((g.showdowns || 0) >= 2 || g.asked['show' + g.inning]) return false;
    const late = g.inning >= 7 && Math.abs(g.score.us - g.score.them) <= 2 && (g.bases[1] || g.bases[2]);
    const aceLoaded = P.starter && g.oppStarter.ace && g.bases[0] && g.bases[1] && g.bases[2];
    if (!late && !aceLoaded) return false;
    g.asked['show' + g.inning] = true;
    g.showdowns = (g.showdowns || 0) + 1;
    const calm = P.comp >= 50;
    return g.api.ask('showdown', `⚔️ <b>SHOWDOWN:</b> ${bat.name} vs ${P.name}${P.nick ? ` "${P.nick}"` : ''}, runners in scoring position. Composure ${Math.round(P.comp)}. What's the approach?`,
      Object.entries(SHOW).map(([id, x]) => ({ id, label: x.label, desc: x.desc,
        odds: id === 'take' ? 'Walk chance +7 pts' : id === 'protect' ? 'Strikeout chance −8 pts' : `Homer chance +${calm ? 2 : 3} pts · hit chance ${calm ? '−2' : '+3'} pts · strikeout chance +5 pts (he's ${calm ? 'calm' : 'rattled'})` })),
      'protect', { bat });
  });
  UW.moments.showdown = (g, o) => { g.showdown = o; };
  const PITCHES = ['Fastball, outside. Ball.', 'Slider, swung on and missed.', 'Fastball, fouled straight back.', 'Curveball in the dirt. Ball.', 'Changeup, fouled off.', 'Fastball at the knees. Called strike.', 'Slider, just misses. Ball.'];

  // ===========================================================================
  // 3. Opposing manager calls, 4. weather, cards, custom rules, ump
  // ===========================================================================
  const WEATHER = {
    clear: { label: 'Clear skies' }, sun: { label: 'Day game, bright sun', note: 'Fly balls get lost in the sun: everyone hits a little better.' },
    cold: { label: 'Cold night', note: 'Cold hands: pitchers recover composure more slowly.' },
    rain: { label: 'Rain in the forecast', note: 'A delay is possible. If you\'re ahead after five, you could try to get it called.' }
  };
  UW.WEATHER = WEATHER;

  UW.CARDS = {
    lineup:     { name: 'Stolen Lineup Card', desc: 'This series: opponents start every game +10 tilt.' },
    rosin:      { name: 'Loaded Rosin Bag', desc: 'This series: your starters get +3 stuff.' },
    homeump:    { name: 'Hometown Umpire', desc: 'This series: home-plate umpires have +40% patience at your park.' },
    press:      { name: 'Fake Press Release', desc: 'This series: their starters begin at +8 ire.' },
    icebath:    { name: 'Ice Baths', desc: 'This series: your team\'s tilt is halved every half-inning.' },
    hecklers:   { name: 'Season Tickets for Hecklers', desc: 'This series: +4 ire every home half-inning you bat. +1 heat each.' },
    intern:     { name: 'Analytics Intern', desc: 'This series: projections are free and exact, +1 RP per game.' },
    translation:{ name: 'Bad Translation', desc: 'This series: their counter-scouting report on you is gibberish (no counter).' },
    nephew:     { name: 'The Groundskeeper\'s Nephew', desc: 'This series: the infield is wet at every home game (more errors for them).' }
  };
  UW.cardOn = (S, id) => !!(S.card && S.card.id === id && S.card.sIdx === S.sIdx && S.card.phase === S.phase);

  UW.hooks.create.push((S, g) => {
    g.used = {}; g.intern = UW.cardOn(S, 'intern');
    // v18: the den. Once you're truly the villain (villainy 70+), your home crowd has decided who you are,
    // and the visiting starter hears about it before the first pitch. Only committed villainy earns this.
    if (g.home && !S.exhibition && (S.villainy || 0) >= 70) {
      const x = Math.round(3 + ((S.villainy || 0) - 70) / 10);
      g.oppP.ire += x * 2; g.oppP.comp = Math.max(20, g.oppP.comp - x);
      g.api.log('rule', `Your home crowd knows exactly who you are now. They boo ${g.oppP.name} through his warmup tosses. <b>+${x * 2} ire</b>`);
    }
    // weather
    g.weather = pick(['clear', 'clear', 'clear', 'clear', 'sun', 'cold', 'rain']);
    if (UW.isOff && UW.isOff(S, 'weather')) g.weather = 'clear';
    if (g.weather !== 'clear') g.api.log('pbp', `Weather: ${WEATHER[g.weather].label}. ${WEATHER[g.weather].note}`);
    // league randomizer overrides
    if (S.teamTactics && S.teamTactics[g.oppId]) g.oppTactics = S.teamTactics[g.oppId].concat((S.extraTactics || {})[g.oppId] || []);
    if (S.mgrOverride && S.mgrOverride[g.oppId]) g.mgr = S.mgrOverride[g.oppId];
    // rule cards
    if (UW.cardOn(S, 'lineup')) { g.api.addTilt(10); g.api.log('rule', 'Stolen Lineup Card: they can\'t find their batting order. <b>+10 tilt</b>'); }
    if (UW.cardOn(S, 'rosin')) g.ourP.stuff += 3;
    if (UW.cardOn(S, 'homeump') && g.home) { g.ump.pat = Math.round(g.ump.pat * 1.4); g.ump.max = g.ump.pat; g.ump.start = g.ump.pat; }
    if (UW.cardOn(S, 'press')) { g.api.addIre(8); g.api.log('rule', `${g.oppP.name} read a "press release" about himself. <b>+8 ire</b>`); }
    if (UW.cardOn(S, 'nephew') && g.home) { g.wet = true; g.api.log('rule', 'The infield is soaked. The groundskeeper\'s nephew shrugs.'); }
    // box score snapshot
    g.box0 = {};
    g.lineup.forEach(p => { g.box0[p.id] = Object.assign({}, p.stats); });
  });

  UW.hooks.halfStart.push(g => {
    const S = g.S;
    if (UW.cardOn(S, 'icebath')) g.ourTilt = Math.floor(g.ourTilt / 2);
    if (weBat(g)) {
      if (UW.cardOn(S, 'hecklers') && g.home) { const x = 4 * g.api.ireMult('chatter', null); g.api.addIre(x); g.heatGain += 1; g.ireByRule.coach = (g.ireByRule.coach || 0) + x; }
      // custom & pack rules of team/office kind fire each of your half-innings
      Object.keys(S.customRules || {}).concat(Object.keys(UW.PACK_RULES || {})).forEach(id => {
        const r = UW.RULES[id];
        if (r && (r.kind === 'team' || r.kind === 'office') && g.active.has(id)) g.api.fire(id, null, { quiet: !chance(0.45), text: `Your dugout runs "${r.name}." ${r.flavor || ''}` });
      });
    }
    // v17: the pressure point. When you come up to bat against a pitcher who's already rattled, you decide
    // how hard to lean on him: the brawl-or-bust tension the game is about, as a real choice.
    // At most once an inning, three times a game; it doesn't use up the cap other moments rely on.
    const Pp = g.oppP;
    if (weBat(g) && !g.pending && g.inning <= 8 && Pp.ire >= 40 && Pp.ire < 98 && !g.asked['press' + g.inning] && (g.pressures || 0) < 4) { // v18: from 40 ire, up to four a game
      g.asked['press' + g.inning] = true; g.pressures = (g.pressures || 0) + 1;
      const m = g.moments; g.moments = 0;
      g.api.ask('pressure', `🔥 <b>PRESSURE POINT:</b> ${Pp.name} is at <b>${Math.round(Pp.ire)} ire</b> (composure ${Math.round(Pp.comp)}). Your dugout is looking at you.`, [
        { id: 'push', label: 'Lean on him', desc: 'Everyone gets in his ear this inning: +14 ire, +3 heat. He may throw at somebody.', odds: Pp.ire >= 75 ? 'Retaliation risk: high' : 'Retaliation risk: rising' },
        { id: 'steady', label: 'Stay the course', desc: 'Keep doing what you are doing.' },
        { id: 'ease', label: 'Let him stew', desc: 'Go quiet: −10 ire, −3 heat, your own dugout settles. Live to needle another day.' }
      ], 'steady');
      g.moments = m;
    }
    // v18: trouble on the mound — the defensive side of the same tension. When their half starts and your
    // pitcher is struggling (or you're getting run over), decide: visit, leave him, or go to the pen.
    const Pu = g.ourP, behind = g.score.them - g.score.us;
    if (!weBat(g) && !g.pending && g.inning <= 8 && !g.asked['mound' + g.inning] && (g.moundCalls || 0) < 2 &&
        (Pu.comp <= 55 || g.ourTilt >= 30 || (behind >= 2 && g.inning >= 4))) {
      g.asked['mound' + g.inning] = true; g.moundCalls = (g.moundCalls || 0) + 1;
      const m = g.moments; g.moments = 0;
      g.api.ask('mound', `🧢 <b>TROUBLE ON THE MOUND:</b> ${Pu.name} (composure ${Math.round(Pu.comp)}${behind > 0 ? `, down ${behind}` : ''}). Your dugout tilt is ${Math.round(g.ourTilt)}. Their dugout smells blood.`, [
        { id: 'visit', label: 'Mound visit', desc: 'The catcher and coach go out and say something calming, or at least loud: composure +12, your tilt −10.' },
        { id: 'stay', label: 'Leave him in', desc: 'He got you here. Let him work.' },
        { id: 'pen', label: 'Go to the bullpen now', desc: 'A fresh, calm reliever. Your starter will not love it.' }
      ], 'stay');
      g.moments = m;
    }
    // rain delay
    if (g.weather === 'rain' && !g.rainDone && g.inning >= 5 && g.inning <= 7 && chance(0.3)) {
      g.rainDone = true;
      const P = g.oppP;
      g.api.log('big', '🌧️ RAIN DELAY. The tarp comes out.');
      if (g.inning >= 6 && g.score.us > g.score.them) {
        g.api.ask('rain', `🌧️ Rain delay, and you're ahead ${g.score.us}-${g.score.them} in the ${g.inning}th. The game is official. Do you…`, [
          { id: 'stall', label: 'Stall until they call it', desc: 'Your grounds crew "can\'t find" the tarp crank. 55%: the game is called and you win. +5 heat.', odds: 'Called game: 55%' },
          { id: 'play', label: 'Play on', desc: 'Wait it out like gentlemen. Their pitcher gets a breather.' }
        ], 'play');
      } else {
        P.comp = Math.min(P.base, P.comp + 10); P.ire = Math.max(0, P.ire - 15); g.ourTilt = Math.max(0, g.ourTilt - 10);
        g.api.log('pbp', 'Forty minutes later, play resumes. Everyone has cooled off.');
      }
    }
  });
  UW.moments.pressure = (g, o) => {
    const P = g.oppP;
    if (o === 'push') { const x = 14 * g.api.ireMult('chatter', null); g.api.addIre(x); g.heatGain += 3; g.ireByRule.coach = (g.ireByRule.coach || 0) + x; g.api.log('rule', `Your whole dugout leans on ${P.name}. He hears every word. +${Math.round(x)} ire`); }
    else if (o === 'ease') { P.ire = Math.max(0, P.ire - 10); g.heatGain = Math.max(0, g.heatGain - 3); g.ourTilt = Math.max(0, g.ourTilt - 6); g.api.log('pbp', `Your dugout goes quiet. ${P.name} looks almost disappointed.`); }
  };
  UW.moments.mound = (g, o) => {
    const P = g.ourP;
    if (o === 'visit') { P.comp = Math.min(P.base || 70, P.comp + 12); g.ourTilt = Math.max(0, g.ourTilt - 10); g.api.log('pbp', `Mound visit. Whatever was said, ${P.name} takes a long breath.`); }
    else if (o === 'pen') { g.api.log('pbp', `You go to the bullpen. ${P.name} hands over the ball without making eye contact.`); g.api.pullOurPitcher(); }
  };
  UW.moments.rain = (g, o) => {
    if (o === 'stall') {
      g.heatGain += 5;
      if (chance(0.55)) {
        g.api.log('big', '🌧️ The umpires call it. RAIN-SHORTENED VICTORY. Your grounds crew is "devastated."');
        g.api.pushEvt({ type: 'rainCalled' });
        (g.flashes = g.flashes || []).push({ big: 'CALLED: RAIN', small: 'You win', type: 'rain' });
        g.api.finish();
        return;
      }
      g.api.log('pbp', 'The rain stops. Play resumes. Everyone knows what you tried.');
      g.api.addTilt(8);
    } else { g.oppP.comp = Math.min(g.oppP.base, g.oppP.comp + 10); g.api.log('pbp', 'Play resumes after a long delay.'); }
  };

  UW.hooks.preOurPA.push((g, bat, m) => {
    const S = g.S, P = g.oppP;
    // showdown approach
    if (g.showdown) {
      const x = SHOW[g.showdown].m;
      Object.keys(x).forEach(k => (m[k] += x[k]));
      if (g.showdown === 'sit') m.hit += P.comp < 50 ? 0.03 : -0.02;
      // three pitches of scene-setting; the at-bat goes on afterwards, so never a third strike
      const seen = []; let strikes = 0;
      for (let i = 0; i < 3; i++) { const p = pick(PITCHES.filter(t => strikes < 2 || !/swung on|Called strike/.test(t))); if (!/Ball\./.test(p)) strikes++; seen.push(p); }
      g.api.log('pbp', `<i>${seen.join(' ')}</i>`);
      g.showdown = null;
    }
    if (g.halfPlay === 'ambush' && UW.cardOn(S, 'intern')) m.hit += 0.005;
    // weather
    if (g.weather === 'sun') m.hit += 0.01;
    if (g.weather === 'cold') P.comp = Math.max(3, P.comp - 0.4);
    // custom/pack batter rules
    Object.keys(S.customRules || {}).concat(Object.keys(UW.PACK_RULES || {})).forEach(id => {
      const r = UW.RULES[id];
      if (r && r.kind === 'batter' && g.api.hasRule(bat, id) && chance(0.5)) g.api.fire(id, bat, { quiet: !chance(0.35), text: `${bat.name}: "${r.name}." ${r.flavor || ''}` });
    });
    // opposing manager: intentional walk to your dangerous hitter
    if (g.mgr && (g.mgr.style === 'oldschool' || g.mgr.style === 'analyst') && !g.used.oppIBB && g.inning >= 7 &&
        Math.abs(g.score.us - g.score.them) <= 2 && (g.bases[1] || g.bases[2]) && !g.bases[0] && bat.power >= 58 && chance(0.6)) {
      g.used.oppIBB = true; g.forceResult = 'IBB';
      g.api.log('warn', `${g.mgr.name} orders an intentional walk to ${bat.name}.${['showboat', 'diva'].includes(bat.arch) ? ` ${bat.name} is offended. (+4 your tilt)` : ''}`);
      if (['showboat', 'diva'].includes(bat.arch)) g.api.addOurTilt(4);
    }
  });

  UW.hooks.preTheirPA.push((g, bat, m) => {
    const S = g.S;
    if (g.weather === 'sun') m.hit += 0.01;
    if (g.weather === 'cold') g.ourP.comp = Math.max(25, g.ourP.comp - 0.3);
    // player's manager sends up a pinch hitter late
    if (g.mgr && g.mgr.style === 'players' && !g.used.oppPH && g.inning >= 8 && Math.abs(g.score.us - g.score.them) <= 2 && chance(0.35)) {
      g.used.oppPH = true; m.hit += 0.04;
      g.api.log('warn', `${g.mgr.name} sends up a pinch hitter with a big smile. Fresh legs.`);
    }
    // custom/pack pitcher rules
    const sp = g.ourP.starter ? g.ourP.src : null;
    if (sp) Object.keys(S.customRules || {}).concat(Object.keys(UW.PACK_RULES || {})).forEach(id => {
      const r = UW.RULES[id];
      if (r && r.kind === 'pitcher' && g.api.hasRule(sp, id) && chance(0.4)) { g.api.fire(id, sp, { quiet: true }); g.api.addTilt(1); m.hit -= 0.01; }
    });
  });

  UW.hooks.fired.push((g, id, actor) => {
    // hothead managers explode at celebrations
    if (g.mgr && g.mgr.style === 'hothead' && (id === 'admire' || id === 'trot') && !g.used.mgrRant) {
      g.used.mgrRant = true; g.api.addTilt(6);
      g.api.log('warn', `${g.mgr.name} comes out of the dugout screaming. The whole team feeds off it. (+6 tilt)`);
    }
    // their file on you
    if (actor && actor.id && !actor.bench) {
      const f = g.O.file = g.O.file || {};
      const k = actor.id + '|' + id;
      f[k] = (f[k] || 0) + 1;
    }
  });

  // ===========================================================================
  // 5. Rule-card drafts
  // ===========================================================================
  UW.EVENTS.draft = {
    can: () => false,
    title: () => 'Series prep: pick a card',
    text: S => `The coach has three tricks ready for the <b>${UW.teamById(UW.nextOpp(S)).name}</b> series. Pick one. It lasts for this series only.`,
    options: (S, c) => c.cards.map(id => ({ id, label: UW.CARDS[id].name, desc: UW.CARDS[id].desc })),
    resolve: (S, c, o) => { S.card = { id: o, sIdx: S.sIdx, phase: S.phase }; return `Card played: ${UW.CARDS[o].name}.`; }
  };
  function offerDraft(S) {
    if (S.events.some(e => e.type === 'draft')) return;
    S.events.push({ type: 'draft', ctx: { cards: shuffle(Object.keys(UW.CARDS)).slice(0, 3) } });
  }
  const origCost = UW.projectCost, origFuzzy = UW.projectFuzzy;
  UW.projectCost = S => (UW.cardOn(S, 'intern') ? 0 : origCost(S));
  UW.projectFuzzy = S => (UW.cardOn(S, 'intern') ? false : origFuzzy(S));

  // ===========================================================================
  // 6. Custom rules (author your own) and JSON rule packs
  // ===========================================================================
  UW.authorCost = 8;
  UW.registerCustom = S => {
    const mine = S.customRules || {}, packs = UW.PACK_RULES || {};
    Object.keys(UW.RULES).forEach(id => { const r = UW.RULES[id]; if ((r.custom && !mine[id]) || (r.pack && !packs[id] && !S.rules[id])) delete UW.RULES[id]; });
    Object.entries(S.customRules || {}).forEach(([id, def]) => {
      if (!/^[a-z0-9_]{1,32}$/i.test(id) || ['__proto__', 'constructor', 'prototype'].includes(id)) return;
      const clean = UW.cleanRuleDef(def, { custom: true });
      if (!clean) return;
      UW.RULES[id] = clean;
      if (!S.rules[id] || S.rules[id].status === 'locked') S.rules[id] = { status: 'known', uses: 0, total: 0, confirmed: true, mult: 1 };
    });
    Object.entries(UW.PACK_RULES || {}).forEach(([id, def]) => {
      if (!/^[a-z0-9_]{1,32}$/i.test(id) || ['__proto__', 'constructor', 'prototype'].includes(id)) return;
      const clean = UW.cleanRuleDef(def);
      if (!clean) return;
      UW.RULES[id] = clean;
      if (!S.rules[id] || S.rules[id].status === 'locked') S.rules[id] = { status: 'known', uses: 0, total: 0, confirmed: false, tests: 0, mult: +(0.8 + Math.random() * 0.45).toFixed(2), how: 'pack', found: { season: S.season || 1, day: S.day } };
    });
    const gone = Object.keys(S.rules).filter(id => !UW.RULES[id]);
    if (gone.length) {
      gone.forEach(id => delete S.rules[id]);
      UW.allPlayers(S).forEach(p => (p.rules = p.rules.filter(r => !gone.includes(r)))); S.plan = S.plan.filter(r => !gone.includes(r));
      if (S.investigation && gone.includes(S.investigation.rule)) S.investigation = null;
      S.events = S.events.filter(e => !(e.ctx && gone.includes(e.ctx.rule)));
    }
  };
  UW.authorRule = (S, a, b, name) => {
    S.customRules = S.customRules || {};
    const n = Object.keys(S.customRules).length;
    if (n >= 3) return 'Your notebook only has room for three inventions.';
    if (S.rp < UW.authorCost) return `Inventing a rule costs ${UW.authorCost} RP.`;
    if (!a || !b || a === b || !UW.usable(S, a) || !UW.usable(S, b)) return 'Pick two different rules you can currently use.';
    name = UW.cleanPlain(name, 40);
    if (!name) return 'Give your rule a name.';
    const A = UW.RULES[a], B = UW.RULES[b];
    const id = 'custom' + (n + 1);
    S.customRules[id] = {
      name, kind: 'team', tag: A.tag || B.tag, ire: Math.max(3, Math.round((A.ire + B.ire) * 0.45)), deny: Math.round((A.deny + B.deny) / 2),
      trigger: 'Every half-inning you bat', custom: true,
      desc: `Your own invention: equal parts ${A.name} and ${B.name}.`,
      effect: 'Fires every time you come up to bat. The league has never seen anything like it.',
      flavor: pick(['Nobody in the stadium knows what they\'re watching.', 'Even your own players look confused.', 'The broadcast booth is silent.']),
      written: `Rule 9.99(${'abc'[n]}): The practice known as "${name}" — invented by the ${S.teamName} — is hereby prohibited, whatever it is.`
    };
    S.rp -= UW.authorCost;
    UW.registerCustom(S);
    S.rules[id].found = { season: S.season || 1, day: S.day };
    headline(S, `${S.teamName} unveil something they're calling "${name}." League rulebook committee convenes emergency session`);
    return null;
  };
  const PKEY = 'uw-packs';
  UW.cleanPacks = raw => {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const p of raw.slice(0, 20)) {
      if (!p || typeof p !== 'object' || !p.rules || typeof p.rules !== 'object' || Array.isArray(p.rules)) continue;
      const packName = UW.cleanPlain(p.name, 40) || 'Rule pack';
      const cleanRules = {};
      for (const [rawId, r] of Object.entries(p.rules).slice(0, 50)) {
        const cleanId = String(rawId).replace(/[^a-z0-9_]/gi, '').slice(0, 29);
        if (!cleanId || ['__proto__', 'constructor', 'prototype'].includes(cleanId)) continue;
        const id = cleanId.startsWith('pack_') ? cleanId : 'pack_' + cleanId.slice(0, 24);
        const def = UW.cleanRuleDef(r, { packName });
        if (def) cleanRules[id] = def;
      }
      if (Object.keys(cleanRules).length) out.push({ name: packName, rules: cleanRules });
    }
    return out;
  };
  UW.PACK_RULES = {};
  try { UW.cleanPacks(JSON.parse(localStorage.getItem(PKEY) || '[]')).forEach(p => Object.assign(UW.PACK_RULES, p.rules)); } catch (e) { /* ignore */ }
  UW.loadPack = text => {
    let pack;
    try { pack = JSON.parse(text); } catch (e) { return 'That file is not valid JSON.'; }
    if (!pack || typeof pack.rules !== 'object' || Array.isArray(pack.rules)) return 'A rule pack needs a "rules" object.';
    const packName = UW.cleanPlain(pack.name, 40) || 'Rule pack';
    const clean = {};
    for (const [rawId, r] of Object.entries(pack.rules)) {
      const id = 'pack_' + String(rawId).replace(/[^a-z0-9_]/gi, '').slice(0, 24);
      if (!r || typeof r.name !== 'string') return `Rule "${rawId}" needs a name.`;
      const def = UW.cleanRuleDef(r, { packName });
      if (!def) return `Rule "${rawId}" needs a name.`;
      clean[id] = def;
    }
    if (!Object.keys(clean).length) return 'The pack has no rules.';
    let packs = [];
    try { packs = UW.cleanPacks(JSON.parse(localStorage.getItem(PKEY) || '[]')); } catch (e) { /* ignore */ }
    packs.push({ name: packName, rules: clean });
    try { localStorage.setItem(PKEY, JSON.stringify(packs)); } catch (e) { /* ignore */ }
    Object.assign(UW.PACK_RULES, clean);
    return null;
  };
  UW.listPacks = () => { try { return UW.cleanPacks(JSON.parse(localStorage.getItem(PKEY) || '[]')); } catch (e) { return []; } };
  UW.clearPacks = () => { try { localStorage.removeItem(PKEY); } catch (e) { /* ignore */ } UW.PACK_RULES = {}; };
  UW.SAMPLE_PACK = JSON.stringify({ name: 'Sample Pack', rules: {
    eyebrow: { name: 'The Eyebrow Raise', kind: 'batter', tag: 'chatter', ire: 4, deny: 90, desc: 'One eyebrow. Slowly. After every pitch.', written: 'Rule 10.01: Batters shall keep both eyebrows level.' },
    organ: { name: 'Organist on Payroll', kind: 'team', tag: 'chatter', ire: 3, deny: 70, desc: 'Your organist plays a funeral march every time their pitcher takes the mound.' }
  } }, null, 2);

  // ===========================================================================
  // 7. League randomizer and editor (names/colors), 8. ironman
  // ===========================================================================
  UW.newOpts = {};   // set by the UI right before UW.newState: { randomLeague, ironman }
  const origEnsure = UW.ensureTeams;
  UW.ensureTeams = S => {
    origEnsure(S);
    const names = (S && S.teamNames && typeof S.teamNames === 'object' && !Array.isArray(S.teamNames)) ? S.teamNames : {};
    for (let i = 0; i < UW.TEAMS.length; i++) {
      const t = UW.TEAMS[i];
      const ov = Object.prototype.hasOwnProperty.call(names, t.id) ? names[t.id] : null;
      if (ov && typeof ov === 'object') {
        const city = UW.cleanPlain(ov.city, 24);
        const name = UW.cleanPlain(ov.name, 24);
        const color = UW.cleanColor(ov.color, t.color);
        UW.TEAMS[i] = Object.assign({}, t, { city: city || t.city, name: name || t.name, color });
      }
    }
    UW.registerCustom(S);
  };
  UW.renameTeam = (S, id, city, name, color) => {
    S.teamNames = S.teamNames || {};
    S.teamNames[id] = { city: UW.cleanPlain(city, 24) || UW.teamById(id).city, name: UW.cleanPlain(name, 24) || UW.teamById(id).name, color: UW.cleanColor(color, UW.teamById(id).color) };
    UW.ensureTeams(S);
  };
  UW.mgrOf = (S, id) => (S.mgrOverride || {})[id] || (UW.MANAGERS || {})[id] || null; // a randomized league has its own
  function randomizeLeague(S) {
    const tempers = Object.keys(UW.TEMPERS);
    const tacticPool = ['umpire', 'inside', 'chirp', 'sweet', 'chorus', 'admire'];
    const styles = [['oldschool', 'Old-School'], ['hothead', 'Hothead'], ['analyst', 'Analyst'], ['players', "Player's Manager"]];
    S.teamTactics = {}; S.mgrOverride = {};
    UW.TEAMS.forEach(t => {
      const O = S.opps[t.id];
      O.starters = [0, 1, 2].map(() => UW._genStarter(t, pick(tempers)));
      S.teamTactics[t.id] = shuffle(tacticPool).slice(0, randint(1, 3));
      const st = pick(styles), base = UW.MANAGERS[t.id] || { name: 'Manager' };
      S.mgrOverride[t.id] = { name: base.name, style: st[0], label: st[1], note: 'Randomized league: tendencies unknown until you see them.' };
    });
    S.randomLeague = true;
    headline(S, 'RANDOMIZED LEAGUE: nobody knows anything. Scouts "thrilled, terrified"');
  }

  // ===========================================================================
  // 9-12. Box scores, awards, history wall, farm system
  // ===========================================================================
  function prospect(S) {
    const r = UW.makeBatter({ pos: pick(UW.POSITIONS), contact: randint(40, 52), power: randint(38, 54), speed: randint(45, 75), arch: 'none' });
    r.age = randint(18, 20); r.salary = 0.15; r.years = 3; r.mood = 60; r.careerTrig = 0; r.potential = randint(1, 3); r.prospect = true;
    return UW.distinctName(S, r);
  }
  const LEANS = {
    villains: ['showboat', 'pest', 'instigator', 'diva'], analysts: ['iceman', 'veteran', 'opportunist', 'squeaky'],
    spoilers: ['hothead', 'enforcer', 'pest', 'opportunist'], none: ['showboat', 'iceman', 'pest', 'hothead']
  };
  UW.promote = (S, pid, releaseId) => {
    const p = (S.farm || []).find(x => x.id === pid);
    const old = S.roster.find(x => x.id === releaseId);
    if (!p || !old) return 'Pick a prospect and a hitter to send down.';
    const pool = LEANS[S.identity || 'none'].filter(a => !UW.ARCHETYPES[a].locked || UW.unlockedArch().includes(a));
    p.arch = pick(pool.length ? pool : LEANS.none);
    p.pos = old.pos; delete p.prospect;
    S.roster[S.roster.indexOf(old)] = p;
    S.farm = S.farm.filter(x => x !== p);
    headline(S, `${S.teamName} call up ${p.name} (${p.age}). Farm director: "He learned a lot. Mostly bad things."`);
    return `${p.name} is up — and he's become ${UW.ARCHETYPES[p.arch].name}, shaped by your ${S.identity ? UW.IDENTITIES[S.identity].name : 'system'}. ${old.name} is gone.`;
  };

  function quoteFor(p, g, rep) {
    const A = {
      showboat: ['"I just like to see where they land. Is that a crime? Apparently it\'s almost a crime."', '"Somebody has to be the main character."'],
      pest: ['"I wasn\'t stalling. I was thinking. About stalling."', '"Ask him why he\'s so sensitive."'],
      hothead: ['"He knows what he did."', '"I\'d do it again. I\'d do it right now."'],
      iceman: ['"It was a baseball game."', '"I don\'t read the papers. I don\'t read anything."'],
      villain: ['"Boo louder. I can\'t hear you."', '"Every city hates me. That\'s called a brand."'],
      veteran: ['"In my day we did this too. We just didn\'t write it down."', '"The kid\'ll learn."'],
      instigator: ['"I didn\'t do anything. I just said something to the guy who said something."', '"Vibes were immaculate."'],
      squeaky: ['"That pitch was a ball and I will die on that hill."', '"I have a very good relationship with every umpire. They just don\'t know it."'],
      none: ['"I just want to play baseball, man."', '"I don\'t love everything we\'re doing. But a win\'s a win."'],
      diva: ['"I don\'t do interviews after games where I didn\'t homer."', '"Tell the photographers my left side is better."'],
      enforcer: ['"Nobody touches my guys."', '"I\'m not mad. You\'d know if I was mad."'],
      mole: ['"No comment. I was never here."'], opportunist: ['"He was rattled. I noticed. That\'s my whole thing."']
    };
    const said = pick(A[p.arch] || A.none);
    if (/didn't homer/.test(said) && p.stats.hr > ((g.box0 || {})[p.id] || p.stats).hr) return '"You may ask me about the home run. Only the home run."';
    return !rep.win && /But a win's a win/.test(said) ? '"I don\'t love everything we\'re doing. Tonight it didn\'t even work."' : said; // after the draw, so the seeded sequence is untouched
  }
  const OPP_QUOTES = {
    oldschool: ['"There\'s a right way to play this game, and they have never heard of it."', '"I\'ve already called the league office. Twice."'],
    hothead: ['"Next time we see them, it\'s not going to be pretty."', '"I\'m not allowed to say what I think."'],
    analyst: ['"Their system is interesting. Our system is better. We\'ll see."', '"We have a model for them now."'],
    players: ['"Honestly? Kind of fun. Don\'t tell my players I said that."', '"We\'ll let them have their fun."']
  };

  UW.teamStatement = (S, choice) => {
    const last = S.lastGame;
    if (!last || last.statementDone) return null;
    last.statementDone = true;
    const actors = new Set(Object.keys(last.actors || {}));
    if (choice === 'back') {
      UW.allPlayers(S).forEach(p => { if (actors.has(p.id)) p.mood = clamp(p.mood + 3, 0, 100); });
      S.heat += 2; S.villainy = clamp(S.villainy + 2, 0, 100);
      return 'You backed your guys. They noticed. So did the league.';
    }
    if (choice === 'sorry') {
      UW.allPlayers(S).forEach(p => {
        if (['villain', 'showboat', 'diva'].includes(p.arch)) p.mood = clamp(p.mood - 4, 0, 100);
        if (p.arch === 'none') p.mood = clamp(p.mood + 4, 0, 100);
      });
      S.heat = Math.max(0, S.heat - 4);
      return `A public apology. ${UW.allPlayers(S).some(p => ['villain', 'showboat', 'diva'].includes(p.arch)) ? 'Your show-offs are sulking. ' : ''}The league is placated (−4 heat).`;
    }
    return 'No comment.';
  };

  UW.records = S => (S.records = S.records || { maliceGame: 0, maliceSeason: 0, winsSeason: 0, bansSeason: 0 });

  // ===========================================================================
  // Office: lobby for an umpire
  // ===========================================================================
  UW.ACTIONS.lobbyump = {
    name: 'Request a Friendly Umpire', desc: '+6 heat, −$0.10M. Tonight\'s umpire: the most patient one who doesn\'t hate you.',
    can: S => S.money >= 0.1,
    run: S => {
      const best = UW.UMPIRES.slice().sort((a, b) => (b.patience - ((S.umps[b.name] || {}).grudge || 0)) - (a.patience - ((S.umps[a.name] || {}).grudge || 0)))[0];
      S.nextUmp = best.name; S.heat += 6; S.money = fix2(S.money - 0.1);
      return `A few phone calls later: ${best.name} will work tonight.`;
    }
  };

  // ===========================================================================
  // Hooks
  // ===========================================================================
  UW.hooks.newState.push(S => {
    S.farm = [prospect(S), prospect(S), prospect(S)];
    S.awards = []; S.wall = []; S.records = { maliceGame: 0, maliceSeason: 0, winsSeason: 0, bansSeason: 0 };
    S.feed = []; S.customRules = {}; S.card = null;
    S.ironman = !!UW.newOpts.ironman;
    S.tutorial = true;
    if (UW.newOpts.randomLeague) randomizeLeague(S);
    UW.registerCustom(S);
    // (v17: the first series-prep card comes with series 2, not before the very first pitch)
  });

  UW.hooks.newSeason.push(S => {
    S.farm = (S.farm || []).concat(prospect(S)).slice(-4);
    S.farm.forEach(p => { p.age++; });
    offerDraft(S);
  });

  UW.hooks.afterGame.push((S, g, rep) => {
    // box score
    const zero = { pa: 0, h: 0, hr: 0, bb: 0, k: 0, ire: 0 };
    rep.box = [...g.cast].sort((x, y) => x[1].slot - y[1].slot).map(([p, how]) => {
      const a = g.box0[p.id] || zero, b = p.stats;
      return { name: p.name, sub: !!how.sub, arch: p.arch, pa: b.pa - a.pa, h: b.h - a.h, hr: b.hr - a.hr, bb: b.bb - a.bb, k: b.k - a.k, ire: Math.round(b.ire - a.ire) };
    });
    g.events.filter(e => e.type === 'retaliation').forEach(e => { const p = UW.allPlayers(S).find(x => x.name === e.who); if (p) p.stats.hbp = (p.stats.hbp || 0) + 1; });
    rep.actors = Object.assign({}, g.gameTrig);
    // quotes
    const notable = g.lineup.filter(p => !p.bench).sort((x, y) => ((g.gameTrig[y.id] || 0) + (y.stats.hr - (g.box0[y.id] || {}).hr || 0) * 3) - ((g.gameTrig[x.id] || 0) + (x.stats.hr - (g.box0[x.id] || {}).hr || 0) * 3));
    rep.quotes = notable.slice(0, 2).map(p => ({ who: p.name, arch: p.arch, text: quoteFor(p, g, rep) }));
    if (g.mgr) rep.oppQuote = { who: g.mgr.name, text: pick(OPP_QUOTES[g.mgr.style] || OPP_QUOTES.oldschool) };
    S.feed = (rep.quotes.map(q => ({ day: S.day, who: q.who, text: q.text })).concat(S.feed || [])).slice(0, 20);
    // farm development
    (S.farm || []).forEach(p => { if (chance(0.15 + p.potential * 0.05)) p[pick(['contact', 'power', 'speed'])] += 1; });
    // records
    const R = UW.records(S);
    if (g.malice > R.maliceGame) { R.maliceGame = +g.malice.toFixed(1); if (g.malice >= 2) rep.notes.push(`📈 Franchise record: ${g.malice.toFixed(1)} malice runs in a game`); }
    R.maliceSeason = Math.max(R.maliceSeason, +S.malice.toFixed(1));
    R.winsSeason = Math.max(R.winsSeason, S.standings.us.w);
    R.bansSeason = Math.max(R.bansSeason, S.bansThisSeason || 0);
    // intern card bonus
    if (g.intern) { S.rp += 1; rep.notes.push('+1 research point (the intern)'); }
    // rain-called games
    if (g.events.some(e => e.type === 'rainCalled')) headline(S, `${S.teamName} win rain-shortened game; their grounds crew "could not locate the tarp"`);
    // drafts at each new series
    if (S.phase === 'office' && S.sGame === 0 && S.day > 0) offerDraft(S);
    if (S.phase === 'playoffs' && S.playoff && S.playoff.w + S.playoff.l === 0) offerDraft(S);
    // awards at season's end
    if (S.phase === 'over' && !S.awardsDone) {
      S.awardsDone = true;
      const hitters = S.roster.filter(p => p.stats.pa > 10);
      const score = p => (p.stats.h / Math.max(1, p.stats.pa - p.stats.bb)) * 200 + p.stats.hr * 4;
      const ourBest = hitters.slice().sort((a, b) => score(b) - score(a))[0];
      const rival = (() => { const t = pick(UW.TEAMS); const b = S.opps[t.id].lineup.slice().sort((x, y) => y.power - x.power)[0]; return { name: b.name, team: t.name, score: 55 + randint(0, 25) }; })();
      const ourScore = ourBest ? score(ourBest) - S.villainy / 8 : 0;
      const mvp = ourBest && ourScore > rival.score ? { name: ourBest.name, ours: true } : { name: rival.name, team: rival.team, ours: false };
      if (!mvp.ours && ourBest && score(ourBest) > rival.score) { ourBest.mood = clamp(ourBest.mood - 10, 0, 100); headline(S, `MVP SNUB: writers pass on ${ourBest.name} — "We just couldn't, in good conscience"`); }
      const villain = S.roster.slice().sort((a, b) => b.stats.ire - a.stats.ire)[0];
      const voty = villain && villain.stats.ire >= 120 ? { name: villain.name, ours: true } : { name: pick(UW.TEAMS.map(t => S.opps[t.id].starters[0].name)), ours: false };
      if (voty.ours) { villain.mood = clamp(villain.mood + 10, 0, 100); S.villainy = clamp(S.villainy + 5, 0, 100); }
      const aceTeam = pick(UW.TEAMS);
      const cy = { name: S.opps[aceTeam.id].starters[0].name, team: aceTeam.name };
      S.awards.push({ season: S.season || 1, mvp, voty, cy });
      headline(S, `AWARDS: MVP ${mvp.name}${mvp.ours ? ` (${S.teamName})` : ''} · Villain of the Year ${voty.name}${voty.ours ? ' (accepts by blowing a kiss)' : ''} · Cy Young ${cy.name}`);
      rep.awards = S.awards[S.awards.length - 1];
    }
  });

  // History wall: notable players who retire or leave
  const origNext = UW.nextSeason;
  UW.nextSeason = S => {
    const before = UW.allPlayers(S).map(p => ({ id: p.id, name: p.name, arch: p.arch, trig: p.careerTrig || 0, age: p.age, seasons: p.seasonsWithUs || 1 }));
    UW.allPlayers(S).forEach(p => { p.seasonsWithUs = (p.seasonsWithUs || 1) + 1; });
    const notes = origNext(S);
    const now = new Set(UW.allPlayers(S).map(p => p.id));
    before.filter(b => !now.has(b.id) && (b.trig >= 40 || b.seasons >= 3)).forEach(b => {
      S.wall = S.wall || [];
      S.wall.push({ name: b.name, arch: b.arch, trig: b.trig, seasons: b.seasons, left: S.season - 1 });
      notes.push(`${b.name} goes up on the franchise wall (${b.trig} rules executed).`);
    });
    S.awardsDone = false;
    return notes;
  };

  // Ironman: an abandoned game is finished automatically with the same seed
  UW.resumeIronman = S => {
    if (!S.ironman || !S.gameInProgress) return null;
    if (S.gameInProgress.pregame) S.pregame = S.gameInProgress.pregame; // what you'd set up before the first pitch still counts
    const g = UW.Game.create(S, { auto: true, seed: S.gameInProgress.seed });
    UW.Game.simToEnd(g);
    S.gameInProgress = null;
    const rep = UW.Game.apply(S, g);
    rep.notes.unshift('IRONMAN: you left mid-game, so your coach finished it on autopilot.');
    return rep;
  };
})();
