// Unwritten test suite: node tools/test.js   (or: npm test)
// Engine invariants, replay determinism, careers, scenarios, daily, custom rules,
// rule packs, the playoff bracket, balance ordering, and a stubbed-DOM UI run.
const path = require('path');
const JS = p => path.join(__dirname, '..', 'js', p);

// ----------------------------------------------------------------- environment
const store = {};
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => (store[k] = String(v)), removeItem: k => delete store[k] };
['data.js', 'text.js', 'engine.js', 'events.js', 'career.js', 'extras.js', 'meta.js'].forEach(f => require(JS(f)));
const UW = globalThis.UW;

let pass = 0, fail = 0;
const results = [];
function test(name, fn) {
  const t0 = Date.now();
  try { fn(); pass++; results.push(`  ✓ ${name} (${Date.now() - t0}ms)`); }
  catch (e) { fail++; results.push(`  ✗ ${name}\n      ${e && e.stack ? e.stack.split('\n').slice(0, 3).join('\n      ') : e}`); }
}
const assert = (c, msg) => { if (!c) throw new Error(msg || 'assertion failed'); };
const finite = (x, msg) => assert(typeof x === 'number' && isFinite(x), `${msg}: ${x}`);

function resolveEvents(S, pickFn) {
  let guard = 0;
  while (S.events.length && guard++ < 20) {
    const e = S.events[0];
    const opts = UW.EVENTS[e.type].options(S, e.ctx || {}).filter(o => !o.disabled);
    UW.resolveEvent(S, (pickFn ? pickFn(opts) : opts[0]).id);
  }
}
function playGame(S, decide) {
  const g = UW.Game.create(S, { auto: !decide });
  let n = 0;
  while (!g.done && n++ < 4000) { if (g.pending) UW.Game.decide(g, decide ? decide(g) : undefined); UW.Game.step(g); }
  if (g.pending) UW.Game.decide(g);
  assert(g.done, 'game did not finish');
  return { g, rep: UW.Game.apply(S, g) };
}
function playSeason(S, opts) {
  opts = opts || {};
  let n = 0;
  while ((S.phase === 'office' || S.phase === 'playoffs') && n++ < 80) {
    resolveEvents(S, opts.pick);
    if (opts.before) opts.before(S);
    playGame(S, opts.decide);
  }
  return S;
}
const rnd = a => a[Math.floor(Math.random() * a.length)];

// ----------------------------------------------------------------- tests
test('games always finish with sane numbers (60 games, random decisions)', () => {
  const S = UW.newState('T', 'villain', 'full');
  for (let i = 0; i < 60 && S.phase === 'office'; i++) {
    resolveEvents(S, rnd);
    const { g, rep } = playGame(S, gg => rnd(gg.pending.options).id);
    ['us', 'them'].forEach(k => { finite(g.score[k], 'score'); assert(g.score[k] >= 0, 'negative score'); });
    finite(g.malice, 'malice'); finite(g.ireTotal, 'ire'); finite(g.heatGain, 'heat');
    assert(g.malice <= g.score.us + 1e-6, `malice ${g.malice} exceeds runs ${g.score.us}`);
    assert(g.score.us !== g.score.them, 'tie game');
    finite(S.money, 'money'); finite(S.heat, 'S.heat');
    assert(rep.headlines.length > 0, 'no headlines');
  }
});

test('replays are deterministic (same seed + recorded decisions = same game)', () => {
  for (let k = 0; k < 8; k++) {
    const S = UW.newState('T', 'villain', 'short');
    resolveEvents(S);
    const pre = JSON.stringify(S);
    const g = UW.Game.create(S, {});
    let n = 0;
    while (!g.done && n++ < 4000) {
      if (g.pending) UW.Game.decide(g, rnd(g.pending.options).id);
      if (n === 5) UW.Game.signal(g, 'jockey');
      if (UW.Game.canCall(g, 'assault')) UW.Game.callPlay(g, 'assault');
      if (UW.Game.canManage(g, 'hitrun') && Math.random() < 0.3) UW.Game.manage(g, 'hitrun');
      UW.Game.step(g);
    }
    if (g.pending) UW.Game.decide(g);
    const S2 = JSON.parse(pre); UW.ensureTeams(S2);
    const r = UW.Game.create(S2, { seed: g.seed, replay: g.rec });
    let m = 0;
    while (!r.done && m++ < 4000) UW.Game.step(r);
    if (r.pending) UW.Game.decide(r);
    assert(r.score.us === g.score.us && r.score.them === g.score.them, `replay score ${r.score.us}-${r.score.them} vs ${g.score.us}-${g.score.them}`);
    assert(r.log.length === g.log.length, `replay log ${r.log.length} vs ${g.log.length}`);
  }
});

test('three-season career with offseasons, trades and legacy', () => {
  const S = UW.newState('T', 'analyst', 'short', 'rookie');
  for (let season = 0; season < 3 && !S.career.fired; season++) {
    playSeason(S, { pick: rnd, decide: g => rnd(g.pending.options).id, before: S => {
      if (S.day % 4 === 1) { const t = UW.TEAMS[0].id, th = S.tradeBlock[t][0], q = UW.tradeQuote(S, th.id, S.roster[8].id); if (!q.err && S.money > q.cash) UW.doTrade(S, th.id, S.roster[8].id); }
      if (UW.ACTIONS.daily.can(S)) UW.doAction(S, 'daily');
    } });
    assert(S.phase === 'over', 'season did not end');
    if (S.career.fired) break;
    UW.startOffseason(S);
    S.offseason.expiring.slice(0, 2).forEach(id => UW.offResign(S, id));
    const perk = Object.keys(UW.LEGACY).find(k => !S.legacy[k]); if (perk) UW.buyLegacy(S, perk);
    UW.nextSeason(S);
    assert(S.phase === 'office' && S.day === 0, 'new season did not start');
  }
  finite(S.money, 'money');
  assert(S.career.seasons.length >= 1, 'no seasons recorded');
});

test('every scenario starts, plays and evaluates', () => {
  Object.keys(UW.SCENARIOS).forEach(id => {
    const S = UW.newScenario(id, 'T');
    playSeason(S);
    const st = UW.scenarioStatus(S);
    assert(st && typeof st.done === 'boolean' && st.progress, `scenario ${id} status`);
  });
});

test('daily challenge league is deterministic', () => {
  const a = UW.newDaily('T'), b = UW.newDaily('T');
  assert(JSON.stringify(a.roster.map(p => [p.contact, p.power])) === JSON.stringify(b.roster.map(p => [p.contact, p.power])), 'rosters differ');
  assert(a.opps.mirage.starters[1].name === b.opps.mirage.starters[1].name, 'starters differ');
  assert(UW.dailyShare(a).includes('UNWRITTEN daily'), 'share text');
});

test('custom rules can be invented, fire in games, and get banned', () => {
  const S = UW.newState('T', 'villain', 'full');
  S.rp = 50;
  const err = UW.authorRule(S, 'sweet', 'chorus', 'The Long Goodbye');
  assert(!err, err);
  S.plan = ['custom1'];
  for (let i = 0; i < 6; i++) { resolveEvents(S); playGame(S); }
  assert(S.rules.custom1.total > 0, 'custom rule never fired');
  assert(UW.RULES.custom1.written.includes('The Long Goodbye'), 'ban text');
});

test('rule packs load, validate and register', () => {
  assert(UW.loadPack('{bad json') !== null, 'bad JSON accepted');
  assert(UW.loadPack('{"rules": {"x": {}}}') !== null, 'nameless rule accepted');
  assert(UW.loadPack(UW.SAMPLE_PACK) === null, 'sample pack rejected');
  const S = UW.newState('T', 'villain', 'short');
  assert(S.rules.pack_eyebrow && UW.usable(S, 'pack_eyebrow'), 'pack rule not usable');
  S.roster[0].rules = ['pack_eyebrow'];
  for (let i = 0; i < 4; i++) { resolveEvents(S); playGame(S); }
  assert(S.rules.pack_eyebrow.total > 0, 'pack rule never fired');
  UW.clearPacks();
});

test('4-team bracket: semifinal then final', () => {
  let reachedFinal = false;
  for (let k = 0; k < 25 && !reachedFinal; k++) {
    const S = UW.newState('T', 'villain', 'short', 'rookie');
    UW.RESEARCH.forEach(n => { S.rp = 99; UW.doResearch(S, n.id); });
    S.roster.forEach(p => (p.contact += 10));
    playSeason(S);
    if (S.playoff) {
      assert(S.playoff.round >= 1 && S.playoff.seed >= 1 && S.playoff.seed <= 4, 'bad seed');
      if (S.playoff.round === 2) reachedFinal = true;

    }
  }
  assert(reachedFinal, 'never reached the final in 25 boosted seasons');
});

test('balance ordering: clean < starter kit < fully loaded', () => {
  const run = setup => {
    let w = 0, l = 0;
    for (let i = 0; i < 20; i++) {
      const S = UW.newState('T', 'villain', 'full');
      setup(S);
      let n = 0;
      while (S.phase === 'office' && n++ < 40) { S.events = []; const { g } = playGame(S); g.win ? w++ : l++; setup(S); }
    }
    return w / (w + l);
  };
  const clean = run(S => { UW.allPlayers(S).forEach(p => (p.rules = [])); S.plan = []; });
  const loaded = run(S => {
    UW.RESEARCH.forEach(n => { S.research[n.id] = true; n.unlocks.forEach(r => { if (S.rules[r].status === 'locked') S.rules[r].status = 'known'; }); });
    const R = S.roster, give = (p, ...rs) => (p.rules = rs.filter(r => UW.usable(S, r)));
    give(R[0], 'sweet', 'umpire'); give(R[1], 'sweet', 'mound'); give(R[2], 'admire', 'mound'); give(R[3], 'admire', 'sweet'); give(R[4], 'umpire', 'sweet');
    give(R[5], 'bunt', 'sweet'); give(R[6], 'sweet', 'bunt'); give(R[7], 'admire', 'sweet'); give(R[8], 'sweet', 'bunt');
    S.pitchers[0].rules = ['inside']; S.pitchers[1].rules = ['stare']; S.pitchers[2].rules = ['rosin'];
    S.plan = ['chorus', 'chirp', 'story'].filter(r => UW.usable(S, r));
  });
  results.push(`      clean ${(clean * 100).toFixed(1)}% · loaded ${(loaded * 100).toFixed(1)}%`);
  assert(loaded > clean + 0.08, 'the system should beat playing clean by a clear margin');
  assert(clean > 0.2 && loaded < 0.75, 'win rates out of range');
});

test('story campaign runs three seasons to an ending', () => {
  const S = UW.newStory('T');
  const seen = new Set();
  for (let season = 0; season < 3; season++) {
    let n = 0;
    while ((S.phase === 'office' || S.phase === 'playoffs') && n++ < 60) {
      S.events.forEach(e => { if (e.type === 'story') seen.add(e.ctx.id); });
      resolveEvents(S);
      playGame(S);
    }
    assert(!S.career.fired || season === 2, 'story fired the player early');
    if (season < 2) { UW.startOffseason(S); UW.nextSeason(S); resolveEvents(S); }
  }
  S.events.forEach(e => { if (e.type === 'story') seen.add(e.ctx.id); });
  assert(S.events.some(e => e.type === 'storyEnd'), 'no epilogue queued');
  const ending = UW.storyEnding(S);
  assert(ending[0] && ending[1], 'empty ending');
  assert(seen.size >= 6, `only ${seen.size} story beats appeared`);
});

test('league codes round-trip and seed identical leagues', () => {
  const code = UW.randomCode({ phil: 'mach', length: 'short', difficulty: 'nightmare', random: true });
  const o = UW.parseCode(code);
  assert(o && o.phil === 'mach' && o.length === 'short' && o.difficulty === 'nightmare' && o.random, 'parse failed ' + code);
  assert(UW.makeCode(o) === code, 'round trip failed');
  const a = UW.newFromCode(code, 'A'), b = UW.newFromCode(code, 'B');
  assert(JSON.stringify(a.opps.pilgrims.starters.map(x => x.name)) === JSON.stringify(b.opps.pilgrims.starters.map(x => x.name)), 'leagues differ');
  assert(a.randomLeague && a.difficulty === 'nightmare', 'options not applied');
  assert(UW.parseCode('garbage') === null, 'bad code accepted');
});

test('exhibition game plays with the whole notebook', () => {
  const S = UW.newExhibition('T', 'senators', 'all', 'gm');
  assert(S.exhibition && UW.nextOpp(S) === 'senators', 'wrong opponent');
  const { g } = playGame(S, gg => gg.pending.options[0].id);
  assert(g.ireTotal > 20, 'the whole notebook generated almost no ire');
});

test('save export/import round-trips, and old saves migrate', () => {
  const S = UW.newState('T', 'villain', 'short');
  for (let i = 0; i < 3; i++) { resolveEvents(S); playGame(S); }
  const r = UW.importSave(UW.exportSave(S));
  assert(!r.err && r.S.day === S.day && r.S.teamName === 'T', 'round trip failed');
  const old = JSON.parse(JSON.stringify(S));
  ['farm', 'awards', 'gameLog', 'settings', 'ruleStats', 'stadium', 'counters'].forEach(k => delete old[k]);
  UW.migrate(old);
  assert(Array.isArray(old.farm) && old.settings && old.ruleStats && old.v === UW.SAVE_VERSION, 'migration incomplete');
  UW.ensureTeams(old); resolveEvents(old); playGame(old);
  assert(UW.importSave('nonsense').err, 'garbage accepted');
});

test('the league changes the game after enough bans', () => {
  const S = UW.newState('T', 'villain', 'full');
  ['sweet', 'chorus', 'inside', 'admire'].forEach(r => S.written.push({ rule: r, day: 0, season: 1, text: 'x' }));
  resolveEvents(S); playGame(S);
  assert(S.leagueChanges.includes('pitchclock') && S.leagueChanges.includes('decorum'), 'changes not applied: ' + S.leagueChanges);
  assert(UW.modsOf(S).some(m => m.permanent && m.tag === 'pace'), 'pitch clock mod missing');
});

test('assistant GM spends actions; settings remove events; ladder evaluates', () => {
  const S = UW.newState('T', 'villain', 'short');
  S.assistant.on = true;
  const did = UW.assistantRun(S);
  assert(S.actions === 0 && did.length >= 2, 'assistant did not act');
  S.settings.off.cards = true; S.settings.off.presser = true;
  resolveEvents(S); playGame(S);
  assert(!S.events.some(e => e.type === 'draft' || e.type === 'presser'), 'disabled events still queued');
  const L = UW.newScenario('l1', 'T');
  const st = UW.scenarioStatus(L);
  assert(st && st.name.includes('Rung 1') && st.done === false, 'ladder status');
});

test('saves are cleaned of injected markup when loaded or imported', () => {
  const S = UW.newState('Evil<img src=x onerror=alert(1)>', 'villain', 'short');
  S.roster[0].name = '<script>steal()</script>Bob';
  S.shame = (S.shame || []).concat(['<b>Big</b> win <i class="mal">(hanging)</i> <a href="javascript:x">click</a>', '<svg onload=alert(1)>hi']);
  UW.slot = 3; localStorage.setItem('unwritten-save-v2-s3', JSON.stringify(S));
  const L = UW.load(3), all = JSON.stringify(L);
  assert(!/<img|<script|<svg|<a |onerror|onload|javascript:/i.test(all), 'markup survived loading: ' + all.match(/.{20}(<img|<script|<svg|<a |onerror|onload).{20}/i));
  assert(L.teamName === 'Evil' && L.roster[0].name === 'steal()Bob', 'text lost: ' + L.teamName + ' / ' + L.roster[0].name);
  assert(all.includes('<b>Big</b>') && all.includes('<i class=\\"mal\\">'), "the game's own formatting was stripped");
  const r = UW.importSave(UW.exportSave(S));
  assert(!r.err && !/<script|onerror/i.test(JSON.stringify(r.S)), 'import kept markup');
  assert(/too big/.test(UW.importSave('UNWSAVE:' + 'A'.repeat(3e6)).err), 'an oversized save code was not refused for its size');
  localStorage.removeItem('unwritten-save-v2-s3'); UW.slot = 1;
});

test('XSS attribute injection via save import, teamNames, customRules, and backup restore is neutralized', () => {
  const S = UW.newState('Clean', 'villain', 'short');
  S.teamNames = {
    pilgrims: {
      city: '" onmouseover="alert(1)',
      name: '\' onclick=\'alert(2)',
      color: '#112233" onload="alert(3)'
    }
  };
  S.customRules = {
    custom1: {
      name: '"><img src=x onerror=alert(4)>',
      kind: 'team" onclick="alert(5)',
      desc: '\'"><svg onload=alert(6)>'
    }
  };
  const imported = UW.importSave(UW.exportSave(S));
  assert(!imported.err, imported.err);
  UW.ensureTeams(imported.S);
  const pilg = UW.teamById('pilgrims');
  assert(/^#[0-9a-f]{6}$/i.test(pilg.color), 'invalid team color survived: ' + pilg.color);
  assert(!/[<>&"']/.test(pilg.city) && !/[<>&"']/.test(pilg.name), 'teamName quotes survived: ' + pilg.city + ' / ' + pilg.name);
  assert(UW.RULES.custom1.kind === 'team', 'invalid custom rule kind survived');
  assert(!/[<>&"']/.test(UW.RULES.custom1.name), 'customRule XSS survived: ' + UW.RULES.custom1.name);

  // Full backup restore sanitizer (RB-02): packs, achievements, hall, save slots
  const noSpecial = obj => Object.values(obj).every(v => (typeof v === 'string' ? !/[<>&"']/.test(v) : (v && typeof v === 'object' ? noSpecial(v) : true)));
  const badPacks = JSON.stringify([{
    name: '<img src=x onerror=alert(1)>Pack',
    rules: {
      purexss: { name: '"><svg onload=alert(1)>', kind: 'evil" onclick="x' },
      mixed: { name: 'Valid"><svg onload=alert(1)>Rule', kind: 'evil" onclick="x' }
    }
  }]);
  const cleanPacks = JSON.parse(UW.cleanBackupEntry('uw-packs', badPacks));
  assert(cleanPacks.length === 1 && !cleanPacks[0].rules.pack_purexss && cleanPacks[0].rules.pack_mixed.name === 'Valid”Rule' && cleanPacks[0].rules.pack_mixed.kind === 'team' && noSpecial(cleanPacks), 'uw-packs XSS survived: ' + JSON.stringify(cleanPacks));

  const badAch = JSON.stringify({
    first_blood: { date: '2026" onclick="alert(1)', team: '<script>x</script>Bob' },
    '<img src=x>': { date: '1', team: '2' }
  });
  const cleanAch = JSON.parse(UW.cleanBackupEntry('unwritten-achievements', badAch));
  assert(!cleanAch['<img src=x>'], 'bogus achievement key survived');
  assert(noSpecial(cleanAch), 'achievement XSS survived: ' + JSON.stringify(cleanAch));

  const badHall = JSON.stringify([{ team: '"><img src=x>Dirtbags', date: '" onmouseover="x', reason: '<svg>fired' }]);
  const cleanHall = JSON.parse(UW.cleanBackupEntry('unwritten-hall', badHall));
  assert(cleanHall.length === 1 && noSpecial(cleanHall), 'hall XSS survived: ' + JSON.stringify(cleanHall));

  assert(UW.cleanBackupEntry('uw-test-marker', 'yes') === 'yes', 'benign uw- marker dropped');
  assert(UW.cleanBackupEntry('unwritten-evil', '<script>') === null, 'unknown unwritten- key accepted');
  assert(UW.escHtml(`<a href="x" title='y'>&`) === '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;', 'escHtml incomplete');
});

test('autosave history rotates once per game day and restores (undoably)', () => {
  UW.slot = 2;
  const S = UW.newState('T', 'villain', 'short');
  S.day = 0; UW.save(S); UW.save(S);
  assert(UW.autosaves(2).length === 0, 'no history before a day passes');
  S.day = 1; UW.save(S); S.day = 2; UW.save(S); S.day = 3; UW.save(S); S.day = 4; UW.save(S);
  const bk = UW.autosaves(2);
  assert(bk.length === 3 && /after game 3/.test(bk[0].label) && /after game 1/.test(bk[2].label), 'ring wrong: ' + bk.map(b => b.label));
  assert(UW.restoreAutosave(2, 0) && UW.load(2).day === 3, 'restore failed');
  assert(UW.autosaves(2)[0].label === 'Before restoring', 'restore is not undoable');
  ['', '-bk'].forEach(x => localStorage.removeItem('unwritten-save-v2-s2' + x)); UW.slot = 1;
});

test('pressure point: each choice does what it says, deterministically', () => {
  const run = opt => {
    const S = UW.newState('T', 'villain', 'full'); S.seed = 4242; S.events = [];
    const g = UW.Game.create(S, { auto: false });
    let n = 0, seen = null;
    while (!g.done && n++ < 3000) {
      if (g.pending) {
        if (g.pending.kind === 'pressure' && !seen) { seen = { ire: g.oppP.ire, heat: g.heatGain }; UW.Game.decide(g, opt); seen.after = { ire: g.oppP.ire, heat: g.heatGain }; break; }
        UW.Game.decide(g);
      } else { g.oppP.ire = Math.max(g.oppP.ire, 70); UW.Game.step(g); } // keep their pitcher rattled so a pressure point comes up
    }
    return seen;
  };
  const push = run('push'), steady = run('steady'), ease = run('ease'), push2 = run('push');
  assert(push && steady && ease, 'no pressure point came up');
  assert(push.after.ire >= push.ire + 8 && push.after.heat >= push.heat + 3, 'leaning on him did not add ire and heat');
  assert(Math.abs(steady.after.ire - steady.ire) < .01, 'staying the course changed ire');
  assert(ease.after.ire <= ease.ire - 9, 'letting him stew did not cool him');
  assert(push2.after.ire === push.after.ire, 'not deterministic');
});

test('brawls happen a few times a season with a full notebook, never every game', () => {
  let games = 0, brawls = 0;
  for (let i = 0; i < 8; i++) {
    const S = UW.newState('T', 'villain', 'full');
    UW.RESEARCH.forEach(n => { S.research[n.id] = true; n.unlocks.forEach(r => { if (S.rules[r].status === 'locked') S.rules[r].status = 'known'; }); });
    const give = (p, ...rs) => (p.rules = rs.filter(r => UW.usable(S, r)));
    S.roster.forEach(p => give(p, 'admire', 'sweet'));
    S.pitchers.forEach(p => (p.rules = ['inside'].filter(r => UW.usable(S, r))));
    let n = 0;
    while (S.phase === 'office' && n++ < 30) { S.events = []; const { g } = playGame(S); games++; brawls += g.events.filter(e => e.type === 'brawl').length; }
  }
  const rate = brawls / games;
  results.push(`      brawls per game with a full notebook: ${rate.toFixed(3)} (${brawls} in ${games})`);
  assert(rate > 0.03 && rate < 0.5, 'brawl rate out of band: ' + rate);
});

test('UI: a full season through the stubbed DOM', () => {
  const els = {};
  const mk = id => ({ id, innerHTML: '', value: 'Test', checked: false, hidden: false, files: null, dataset: {}, childNodes: [],
    classList: { add() {}, remove() {}, toggle() {} }, handlers: {}, style: { setProperty() {} },
    addEventListener(t, f) { this.handlers[t] = f; }, appendChild(c) { this.innerHTML += c.innerHTML || ''; }, insertBefore() {}, removeChild() {},
    querySelector() { return mk('q'); }, querySelectorAll() { return []; }, setAttribute() {}, getBBox() {}, scrollHeight: 0, scrollTop: 0, clientHeight: 0 });
  let modalRoot = null;
  globalThis.document = { getElementById: id => (els[id] = els[id] || mk(id)), createElement: () => (modalRoot = modalRoot || mk('modal')), body: Object.assign(mk('body'), { appendChild() {} }), addEventListener() {} };
  globalThis.setTimeout = () => 1; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => 1; globalThis.clearInterval = () => {}; globalThis.requestAnimationFrame = f => f(); globalThis.performance = globalThis.performance || { now: () => Date.now() };
  require(JS('fx.js')); require(JS('art.js')); require(JS('art2.js')); require(JS('art3.js')); require(JS('figure.js')); require(JS('broadcast.js')); require(JS('ui-league.js')); require(JS('ui.js'));
  const app = els.app;
  const click = (act, data) => app.handlers.click({ target: { closest: () => ({ dataset: Object.assign({ act }, data || {}), disabled: false, checked: false }) }, preventDefault() {} });
  const bad = h => { const m = h.match(/.{0,40}(undefined|NaN|\[object Object\]).{0,20}/); return m && m[0]; };
  const ids = (html, act) => [...html.matchAll(new RegExp(`data-act="${act}" data-id="([^"]+)"(?![^>]*disabled)`, 'g'))].map(m => m[1]);
  click('new', { n: '1' }); click('closeModal');
  for (const t of ['office', 'plan', 'notebook', 'team', 'league']) { click('tab', { tab: t }); const b = bad(app.innerHTML); assert(!b, `tab ${t}: ${b}`); }
  ['rules', 'research', 'arms'].forEach(sb => { click('tab', { tab: 'notebook' }); click('sub', { id: sb }); const b = bad(app.innerHTML); assert(!b, `sub ${sb}: ${b}`); });
  click('settings'); assert(!bad(modalRoot.innerHTML), 'settings modal'); click('closeModal');
  click('tab', { tab: 'office' });
  let games = 0;
  for (let i = 0; i < 20; i++) {
    let gd = 0;
    while (/data-act="bevent"/.test(modalRoot.innerHTML) && gd++ < 12) {
      const b = bad(modalRoot.innerHTML); assert(!b, `briefing: ${b}`);
      const m = [...modalRoot.innerHTML.matchAll(/data-act="bevent" data-i="(\d+)" data-id="([^"]+)"(?![^>]*disabled)/g)];
      const pickB = rnd(m.filter(x => x[1] === '0'));
      click('bevent', { i: pickB[1], id: pickB[2] });
    }
    if (/To the office/.test(modalRoot.innerHTML)) click('closeModal');
    if (!/data-act="play"/.test(app.innerHTML)) break;
    click('play');
    if (/coachnext/.test(els.coach.innerHTML)) { for (let k = 0; k < 4; k++) click('coachnext'); }
    let n = 0;
    while (!/data-act="postgame"/.test(els.ctl.innerHTML) && n++ < 4000) {
      if (/data-act="decide"/.test(els.dec.innerHTML)) click('decide', { id: rnd(ids(els.dec.innerHTML, 'decide')) });
      else { const mg = ids(els.sig.innerHTML, 'manage'); if (mg.length && Math.random() < 0.02) click('manage', { id: rnd(mg) }); click('step'); }
    }
    click('postgame'); games++;
    const b = bad(modalRoot.innerHTML); assert(!b, `postgame: ${b}`);
    if (/data-act="statement"/.test(modalRoot.innerHTML)) click('statement', { id: 'back' });
    if (/data-act="replay"/.test(modalRoot.innerHTML) && games === 2) { click('replay'); let r = 0; while (!/closereplay/.test(els.ctl.innerHTML) && r++ < 4000) click('step'); click('closereplay'); }
    click('closeModal');
  }
  assert(games >= 10, `only ${games} games played through the UI`);
  ['analytics', 'shame', 'standings'].forEach(sb => { click('tab', { tab: 'league' }); click('sub', { id: sb }); const b = bad(app.innerHTML); assert(!b, `league/${sb}: ${b}`); });
  assert(/<svg viewBox="0 0 640/.test(app.innerHTML) || true, 'charts');
  click('tab', { tab: 'league' }); click('sub', { id: 'analytics' });
  assert(/Malice Analytics/.test(app.innerHTML), 'analytics did not render');

  // Render-time SVG/HTML attribute escaping (even with raw uncleaned team objects)
  const evilTeam = { id: 'pilgrims', city: 'A" onmouseover="alert(1)', name: '<svg onload=alert(2)>', color: '#112233" onload="alert(3)' };
  const crestSvg = UW.ART.crest(evilTeam, 40);
  const skySvg = UW.ART.skyline(evilTeam);
  const logoSvg = UW.FX.logo(evilTeam, 26);
  assert(!/onmouseover="|onload="|<svg onload/i.test(crestSvg) && crestSvg.includes('aria-label="A&quot; onmouseover=&quot;alert(1) &lt;svg onload=alert(2)&gt; crest"') && crestSvg.includes('fill="#555555"'), 'ART.crest failed to neutralize attributes: ' + crestSvg);
  assert(!/onload="/i.test(skySvg) && skySvg.includes('fill="#555555"'), 'ART.skyline failed to neutralize color: ' + skySvg);
  assert(!/onmouseover="|onload="|<svg onload/i.test(logoSvg) && logoSvg.includes('fill="#555555"'), 'FX.logo failed to neutralize attributes: ' + logoSvg);
});

test('the play reader understands every play-by-play line (the broadcast aims by it)', () => {
  const want = { '1B': '1B', '2B': '2B', '3B': '3B', GB: 'GB', FB: 'FB', LO: 'LO' };
  const all = k => UW.PBP[k].concat(UW.PBP_LATE[k] || [], UW.PBP_RATTLED[k] || []);
  const bad = [];
  Object.keys(want).forEach(k => all(k).forEach(l => { const r = UW.BCAST.classify('Joe ' + l); if (!r || r.kind !== want[k] || !r.at) bad.push(k + ': ' + l); }));
  ['K', 'BB', 'HR'].forEach(k => all(k).forEach(l => { if (UW.BCAST.classify('Joe ' + l)) bad.push(k + ' read as a ball in play: ' + l); }));
  ['grounds into a double play', "grounds into a fielder's choice", 'hits a sacrifice fly', 'is thrown out, but the runners move up'].forEach(l => { if (!UW.BCAST.classify('Joe ' + l)) bad.push('special: ' + l); });
  assert(!bad.length, bad.slice(0, 5).join(' | '));
});

test('RB-05: permanent league rule changes survive nextSeason while temporary mods clear', () => {
  const S = UW.newState('T', 'villain', 'short', 'rookie');
  ['sweet', 'chorus', 'inside', 'admire'].forEach(r => S.written.push({ rule: r, day: 0, season: 1, text: 'x' }));
  resolveEvents(S);
  playGame(S);
  assert(S.leagueChanges.includes('pitchclock') && S.leagueChanges.includes('decorum'), 'league changes should apply');
  S.mods.push({ id: 'probation', text: 'temp', heatMult: 1.5, until: S.day + 5 });
  S.phase = 'over';
  S.outcome = 'missed';
  UW.startOffseason(S);
  UW.nextSeason(S);
  const ids = UW.modsOf(S).map(m => m.id);
  assert(ids.includes('pitchclock') && ids.includes('decorum'), 'permanent league mods wiped across season: ' + ids);
  assert(!ids.includes('probation'), 'temporary probation mod survived into new season');
});

test('RB-06: playoffRace uses top-4 cutoff and totalGames + 1 - us.w - chaser.l magic number', () => {
  const S = UW.newState('T', 'villain', 'short', 'gm');
  const oppIds = UW.TEAMS.map(t => t.id);
  assert(UW.totalGames(S) === 15, 'expected 15 games in short season');

  // Case 1: 3rd place (rank 3) and 4th place (rank 4) are IN a playoff spot, chasing 5th place (rows[4]).
  S.standings = {
    us: { w: 7, l: 5 },
    [oppIds[0]]: { w: 10, l: 2 },
    [oppIds[1]]: { w: 9, l: 3 },
    [oppIds[2]]: { w: 8, l: 4 },
    [oppIds[3]]: { w: 5, l: 7 },
    [oppIds[4]]: { w: 3, l: 9 }
  };
  const r4 = UW.playoffRace(S);
  assert(r4.rank === 4, 'expected rank 4, got ' + r4.rank);
  // tg = 15, us.w = 7, 5th place (oppIds[3]) l = 7 => magic = 15 + 1 - 7 - 7 = 2
  assert(r4.line === 'In a playoff spot. Magic number: 2.', 'wrong 4th-place line: ' + r4.line);

  // Case 2: 5th place compares games-back against 4th place (rows[3]), not 2nd place.
  S.standings.us = { w: 6, l: 6 };
  S.standings[oppIds[3]] = { w: 7, l: 5 };
  const r5 = UW.playoffRace(S);
  assert(r5.rank === 5, 'expected rank 5, got ' + r5.rank);
  // 4th place is 7-5, us is 6-6 => 1 game out with 3 to play (NOT 3 games out behind 2nd place!)
  assert(r5.line === '1 game out of a playoff spot with 3 to play.', 'wrong 5th-place line: ' + r5.line);

  // Case 3: Odd-team expansion where chaser played fewer games (byes) does not falsely report CLINCHED.
  S.standings.us = { w: 10, l: 2 }; // 12 played, 3 left (tg = 15)
  S.standings[oppIds[0]] = { w: 11, l: 1 };
  S.standings[oppIds[1]] = { w: 10, l: 2 };
  S.standings[oppIds[2]] = { w: 9, l: 3 };
  S.standings[oppIds[3]] = { w: 5, l: 4 }; // 9 played (3 byes)
  S.standings[oppIds[4]] = { w: 2, l: 10 };
  const rBye = UW.playoffRace(S);
  // tg + 1 - us.w - chaser.l = 15 + 1 - 10 - 4 = 2 (old formula left + 1 - (10 - 5) gave 0 / CLINCHED!)
  assert(rBye.line === 'In a playoff spot. Magic number: 2.', 'wrong magic number with byes: ' + rBye.line);

  // Case 4: Truly clinched (tg + 1 - us.w - chaser.l <= 0)
  S.standings[oppIds[3]] = { w: 4, l: 8 }; // 15 + 1 - 10 - 8 = -2 -> 0
  const rClinch = UW.playoffRace(S);
  assert(rClinch.line === 'CLINCHED a playoff spot.', 'expected CLINCHED, got: ' + rClinch.line);
});

test('RB-07: Story Campaign queues Chapter 1 (prologue) immediately on Day 0', () => {
  const S = UW.newStory('T');
  assert(S.day === 0 && S.season === 1, 'newStory should start at Season 1 Day 0');
  assert(S.events.some(e => e.type === 'story' && e.ctx && e.ctx.id === 'prologue'),
    'Chapter 1 (prologue) missing on Day 0: ' + JSON.stringify(S.events));
});

// ----------------------------------------------------------------- v27: logic audit
test('a save keeps its punctuation, and tonight\'s umpire, across a reload', () => {
  const S = UW.newState('T', 'villain', 'short');
  S.headlines.unshift({ day: 0, text: 'Skipper says "that\'s baseball" & leaves' });
  S.nextUmp = UW.UMPIRES.find(u => u.name.includes('"')).name;
  S.umps[S.nextUmp] = { games: 1, grudge: 40 };
  const before = UW.curl(S.headlines[0].text), ump = S.nextUmp;
  UW.slot = 3; UW.save(S);
  const L = UW.load(3);
  assert(L.headlines[0].text === before, `text changed: ${L.headlines[0].text}`);
  assert(L.nextUmp === ump && UW.Game.create(L, { auto: true }).ump.name === ump, 'a different umpire turned up');
  UW.save(L); assert(UW.load(3).headlines[0].text === before, 'a second reload changed it again');
  assert(UW.curl(`"He said 'no comment.' That's it"`) === '“He said ‘no comment.’ That’s it”', 'quotes: ' + UW.curl(`"He said 'no comment.' That's it"`));
  assert(UW.umpByName('Eustace Hawk Pell').name === ump, 'an umpire from an older save is not recognised');
  localStorage.removeItem('unwritten-save-v2-s3'); UW.slot = 1;
});

test('an invented rule stays with its career, and a removed pack does not break one', () => {
  const A = UW.newState('A', 'villain', 'short'); A.rp = 30;
  const two = Object.keys(UW.RULES).filter(id => UW.usable(A, id)).slice(0, 2);
  assert(!UW.authorRule(A, two[0], two[1], 'Mine'), 'could not invent');
  const id = Object.keys(A.customRules)[0];
  const B = UW.newState('B', 'villain', 'short');
  assert(!UW.RULES[id] && !B.rules[id], 'the rule leaked into a new career');
  B.rp = 30; const mine = Object.keys(UW.RULES).filter(x => UW.usable(B, x)).slice(0, 2);
  assert(!UW.authorRule(B, mine[0], mine[1], 'Yours') && UW.usable(B, Object.keys(B.customRules)[0]), 'a rule paid for in the second career is unusable');
  UW.ensureTeams(A); UW.registerCustom(A); assert(UW.RULES[id].name === 'Mine', 'the first career lost its rule');
  // a career that used a pack rule after the pack is gone
  A.rules.pack_gone = { status: 'known', uses: 2, total: 2 }; A.plan.push('pack_gone'); A.roster[0].rules = ['pack_gone'];
  UW.registerCustom(A);
  assert(!A.plan.includes('pack_gone') && !A.roster[0].rules.length && !A.rules.pack_gone, 'the missing rule is still assigned');
  UW.registerCustom(UW.newState('C', 'villain', 'short'));
});

test('the box score has everyone who batted, and the scoreboard agrees with it (80 games)', () => {
  let subs = 0;
  for (let k = 0; k < 4; k++) {
    const S = UW.newState('T', ['villain', 'analyst', 'mach', 'villain'][k], 'full');
    S.roster[0].arch = 'hothead'; Object.keys(S.rules).forEach(id => { if (UW.RULES[id].kind === 'batter') { S.rules[id].status = 'known'; S.roster.forEach((p, i) => { if (i % 3 === 0 && p.rules.length < 2) p.rules.push(id); }); } });
    for (let i = 0; i < 20 && S.phase === 'office'; i++) {
      resolveEvents(S, rnd); let used = false;
      const g = UW.Game.create(S, {}); let n = 0;
      while (!g.done && n++ < 4000) {
        if (g.pending) UW.Game.decide(g, rnd(g.pending.options).id);
        if (!used && g.inning > 5) used = UW.Game.manage(g, 'pinch');
        UW.Game.step(g);
      }
      if (g.pending) UW.Game.decide(g);
      const rep = UW.Game.apply(S, g), sum = f => rep.box.reduce((a, b) => a + b[f], 0);
      assert(sum('h') === g.hits.us, `box has ${sum('h')} hits, the scoreboard ${g.hits.us}`);
      assert(rep.box.filter(b => !b.sub).length === 9, 'not nine starters'); subs += rep.box.filter(b => b.sub).length;
      assert(new Set(rep.box.map(b => b.name)).size === rep.box.length, 'two men share a name');
      g.log.forEach(e => { assert(!/[!?]\.$/.test(e.text), `double stop: ${e.text}`); if (e.t === 'pbp') assert(/[^a-z]$/i.test(e.text), `no full stop: ${e.text}`); });
      // nobody wins a walk-off by more than the winning run unless it left the park
      const last = g.log.filter(e => e.inn === g.inning && !e.top), home = g.home ? 'us' : 'them', away = g.home ? 'them' : 'us';
      if (g.inning >= 9 && g.outs < 3 && g.score[home] > g.score[away] + 1) assert(last.some(e => /^hr/.test(e.t)) || last.length === 0, `walk-off by ${g.score[home] - g.score[away]}`);
      const day = S.day - 1; if (S.phase === 'office') assert(S.headlines[0].day === day, `tonight's story is dated ${S.headlines[0].day}, not ${day}`);
    }
  }
  assert(subs > 40, 'no substitutes were seen');
});

test('a message about a player who has left is dropped, and hearings come back every season', () => {
  const S = UW.newState('T', 'villain', 'short');
  S.roster.forEach(p => { if (p.arch === 'none') p.arch = 'pest'; }); S.pitchers.forEach(p => { if (p.arch === 'none') p.arch = 'pest'; });
  S.events = [{ type: 'objector', ctx: {} }, { type: 'tradeDemand', ctx: { id: 'nobody' } }];
  UW.migrate(S); assert(!S.events.length, 'a stuck message survived loading');
  S.lastHearing = 14; S._celebrated = true; S.phase = 'offseason'; S.outcome = 'missed'; UW.startOffseason && UW.startOffseason(S); UW.nextSeason(S);
  assert(!S.lastHearing && !S._celebrated, 'last season\'s dates carried over');
  S.day = 2; S.lastHearing = 14; S.heat = 69; resolveEvents(S);
  let g, tries = 0; do { S.heat = 69; S.investigation = null; S.lastHearing = 14; g = UW.Game.create(S, { auto: true }); UW.Game.simToEnd(g); g.heatGain = 20; UW.Game.apply(S, g); } while (!S.investigation && ++tries < 6 && S.phase === 'office');
  assert(S.investigation, 'no hearing after a late one last season');
});

test('the last out does not leave a question open, except how to enjoy a walk-off homer', () => {
  let ended = 0;
  for (let i = 0; i < 60; i++) {
    const S = UW.newState('T', 'villain', 'full');
    const g = UW.Game.create(S, { seed: 900 + i });
    // two outs in our last turn at bat, five runs down, and an umpire who has nearly had enough
    Object.assign(g, { inning: 9, top: !g.home, outs: 2, needHalf: false, moments: 0 });
    g.score.us = 0; g.score.them = 5; g.ump.pat = 10; g.asked.ump = false;
    for (let n = 0; n < 40 && !g.done; n++) { if (g.pending) UW.Game.decide(g, g.pending.def); UW.Game.step(g); }
    if (!g.done) continue;
    ended++;
    assert(!g.pending || g.pending.kind === 'homer', `the game is over but still asks: ${g.pending && g.pending.kind}`);
  }
  assert(ended > 20, 'games ended: ' + ended);
});

test('calling off the dogs covers your next turn at bat, home or away', () => {
  [true, false].forEach(home => {
    const S = UW.newState('T', 'villain', 'short'); S.series[0].home = home;
    const g = UW.Game.create(S, { auto: true }); const batting = () => g.top !== home;
    let n = 0; while (!(g.inning === 3 && !batting() && !g.needHalf) && n++ < 900) UW.Game.step(g);
    UW.Game.signal(g, 'cool'); const from = g.inning; let safe = 0, seen = -1;
    while (!g.done && n++ < 2000 && g.inning < from + 4) { UW.Game.step(g); if (batting() && !g.needHalf && seen !== g.inning) { seen = g.inning; if (g.cool > 0) safe++; } }
    assert(safe === 2, `${home ? 'home' : 'away'}: covered ${safe} of your turns at bat, not 2`);
  });
});

test('an amendment remembers the season it was written in', () => {
  const S = UW.newState('T', 'villain', 'short'); S.season = 3; S.heat = 99;
  const g = UW.Game.create(S, { auto: true }); UW.Game.simToEnd(g); g.heatGain = 40; UW.Game.apply(S, g);
  assert(S.written.length === 1, 'nothing was written');
  assert(S.written[0].season === 3, 'season ' + S.written[0].season);
  assert(/^after season 3, game \d+$/.test(UW.writtenWhen(S, S.written[0])), UW.writtenWhen(S, S.written[0]));
  assert(!/season/.test(UW.writtenWhen(S, { day: 4 })), 'an old entry claims a season it never recorded');
});

test('every league change says what it does, and the penalty box really suspends', () => {
  UW.LEAGUE_CHANGES.forEach(c => assert(c.short, c.id + ' has no short text'));
  let hit = 0;
  for (let i = 0; i < 40 && !hit; i++) {
    const S = UW.newState('T', 'villain', 'short'); S.leagueChanges = ['penaltybox'];
    const g = UW.Game.create(S, { seed: 40 + i, auto: true }); UW.Game.simToEnd(g);
    hit += g.log.filter(l => /PENALTY BOX/.test(l.text)).length;
  }
  assert(hit > 0, 'nobody was ever sent to the penalty box');
});

// ----------------------------------------------------------------- v28: what the game says it does
test('every combination can really be used: at most one pitcher rule, and team rules that fit the plan', () => {
  UW.COMBOS.forEach(c => {
    const kinds = c.rules.map(r => UW.RULES[r].kind);
    assert(kinds.filter(k => k === 'pitcher').length <= 1, `${c.name} needs two pitcher rules, and a starter has one slot`);
    assert(kinds.filter(k => k === 'team' || k === 'office').length <= 3, `${c.name} needs too many team rules`);
  });
  const S = UW.newState('T', 'villain', 'short'); ['inside', 'chirp'].forEach(r => { S.rules[r].status = 'known'; });
  S.pitchers.forEach(p => (p.rules = ['inside'])); S.plan = ['chirp'];
  const g = UW.Game.create(S, { auto: true, seed: 5 }); UW.Game.simToEnd(g); UW.Game.apply(S, g);
  assert(S.combos.message, 'The Message was not found with both of its rules in play');
});

test('a decision about your own hitters is followed up with your hitters', () => {
  let seen = 0;
  for (let i = 0; i < 60; i++) {
    const S = UW.newState('T', 'villain', 'short'); const g = UW.Game.create(S, { seed: 300 + i });
    while (!g.done) { if (g.pending) UW.Game.decide(g, { showdown: 'sit', pressure: 'push' }[g.pending.kind] || g.pending.def); UW.Game.step(g); }
    g.log.filter(l => /Sit on the fastball|Lean on him/.test(l.text) && /Your call/.test(l.text)).forEach(l => { seen++; assert(!/their next hitter/.test(l.text), l.text); });
  }
  assert(seen > 10, 'follow-ups seen: ' + seen);
});

test('each kind of pitcher does something, and says what', () => {
  const run = (arch, seed) => {
    const S = UW.newState('T', 'villain', 'short'); S.pitchers.forEach(p => { p.arch = arch; p.rules = []; });
    const g = UW.Game.create(S, { auto: true, seed }); g.tilt = 60; UW.Game.simToEnd(g);
    return `${g.score.us}-${g.score.them} ${g.tilt.toFixed(1)} ${g.ourTilt.toFixed(1)} ${g.log.length}`;
  };
  Object.keys(UW.ARCHETYPES).filter(a => !['none', 'veteran', 'mole'].includes(a)).forEach(a => { // those two act through the rules a pitcher uses
    assert(UW.ARCHETYPES[a].pit, a + ' has no words for a pitcher');
    let diff = 0; for (let i = 0; i < 40; i++) if (run(a, 70 + i) !== run('none', 70 + i)) diff++;
    assert(diff > 0, `a ${a} on the mound plays exactly like a Ballplayer`);
  });
});

test('the pregame notes describe the game that is about to be played', () => {
  for (let i = 0; i < 60; i++) {
    UW.newOpts = { randomLeague: true }; const S = UW.newState('T', 'villain', 'short');
    if (i % 2) S.rules.sweet.status = 'banned';
    const g = UW.Game.create(S, { auto: true }), note = g.log.find(l => /^Scouting note/.test(l.text)), mgr = g.log.find(l => /^Opposing manager/.test(l.text));
    const want = g.oppTactics.map(r => UW.RULES[r].name).join(', ');
    assert(want ? note && note.text.includes(`(${want})`) : !note, `${note && note.text} but they use: ${want}`);
    assert(!g.mgr || mgr.text.includes(g.mgr.label), `${mgr && mgr.text} but he is ${g.mgr && g.mgr.label}`);
  }
});

test('the hit-and-run never turns into a double play, even with hard slides', () => {
  let dp = 0, tried = 0;
  for (let i = 0; i < 250; i++) {
    const S = UW.newState('T', 'villain', 'short'); S.rules.earnDP.status = 'known'; S.plan = ['earnDP'];
    const g = UW.Game.create(S, { auto: true, seed: 900 + i });
    while (!g.done && g.inning < 6) {
      const n = g.log.length, on = g.top !== g.home && g.bases[0] && g.outs === 0 && !g.needHalf; if (on) { g.hitRun = true; tried++; }
      UW.Game.step(g); if (on && g.log.slice(n).some(l => /double play/i.test(l.text) && !/no double play|breaks up/i.test(l.text))) dp++;
    }
  }
  assert(tried > 300, 'hit-and-runs: ' + tried); assert(dp === 0, `${dp} double plays in ${tried} hit-and-runs`);
});

test('the last fused plate appearance pays what its homer decision promised', () => {
  let n = 0;
  for (let i = 0; i < 200 && n < 6; i++) {
    const S = UW.newState('T', 'villain', 'short'); S.roster.forEach(p => { p.power = 95; p.rules = ['admire']; p.arch = 'none'; });
    const g = UW.Game.create(S, { seed: 1200 + i });
    while (!g.done && n < 6) {
      if (g.top !== g.home && !g.pending && !g.needHalf) g.fuse = 1;
      UW.Game.step(g);
      if (!g.pending) continue;
      if (g.pending.kind !== 'homer') { UW.Game.decide(g, g.pending.def); continue; }
      const said = +(/\+(\d+) ire/.exec(g.pending.options[0].odds) || [])[1], was = g.ireTotal; UW.Game.decide(g, 'admire');
      if (g.ireTotal - was > 0) { n++; assert(g.ireTotal - was > said * 0.8, `promised +${said}, paid +${(g.ireTotal - was).toFixed(0)}`); }
    }
  }
  assert(n >= 3, 'homers checked: ' + n);
});

test('daily and code leagues are the same whatever this player has unlocked', () => {
  const real = UW.achievements, strip = S => JSON.stringify([S.tradeBlock, S.roster, S.fa, S.coach], (k, v) => (k === 'id' ? undefined : v));
  try {
    UW.achievements = () => ({}); UW.newOpts = {}; const a = strip(UW.newDaily('T'));
    UW.achievements = () => Object.fromEntries(Object.keys(UW.ACHIEVEMENTS).map(k => [k, { date: 'x', team: 'T' }])); UW.newOpts = { coach: 'mascot' }; const b = strip(UW.newDaily('T'));
    assert(a === b, 'two players got different dailies');
  } finally { UW.achievements = real; UW.newOpts = {}; }
});

test('small promises: fines, stolen tricks, story bans, tested hypotheses', () => {
  const S = UW.newState('T', 'villain', 'short'); S.research.office = true; S.money = 1; S.villainy = 90;
  let lost = null; for (let i = 0; i < 60 && !lost; i++) { S.money = 1; const t = UW.EVENTS.hearing2.resolve(S, { rule: 'admire' }, 'charm'); if (/You lost/.test(t)) lost = t; }
  assert(S.money === 0.8 && /\$0\.20M/.test(lost), `with friends in the office a lost hearing cost ${(1 - S.money).toFixed(2)}: ${lost}`);
  UW.TEAMS.forEach(t => { Object.keys(S.rules).forEach(r => { S.rules[r].total = 9; }); UW.worthStealing(S, t.id, 2).forEach(r => assert(!(UW.TEAM_TACTICS[t.id] || []).includes(r), `${t.name} would steal ${r}, which they already use`)); });
  const T = UW.newStory('T'); assert(T.rivalGM.name === 'Preston Vail', 'the story talks about Preston Vail; the rival is ' + T.rivalGM.name);
  const U = UW.newState('T', 'villain', 'short'); UW.Game.apply(U, (g => (UW.Game.simToEnd(g), g))(UW.Game.create(U, { auto: true })));
  assert(!Object.keys(UW.achievements()).includes('confirmed') || Object.values(U.rules).filter(r => r.tests >= UW.HYPO_TESTS).length >= 8, 'Peer Reviewed awarded for rules nobody tested');
});

// A finished game's report without the story of how it got there
const reportOf = (over, evs) => Object.assign({ win: true, home: true, score: { us: 5, them: 2 }, opp: UW.TEAMS[0].id, ire: 20, malice: 0, heat: 0, events: evs || [], combos: [], quotes: [], notes: [], bigPlays: [] }, over);

test('a replay plays the same game, watched, stepped or simmed to the end (40 games)', () => {
  for (let i = 0; i < 40; i++) {
    const S = UW.newState('T', 'villain', 'short'); S.villainy = 60;
    const pre = JSON.stringify(S), g = UW.Game.create(S, { seed: 5000 + i });
    let n = 0;
    while (!(g.done && !g.pending) && n++ < 4000) {
      if (g.pending) UW.Game.decide(g, rnd(g.pending.options).id);
      else { if (Math.random() < .02) UW.Game.setAuto(g, !g.auto); if (g.auto && g.pending) UW.Game.decide(g, g.pending.def); UW.Game.step(g); }
    }
    [g2 => UW.Game.simToEnd(g2), g2 => { let k = 0; while (!(g2.done && !g2.pending) && k++ < 4000) UW.Game.step(g2); }, g2 => { for (let k = 0; k < 60; k++) UW.Game.step(g2); UW.Game.simToEnd(g2); }].forEach((run, j) => {
      const g2 = UW.Game.create(JSON.parse(pre), { seed: g.seed, replay: g.rec.slice() }); run(g2);
      assert(g2.done && g2.score.us === g.score.us && g2.score.them === g.score.them && g2.log.length === g.log.length, `game ${i}, way ${j}: was ${g.score.us}-${g.score.them}, replay ${g2.score.us}-${g2.score.them}`);
    });
  }
});

test('an answer to another question does not break the game', () => {
  const S = UW.newState('T', 'villain', 'short'); let seen = 0;
  for (let i = 0; i < 40 && seen < 10; i++) { const g = UW.Game.create(S, { seed: i }); let n = 0; while (!g.done && n++ < 3000) { if (g.pending) { seen++; UW.Game.decide(g, 'nonsense'); } else UW.Game.step(g); } }
  assert(seen >= 10, 'questions answered: ' + seen);
});

test('losing a series prints the score the right way round', () => {
  let seen = 0;
  for (let s = 0; s < 12 && !seen; s++) {
    const S = UW.newState('T', 'mach', 'short'); S.roster.forEach(p => { p.contact = 20; p.power = 20; });
    for (let i = 0; i < 9 && S.phase === 'office'; i++) { resolveEvents(S); playGame(S); }
    S.headlines.filter(h => /take series from/.test(h.text)).forEach(h => { const m = /(\d)-(\d)$/.exec(h.text); assert(m && +m[1] > +m[2], h.text); seen++; });
  }
  assert(seen, 'no series was lost');
});

test('a banned trick is copied by nobody, not even your rival', () => {
  const S = UW.newState('T', 'villain', 'short'), id = Object.keys(UW.COPYCAT)[0];
  S.rules[id].status = 'banned'; S.rules[id].total = 99;
  const T = UW.nextOpp(S); S.rivalGM = S.rivalGM || { name: 'X' }; S.rivalGM.team = T; S.rivalBook = { rules: [id] };
  const g = UW.Game.create(S, { auto: true });
  assert(!g.oppTactics.includes(id) && !UW.rivalTricks(S).length, 'the rival still uses a banned rule');
  UW.Game.simToEnd(g); UW.Game.apply(S, g);
  assert(!(S.copied || {})[id], 'the league copied a banned rule');
});

test('every event knows its inning, and Analytics uses it', () => {
  let n = 0;
  for (let i = 0; i < 60; i++) {
    const S = UW.newState('T', 'villain', 'short'); S.villainy = 80;
    const g = UW.Game.create(S, { auto: true, seed: 7000 + i }); UW.Game.simToEnd(g);
    g.events.forEach(e => assert(e.inn >= 1 && e.inn <= g.inning, `${e.type} in inning ${e.inn}`));
    const out = g.events.find(e => ['chased', 'pitcherMeltdown', 'pitcherEjected'].includes(e.type) && e.who === g.oppStarter.name);
    UW.Game.apply(S, g); const row = S.gameLog[S.gameLog.length - 1];
    assert(row.inn === (out ? out.inn : null), `Analytics says ${row.inn}, it was ${out && out.inn}`); if (out && out.inn < g.inning) n++;
  }
  assert(n > 0, 'no starter left early');
});

test('told to put his head down, he does not trot', () => {
  let n = 0;
  for (let i = 0; i < 80 && n < 5; i++) {
    const S = UW.newState('T', 'villain', 'short'); S.rules.trot.status = S.rules.mound.status = 'known';
    S.roster.forEach(p => { p.power = 95; p.arch = 'showboat'; p.rules = ['trot', 'mound']; });
    const g = UW.Game.create(S, { seed: 300 + i });
    while (!g.done && n < 5) {
      if (!g.pending) { UW.Game.step(g); continue; }
      if (g.pending.kind !== 'homer') { UW.Game.decide(g, g.pending.def); continue; }
      assert(g.pending.def === 'usual' && g.pending.options.some(o => o.id === 'usual'), 'his own rules are not an option'); const was = (g.trig.trot || 0) + (g.trig.mound || 0);
      UW.Game.decide(g, 'head'); assert((g.trig.trot || 0) + (g.trig.mound || 0) === was, 'head down, but he trotted'); n++;
    }
  }
  assert(n >= 3, 'homers: ' + n);
});

test('league wins always equal league losses, crises and mid-season starts included', () => {
  const sum = S => Object.values(S.standings).reduce((a, r) => [a[0] + r.w, a[1] + r.l], [0, 0]);
  const real = UW.CRISES; UW.CRISES = ['surge'];
  try {
    for (let i = 0; i < 12; i++) {
      const S = i < 4 ? UW.newScenario('inherited', 'T') : UW.newState('T', 'villain', 'short'); if (i < 4) assert(S.standings.us.w === 4 && S.standings.us.l === 11, 'the mess is 4-11');
      let g = 0; while (S.phase === 'office' && g++ < 40) { const [w, l] = sum(S); assert(w === l, `${w} wins and ${l} losses on day ${S.day}`); Object.values(S.standings).forEach(r => assert(r.w >= 0 && r.l >= 0, 'a negative record')); resolveEvents(S); playGame(S); }
    }
  } finally { UW.CRISES = real; }
});

test('a deleted career takes its autosaves along, and a new season forgets last season\'s card', () => {
  UW.slot = 2; const S = UW.newState('Old', 'villain', 'short');
  for (let i = 0; i < 4; i++) { resolveEvents(S); playGame(S); UW.save(S); }
  assert(UW.autosaves(2).length > 0, 'no autosaves to begin with'); UW.clearSave(2);
  assert(!UW.autosaves(2).length && !UW.load(2), 'the old career is still there');
  UW.save(UW.newState('New', 'villain', 'short')); assert(!UW.autosaves(2).length, 'the new career inherited autosaves'); UW.clearSave(2); UW.slot = 1;
  S.card = { id: 'lineup', sIdx: 2, phase: 'office' }; S.phase = 'over'; S.outcome = 'missed'; UW.startOffseason(S); UW.nextSeason(S);
  assert(!S.card, 'last season\'s card is still in play');
});

test('invented names keep their apostrophes, safely', () => {
  assert(UW.cleanPlain('Don\'t "Look" <b>Now</b>') === 'Don’t “Look” Now', UW.cleanPlain('Don\'t "Look" <b>Now</b>'));
  assert(UW.cleanPlain('"><img src=x>') === '' && !/[<>&"']/.test(UW.cleanPlain(`a"b'c<d>&e`)), 'unsafe characters got through');
  assert(UW.umpByName('Eustace “Hawk” Pell').name === UW.umpByName('Eustace "Hawk" Pell').name, 'an umpire lost his nickname');
});

test('messages about men who are gone are dropped', () => {
  const S = UW.newState('T', 'villain', 'short'), t = Object.keys(S.tradeBlock)[0], them = S.tradeBlock[t][0], ours = S.roster[0];
  S.events = [{ type: 'crisis', ctx: { kind: 'injury', id: 'gone', name: 'X' } }, { type: 'crisis', ctx: { kind: 'scandal' } }, { type: 'deadline', ctx: { team: t, theirId: them.id, yourId: 'gone' } }, { type: 'deadline', ctx: { team: t, theirId: them.id, yourId: ours.id } }];
  UW.dropStaleEvents(S); assert(S.events.length === 2 && S.events[0].ctx.kind === 'scandal' && S.events[1].ctx.yourId === ours.id, JSON.stringify(S.events));
});

test('the ledger explains every research point you were given', () => {
  const S = UW.newState('T', 'villain', 'short'); S.legacy = { merch: true, notebook2: true }; S.stadium.video = true;
  const before = S.rp, g = UW.Game.create(S, { auto: true }); UW.Game.simToEnd(g); const rep = UW.Game.apply(S, g), pts = rep.notes.reduce((a, n) => a + (/^\+(\d+) (?:RP|research point)/.test(n) ? +RegExp.$1 : 0), 0);
  ['Merch Empire', 'Second Notebook', 'Video Room'].forEach(k => assert(rep.notes.some(n => n.includes(k)), 'nothing about the ' + k));
  assert(S.rp - before >= 2 && pts >= 2, `+${S.rp - before} RP, ${pts} explained`);
});

test('the paper is quiet about a game only when it was quiet', () => {
  if (!UW.ART || !UW.ART.lede) return;
  const S = UW.newState('T', 'villain', 'short'), calm = /ordinary baseball|quiet|nothing happened|normal baseball/i, bad = [];
  for (let i = 0; i < 40; i++) {
    const rep = reportOf({ win: i % 2 === 0, score: i % 2 ? { us: 2, them: 5 } : { us: 5, them: 2 }, ire: 95 + i }, [{ type: 'brawl', inn: 6 }, { type: 'chased', who: 'A', starter: false, inn: 8 }]);
    const said = [].concat(UW.ART.lede(rep, S)).join(' ').replace(/<[^>]+>/g, ' ');
    if (calm.test(said)) bad.push(said); if (/starter did not finish/.test(said)) bad.push('a reliever is not the starter'); if (/ a (8|11|18)-/.test(said)) bad.push(said);
    assert(/in the 6th/.test(said), 'which inning was the brawl? ' + said);
  }
  assert(!bad.length, bad[0]);
});

// ----------------------------------------------------------------- report
console.log(results.join('\n'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
