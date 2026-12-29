// Unwritten — careers, contracts, trades, moods, umpire memory, sponsors, fans,
// mid-season events, achievements and scenarios. Hooks into engine.js.
var UW = globalThis.UW = globalThis.UW || {};

(function () {
  const { clamp, pick, randint, chance, money, shuffle } = UW.util;
  const fix2 = x => +x.toFixed(2);

  // =========================================================================
  // Achievements (stored across saves)
  // =========================================================================
  const AKEY = 'unwritten-achievements';
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  UW.cleanAchievements = raw => {
    const out = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const [k, v] of Object.entries(raw)) {
      if (FORBIDDEN_KEYS.has(k) || !v || typeof v !== 'object') continue;
      if (!Object.prototype.hasOwnProperty.call(UW.ACHIEVEMENTS, k) && !/^scn_[a-z0-9_]{1,32}$/i.test(k)) continue;
      out[k] = { date: UW.cleanPlain(v.date, 24), team: UW.cleanPlain(v.team, 32) };
    }
    return out;
  };
  UW.achievements = () => { try { return UW.cleanAchievements(JSON.parse(localStorage.getItem(AKEY))); } catch (e) { return {}; } };
  const saveAch = a => { try { localStorage.setItem(AKEY, JSON.stringify(a)); } catch (e) { /* ignore */ } };
  UW.unlockedArch = () => {
    if (UW.sharedLeague) return []; // a daily or a league code is the same for everyone, whatever they've unlocked
    const a = UW.achievements();
    return Object.entries(UW.ACHIEVEMENTS).filter(([k, v]) => v.unlocks && a[k]).map(([, v]) => v.unlocks);
  };
  function award(S, id, rep) {
    if (S.exhibition) return; // one game, nothing saved
    const a = UW.achievements();
    if (a[id]) return;
    a[id] = { date: new Date().toISOString().slice(0, 10), team: S.teamName };
    saveAch(a);
    S.newAch = (S.newAch || []).concat(id);
    if (rep) rep.achievements = (rep.achievements || []).concat(id);
  }
  UW.award = award;

  // =========================================================================
  // Players: age, mood, contracts
  // =========================================================================
  function salaryFor(p) {
    const base = p.kind === 'bat'
      ? 0.35 + Math.max(0, p.contact + p.power + p.speed - 150) * 0.03
      : 0.35 + Math.max(0, p.stuff + p.control - 100) * 0.05;
    const star = ['villain', 'showboat', 'diva'].includes(p.arch) ? 0.15 : 0;
    return fix2(base + star);
  }
  UW.salaryFor = salaryFor;
  function initPlayer(p) {
    if (p.mood === undefined) p.mood = 60;
    if (!p.age) p.age = randint(23, 33);
    if (p.salary === undefined) p.salary = salaryFor(p);
    if (p.years === undefined) p.years = randint(1, 3);
    if (p.careerTrig === undefined) p.careerTrig = 0;
  }
  const initAll = S => UW.allPlayers(S).concat(S.fa).forEach(initPlayer);
  UW.payroll = S => fix2(UW.allPlayers(S).reduce((a, p) => a + (p.salary || 0), 0));

  function replacement(old) {
    const p = UW.makeBatter({ pos: old.pos || 'DH', contact: randint(45, 53), power: randint(43, 53), speed: randint(40, 60), arch: pick(UW.ARCH_POOL) });
    if (old.kind === 'pit') { p.kind = 'pit'; p.pos = 'SP'; p.stuff = randint(48, 54); p.control = randint(48, 54); p.stamina = randint(22, 26); }
    p.age = randint(24, 30); p.salary = 0.3; p.years = 1;
    initPlayer(p);
    return p;
  }
  UW.replacementFor = replacement;
  function swapOut(S, p, np) {
    const list = p.kind === 'pit' ? S.pitchers : S.roster;
    const i = list.indexOf(p);
    if (i < 0) return;
    np = np || UW.distinctName(S, replacement(p));
    if (np.kind === 'bat') np.pos = p.pos;
    list[i] = np;
    return np;
  }

  // Wrap signing to set a contract
  const origSign = UW.sign;
  UW.sign = (S, faId, releaseId) => {
    const f = S.fa.find(x => x.id === faId);
    const err = origSign(S, faId, releaseId);
    if (!err && f) { initPlayer(f); f.salary = salaryFor(f); f.years = randint(1, 3); f.mood = 65; }
    return err;
  };
  // an event can lose its subject before it is answered (an arc, a trade): drop it instead of crashing on his name
  UW.dropStaleEvents = S => { S.events = S.events.filter(e => (!['objector', 'raise', 'cooler', 'truce'].includes(e.type) || UW.EVENTS[e.type].can(S)) && (e.type !== 'tradeDemand' || UW.allPlayers(S).some(p => p.id === e.ctx.id))
    && (e.type !== 'crisis' || e.ctx.kind !== 'injury' || UW.allPlayers(S).some(p => p.id === e.ctx.id))
    && (e.type !== 'deadline' || (UW.allPlayers(S).some(p => p.id === e.ctx.yourId) && (S.tradeBlock[e.ctx.team] || []).some(p => p.id === e.ctx.theirId)))); };
  const origResolve = UW.resolveEvent;
  UW.resolveEvent = (S, o) => { const r = origResolve(S, o); initAll(S); UW.dropStaleEvents(S); return r; };
  const origLoop = UW.doLoophole;
  UW.doLoophole = (S, id) => { const ok = origLoop(S, id); if (ok) award(S, 'lawyered'); return ok; };

  // =========================================================================
  // New-state initialization
  // =========================================================================
  UW.hooks.newState.push(S => {
    Object.assign(S, {
      season: 1, career: { seasons: [], titles: 0, patience: 70, malice: 0, fired: false },
      legacy: {}, legacyPts: 0, umps: {}, fans: { faithful: 10, trad: 55 }, sponsors: { bank: true },
      vendetta: 0, mods: [], highlights: [], leads: {}, archiveLeads: 0, comboHints: {},
      bansThisSeason: 0, peakHeat: 0, tame: 0, scenario: null, tradeBlock: {}, allstarDone: false, deadlinePassed: false,
      baseHeatDecay: S.heatDecay, priceMult: 1
    });
    initAll(S);
    S.pitchers.forEach(p => (p.age = randint(25, 32)));
    S.nextUmp = pick(UW.UMPIRES).name;
    refreshTradeBlock(S);
    S.events.push({ type: 'presser', ctx: { opp: UW.nextOpp(S) } });
  });

  // =========================================================================
  // Trades
  // =========================================================================
  function refreshTradeBlock(S) {
    S.tradeBlock = {};
    UW.TEAMS.forEach(t => {
      const b = UW.makeBatter({ pos: pick(UW.POSITIONS), contact: t.off + randint(-8, 6), power: t.off + randint(-10, 8), speed: randint(38, 72), arch: pick(UW.ARCH_POOL.concat(UW.unlockedArch())) });
      const p = UW.makeBatter({ kind: 'pit', pos: 'SP', stuff: t.pit + randint(-8, 4), control: t.pit + randint(-8, 4), stamina: randint(22, 27), arch: pick(UW.ARCH_POOL) });
      [b, p].forEach(x => { initPlayer(x); x.team = t.id; });
      S.tradeBlock[t.id] = [b, p];
    });
    Object.values(S.tradeBlock).forEach(l => l.forEach(x => UW.distinctName(S, x)));
  }
  UW.refreshTradeBlock = refreshTradeBlock;
  UW.tradeValue = p => {
    const v = p.kind === 'bat' ? (p.contact + p.power + p.speed) / 3 : (p.stuff + p.control) / 2;
    return v - Math.max(0, (p.age || 28) - 29) * 0.8 + Math.max(0, 25 - (p.age || 28)) * 0.5;
  };
  UW.tradeQuote = (S, theirId, yourId) => {
    let them = null, team = null;
    Object.entries(S.tradeBlock).forEach(([tid, list]) => list.forEach(p => { if (p.id === theirId) { them = p; team = tid; } }));
    const you = UW.allPlayers(S).find(p => p.id === yourId);
    if (!them || !you) return { err: 'Pick two players.' };
    if (them.kind !== you.kind) return { err: 'Hitters for hitters, pitchers for pitchers.' };
    if (S.deadlinePassed && S.phase === 'office') return { err: 'The trade deadline has passed.' };
    if (S.phase === 'playoffs') return { err: 'No trades during the playoffs.' };
    const riv = S.opps[team].rivalry;
    if (riv >= 80) return { err: `The ${UW.teamById(team).name} won't take your calls. (Rivalry ${Math.round(riv)})` };
    const gap = UW.tradeValue(them) - UW.tradeValue(you);
    if (gap > 14) return { err: 'Not even close. They laughed.' };
    const tax = 1 + riv / 100;
    const cash = fix2(Math.max(0, gap * 0.12 * tax) * (S.priceMult || 1));
    return { them, you, team, cash, tax };
  };
  UW.doTrade = (S, theirId, yourId, straightUp) => {
    const q = UW.tradeQuote(S, theirId, yourId);
    if (q.err) return q.err;
    if (straightUp) q.cash = 0;
    if (q.cash && S.money < q.cash) return 'Not enough money to cover the difference.';
    S.money = fix2(S.money - q.cash);
    const list = q.you.kind === 'pit' ? S.pitchers : S.roster;
    const i = list.indexOf(q.you);
    if (q.them.kind === 'bat') q.them.pos = q.you.pos;
    q.them.rules = []; q.them.mood = 60; delete q.them.team;
    list[i] = q.them;
    const block = S.tradeBlock[q.team];
    block[block.indexOf(q.them)] = Object.assign(q.you, { rules: [], team: q.team });
    S.headlines.unshift({ day: S.day, text: `TRADE: ${S.teamName} send ${q.you.name} to the ${UW.teamById(q.team).name} for ${q.them.name}${q.cash ? ` and ${money(q.cash)}` : ''}` });
    award(S, 'traded');
    return null;
  };

  // =========================================================================
  // Office actions added by the career layer
  // =========================================================================
  UW.ACTIONS.archives = {
    name: 'Dig Through the Archives', desc: 'Search old scorebooks for forgotten tricks: RP, combo hints, maybe something lost.',
    can: () => true,
    run: S => {
      if (S.rules.hiddenball.status === 'locked' && S.archiveLeads >= 2 && chance(0.6)) {
        UW.unlockRule(S, 'hiddenball', 'archives');
        award(S, 'archives');
        return 'In a 1911 scorebook, a note in the margin: "hid the ball in his glove. lol." The Hidden Ball Trick is in your notebook.';
      }
      S.archiveLeads++;
      const hidden = UW.COMBOS.filter(c => !S.combos[c.id] && !S.comboHints[c.id]);
      if (hidden.length && chance(0.5)) {
        const c = pick(hidden); S.comboHints[c.id] = true;
        return `An old newspaper describes "${c.hint}" It's now marked in your notebook.`;
      }
      S.rp += 2;
      return '+2 RP. Mostly box scores. One promising margin note about first basemen.';
    }
  };
  UW.ACTIONS.flowers = {
    name: 'Make Nice With the Umpire', desc: '−$0.05M. Tonight\'s umpire forgets 25 points of grudge.',
    can: S => S.money >= 0.05 && ((S.umps[S.nextUmp] || {}).grudge || 0) > 0,
    run: S => { S.money = fix2(S.money - 0.05); const u = S.umps[S.nextUmp]; u.grudge = Math.max(0, u.grudge - 25); return `A fruit basket to ${S.nextUmp}. The card says "no hard feelings." There are hard feelings.`; }
  };

  // =========================================================================
  // Events added by the career layer
  // =========================================================================
  const villainOf = S => S.roster.slice().sort((a, b) => b.stats.ire - a.stats.ire)[0];
  const niceOf = S => { const bad = villainOf(S), rest = S.roster.filter(p => p !== bad); return rest.filter(p => p.arch === 'none' || p.arch === 'iceman' || p.arch === 'veteran').sort((a, b) => b.contact - a.contact)[0] || rest[0]; };

  Object.assign(UW.EVENTS, {
    presser: {
      can: () => false,
      title: S => `Press conference: the ${UW.teamById(UW.nextOpp(S)).name} series`,
      text: S => `The beat writers want something before the series with the <b>${UW.teamById(UW.nextOpp(S)).city} ${UW.teamById(UW.nextOpp(S)).name}</b>. Whatever you say will be pinned to their clubhouse wall.`,
      options: () => [
        { id: 'trash', label: '"They\'re soft. We know exactly how to break them."', desc: 'Their starter begins game 1 at +10 ire. +5 rivalry, +3 heat, +3 villainy.' },
        { id: 'nice', label: '"Great organization. Lot of respect."', desc: '−5 heat. They start game 1 calmer (−10 tilt).' },
        { id: 'team', label: '"I only care about our guys."', desc: '+5 morale.' }
      ],
      resolve: (S, c, o) => {
        const O = S.opps[UW.nextOpp(S)];
        if (o === 'trash') { UW.addPregame(S, { ire: 10 }); O.rivalry = clamp(O.rivalry + 5, 0, 100); S.heat += 3; S.villainy = clamp(S.villainy + 3, 0, 100); return 'Bulletin board material delivered.'; }
        if (o === 'nice') { UW.addPregame(S, { tilt: -10 }); S.heat = Math.max(0, S.heat - 5); return 'Bland, gracious, forgettable. The league office smiles.'; }
        S.morale = clamp(S.morale + 5, 0, 100); return 'Your clubhouse appreciated that.';
      }
    },
    allstar: {
      can: () => false,
      title: () => 'All-Star Break',
      text: S => `The league wants one of your players at the All-Star Game. <b>${villainOf(S).name}</b> is the most hated man in baseball. <b>${niceOf(S).name}</b> is... fine.`,
      options: S => [
        { id: 'villain', label: `Send ${villainOf(S).name}`, desc: 'Booed on national TV: +10 villainy, +$0.40M, +6 heat, his mood +10.' },
        { id: 'nice', label: `Send ${niceOf(S).name}`, desc: 'Good PR: −15 heat, traditional fans +8, morale +5.' },
        { id: 'skip', label: 'Decline the invitation', desc: 'Nobody goes. +5 villainy for the snub.' }
      ],
      resolve: (S, c, o) => {
        if (o === 'villain') { const v = villainOf(S); S.villainy = clamp(S.villainy + 10, 0, 100); S.money = fix2(S.money + 0.4); S.heat += 6; v.mood = clamp(v.mood + 10, 0, 100);
          S.headlines.unshift({ day: S.day, text: `${v.name} booed for four straight minutes at All-Star Game; responds by bowing` }); return `${v.name} was booed magnificently.`; }
        if (o === 'nice') { S.heat = Math.max(0, S.heat - 15); S.fans.trad = clamp(S.fans.trad + 8, 0, 100); S.morale = clamp(S.morale + 5, 0, 100); return 'A wholesome appearance. The league exhales.'; }
        S.villainy = clamp(S.villainy + 5, 0, 100); return 'You declined. The league is "disappointed."';
      }
    },
    deadline: {
      can: () => false,
      title: () => 'Trade deadline day',
      text: (S, c) => { const t = UW.teamById(c.team); return `The <b>${t.name}</b> call with a final offer before the deadline: <b>${c.theirName}</b> for <b>${c.yourName}</b>, straight up. After today, no more trades this season.`; },
      options: () => [
        { id: 'accept', label: 'Accept the deal', desc: 'Straight swap, no cash.' },
        { id: 'decline', label: 'Decline', desc: 'Keep your guy.' }
      ],
      resolve: (S, c, o) => {
        if (o !== 'accept') return 'Deadline passes quietly.';
        S.deadlinePassed = false;
        const msg = UW.doTrade(S, c.theirId, c.yourId, true) ? 'The deal fell through.' : 'Deal done.'; // straight up, no cash
        S.deadlinePassed = true;
        return msg;
      }
    },
    tradeDemand: {
      can: () => false,
      title: (S, c) => `${(UW.allPlayers(S).find(p => p.id === c.id) || {}).name || 'A player'} wants out`,
      text: (S, c) => `<b>${(UW.allPlayers(S).find(p => p.id === c.id) || {}).name}</b> (mood ${Math.round((UW.allPlayers(S).find(p => p.id === c.id) || {}).mood || 0)}) has formally requested a trade. His agent is "exploring options," which means talking to reporters.`,
      options: () => [
        { id: 'trade', label: 'Grant it', desc: 'He leaves; a replacement-level player arrives. +$0.30M.' },
        { id: 'promise', label: 'Promise him a fresh start', desc: 'His rules are cleared. Mood +25.' },
        { id: 'ignore', label: 'Ignore him', desc: 'Morale −6, his mood −5. The press loves it (+3 villainy).' }
      ],
      resolve: (S, c, o) => {
        const p = UW.allPlayers(S).find(x => x.id === c.id);
        if (!p) return 'He already left, apparently.';
        p.demanded = true;
        if (o === 'trade') { const np = swapOut(S, p); S.money = fix2(S.money + 0.3); return `${p.name} is gone. ${np.name} (${UW.ARCHETYPES[np.arch].name}) arrives.`; }
        if (o === 'promise') { p.rules = []; p.mood = clamp(p.mood + 25, 0, 100); return `${p.name} accepts. For now.`; }
        S.morale = clamp(S.morale - 6, 0, 100); p.mood = clamp(p.mood - 5, 0, 100); S.villainy = clamp(S.villainy + 3, 0, 100);
        S.headlines.unshift({ day: S.day, text: `${p.name}'s agent: "My client is being held hostage by a notebook"` });
        return 'He sulks. Publicly.';
      }
    },
    bankOffer: {
      can: S => !S.sponsors.bank && S.tame >= 3,
      title: () => 'A wholesome sponsor returns',
      text: () => 'Hollis Family Savings & Loan noticed you\'ve "calmed down lately" and would like to sponsor you again.',
      options: S => [{ id: 'yes', label: 'Sign them', desc: `+${money(UW.sponsorPay(S, 'bank'))} per game. They leave after a brawl or a ban.` }, { id: 'no', label: 'No thanks', desc: 'Nothing.' }],
      resolve: (S, c, o) => { if (o === 'yes') { S.sponsors.bank = true; return 'The bank is back. Please behave.'; } return 'Declined.'; }
    },
    cleatsOffer: {
      can: S => !S.sponsors.cleats && S.standings.us.w + S.standings.us.l >= 6 && S.standings.us.w / Math.max(1, S.standings.us.w + S.standings.us.l) >= 0.55,
      title: () => 'Bulldog Cleats calls',
      text: () => 'A shoe company wants to sponsor "a winner, whatever that looks like."',
      options: S => [{ id: 'yes', label: 'Sign them', desc: `+${money(UW.sponsorPay(S, 'cleats'))} per game while you stay above .400.` }, { id: 'no', label: 'No thanks', desc: 'Nothing.' }],
      resolve: (S, c, o) => { if (o === 'yes') { S.sponsors.cleats = true; return 'Your players now wear very aggressive cleats.'; } return 'Declined.'; }
    }
  });
  // Sponsor event now creates a lasting sponsorship
  UW.EVENTS.sponsor.can = S => S.villainy >= 25 && !S.sponsors.rage;
  UW.EVENTS.sponsor.options = S => [
    { id: 'yes', label: 'Sign with RAGE Energy', desc: `+$0.40M now, +${money(UW.sponsorPay(S, 'rage'))} per game, +10 heat. They leave if you play three tame games in a row.` },
    { id: 'no', label: 'Decline', desc: '+3 morale. Your players have some standards.' }
  ];
  UW.EVENTS.sponsor.resolve = (S, c, o) => {
    if (o === 'yes') { S.money = fix2(S.money + 0.4); S.sponsors.rage = true; S.heat += 10; S.headlines.unshift({ day: S.day, text: `RAGE Energy signs ${S.teamName}; League "reviewing the commercial where a bat is set on fire"` }); return 'RAGE is in. Your catcher is now on a can.'; }
    S.morale = clamp(S.morale + 3, 0, 100); return 'Declined. The clubhouse is quietly relieved.';
  };

  // =========================================================================
  // After every game
  // =========================================================================
  UW.hooks.afterGame.push((S, g, rep) => {
    initAll(S);
    const tg = UW.totalGames(S);

    // --- payroll
    const cost = fix2(UW.payroll(S) / tg);
    S.money = fix2(S.money - cost);
    rep.notes.push(`−${money(cost)} payroll`);

    // --- legacy bonuses
    if (S.legacy.merch && rep.rev) { const b = fix2(rep.rev * 0.25); if (b) { S.money = fix2(S.money + b); rep.notes.push(`+${money(b)} Merch Empire`); } }
    if (S.legacy.notebook2) { S.rp += 1; rep.notes.push('+1 research point (the Second Notebook)'); }

    // --- fans
    const brawl = g.events.some(e => e.type === 'brawl');
    S.fans.faithful = clamp(S.fans.faithful + g.ireTotal / 40 + (g.win ? 0.5 : 0) - 0.3, 0, 100);
    S.fans.trad = clamp(S.fans.trad + (g.win ? 1 : 0) + (g.ireTotal < 15 ? 1.5 : 0) - g.ireTotal / 80 - (brawl ? 4 : 0), 0, 100);
    const fanRev = fix2((S.fans.faithful * 0.0015 + S.fans.trad * 0.0015) * 30 / tg);
    S.money = fix2(S.money + fanRev);
    rep.notes.push(`+${money(fanRev)} tickets (faithful ${Math.round(S.fans.faithful)}, traditionalists ${Math.round(S.fans.trad)})`);

    // --- sponsors
    S.tame = g.ireTotal < 20 ? S.tame + 1 : 0;
    const st = S.standings.us, pct = st.w / Math.max(1, st.w + st.l);
    if (S.sponsors.bank && (brawl || rep.ban)) { S.sponsors.bank = false; rep.notes.push('Hollis Family Savings & Loan has dropped you'); S.headlines.unshift({ day: S.day, text: `Hollis Family Savings & Loan ends ${S.teamName} sponsorship, citing "everything"` }); }
    if (S.sponsors.rage && S.tame >= 3) { S.sponsors.rage = false; rep.notes.push('RAGE Energy dropped you for being boring'); S.headlines.unshift({ day: S.day, text: `RAGE Energy drops ${S.teamName}: "They've gone soft"` }); }
    if (S.sponsors.cleats && st.w + st.l >= 6 && pct < 0.4) { S.sponsors.cleats = false; rep.notes.push('Bulldog Cleats dropped you'); }
    const spay = fix2(Object.keys(S.sponsors).filter(k => S.sponsors[k]).reduce((a, k) => a + UW.SPONSORS[k].pay, 0) * 30 / tg);
    if (spay) { S.money = fix2(S.money + spay); rep.notes.push(`+${money(spay)} sponsors`); }

    // --- umpire memory
    const name = g.ump.name;
    Object.values(S.umps).forEach(u => (u.grudge = Math.max(0, u.grudge - 3)));
    const u = S.umps[name] = S.umps[name] || { grudge: 0, games: 0 };
    u.games++;
    const spent = Math.max(0, g.ump.start - Math.max(0, g.ump.pat));
    u.grudge = clamp(u.grudge + spent * 0.5 + (g.ump.hostile ? 20 : 0) - (g.apologized ? 12 : 0), 0, 100);
    if (u.grudge >= 50 && spent > 10) rep.notes.push(`${name} will remember this (grudge ${Math.round(u.grudge)})`);
    S.nextUmp = pick(UW.UMPIRES).name;

    // --- moods & arcs
    const played = new Set([...g.cast.keys()].map(p => p.id));
    if (g.ourP && g.ourP.src) played.add(g.ourP.src.id);
    played.add((S.pitchers[(S.rotation + 2) % 3] || {}).id);
    let sum = 0, n = 0;
    UW.allPlayers(S).forEach(p => {
      if (played.has(p.id)) {
        const trig = g.gameTrig[p.id] || 0;
        p.careerTrig += trig;
        let d = (g.win ? 2 : -1) + ((g.mood || {})[p.id] || 0);
        if (p.arch === 'none') d -= trig * 0.8;
        if (['villain', 'showboat', 'diva'].includes(p.arch)) d += trig > 0 ? 2 : -2;
        if (p.arch === 'diva') d *= 2;
        if (g.hurt.has(p.id) && p.injured) d -= 3;
        p.mood = clamp(p.mood + d, 0, 100);
      } else p.mood = clamp(p.mood + (60 - p.mood) * 0.05, 0, 100);
      sum += p.mood; n++;
      // Arcs
      if (p.arch === 'none' && p.careerTrig >= 20 && p.mood >= 55 && !p.arcDone) {
        p.arcDone = true; p.arch = pick(['showboat', 'pest', 'instigator']);
        rep.notes.push(`📈 ${p.name} has started enjoying this. He's now ${UW.ARCHETYPES[p.arch].name}.`);
        S.headlines.unshift({ day: S.day, text: `Former choirboy ${p.name} spotted flipping bat in batting practice` });
      }
      if (p.arch === 'villain' && p.mood <= 25 && !p.arcDone) {
        p.arcDone = true; p.arch = 'iceman';
        rep.notes.push(`📉 ${p.name} is tired of being booed. He's found inner peace (now The Ice Man).`);
        S.headlines.unshift({ day: S.day, text: `${p.name} announces he has "found peace," declines to elaborate, stares at the horizon` });
      }
      if (p.mood <= 18 && !p.demanded && !S.events.some(e => e.type === 'tradeDemand')) S.events.push({ type: 'tradeDemand', ctx: { id: p.id } });
    });
    S.morale = clamp(S.morale + (sum / n - S.morale) * 0.15, 0, 100);
    UW.dropStaleEvents(S);

    // --- commissioner vendetta & season bookkeeping
    S.career.malice += g.malice;
    if (rep.ban) {
      S.vendetta = (S.vendetta || 0) + 1; S.bansThisSeason++;
      const q = ['"We will not be made fools of."', '"I have a folder. It is thick."', '"I have hired an additional staffer whose only job is them."', '"I dream about that notebook."'];
      S.headlines.unshift({ day: S.day, text: `${UW.COMMISSIONER}: ${q[Math.min(q.length - 1, S.vendetta - 1)]}` });
      rep.notes.push(`Commissioner vendetta level ${S.vendetta}: all future heat +${S.vendetta * 10}%`);
    }
    S.written.forEach(w => { if (!w.season) w.season = S.season; });
    S.peakHeat = Math.max(S.peakHeat, rep.peakHeat || 0);
    if (S.villainy >= 100) S.hitVillain100 = true;

    // --- learned / confirmed reporting
    if (g.confirmed) rep.confirmed = g.confirmed.slice();
    if (g.learned) rep.learned = g.learned.slice();

    // --- legacy: scouting network
    if (S.legacy.network && UW.nextOpp(S) && S.phase !== 'over' && S.phase !== 'offseason') {
      const sp = UW.nextStarter(S); const top = UW.notableTags(sp)[0];
      sp.scouted = true; if (top && !sp.known.includes(top)) sp.known.push(top);
    }

    // --- highlights
    const big = ['brawl', 'buntNoHit', 'hiddenBall', 'pitcherMeltdown', 'signScandal'];
    if (g.events.some(e => big.includes(e.type)) || rep.ban || rep.combos.length || rep.malice >= 3 || (rep.series && rep.series.w === 3)) {
      S.highlights.push({ season: S.season, day: S.day, text: rep.headlines[0] });
    }

    // --- mid-season calendar (regular season only)
    if (S.phase === 'office') {
      if (!S.allstarDone && S.day >= Math.floor(tg / 2)) { S.allstarDone = true; S.events.push({ type: 'allstar', ctx: {} }); S.headlines.unshift({ day: S.day, text: 'ALL-STAR BREAK: league "braces for whatever they\'re going to do"' }); }
      if (!S.deadlinePassed && S.day >= Math.floor(tg * 2 / 3)) {
        S.deadlinePassed = true;
        const team = pick(UW.TEAMS).id, them = pick(S.tradeBlock[team]);
        const yours = pick(them.kind === 'pit' ? S.pitchers : S.roster);
        if (S.opps[team].rivalry < 80 && UW.tradeValue(them) - UW.tradeValue(yours) <= 14) S.events.push({ type: 'deadline', ctx: { team, theirId: them.id, yourId: yours.id, theirName: them.name, yourName: yours.name } });
        rep.notes.push('Trade deadline has passed after today');
      }
      if (S.day > 4 && !UW.modsOf(S).some(m => !m.permanent) && chance(0.1)) {
        const c = pick(UW.CRACKDOWNS);
        S.mods.push(Object.assign({}, c, { until: S.day + c.games }));
        S.headlines.unshift({ day: S.day, text: c.text });
        rep.notes.push(c.text);
      }
      if (S.sGame === 0 && S.day > 0 && !S.events.some(e => e.type === 'presser')) S.events.push({ type: 'presser', ctx: {} });
      if (S.day % 5 === 0) {
        const d = S.events.find(e => e.type === 'deadline'), keep = d && S.tradeBlock[d.ctx.team].find(p => p.id === d.ctx.theirId);
        refreshTradeBlock(S);
        if (keep) S.tradeBlock[d.ctx.team][keep.kind === 'bat' ? 0 : 1] = keep;
      }
    }
    if (S.phase === 'playoffs' && S.playoff.w + S.playoff.l === 0) S.events.push({ type: 'presser', ctx: {} });
    // sponsor offers sometimes
    if (S.phase !== 'over' && S.events.length < 2 && chance(0.12)) {
      const offers = ['bankOffer', 'cleatsOffer'].filter(k => UW.EVENTS[k].can(S));
      if (offers.length) S.events.push({ type: pick(offers), ctx: {} });
    }

    // --- achievements
    const has = t => g.events.some(e => e.type === t);
    if (has('pitcherEjected') || has('pitcherMeltdown') || has('brawl')) award(S, 'firstblood', rep);
    if (has('brawl')) award(S, 'brawl', rep);
    if (rep.malice >= 3) award(S, 'malice5', rep);
    if (rep.ban) award(S, 'banned', rep);
    if (has('buntNoHit')) award(S, 'desecration', rep);
    if (UW.TEAMS.some(t => S.opps[t.id].starters.some(s => s.nemesis))) award(S, 'nemesis', rep);
    if (rep.series && rep.series.w === 3) award(S, 'sweep', rep);
    const nc = UW.COMBOS.filter(c => S.combos[c.id]).length;
    if (nc >= 5) award(S, 'combos5', rep);
    if (nc === UW.COMBOS.length) award(S, 'allcombos', rep);
    if (Object.values(S.rules).filter(r => r.confirmed && r.tests >= UW.HYPO_TESTS).length >= 8) award(S, 'confirmed', rep);
    if (Object.keys(S.copied).length) award(S, 'copycat', rep);
    if (S.villainy >= 100) award(S, 'villain100', rep);
    if (g.apologized) award(S, 'apology', rep);
    if (S.money < 0) award(S, 'broke', rep);

    // --- season over
    if (rep.series && rep.series.w === 3) S.sweptThisSeason = true;
    if (S.phase === 'over' && !S.seasonClosed) closeSeason(S, rep);
  });

  // =========================================================================
  // Season end, owner patience, scenarios
  // =========================================================================
  UW.scenarioStatus = S => {
    if (!S.scenario) return null;
    const sc = UW.SCENARIOS[S.scenario];
    const madePlayoffs = S.phase === 'playoffs' || S.outcome === 'lost' || S.outcome === 'champion';
    const written = S.written.filter(w => (w.season || S.season) === S.season).length;
    let done = false, failed = false, progress = '';
    switch (S.scenario) {
      case 'cleanhands': failed = S.bansThisSeason > 0; done = S.outcome === 'champion' && !failed; progress = `Bans this season: ${S.bansThisSeason}`; break;
      case 'rulemaker': done = written >= 3; progress = `Rules written: ${written}/3`; break;
      case 'worst': done = madePlayoffs; progress = madePlayoffs ? 'Playoffs reached!' : 'Make the playoffs.'; break;
      case 'enemy': done = !!S.hitVillain100 && madePlayoffs; progress = `Villainy 100: ${S.hitVillain100 ? '✓' : '✗'} · Playoffs: ${madePlayoffs ? '✓' : '✗'}`; break;
      case 'longcon': failed = S.peakHeat >= 60; done = S.outcome === 'champion' && !failed; progress = `Peak heat: ${Math.round(S.peakHeat)} (must stay under 60)`; break;
      case 'choirboys': case 'inherited': done = madePlayoffs; progress = madePlayoffs ? 'Playoffs reached!' : 'Make the playoffs.'; break;
      case 'vendetta': done = S.outcome === 'champion'; progress = `Vendetta level ${S.vendetta}. Win it all.`; break;
    }
    if (S.phase === 'over' && !done) failed = true;
    return { name: sc.name, desc: sc.desc, done, failed, progress };
  };

  function closeSeason(S, rep) {
    S.seasonClosed = true;
    const st = S.standings.us;
    const c = S.career;
    c.seasons.push({ season: S.season, w: st.w, l: st.l, outcome: S.outcome, malice: +S.malice.toFixed(1),
      written: S.written.filter(w => w.season === S.season).length, villainy: Math.round(S.villainy), playoff: S.playoff ? `${S.playoff.w}-${S.playoff.l}` : null });
    const tenure = !!S.legacy.tenure;
    const harsh = S.difficulty === 'nightmare' ? 1.3 : S.difficulty === 'rookie' ? 0.7 : 1;
    const goals = (S.goals || []).map(id => ({ id, met: !!UW.OWNER_GOALS[id].check(S) }));
    const met = goals.filter(x => x.met).length;
    c.patience = clamp(c.patience + met * 7 - (goals.length - met) * 5 * harsh, 0, 100);
    c.seasons[c.seasons.length - 1].goals = goals;
    if (S.outcome === 'champion') { c.titles++; c.patience = clamp(c.patience + 40, 0, 100); award(S, 'champion', rep); if (S.bansThisSeason === 0) award(S, 'cleanchamp', rep); if (c.titles >= 2) award(S, 'dynasty', rep); }
    else if (S.outcome === 'lost') c.patience = clamp(c.patience + (S.playoff && S.playoff.lostRound === 1 ? 0 : 10), 0, 100);
    else c.patience = clamp(c.patience - (tenure ? 18 : 30) * harsh + (st.w > st.l ? 10 : 0), 0, 100);
    if (c.patience <= 0) c.fired = true;
    S.legacyPts += 1 + (S.outcome === 'champion' ? 1 : 0);
    const sc = UW.scenarioStatus(S);
    if (sc) { S.scenarioResult = sc.done ? 'won' : 'failed'; if (sc.done) award(S, 'scn_' + S.scenario, rep); }
  }

  UW.newScenario = (id, teamName) => {
    const sc = UW.SCENARIOS[id];
    const S = UW.newState(teamName, sc.phil, sc.length);
    S.scenario = id;
    S.features = null;
    if (id === 'worst') {
      S.roster.forEach(p => { p.contact -= 6; p.power -= 6; p.speed -= 6; });
      S.pitchers.forEach(p => { p.stuff -= 6; p.control -= 6; });
    }
    if (id === 'choirboys') {
      UW.allPlayers(S).forEach(p => { p.arch = 'none'; p.rules = []; p.mood = 50; });
      S.plan = [];
    }
    if (id === 'vendetta') {
      S.vendetta = 3; S.heat = 50;
      ['sweet', 'chorus'].forEach(r => { S.rules[r].status = 'banned'; S.written.push({ rule: r, day: -1, season: 1, text: UW.RULES[r].written }); });
      UW.allPlayers(S).forEach(p => (p.rules = p.rules.filter(r => UW.usable(S, r))));
      S.plan = S.plan.filter(r => UW.usable(S, r));
    }
    if (id === 'inherited') {
      S.day = 15; S.sIdx = 5; S.sGame = 0;
      // the five series before you arrived, played out: 4 wins for your club, and everybody else's wins and losses add up
      const won = new Set(); while (won.size < 4) won.add(randint(0, 14));
      for (let d = 0; d < 15; d++) {
        const opp = S.standings[S.series[Math.floor(d / 3)].opp], us = S.standings.us;
        if (won.has(d)) { us.w++; opp.l++; } else { us.l++; opp.w++; }
        UW._aiDay(S, S.series[Math.floor(d / 3)].opp);
      }
      UW.allPlayers(S).forEach(p => (p.mood = 40));
      S.rp += 8; S.allstarDone = false;
      UW._startSeries(S, S.series[S.sIdx].opp);
      S.headlines.unshift({ day: 15, text: `${S.teamName} fire GM at 4-11; replacement "has a notebook," say sources` });
    }
    return S;
  };

  // =========================================================================
  // Offseason
  // =========================================================================
  UW.startOffseason = S => {
    if (S.career.fired) return false;
    S.phase = 'offseason';
    const disc = S.priceMult || 1;
    const expiring = [];
    UW.allPlayers(S).forEach(p => {
      p.years--;
      if (p.years <= 0) {
        const fame = 1.3 + Math.min(0.8, (p.stats.ire || 0) / 400);
        p.ask = fix2(salaryFor(p) * fame * (p.arch === 'villain' ? 1.2 : 1) * disc * (p.mood < 35 ? 1.3 : 1));
        p.askYears = randint(1, 3);
        expiring.push(p.id);
      }
    });
    const rookies = [];
    for (let i = 0; i < 2; i++) {
      const r = UW.makeBatter({ pos: pick(UW.POSITIONS), contact: randint(42, 56), power: randint(40, 58), speed: randint(45, 75), arch: pick(UW.ARCH_POOL.concat(UW.unlockedArch())) });
      initPlayer(r); r.age = randint(20, 22); r.salary = 0.25; r.years = 3; r.rookie = true; rookies.push(r);
    }
    const rp = UW.makeBatter({ kind: 'pit', pos: 'SP', stuff: randint(46, 58), control: randint(44, 56), stamina: randint(22, 27), arch: pick(UW.ARCH_POOL) });
    initPlayer(rp); rp.age = randint(20, 22); rp.salary = 0.25; rp.years = 3; rp.rookie = true; rookies.push(rp);
    S.offseason = { expiring, rookies, mentored: false, trained: 0, log: [] };
    rookies.forEach(r => UW.distinctName(S, r));
    return true;
  };
  UW.offResign = (S, id) => {
    const p = UW.allPlayers(S).find(x => x.id === id);
    if (!p || !S.offseason.expiring.includes(id)) return 'Not expiring.';
    p.salary = p.ask; p.years = p.askYears; p.mood = clamp(p.mood + 10, 0, 100);
    S.offseason.expiring = S.offseason.expiring.filter(x => x !== id);
    return `${p.name} re-signed: ${money(p.salary)}/yr for ${p.years} year${p.years > 1 ? 's' : ''}.`;
  };
  UW.offRelease = (S, id) => {
    const p = UW.allPlayers(S).find(x => x.id === id);
    if (!p) return 'No such player.';
    const np = swapOut(S, p);
    S.offseason.expiring = S.offseason.expiring.filter(x => x !== id);
    return `${p.name} walks. ${np.name} fills in.`;
  };
  UW.offSignRookie = (S, rid, releaseId) => {
    const r = S.offseason.rookies.find(x => x.id === rid);
    const old = UW.allPlayers(S).find(x => x.id === releaseId);
    if (!r || !old || old.kind !== r.kind) return 'Pick a rookie and someone of the same type to replace.';
    swapOut(S, old, r);
    S.offseason.rookies = S.offseason.rookies.filter(x => x !== r);
    S.offseason.expiring = S.offseason.expiring.filter(x => x !== releaseId);
    delete r.rookie;
    return `${r.name} signed. ${old.name} is gone.`;
  };
  UW.offMentor = (S, id) => {
    const vet = UW.allPlayers(S).find(p => p.arch === 'veteran');
    const p = UW.allPlayers(S).find(x => x.id === id);
    if (S.offseason.mentored) return 'Only one mentorship per offseason.';
    if (!vet) return 'You need a Veteran on the roster to mentor.';
    if (!p || p.arch !== 'none') return 'Only Ballplayers can be mentored.';
    p.arch = pick(['showboat', 'pest', 'instigator', 'opportunist', 'squeaky']);
    S.offseason.mentored = true;
    return `${vet.name} spends the winter with ${p.name}. He returns as ${UW.ARCHETYPES[p.arch].name}.`;
  };
  UW.offTrain = (S, id, stat) => {
    const p = UW.allPlayers(S).find(x => x.id === id);
    if (S.offseason.trained >= 2) return 'Two training camps per offseason.';
    if (S.rp < 4) return 'Training costs 4 RP.';
    if (!p || !(p.kind === 'pit' ? ['stuff', 'control'] : ['contact', 'power', 'speed']).includes(stat)) return 'Pick a player and a rating.';
    S.rp -= 4; p[stat] += 3; S.offseason.trained++;
    return `${p.name}: ${stat} +3.`;
  };
  UW.buyLegacy = (S, id) => {
    if (S.legacyPts <= 0 || S.legacy[id]) return 'Not available.';
    S.legacy[id] = true; S.legacyPts--;
    if (id === 'agents' && S.offseason) UW.allPlayers(S).filter(p => S.offseason.expiring.includes(p.id)).forEach(p => (p.ask = fix2(p.ask * 0.8)));
    applyLegacy(S);
    return `Legacy: ${UW.LEGACY[id].name}.`;
  };
  function applyLegacy(S) {
    S.heatDecay = (S.baseHeatDecay || 10) + (S.legacy.oldfriends ? 3 : 0);
    S.priceMult = S.legacy.agents ? 0.8 : 1;
    if (S.legacy.tenure && !S.tenureApplied) { S.tenureApplied = true; S.career.patience = clamp(S.career.patience + 25, 0, 100); }
  }

  UW.nextSeason = S => {
    const off = S.offseason || { expiring: [] };
    // unresolved expiring contracts walk
    off.expiring.slice().forEach(id => UW.offRelease(S, id));
    S.season++;
    const notes = [];

    // aging, development, retirement
    UW.allPlayers(S).forEach(p => {
      p.age++;
      const d = p.age <= 26 ? randint(1, 3) : p.age <= 30 ? randint(-1, 1) : randint(-3, 0);
      if (p.kind === 'bat') { p.contact += d; p.power += d; p.speed += Math.min(0, d) - (p.age > 30 ? 1 : 0); }
      else { p.stuff += d; p.control += Math.round(d / 2); }
      if (p.age >= 33 && p.arch === 'none' && chance(0.3)) { p.arch = 'veteran'; notes.push(`${p.name} has become a Veteran.`); }
      p.stats = { g: 0, pa: 0, h: 0, hr: 0, bb: 0, k: 0, ire: 0 };
      p.injured = 0; p.suspended = 0; p.demanded = false;
      p.mood = clamp(p.mood + (60 - p.mood) * 0.5, 0, 100);
    });
    UW.allPlayers(S).filter(p => p.age >= 37).forEach(p => { S.retired = (S.retired || []).concat({ name: p.name, season: S.season, num: (p.name.length * 7) % 60 + 2 }).slice(-10); const np = swapOut(S, p); notes.push(`${p.name} retires at ${p.age}. ${np.name} takes his spot.`); });

    // the league
    const repealable = Object.keys(S.rules).filter(id => S.rules[id].status === 'banned');
    if (repealable.length && S.heat < 40 && chance(0.35)) {
      const r = pick(repealable); S.rules[r].status = 'known';
      S.repeals = (S.repeals || []).concat({ rule: r, season: S.season });
      notes.push(`After "intense lobbying," the league repeals its ban on ${UW.RULES[r].name}.`);
      S.headlines.unshift({ day: 0, text: `League quietly repeals the "${UW.RULES[r].name}" rule. Nobody can explain why.` });
    }
    S.vendetta = Math.max(0, (S.vendetta || 0) - 1);
    UW.TEAMS.forEach(t => {
      const O = S.opps[t.id];
      O.rivalry *= 0.5; O.grudges = {}; O.carry = null; O.counter = null; O.next = 0;
      Object.keys(O.resist).forEach(k => (O.resist[k] *= 0.5));
      if (chance(0.5)) {
        const i = randint(0, 2), old = O.starters[i];
        O.starters[i] = UW._genStarter(t, UW.TEMPER_BY_TEAM[t.id][i]);
        notes.push(`${old.name}${old.nemesis ? ' (your nemesis)' : ''} has left the ${t.name}.`);
      }
      O.starters.forEach(sp => { sp.scouted = sp.hist.faced > 0; });
      const fresh = UW._genLineup(t);
      O.lineup[randint(0, 8)] = fresh[0]; O.lineup[randint(0, 8)] = fresh[1];
    });
    Object.keys(S.leagueResist).forEach(k => (S.leagueResist[k] *= 0.5));
    Object.values(S.rules).forEach(st => (st.uses = 0));
    const exp = UW.maybeExpand(S);
    if (exp) notes.unshift(`EXPANSION: the ${exp.city} ${exp.name} join the league. ${exp.blurb}`);

    // reset the season
    Object.assign(S, {
      day: 0, phase: 'office', heat: 20, malice: 0, results: [], playoff: null, outcome: null, investigation: null,
      events: [], mods: (S.mods || []).filter(m => m && m.permanent), bansThisSeason: 0, peakHeat: 0, allstarDone: false, deadlinePassed: false, seasonClosed: false,
      recentTags: [], sIdx: 0, sGame: 0, card: null, rotation: 0, actions: 2, offseason: null, lastGame: null, scenarioResult: null, hitVillain100: false, lastHearing: null, _celebrated: false, _trophySeen: false
    });
    S.standings = { us: { w: 0, l: 0 } };
    UW.TEAMS.forEach(t => (S.standings[t.id] = { w: 0, l: 0 }));
    const rounds = S.length === 'short' ? 1 : 2;
    let order = [];
    for (let r = 0; r < rounds; r++) {
      let round = shuffle(UW.TEAMS.map(t => t.id));
      while (order.length && round[0] === order[order.length - 1]) round = shuffle(round);
      order = order.concat(round);
    }
    S.series = order.map((opp, i) => ({ opp, home: i % 2 === 0 }));
    UW._startSeries(S, S.series[0].opp);
    applyLegacy(S);
    UW.refreshFA(S);
    refreshTradeBlock(S);
    initAll(S);
    if (S.legacy.network || S.research.composure) { // opening day's starter is scouted like every other one
      const sp = UW.nextStarter(S), tags = UW.notableTags(sp); sp.scouted = true;
      (S.research.composure ? tags : tags.slice(0, 1)).forEach(t => { if (!sp.known.includes(t)) sp.known.push(t); });
    }
    S.nextUmp = pick(UW.UMPIRES).name;
    S.events.push({ type: 'presser', ctx: {} });
    S.headlines.unshift({ day: 0, text: `SEASON ${S.season}: ${S.teamName} return. The league has "prepared materials."` });
    UW.hooks.newSeason.forEach(f => f(S, notes));
    return notes;
  };
})();


// ===========================================================================
// v4: onboarding, goals, stats, beat writer, office, stadium, rival GM,
// expansion, saves, hall of GMs, daily challenge
// ===========================================================================
(function () {
  const { clamp, pick, chance, shuffle } = UW.util;
  const fix2 = x => +x.toFixed(2);
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const ACH_KEY = 'unwritten-achievements';
  UW.hooks.newSeason = UW.hooks.newSeason || [];

  UW.addPregame = (S, o) => {
    const p = S.pregame || {};
    Object.entries(o).forEach(([k, v]) => { p[k] = typeof v === 'number' ? (p[k] || 0) + v : v; });
    S.pregame = p;
  };

  // ------------------------------------------------------------- staged unlocks
  UW.FEATURES = {
    research:  { at: 2, title: 'Spend your research points', tab: 'notebook', nudge: true,
      text: 'GM — we have research points. Spend them in the Notebook (Research), then go to the Game Plan and put the new rules on our hitters. One rule on a hitter is a little malice. Two on every hitter is a lot. — Coach' },
    analytics: { at: 4, title: 'The numbers are in', tab: 'league',
      text: 'GM — the analytics guy built us a page: League, then Malice Analytics. It shows which rules actually make runs. He wants a raise. — Coach' },
    weather:   { at: 5, title: 'Weather is now a factor', tab: 'office',
      text: 'GM — heads up: rain, cold and sun change games now. A rain delay cools everyone off, and pitchers stay rattled longer in the cold. Check the sky before you pick tactics. — Coach' },
    arms:      { at: 7, title: 'They\'re learning from us', tab: 'notebook',
      text: 'GM — the league is copying our tricks and building counters. The Notebook has a new page, The Arms Race, that tracks who\'s doing what to whom. — Coach' },
    crises:    { at: 15, title: 'The midseason gets messy', tab: 'office',
      text: 'GM — from here on, things go wrong in the middle of seasons: scandals, injuries, the owner\'s nephew. Brace yourself. — Coach' },
    market:    { at: 3, title: 'The free-agent market is open', tab: 'market',
      text: 'GM — free agents are priced by scouts who only read the numbers. Personality is free. Go shopping. — Coach' },
    clubhouse: { at: 6, title: 'Your clubhouse has feelings', tab: 'clubhouse',
      text: 'GM — the guys have moods now. Win and they\'re happy. Make a Ballplayer bunt on a no-hitter and he\'ll never forgive you. Also: umpires hold grudges, fans pick sides, and sponsors are watching. Check the Clubhouse tab. — Coach' },
    trades:    { at: 9, title: 'The phones are open: trades', tab: 'market',
      text: 'GM — other teams will trade with us. The ones who hate us will charge extra. The ones who REALLY hate us won\'t pick up. Trade deadline is two-thirds of the way through. — Coach' },
    career:    { at: 12, title: 'The owner wants a word', tab: 'career',
      text: 'GM — the owner has goals for this season and a patience meter he thinks I don\'t know about. Legacy, achievements, our history: it\'s all in the Career tab. — Coach' }
  };
  UW.featureOn = (S, f) => !S.features || S.features[f] !== false;
  UW.EVENTS.unlock = {
    can: () => false,
    title: (S, c) => UW.FEATURES[c.f].title,
    text: (S, c) => UW.FEATURES[c.f].text,
    options: () => [{ id: 'ok', label: 'Got it', desc: '' }],
    resolve: (S, c) => { S.features[c.f] = true; return null; }
  };

  // ------------------------------------------------------------- owner goals
  function drawGoals(S) {
    const pool = Object.keys(UW.OWNER_GOALS).filter(k => k !== 'playoffs');
    S.goals = ['playoffs'].concat(shuffle(pool).slice(0, 2));
    if (S.phil === 'villain' && !S.goals.includes('villain') && chance(0.5)) S.goals[2] = 'villain';
  }

  // ------------------------------------------------------------- saves & hall
  const SAVE = 'unwritten-save-v2';
  UW.slot = 1;
  const keyOf = n => (n > 1 ? `${SAVE}-s${n}` : SAVE);
  // Text inside a save is shown on screen. Saves can come from anywhere (a pasted code, a backup
  // file, a hand-edited browser), so whatever is loaded keeps only the game's own harmless markup
  // and strips HTML/attribute metacharacters (<>&"') from every untrusted text segment.
  const TAG_OK = /^<\/?(b|i|em|strong|u|s|span)( class="[\w -]*")?>$|^<br ?\/?>$/i;
  const TAG_RE = /<[^>]*>?/g;
  // quotes become printed quotes and a lone "&" stays; nothing that could end an attribute or start an entity survives
  const plain = s => UW.curl(s.replace(/[<>]|&(?!\s)/g, ''));
  const stripOutsideTags = s => {
    const str = String(s == null ? '' : s);
    let out = '', last = 0, m;
    TAG_RE.lastIndex = 0;
    while ((m = TAG_RE.exec(str)) !== null) {
      out += plain(str.slice(last, m.index));
      if (TAG_OK.test(m[0])) out += m[0];
      last = m.index + m[0].length;
    }
    out += plain(str.slice(last));
    return out;
  };
  UW.cleanText = t => String(t == null ? '' : t).replace(TAG_RE, tag => (TAG_OK.test(tag) ? tag : ''));
  UW.cleanRuleDef = (r, opts) => {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
    const name = UW.cleanPlain(r.name, 40) || (opts && opts.custom ? 'House rule' : ''); // a career may already be using it, so it keeps some name
    if (!name) return null;
    const kind = ['batter', 'pitcher', 'team', 'office'].includes(r.kind) ? r.kind : 'team';
    const def = {
      name,
      kind,
      tag: r.tag && Object.prototype.hasOwnProperty.call(UW.TAGS, r.tag) ? r.tag : null,
      ire: clamp(Number.isFinite(+r.ire) ? +r.ire : 4, 0, 30),
      deny: clamp(Number.isFinite(+r.deny) ? +r.deny : 50, 0, 99),
      trigger: UW.cleanPlain(r.trigger || (kind === 'batter' ? 'Half of plate appearances' : kind === 'pitcher' ? 'Some opposing plate appearances' : 'Every half-inning you bat'), 80),
      desc: UW.cleanPlain(r.desc || 'A community-made unwritten rule.', 200),
      effect: UW.cleanPlain(r.effect || 'Ire on the opposing pitcher.', 120),
      written: UW.cleanPlain(r.written || `Rule 10.00: ${name} is prohibited.`, 220)
    };
    if (r.flavor !== undefined) def.flavor = UW.cleanPlain(r.flavor, 160);
    if (r.custom || (opts && opts.custom)) def.custom = true;
    if (r.pack !== undefined || (opts && opts.packName)) def.pack = UW.cleanPlain((opts && opts.packName) || r.pack || 'Rule pack', 40);
    return def;
  };
  UW.cleanSave = (o, depth) => {
    depth = depth || 0;
    if (o === null || typeof o !== 'object') return o;
    if (depth > 20) return null;
    if (Array.isArray(o)) {
      for (let i = 0; i < o.length; i++) {
        const v = o[i];
        if (typeof v === 'string') o[i] = stripOutsideTags(v);
        else if (v && typeof v === 'object') o[i] = UW.cleanSave(v, depth + 1);
      }
      return o;
    }
    for (const k of Object.keys(o)) {
      if (FORBIDDEN_KEYS.has(k)) { delete o[k]; continue; }
      const v = o[k];
      if (typeof v === 'string') o[k] = stripOutsideTags(v);
      else if (v && typeof v === 'object') {
        const cleaned = UW.cleanSave(v, depth + 1);
        if (cleaned === null) delete o[k];
      }
    }
    if (depth === 0) {
      const ump = UW.umpByName(o.nextUmp);
      if (ump) o.nextUmp = ump.name;
      if (typeof o.teamName === 'string') o.teamName = UW.cleanPlain(o.teamName, 32) || 'Port Hollis Dirtbags';
      if (typeof o.code === 'string' && !/^[A-Z0-9-]{1,32}$/i.test(o.code)) o.code = null;
      if (o.teamNames && typeof o.teamNames === 'object' && !Array.isArray(o.teamNames)) {
        const cleanTeams = {};
        for (const [tid, tv] of Object.entries(o.teamNames)) {
          if (FORBIDDEN_KEYS.has(tid) || !/^[a-z0-9_-]{1,24}$/i.test(tid) || !tv || typeof tv !== 'object') continue;
          const entry = {};
          const city = UW.cleanPlain(tv.city, 24);
          const name = UW.cleanPlain(tv.name, 24);
          if (city) entry.city = city;
          if (name) entry.name = name;
          if (typeof tv.color === 'string' && /^#[0-9a-f]{6}$/i.test(tv.color)) entry.color = tv.color;
          if (Object.keys(entry).length) cleanTeams[tid] = entry;
        }
        o.teamNames = cleanTeams;
      }
      if (o.customRules && typeof o.customRules === 'object' && !Array.isArray(o.customRules)) {
        const cleanRules = {};
        for (const [rid, rv] of Object.entries(o.customRules).slice(0, 10)) {
          if (FORBIDDEN_KEYS.has(rid) || !/^[a-z0-9_]{1,32}$/i.test(rid)) continue;
          const def = UW.cleanRuleDef(rv, { custom: true });
          if (def) cleanRules[rid] = def;
        }
        o.customRules = cleanRules;
      }
    }
    return o;
  };
  // The last three autosaves of each slot are kept (rotated once per game day), in case a bug or a bad
  // import needs undoing: Settings → Saves.
  const lastDay = {};
  UW.save = S => {
    try {
      const key = keyOf(UW.slot), stamp = `${S.season || 1}:${S.day}`;
      if (lastDay[key] === undefined) { try { const p = JSON.parse(localStorage.getItem(key) || 'null'); lastDay[key] = p ? `${p.season || 1}:${p.day}` : stamp; } catch (e) { lastDay[key] = stamp; } }
      if (lastDay[key] !== stamp) {
        const prev = localStorage.getItem(key);
        if (prev) {
          let ring = []; try { ring = JSON.parse(localStorage.getItem(key + '-bk') || '[]'); } catch (e) { /* ignore */ }
          const [se, dy] = lastDay[key].split(':');
          ring.unshift({ at: Date.now(), label: `Season ${se} · after game ${+dy}`, data: prev });
          try { localStorage.setItem(key + '-bk', JSON.stringify(ring.slice(0, 3))); } catch (e) { /* storage full: keep going without */ }
        }
        lastDay[key] = stamp;
      }
      localStorage.setItem(key, JSON.stringify(S));
    } catch (e) { /* ignore */ }
  };
  UW.autosaves = n => { try { return JSON.parse(localStorage.getItem(keyOf(n || UW.slot) + '-bk') || '[]').map((b, i) => ({ i, at: b.at, label: b.label })); } catch (e) { return []; } };
  UW.restoreAutosave = (n, i) => {
    try {
      const key = keyOf(n), ring = JSON.parse(localStorage.getItem(key + '-bk') || '[]'), b = ring[i];
      if (!b) return false;
      const cur = localStorage.getItem(key);
      ring.splice(i, 1); if (cur) ring.unshift({ at: Date.now(), label: 'Before restoring', data: cur }); // a restore can itself be undone
      localStorage.setItem(key + '-bk', JSON.stringify(ring.slice(0, 3)));
      localStorage.setItem(key, b.data); delete lastDay[key]; return true;
    } catch (e) { return false; }
  };
  UW.load = n => { try { const s = localStorage.getItem(keyOf(n || UW.slot)); return s ? UW.cleanSave(JSON.parse(s)) : null; } catch (e) { return null; } };
  // A finished or deleted career takes its autosaves with it: the next one in this slot starts with none
  UW.clearSave = n => { const key = keyOf(n || UW.slot); try { localStorage.removeItem(key); localStorage.removeItem(key + '-bk'); } catch (e) { /* ignore */ } delete lastDay[key]; };
  UW.saveKey = n => keyOf(n || UW.slot);
  UW.listSaves = () => [1, 2, 3].map(n => ({ n, S: UW.load(n) }));
  const HALL = 'unwritten-hall';
  UW.cleanHall = raw => {
    if (!Array.isArray(raw)) return [];
    const num = (v, min) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min || 0, v) : 0);
    return raw.slice(0, 25).filter(x => x && typeof x === 'object' && !Array.isArray(x)).map(x => ({
      team: UW.cleanPlain(x.team, 32) || 'Port Hollis Dirtbags',
      phil: x.phil && Object.prototype.hasOwnProperty.call(UW.PHILOSOPHIES, x.phil) ? x.phil : 'villain',
      difficulty: x.difficulty && Object.prototype.hasOwnProperty.call(UW.DIFF, x.difficulty) ? x.difficulty : 'gm',
      seasons: Math.round(num(x.seasons, 0)),
      titles: Math.round(num(x.titles, 0)),
      w: Math.round(num(x.w, 0)),
      l: Math.round(num(x.l, 0)),
      written: Math.round(num(x.written, 0)),
      malice: +num(x.malice, 0).toFixed(1),
      reason: x.reason === 'fired' ? 'fired' : (UW.cleanPlain(x.reason, 24) || 'retired'),
      date: UW.cleanPlain(x.date, 24)
    }));
  };
  UW.hall = () => { try { return UW.cleanHall(JSON.parse(localStorage.getItem(HALL))); } catch (e) { return []; } };
  const BOOL_KEYS = new Set(['uw-sound', 'uw-voice', 'uw-rm', 'uw-music', 'uw-narrate', 'uw-auto', 'uw-focus', 'uw-captions', 'uw-night', 'uw-hc', 'uw-readable', 'uw-cb', 'uw-cursor']);
  const SAVE_KEYS = new Set([SAVE, `${SAVE}-s2`, `${SAVE}-s3`]);
  const BK_KEYS = new Set([`${SAVE}-bk`, `${SAVE}-s2-bk`, `${SAVE}-s3-bk`]);
  UW.cleanBackupEntry = (k, v) => {
    if (typeof k !== 'string' || typeof v !== 'string' || FORBIDDEN_KEYS.has(k)) return null;
    if (SAVE_KEYS.has(k)) {
      try {
        const parsed = JSON.parse(v);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
        return JSON.stringify(UW.cleanSave(parsed));
      } catch (e) { return null; }
    }
    if (BK_KEYS.has(k)) {
      try {
        const arr = JSON.parse(v);
        if (!Array.isArray(arr)) return null;
        const cleanRing = [];
        for (const item of arr.slice(0, 3)) {
          if (!item || typeof item !== 'object' || typeof item.data !== 'string') continue;
          const saved = JSON.parse(item.data);
          if (!saved || typeof saved !== 'object' || Array.isArray(saved)) continue;
          cleanRing.push({
            at: typeof item.at === 'number' && Number.isFinite(item.at) ? item.at : Date.now(),
            label: UW.cleanPlain(item.label, 64),
            data: JSON.stringify(UW.cleanSave(saved))
          });
        }
        return JSON.stringify(cleanRing);
      } catch (e) { return null; }
    }
    if (k === ACH_KEY) {
      try { return JSON.stringify(UW.cleanAchievements(JSON.parse(v))); } catch (e) { return null; }
    }
    if (k === HALL) {
      try { return JSON.stringify(UW.cleanHall(JSON.parse(v))); } catch (e) { return null; }
    }
    if (k === 'unwritten-daily') {
      try {
        const raw = JSON.parse(v), out = {};
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
        for (const [dk, dv] of Object.entries(raw)) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dk) || !dv || typeof dv !== 'object') continue;
          out[dk] = UW.cleanSave(Object.assign({}, dv));
        }
        return JSON.stringify(out);
      } catch (e) { return null; }
    }
    if (k === 'uw-packs') {
      try { return JSON.stringify(UW.cleanPacks ? UW.cleanPacks(JSON.parse(v)) : []); } catch (e) { return null; }
    }
    if (k === 'uw-duels') {
      try {
        const raw = JSON.parse(v), out = {};
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
        for (const [dk, dv] of Object.entries(raw)) {
          if (FORBIDDEN_KEYS.has(dk) || !/^[A-Z0-9-]{1,32}$/i.test(dk) || !Array.isArray(dv)) continue;
          out[dk] = dv.slice(0, 20).filter(x => x && typeof x === 'object').map(x => ({
            team: UW.cleanPlain(x.team, 32),
            w: Number.isFinite(+x.w) ? +x.w : 0,
            l: Number.isFinite(+x.l) ? +x.l : 0,
            malice: Number.isFinite(+x.malice) ? +x.malice : 0,
            date: UW.cleanPlain(x.date, 24)
          }));
        }
        return JSON.stringify(out);
      } catch (e) { return null; }
    }
    if (k === 'uw-playlog') {
      try {
        const arr = JSON.parse(v);
        if (!Array.isArray(arr)) return null;
        return JSON.stringify(UW.cleanSave(arr.slice(-3000)));
      } catch (e) { return null; }
    }
    if (k === 'uw-tips') {
      try {
        const raw = JSON.parse(v), out = {};
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
        for (const [tk, tv] of Object.entries(raw)) {
          if (!FORBIDDEN_KEYS.has(tk) && /^[a-z0-9_-]{1,32}$/i.test(tk) && tv) out[tk] = 1;
        }
        return JSON.stringify(out);
      } catch (e) { return null; }
    }
    if (k === 'uw-paper') {
      try {
        const val = JSON.parse(v);
        return JSON.stringify(UW.COSMETICS && Object.prototype.hasOwnProperty.call(UW.COSMETICS, val) ? val : 'cream');
      } catch (e) { return null; }
    }
    if (BOOL_KEYS.has(k)) return v === '1' ? '1' : '0';
    if (k === 'uw-speed') return ['slow', 'normal', 'fast', 'highlights'].includes(v) ? v : 'highlights';
    if (k === 'uw-view') return ['broadcast', 'manager'].includes(v) ? v : 'broadcast';
    if (k === 'uw-detail') return ['high', 'medium', 'low'].includes(v) ? v : 'high';
    if (k === 'uw-voice-name') return UW.cleanPlain(v, 80);
    if (/^uw-[a-z0-9-]{1,32}$/.test(k)) return UW.cleanPlain(v, 128);
    return null;
  };
  UW.addToHall = (S, reason) => {
    if (!S || !S.career || S.hallDone) return;
    const done = S.career.seasons;
    if (!done.length) return;
    S.hallDone = true;
    const h = UW.hall();
    h.unshift({ team: S.teamName, phil: S.phil, difficulty: S.difficulty, seasons: done.length, titles: S.career.titles,
      w: done.reduce((a, x) => a + x.w, 0), l: done.reduce((a, x) => a + x.l, 0), written: S.written.length,
      malice: +(S.career.malice || 0).toFixed(1), reason, date: new Date().toISOString().slice(0, 10) });
    try { localStorage.setItem(HALL, JSON.stringify(h.slice(0, 25))); } catch (e) { /* ignore */ }
  };

  // ------------------------------------------------------------- expansion
  UW.ensureTeams = S => {
    UW.TEAMS.length = 0; UW.BASE_TEAMS.forEach(t => UW.TEAMS.push(t));
    (S.expansionTeams || []).forEach(id => {
      const t = UW.EXPANSION.find(x => x.id === id);
      if (t && !UW.TEAMS.includes(t)) UW.TEAMS.push(t);
    });
    UW.EXPANSION.forEach(t => {
      UW.TEMPER_BY_TEAM[t.id] = UW.EXPANSION_TEMPERS[t.id];
      UW.TEAM_TACTICS[t.id] = UW.EXPANSION_TACTICS[t.id];
    });
  };
  UW.maybeExpand = S => {
    S.expansionTeams = S.expansionTeams || [];
    if (S.season < 3 || S.expansionTeams.length >= UW.EXPANSION.length) return null;
    const t = UW.EXPANSION[S.expansionTeams.length];
    S.expansionTeams.push(t.id);
    UW.ensureTeams(S);
    S.opps[t.id] = { starters: UW.EXPANSION_TEMPERS[t.id].map(tp => UW._genStarter(t, tp)), lineup: UW._genLineup(t), next: 0, rivalry: 0, resist: {}, grudges: {}, counter: null, carry: null, ser: null };
    S.standings[t.id] = { w: 0, l: 0 };
    return t;
  };

  // ------------------------------------------------------------- stadium
  UW.buyStadium = (S, id) => {
    const u = UW.STADIUM[id];
    S.stadium = S.stadium || {};
    if (!u || S.stadium[id]) return 'Already built.';
    if (S.money < u.cost) return 'Not enough money.';
    S.money = fix2(S.money - u.cost); S.stadium[id] = true;
    S.headlines.unshift({ day: S.day, text: `${S.teamName} unveil "${u.name}"; opposing players' union "monitoring the situation"` });
    return `Built: ${u.name}.`;
  };
  const origScout = UW.ACTIONS.scout.run;
  UW.ACTIONS.scout.run = S => { const a = origScout(S); if ((S.stadium || {}).scouting && !UW.scoutDone(UW.nextStarter(S))) { const b = origScout(S); return a + ' ' + b; } return a; };
  const origHearing = UW.EVENTS.hearing.resolve;
  UW.EVENTS.hearing.resolve = (S, c, o) => {
    if (o === 'deny' && (S.stadium || {}).legal && chance(0.2)) { S.heat = Math.max(0, S.heat - 15); S.investigation = null; return 'Your Legal Defense Fund lawyers bury the panel in paperwork. Case dropped.'; }
    return origHearing(S, c, o);
  };

  // ------------------------------------------------------------- office: diminishing film study + daily op
  UW.ACTIONS.film.desc = 'Research points (3, then 2, then 1 within a series).';
  UW.ACTIONS.film.run = S => {
    S.filmUses = S.filmUses || 0;
    const gain = [3, 2, 1][Math.min(2, S.filmUses)];
    S.filmUses++; S.rp += gain;
    return `+${gain} RP.${gain < 3 ? ' Diminishing returns: you\'ve seen this film.' : ' The coach paused one bat flip 40 times.'}`;
  };
  UW.ACTIONS.daily = {
    dyn: S => UW.DAILY_OPS[S.dailyOp] || { name: 'No opportunity today', desc: '' },
    name: "Today's Opportunity", desc: '',
    can: S => !!S.dailyOp && !S.dailyUsed && S.money >= ({ psychologist: 0.2, donation: 0.25 }[S.dailyOp] || 0),
    run: S => {
      S.dailyUsed = true;
      switch (S.dailyOp) {
        case 'lineupcard': UW.addPregame(S, { tilt: 10 }); S.heat += 3; return 'Their lineup card "blew away." They\'re furious already.';
        case 'groundskeeper': UW.addPregame(S, { wet: true }); S.heat += 2; return 'The sprinklers will malfunction at 4pm. Tragic.';
        case 'bobblehead': S.fans.faithful = clamp(S.fans.faithful + 8, 0, 100); S.money = fix2(S.money + 0.3); return 'Sold out. The bobbleheads are flipping tiny bats.';
        case 'psychologist': UW.allPlayers(S).forEach(p => (p.mood = clamp(p.mood + 10, 0, 100))); S.money = fix2(S.money - 0.2); return 'Everyone talked about their feelings. Mood +10.';
        case 'leak': UW.addPregame(S, { ire: 12 }); S.heat += 2; return 'The rumor is out. Their starter read it at breakfast.';
        case 'donation': S.heat = Math.max(0, S.heat - 12); S.fans.trad = clamp(S.fans.trad + 5, 0, 100); S.money = fix2(S.money - 0.25); return 'A giant check. A forced smile. −12 heat.';
      }
      return null;
    }
  };
  UW.projectCost = S => (S.phil === 'analyst' || S.research.composure ? 0 : 1);
  UW.projectFuzzy = S => !(S.phil === 'analyst' || S.research.spray || S.research.composure);

  // ------------------------------------------------------------- rival GM
  const RIVAL_NAMES = ['Preston Vail', 'Chad Lockridge', 'Sloane Mercer', 'Reginald Thorpe'];
  // Your most-used legal tricks that a team doesn't already use: what a rival would steal
  UW.worthStealing = (S, team, n) => {
    const has = (UW.TEAM_TACTICS[team] || []).concat((S.teamTactics || {})[team] || [], (S.extraTactics || {})[team] || [], S.rivalGM && S.rivalGM.team === team ? (S.rivalBook || {}).rules || [] : []);
    return Object.entries(S.rules).filter(([id, st]) => st.total > 0 && UW.usable(S, id) && !has.includes(id) && ['sweet', 'admire', 'chirp', 'chorus', 'inside', 'umpire'].includes(id)).sort((a, b) => b[1].total - a[1].total).slice(0, n || 1).map(([id]) => id);
  };
  function rivalStep(S, rep) {
    const R = S.rivalGM;
    if (!R) return;
    const t = UW.teamById(R.team);
    if (!t) return;
    const total = (S.season - 1) * 100 + S.day;
    if (R.stage === 0 && total >= 6) {
      R.stage = 1;
      S.headlines.unshift({ day: S.day, text: `${t.name} GM ${R.name}: "Their 'notebook' is a gimmick. We have a better notebook."` });
      rep.notes.push(`Rival GM: ${R.name} of the ${t.name} has noticed you`);
    } else if (R.stage === 1 && total >= 14) {
      const top = UW.worthStealing(S, R.team);
      if (top.length) {
        R.stage = 2; R.copied = top[0];
        S.extraTactics = S.extraTactics || {};
        S.extraTactics[R.team] = (S.extraTactics[R.team] || []).concat(top[0]);
        S.headlines.unshift({ day: S.day, text: `${t.name} now using "${UW.RULES[top[0]].name}" — ${R.name}: "We perfected it."` });
        rep.notes.push(`Rival GM: the ${t.name} now use ${UW.RULES[top[0]].name} against you`);
      }
    } else if (R.stage === 2 && S.season >= 2) {
      R.stage = 3;
      S.headlines.unshift({ day: S.day, text: `${R.name} lobbies the league against ${S.teamName}: "Someone has to stop them, and it should be me."` });
      rep.notes.push(`Rival GM: ${R.name} is lobbying the league against you (+2 heat per game vs the ${t.name})`);
    }
    if (R.stage >= 3 && rep.opp === R.team) S.heat += 2;
  }

  // ------------------------------------------------------------- daily challenge (seeded league)
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  UW.todayStr = () => new Date().toISOString().slice(0, 10);
  UW.newDaily = teamName => {
    const d = UW.todayStr();
    const seed = +d.replace(/-/g, '');
    const orig = Math.random;
    Math.random = mulberry32(seed); UW.newOpts = {}; UW.sharedLeague = true;
    let S;
    try { S = UW.newState(teamName, ['villain', 'analyst', 'mach'][seed % 3], 'short', 'gm'); }
    finally { Math.random = orig; UW.sharedLeague = false; }
    S.daily = d;
    S.features = null;
    return S;
  };
  const DKEY = 'unwritten-daily';
  UW.dailyResults = () => { try { return JSON.parse(localStorage.getItem(DKEY)) || {}; } catch (e) { return {}; } };
  UW.sponsorPay = (S, k) => fix2(UW.SPONSORS[k].pay * 30 / UW.totalGames(S)); // a short season pays the same total
  UW.dailyShare = S => {
    const st = S.standings.us;
    const res = { champion: '🏆 Champion', lost: UW.lostSemi(S) ? 'Semifinalist' : '🥈 Runner-up', missed: '❌ Missed playoffs' }[S.outcome] || 'in progress';
    return `UNWRITTEN daily ${S.daily}\n${st.w}-${st.l} · ${res}\n${S.malice.toFixed(1)} malice runs · ${S.written.length} rule${S.written.length === 1 ? '' : 's'} written about me\n${'🟥'.repeat(Math.min(10, S.written.length))}${'⚾'.repeat(Math.max(0, Math.min(10, st.w)))}`;
  };

  // ------------------------------------------------------------- hooks
  UW.hooks.newState.push(S => {
    S.features = { research: false, analytics: false, weather: false, arms: false, crises: false, market: false, clubhouse: false, trades: false, career: false };
    S.ruleStats = {}; S.streaks = { w: 0, l: 0, eject: 0 }; S.stadium = {}; S.extraTactics = {};
    S.filmUses = 0; S.dailyOp = pick(Object.keys(UW.DAILY_OPS)); S.dailyUsed = false;
    S.expansionTeams = [];
    const rt = pick(UW.TEAMS.filter(t => t.id !== 'crabs'));
    S.rivalGM = { team: rt.id, name: pick(RIVAL_NAMES), stage: 0 };
    drawGoals(S);
  });

  UW.hooks.newSeason.push(S => {
    drawGoals(S);
    S.sweptThisSeason = false; S.filmUses = 0; S.dailyOp = pick(Object.keys(UW.DAILY_OPS)); S.dailyUsed = false;
    S.streaks = { w: 0, l: 0, eject: 0 };
  });

  UW.hooks.afterGame.push((S, g, rep) => {
    // staged unlocks (only in a first season; later seasons everything is open)
    if (S.features) Object.entries(UW.FEATURES).forEach(([f, d]) => {
      if (S.features[f] === false && !S.events.some(e => e.type === 'unlock' && e.ctx.f === f) && (S.day >= d.at || S.season > 1 || S.phase !== 'office')) S.events.unshift({ type: 'unlock', ctx: { f } });
    });

    // rule usage stats
    const totalIre = Object.values(g.ireByRule).reduce((a, b) => a + b, 0) || 1;
    Object.entries(g.ireByRule).forEach(([id, ire]) => {
      if (!UW.RULES[id]) return;
      const r = S.ruleStats[id] = S.ruleStats[id] || { games: 0, wins: 0, ire: 0, malice: 0 };
      r.games++; if (g.win) r.wins++; r.ire += ire; r.malice += g.malice * ire / totalIre;
    });

    // stadium & legacy-ish bonuses
    if (S.stadium.video) { S.rp += 1; rep.notes.push('+1 research point (the Video Room)'); }
    if (S.stadium.deck) S.fans.faithful = clamp(S.fans.faithful + g.ireTotal / 80, 0, 100);

    // old-school managers complain
    if (g.mgr && g.mgr.style === 'oldschool' && g.ireTotal >= 80) {
      S.heat += 4;
      rep.notes.push(`${g.mgr.name} filed a formal complaint with the league (+4 heat)`);
      S.headlines.unshift({ day: S.day, text: `${g.mgr.name} files complaint: "${['In my day, we just hit people. Honestly.', 'There used to be a way to do this. It involved elbows.', 'I have played this game forty years and I need to lie down.', 'My father would have walked onto the field. He nearly did.', 'I am asking for one thing. I am asking for shame.'][(S.day + (S.season || 1) * 2) % 5]}"` });
    }

    // the beat writer and streaks
    const st = S.streaks;
    if (g.win) { st.w++; st.l = 0; } else { st.l++; st.w = 0; }
    const ej = g.events.some(e => ['pitcherEjected', 'pitcherMeltdown', 'brawl', 'umpEject'].includes(e.type));
    st.eject = ej ? st.eject + 1 : 0;
    const W = UW.BEAT_WRITER.split(',')[0];
    let col = null;
    if (st.w === 4 || st.w === 7) col = `${W}: "${st.w} straight. I've covered this team for 20 years and I've never felt this conflicted."`;
    else if (st.l === 4) col = `${W}: "Four losses in a row. The notebook may need a second volume."`;
    else if (st.eject === 3) col = `${W}: "Three straight games with an ejection. I've started bringing a second pen."`;
    else if (rep.malice >= 3) col = `${W}: "${rep.malice.toFixed(1)} runs manufactured out of spite last night. I don't know what to call it. They call it malice."`;
    else if (rep.ban) col = `${W}: "Another page of the rulebook, written in their honor. At this point the league should give them co-author credit."`;
    else if (rep.series && rep.series.w === 3) col = `${W}: "A sweep. The other clubhouse asked for 'a few days alone.' They meant it."`;
    if (col) { S.headlines.unshift({ day: S.day, text: col }); rep.column = col; }
    if (rep.series && rep.series.w === 3) S.sweptThisSeason = true;

    // office resets
    S.dailyOp = pick(Object.keys(UW.DAILY_OPS)); S.dailyUsed = false;
    if (S.phase === 'playoffs' ? S.playoff && S.playoff.w + S.playoff.l === 0 : S.sGame === 0) S.filmUses = 0; // a new series, not every playoff game

    rivalStep(S, rep);

    // daily challenge result
    if (S.daily && S.phase === 'over' && (S.season || 1) === 1) {
      const d = UW.dailyResults();
      d[S.daily] = { w: S.standings.us.w, l: S.standings.us.l, outcome: S.outcome, malice: +S.malice.toFixed(1) };
      try { localStorage.setItem(DKEY, JSON.stringify(d)); } catch (e) { /* ignore */ }
    }
    if (S.phase === 'over' && S.outcome === 'champion') S.highlights.push({ season: S.season, day: S.day, text: `🏆 ${S.teamName} win the Season ${S.season} championship. ${UW.COMMISSIONER} hands the trophy over "from a safe distance."` });
    if (S.career && S.career.fired) UW.addToHall(S, 'fired');
  });
})();


// ===========================================================================
// v5: event cap, crises, identity, arch-rival, multi-stage hearings,
// playtest log, first-session setup, playoff race
// ===========================================================================
(function () {
  const { clamp, pick, chance } = UW.util;
  const fix2 = x => +x.toFixed(2);

  // Make upgrades a real tradeoff against re-signing your stars
  Object.values(UW.STADIUM).forEach(u => (u.cost = fix2(u.cost * 1.5)));

  // ------------------------------------------------------------- playtest log
  const PKEY = 'uw-playlog';
  UW.plog = (type, data) => {
    try {
      const L = JSON.parse(localStorage.getItem(PKEY) || '[]');
      L.push(Object.assign({ t: Date.now(), type }, data || {}));
      localStorage.setItem(PKEY, JSON.stringify(L.slice(-3000)));
    } catch (e) { /* ignore */ }
  };
  UW.playReport = () => {
    let L = [];
    try { L = JSON.parse(localStorage.getItem(PKEY) || '[]'); } catch (e) { /* ignore */ }
    const count = (f) => L.filter(f).length;
    const tabs = {}; L.filter(e => e.type === 'tab').forEach(e => (tabs[e.tab] = (tabs[e.tab] || 0) + 1));
    const dec = L.filter(e => e.type === 'decide');
    const decKinds = {}; dec.forEach(e => { const k = decKinds[e.kind] = decKinds[e.kind] || { n: 0, def: 0 }; k.n++; if (e.def) k.def++; });
    const games = L.filter(e => e.type === 'gameEnd');
    const avgSec = games.length ? Math.round(games.reduce((a, e) => a + (e.sec || 0), 0) / games.length) : 0;
    const lines = [
      'UNWRITTEN PLAYTEST REPORT',
      `Sessions started: ${count(e => e.type === 'session')} · careers: ${count(e => e.type === 'newCareer')} · quits: ${count(e => e.type === 'quit')}`,
      `Games: ${games.length} · avg real time ${avgSec}s · sim-to-end used ${count(e => e.type === 'simEnd')}× · speeds: ${Object.entries(L.filter(e => e.type === 'speed').reduce((a, e) => (a[e.speed] = (a[e.speed] || 0) + 1, a), {})).map(x => x.join(':')).join(', ') || '—'}`,
      `Decisions: ${dec.length} (${dec.filter(e => e.def).length} took the default) · by kind: ${Object.entries(decKinds).map(([k, v]) => `${k} ${v.n} (${v.def} default)`).join(', ')}`,
      `Calls/signals used: ${count(e => e.type === 'call')} plays, ${count(e => e.type === 'signal')} signals`,
      `Tab visits: ${Object.entries(tabs).sort((a, b) => b[1] - a[1]).map(x => x.join(':')).join(', ')}`,
      `Office actions: ${Object.entries(L.filter(e => e.type === 'action').reduce((a, e) => (a[e.id] = (a[e.id] || 0) + 1, a), {})).map(x => x.join(':')).join(', ') || '—'}`,
      `Results: ${games.filter(e => e.win).length}-${games.filter(e => !e.win).length}`
    ];
    return lines.join('\n');
  };
  UW.clearPlaylog = () => { try { localStorage.removeItem(PKEY); } catch (e) { /* ignore */ } };

  // ------------------------------------------------------------- playoff race
  UW.playoffRace = S => {
    if (S.phase !== 'office') return null;
    const tg = UW.totalGames(S), played = S.standings.us.w + S.standings.us.l, left = tg - played;
    const rows = UW.standingsSorted(S);
    const rank = rows.findIndex(r => r.id === 'us');
    const us = rows[rank];
    const spots = Math.min(4, rows.length);
    let line;
    if (rank < spots) {
      const chaser = rows[spots];
      const magic = chaser ? Math.max(0, tg + 1 - us.w - chaser.l) : 0;
      line = magic === 0 ? 'CLINCHED a playoff spot.' : `In a playoff spot. Magic number: ${magic}.`;
    } else {
      const cutoff = rows[spots - 1];
      const gb = ((cutoff.w - us.w) + (us.l - cutoff.l)) / 2;
      line = gb > left ? 'Eliminated from playoff contention.' : `${gb} game${gb === 1 ? '' : 's'} out of a playoff spot with ${left} to play.`;
    }
    return { rank: rank + 1, left, line, final: left <= 3 };
  };

  // ------------------------------------------------------------- events
  const rageCalls = S => !S.sponsors.rage && S.villainy + 12 >= 25 && !S.events.some(e => e.type === 'sponsor');
  const MANDATORY = ['hearing', 'hearing2', 'unlock', 'presser', 'allstar', 'deadline', 'identity', 'crisis', 'tradeDemand'];
  Object.assign(UW.EVENTS, {
    identity: {
      can: () => false,
      title: S => `Season ${S.season || 1}: who are we?`,
      text: () => 'The coach wants the clubhouse to know what kind of team this is. The owner will judge you by it.',
      options: () => Object.entries(UW.IDENTITIES).map(([id, x]) => ({ id, label: `We are ${x.name}`, desc: x.desc })),
      resolve: (S, c, o) => {
        S.identity = o;
        const g = UW.IDENTITIES[o].goal;
        if (S.goals && !S.goals.includes(g)) S.goals[S.goals.length - 1] = g;
        S.headlines.unshift({ day: S.day, text: `${S.teamName} coach: "This year, we are ${UW.IDENTITIES[o].name}." Opposing clubhouses "taking notes"` });
        return `Identity: ${UW.IDENTITIES[o].name}.`;
      }
    },
    crisis: {
      can: () => false,
      title: (S, c) => ({ scandal: 'CRISIS: The notebook leaks', injury: 'CRISIS: Your best hitter goes down', surge: 'CRISIS: A rival catches fire' })[c.kind],
      text: (S, c) => {
        if (c.kind === 'scandal') return 'Three pages of your notebook — including a diagram titled "HOW TO MAKE A GROWN MAN CRY" — are on the front page of every paper in the league.';
        if (c.kind === 'injury') return `<b>${c.name}</b> pulled something for real this time. The trainer says four games.`;
        return `The <b>${UW.teamById(c.team).name}</b> are on a tear. Your clubhouse is watching the scoreboard.`;
      },
      options: (S, c) => c.kind === 'scandal' ? [
        { id: 'deny', label: 'Deny everything', desc: '50%: it blows over. Otherwise +20 heat.' },
        { id: 'own', label: 'Own it', desc: `+12 villainy, +8 Dirtbag Faithful, +10 heat.${rageCalls(S) ? ' RAGE Energy calls.' : ''}` },
        { id: 'fire', label: 'Fire an assistant coach', desc: '−10 heat, −10 morale. He knew too much anyway.' }
      ] : c.kind === 'injury' ? [
        { id: 'rest', label: 'Let him heal', desc: 'Out 4 games.' },
        { id: 'rush', label: 'Rush him back', desc: 'Out 2 games, mood −10, 30% chance he re-injures it (out 6).' }
      ] : [
        { id: 'push', label: 'Push harder', desc: '+3 RP from extra film sessions, −8 morale.' },
        { id: 'steady', label: 'Stay the course', desc: '+5 morale. "One game at a time."' }
      ],
      resolve: (S, c, o) => {
        if (c.kind === 'scandal') {
          if (o === 'deny') { if (chance(0.5)) return 'It blew over. Somehow.'; S.heat += 20; return 'Nobody believed you. +20 heat.'; }
          if (o === 'own') { if (rageCalls(S)) S.events.push({ type: 'sponsor', ctx: {} }); S.villainy = clamp(S.villainy + 12, 0, 100); S.fans.faithful = clamp(S.fans.faithful + 8, 0, 100); S.heat += 10; S.headlines.unshift({ day: S.day, text: `${S.teamName} GM on leaked notebook: "Yes. And?"` }); return 'You owned it. The Faithful love you.'; }
          S.heat = Math.max(0, S.heat - 10); S.morale = clamp(S.morale - 10, 0, 100); return 'An assistant coach has "decided to spend more time with his family."';
        }
        if (c.kind === 'injury') {
          const p = UW.allPlayers(S).find(x => x.id === c.id);
          if (!p) return null;
          if (o === 'rush') { p.injured = chance(0.3) ? 6 : 2; p.mood = clamp(p.mood - 10, 0, 100); return p.injured === 6 ? `${p.name} re-injured it. Out 6.` : `${p.name} will be back in 2.`; }
          p.injured = 4; return `${p.name} rests. Out 4.`;
        }
        if (o === 'push') { S.rp += 3; S.morale = clamp(S.morale - 8, 0, 100); return '+3 RP. The guys are tired.'; }
        S.morale = clamp(S.morale + 5, 0, 100); return 'One game at a time.';
      }
    }
  });

  // Multi-stage hearings: opening strategy → cross-examination → verdict
  const QUESTIONS = [
    'The league counsel holds up a photo of your dugout performing what appears to be a kazoo concerto.',
    'The league counsel reads aloud from a page titled "THINGS THAT MAKE PEOPLE SAD (ranked)."',
    'The league counsel plays slow-motion footage of one of your players crossing the mound. Twice.',
    'The league counsel asks you to explain, in your own words, what "malice runs" are.'
  ];
  const origHearing = UW.EVENTS.hearing;
  UW.EVENTS.hearing = Object.assign({}, origHearing, {
    options: (S, c) => [
      { id: 'fight', label: 'Fight it: go to a full hearing', desc: 'Cross-examination next. Win: case dropped, −15 heat. Lose: probation and a fine.' },
      { id: 'pay', label: 'Settle now ($0.60M)', desc: 'Case closed. −25 heat.', disabled: S.money < 0.6 },
      { id: 'defy', label: 'Defy the Commissioner', desc: '+10 villainy, +5 heat. The case stays open.' }
    ],
    resolve: (S, c, o) => {
      if (o === 'fight') { S.events.splice(1, 0, { type: 'hearing2', ctx: { rule: c.rule, q: pick(QUESTIONS) } }); return 'You lawyer up. The hearing is set.'; }
      return origHearing.resolve(S, c, o);
    }
  });
  UW.EVENTS.hearing2 = {
    can: () => false,
    title: (S, c) => `The hearing: ${UW.RULES[c.rule].name}`,
    text: (S, c) => `${c.q}<br><br>"Well?"`,
    options: (S, c) => {
      const deny = UW.denyOf(S, c.rule) / 100 + ((S.stadium || {}).legal ? 0.2 : 0);
      const scape = UW.allPlayers(S).slice().sort((a, b) => b.stats.ire - a.stats.ire)[0];
      return [
        { id: 'stonewall', label: '"I have no knowledge of that."', desc: `Success ${Math.round(Math.min(0.95, deny) * 100)}% (deniability).` },
        { id: 'blame', label: `"That was all ${scape.name}."`, desc: `Success 75%. ${scape.name} is suspended 2 games and his mood −20 either way.` },
        { id: 'charm', label: '"Have you ever been to one of our games? It\'s a lot of fun."', desc: `Success ${S.villainy < 40 ? 70 : 50}% (they like you less the more villainous you are).` }
      ];
    },
    resolve: (S, c, o) => {
      const deny = UW.denyOf(S, c.rule) / 100 + ((S.stadium || {}).legal ? 0.2 : 0);
      let ok;
      if (o === 'stonewall') ok = chance(Math.min(0.95, deny));
      else if (o === 'blame') {
        const scape = UW.allPlayers(S).slice().sort((a, b) => b.stats.ire - a.stats.ire)[0];
        scape.suspended = Math.max(scape.suspended, 2); scape.mood = clamp(scape.mood - 20, 0, 100);
        ok = chance(0.75);
      } else ok = chance(S.villainy < 40 ? 0.7 : 0.5);
      if (ok) {
        S.heat = Math.max(0, S.heat - 15); S.investigation = null;
        S.headlines.unshift({ day: S.day, text: `League drops ${UW.RULES[c.rule].name} case against ${S.teamName}: "insufficient evidence of intent"` });
        return 'CASE DROPPED. You walk out to a wall of cameras.';
      }
      const fine = S.research.office ? 0.2 : 0.4;
      S.heat += 10; S.money = fix2(S.money - fine);
      S.mods = S.mods || [];
      S.mods.push({ id: 'probation', text: 'LEAGUE PROBATION: all heat ×1.5 for 5 games.', heatMult: 1.5, until: S.day + 5 });
      S.headlines.unshift({ day: S.day, text: `${S.teamName} placed on probation after hearing; GM "looks forward to appealing, spiritually"` });
      return `You lost. ${UW.util.money(fine)} fine, +10 heat, and 5 games of probation (heat ×1.5).`;
    }
  };

  // ------------------------------------------------------------- hooks
  UW.hooks.newState.push(S => {
    // First-session tuning: open against the volatile Lumberjacks, with a free look at their starter
    // take the swap that doesn't make you play anyone twice in a row, when there is one
    const at = S.series.map((x, k) => (x.opp === 'lumberjacks' ? k : -1)).filter(k => k > 0), t0 = S.series[0].opp;
    const i = S.series[0].opp === 'lumberjacks' ? 0 : (at.find(k => k > 1 && S.series[k - 1].opp !== t0 && (S.series[k + 1] || {}).opp !== t0) || at[0]);
    if (i > 0) { const t = S.series[0].opp; S.series[0].opp = 'lumberjacks'; S.series[i].opp = t; UW._startSeries(S, 'lumberjacks'); }
    const sp = UW.nextStarter(S);
    sp.scouted = true; const top = UW.notableTags(sp)[0]; if (top && !sp.known.includes(top)) sp.known.push(top);
    S.identity = null; S.crisisDone = false; S.archRival = null;
    // v17: one decision before the first pitch. "Who are we?" waits until you've seen a game.
    S.identityAfter = 1;
  });
  UW.hooks.newSeason.push(S => {
    S.crisisDone = false;
    S.events.unshift({ type: 'identity', ctx: {} });
    if (S.archRival && S.archRivalRiv) S.opps[S.archRival].rivalry = Math.max(S.opps[S.archRival].rivalry, S.archRivalRiv * 0.8);
  });

  UW.hooks.afterGame.push((S, g, rep) => {
    const tg = UW.totalGames(S);
    if (S.identityAfter && tg >= S.identityAfter && !S.identity && !S.events.some(e => e.type === 'identity')) { S.events.unshift({ type: 'identity', ctx: {} }); S.identityAfter = 0; }
    // midseason crisis
    if (S.phase === 'office' && !S.crisisDone && S.day >= Math.floor(tg * 0.55)) {
      S.crisisDone = true;
      const kind = pick(UW.CRISES);
      const ctx = { kind };
      if (kind === 'injury') { const p = S.roster.filter(x => !x.injured).sort((a, b) => (b.contact + b.power) - (a.contact + a.power))[0]; if (p) { ctx.id = p.id; ctx.name = p.name; } else ctx.kind = 'surge'; }
      if (ctx.kind === 'surge') {
        const t = UW.standingsSorted(S).find(r => r.id !== 'us'); ctx.team = t.id;
        // two of their losses become wins, and the bottom of the table pays for it: every win is still somebody's loss
        if (!UW.isOff(S, 'crises')) UW.standingsSorted(S).reverse().filter(r => r.id !== 'us' && r.id !== t.id && S.standings[r.id].w > 0).slice(0, Math.min(2, S.standings[t.id].l))
          .forEach(r => { S.standings[t.id].w++; S.standings[t.id].l--; S.standings[r.id].w--; S.standings[r.id].l++; });
      }
      S.events.push({ type: 'crisis', ctx });
    }
    // spoilers bonus & arch-rival bonus
    if (g.win && S.identity === 'spoilers' && g.aheadOfUs) { S.rp += 1; rep.notes.push('+1 RP: spoiled a contender'); }
    if (g.win && S.archRival === g.oppId) { S.rp += 1; rep.notes.push('+1 RP: beat your arch-rival'); }
    // arch-rival is decided at season's end
    if (S.phase === 'over' || S.phase === 'offseason') {
      const best = UW.TEAMS.map(t => ({ id: t.id, r: S.opps[t.id].rivalry })).sort((a, b) => b.r - a.r)[0];
      if (best && best.r >= 40 && (!S.archRival || best.r > S.opps[S.archRival].rivalry + 20)) {
        if (S.archRival !== best.id) S.headlines.unshift({ day: S.day, text: `It's official: the ${UW.teamById(best.id).name} and ${S.teamName} now "genuinely hate each other," per both clubhouses` });
        S.archRival = best.id;
      }
      if (S.archRival) S.archRivalRiv = S.opps[S.archRival].rivalry;
    }
    // final-week banner
    const race = UW.playoffRace(S);
    if (race && race.final && !S.finalWeek) { S.finalWeek = true; S.headlines.unshift({ day: S.day, text: `FINAL WEEK FOR ${S.teamName}: ${race.line}` }); }
    // cap: at most one optional event between games
    let optional = 0;
    S.events = S.events.filter(e => MANDATORY.includes(e.type) || (optional++ < 1));
  });
  UW.hooks.newSeason.push(S => { S.finalWeek = false; });
})();
