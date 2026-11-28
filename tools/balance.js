// Headless balance check: node tools/balance.js [seasons] [short|full]
// Plays full regular seasons with different strategies and reports outcomes.
const _ls = {}; globalThis.localStorage = { getItem: k => _ls[k] || null, setItem: (k, v) => (_ls[k] = v), removeItem: k => delete _ls[k] };
require('../js/data.js');
require('../js/text.js');
require('../js/engine.js');
require('../js/events.js');
require('../js/career.js');
require('../js/extras.js');
require('../js/meta.js');
const UW = globalThis.UW;
if (process.env.BAL) Object.assign(UW.BAL, JSON.parse(process.env.BAL)); // try tuning knobs: BAL='{"early":1.5}' node tools/balance.js

const N = +process.argv[2] || 100;
const LEN = process.argv[3] || 'full';

const villainKit = S => {
  UW.RESEARCH.forEach(n => { S.research[n.id] = true; n.unlocks.forEach(r => { if (S.rules[r].status === 'locked') S.rules[r].status = 'known'; }); });
  const R = S.roster;
  const give = (p, ...rs) => (p.rules = rs.filter(r => UW.usable(S, r)));
  give(R[0], 'sweet', 'umpire'); give(R[1], 'sweet', 'mound'); give(R[2], 'admire', 'mound');
  give(R[3], 'admire', 'sweet'); give(R[4], 'umpire', 'sweet'); give(R[5], 'bunt', 'sweet');
  give(R[6], 'sweet', 'bunt'); give(R[7], 'admire', 'sweet'); give(R[8], 'sweet', 'bunt');
  S.pitchers[0].rules = ['inside'].filter(r => UW.usable(S, r));
  S.pitchers[1].rules = ['stare'].filter(r => UW.usable(S, r));
  S.pitchers[2].rules = ['rosin'].filter(r => UW.usable(S, r));
  S.plan = ['chorus', 'chirp', 'story'].filter(r => UW.usable(S, r));
};

// A typical player: researches whenever it can afford something, and fills empty rule slots
// with what it knows (a batter rule per hitter, a pitcher rule each, three team tactics).
const learner = S => {
  const open = UW.RESEARCH.filter(n => !S.research[n.id] && (!n.req || n.req.every(r => S.research[r]))).sort((a, b) => a.cost - b.cost);
  if (open[0] && S.rp >= open[0].cost) UW.doResearch(S, open[0].id);
  const known = kind => Object.keys(UW.RULES).filter(id => UW.RULES[id].kind === kind && UW.usable(S, id));
  const bat = known('batter'), pit = known('pitcher'), team = known('team').concat(known('office'));
  S.roster.forEach((p, i) => { if (bat.length && p.rules.length < 2) { const r = bat[(i + p.rules.length) % bat.length]; if (!p.rules.includes(r)) p.rules.push(r); } });
  S.pitchers.forEach((p, i) => { if (pit.length && !p.rules.length) p.rules = [pit[i % pit.length]]; });
  team.forEach(id => { if (S.plan.length < 3 && !S.plan.includes(id)) S.plan.push(id); });
};

const STRATS = {
  clean: { phil: 'villain', setup: S => { UW.allPlayers(S).forEach(p => (p.rules = [])); S.plan = []; } },
  starter: { phil: 'villain', setup: () => {} },
  learner: { phil: 'villain', setup: learner, every: true },
  villain: { phil: 'villain', setup: villainKit, every: true }
};

for (const [name, st] of Object.entries(STRATS).filter(([k]) => !process.env.ONLY || process.env.ONLY.split(',').includes(k))) {
  const acc = { w: 0, l: 0, rs: 0, ra: 0, ire: 0, heat: 0, malice: 0, bans: 0, brawls: 0, ret: 0, chased: 0, combos: 0, games: 0, playoffs: 0, nem: 0, copied: 0, inv: 0 };
  for (let s = 0; s < N; s++) {
    for (const k in _ls) delete _ls[k]; // every simulated career starts like a new player: no achievements or unlocks carried over
    const S = UW.newState('Test', st.phil, LEN);
    st.setup(S);
    while (S.phase === 'office') {
      while (S.events.length) UW.resolveEvent(S, UW.EVENTS[S.events[0].type].options(S, S.events[0].ctx || {})[0].id);
      const g = UW.Game.create(S, { auto: true });
      UW.Game.simToEnd(g);
      const rep = UW.Game.apply(S, g);
      acc.games++;
      g.win ? acc.w++ : acc.l++;
      acc.rs += g.score.us; acc.ra += g.score.them; acc.ire += rep.ire; acc.heat += rep.heat; acc.malice += g.malice;
      if (rep.ban) acc.bans++;
      if (rep.investigation) acc.inv++;
      acc.brawls += g.events.filter(e => e.type === 'brawl').length;
      acc.ret += g.events.filter(e => e.type === 'retaliation').length;
      acc.chased += g.events.filter(e => e.type === 'chased' || e.type === 'pitcherMeltdown').length;
      acc.combos += rep.combos.length;
      if (st.every) st.setup(S);
    }
    if (S.phase === 'playoffs') acc.playoffs++;
    acc.nem += UW.TEAMS.reduce((a, t) => a + S.opps[t.id].starters.filter(x => x.nemesis).length, 0);
    acc.copied += Object.keys(S.copied).length;
  }
  const f = x => (x / acc.games).toFixed(2);
  const per = x => (x / N).toFixed(1);
  console.log(`${name.padEnd(8)} win%=${(acc.w / acc.games * 100).toFixed(1)} RS=${f(acc.rs)} RA=${f(acc.ra)} malice/g=${f(acc.malice)} ire/g=${f(acc.ire)} heat/g=${f(acc.heat)} ` +
    `| per season: bans=${per(acc.bans)} hearings=${per(acc.inv)} combos=${per(acc.combos)} nemeses=${per(acc.nem)} copycats=${per(acc.copied)} ` +
    `| brawls/g=${f(acc.brawls)} retal/g=${f(acc.ret)} chased/g=${f(acc.chased)} playoff%=${(acc.playoffs / N * 100).toFixed(0)}±${Math.round(196 * Math.sqrt(Math.max(.0001, acc.playoffs / N * (1 - acc.playoffs / N)) / N))}`);
}

const S = UW.newState('Test', 'villain', LEN);
const t0 = Date.now();
const pr = UW.project(S, 30);
console.log(`projection (30 sims): ${Date.now() - t0}ms`, JSON.stringify(pr));
