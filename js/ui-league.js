// Unwritten — the League and Team screens (analytics, standings, clubhouse, market, arms race, career,
// offseason) and the between-game screens (postgame, season's end). Split out of ui.js (v18).
// The functions are unchanged; ui.js hands them the current state and its shared helpers each call.
var UW = globalThis.UW = globalThis.UW || {};

UW.UISCREENS = function ({ S, R, U, esc, archHTML, meter, rt, pct, lastReplay }) {
  const whole = s => String(s || '').replace(/(\d)-(?=\d)/g, '$1\u2060-\u2060'); // a score like 5-2 never breaks across two lines
  function achLine(id) {
    const a = UW.ACHIEVEMENTS[id] || { name: ((UW.SCENARIOS[id.replace('scn_', '')] || {}).name || id) + ' (scenario)', desc: 'Scenario complete' };
    return `<div>🏆 <b>${esc(a.name)}</b> — ${esc(a.desc)}${a.unlocks ? ` <span class="pen">Unlocks ${esc(UW.ARCHETYPES[a.unlocks].name)} in free agency</span>` : ''}</div>`;
  }  function clipsHTML(tag) {
    const list = UW.BCAST.clipsFor ? UW.BCAST.clipsFor(tag) : [];
    if (!list.length) return '';
    return `<h3 class="mt">Tape room <span class="muted small">clips from tonight's broadcast</span></h3><div class="clips-row">${list.map((c, i) => `<figure class="clip-fig"><video src="${esc(c.url)}" muted loop playsinline preload="metadata" onmouseenter="this.play()" onmouseleave="this.pause()"></video>
      <figcaption>${esc(c.label)} <a class="tiny-link" href="${esc(c.url)}" download="unwritten-${esc(tag)}-${i + 1}.webm">Save clip</a></figcaption></figure>`).join('')}</div>`;
  }  function farmHTML() {
    if (!(S.farm || []).length || UW.isOff(S, 'farm')) return '';
    return `<div class="card mt"><h3>The farm <span class="muted small">prospects develop every game; their personality is shaped by your identity</span></h3>
      <div class="fit"><table class="stack farm"><tr><th>Prospect</th><th>Age</th><th>Con/Pow/Spd</th><th>Ceiling</th><th>Becomes</th><th>Replace</th><th></th></tr>
      ${S.farm.map(p => `<tr><td class="head">${UW.FX.playerFace(p, 22)} ${esc(p.name)}</td><td class="num" data-l="Age">${p.age}</td><td data-l="Con/Pow/Spd">${rt(p.contact)}/${rt(p.power)}/${rt(p.speed)}</td>
        <td data-l="Ceiling">${'★'.repeat(p.potential)}</td><td class="small" data-l="Becomes">${S.identity ? `<span class="pen">${UW.IDENTITIES[S.identity].name} mold</span>` : '<span class="muted">not yet known</span>'}</td>
        <td data-l="Replace"><select id="fm-${esc(p.id)}" aria-label="Player ${esc(p.name)} replaces">${S.roster.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></td>
        <td><button class="tiny" data-act="promote" data-id="${esc(p.id)}">Call up</button></td></tr>`).join('')}</table></div></div>`;
  }  function insight(L, rs) {
    if (!L.length) return '';
    const share = L.reduce((a, x) => a + x.malice, 0) / Math.max(1, L.reduce((a, x) => a + x.runs, 0));
    const top = rs[0] ? UW.RULES[rs[0].id].name : null;
    const note = share >= 0.3 ? `${Math.round(share * 100)}% of our runs are malice. The system works.` : share >= 0.12 ? `${Math.round(share * 100)}% malice. ${top ? top + ' is carrying us.' : 'Push harder.'}` : 'We\'re basically just playing baseball. Unacceptable.';
    return `<div class="margin-note">${esc(note)}</div>`;
  }  function leadersHTML() {
    const bat = S.roster.filter(p => p.stats.pa > 0);
    const top = (f, label, fmt) => { const p = bat.slice().sort((a, b) => f(b) - f(a))[0]; return p && f(p) > 0 ? `<li>${UW.FX.playerFace(p, 38)}<span><small>${label}</small><b>${esc(p.name)}</b></span><strong>${fmt(f(p))}</strong></li>` : ''; };
    const R0 = S.records || {}, need = Math.min(16, Math.max(...bat.map(p => p.stats.pa), 1)); // early on, whoever has batted most qualifies
    return `<div class="card"><h3>Team leaders</h3>
        ${bat.length ? '' : '<div class="small muted">Nobody has batted yet this season.</div>'}<ul class="leadlist">${top(p => p.stats.ire, 'Ire generated', v => Math.round(v))}
        ${top(p => p.stats.hr, 'Home runs', v => v)}
        ${top(p => p.stats.pa >= need ? p.stats.h / Math.max(1, p.stats.pa - p.stats.bb) : 0, 'Average', v => v.toFixed(3).replace(/^0/, ''))}
        ${top(p => p.stats.hbp || 0, 'Hit by retaliation', v => v)}</ul>
      </div>
      <div class="card mt"><h3>Franchise records</h3>
        ${bigStats([[R0.maliceGame || 0, 'malice runs in a game'], [R0.maliceSeason || 0, 'malice runs in a season'], [R0.winsSeason || 0, 'wins in a season'], [R0.bansSeason || 0, 'rules banned in a season']])}
      </div>
      ${(S.awards || []).length ? `<div class="card mt"><h3>Season awards</h3>${S.awards.slice().reverse().map(a => `<div class="awards"><span class="aw-s">Season ${a.season}</span>
          ${[['MVP', a.mvp, 'champion'], ['Villain of the Year', a.voty, 'villain100'], ['Cy Young', a.cy, 'confirmed']].map(([k, w]) => `<div class="aw ${w.ours ? 'ours' : ''}"><small>${k}</small><b>${esc(w.name)}</b><span>${w.ours ? 'Yours' : esc(w.team || '')}</span></div>`).join('')}</div>`).join('')}</div>` : ''}`;
  }
  // The wall (v28): everyone who left after three seasons, or forty rules, in a frame
  function wallHTML() {
    const L = (S.wall || []).slice().sort((x, y) => y.trig - x.trig);
    return L.length ? `<div class="card mt"><h3>The wall <span class="muted small">they did this for you, and then they left</span></h3><div class="wall">${L.slice(0, 12).map(w => `<figure><div class="wl-pic">${UW.FX.playerFace({ id: w.name, name: w.name, arch: w.arch }, 58, '#b8241b')}</div><figcaption><b>${esc(w.name)}</b><span>${UW.ARCHETYPES[w.arch] ? esc(UW.ARCHETYPES[w.arch].name) : 'Ballplayer'}</span><span>${w.trig} rules in ${w.seasons} season${w.seasons === 1 ? '' : 's'}</span></figcaption></figure>`).join('')}</div>${L.length > 12 ? `<div class="small muted mt">And ${L.length - 12} more.</div>` : ''}</div>` : '';
  }  function reelHTML() {
    const season = String(S.season || 1), list = (UW.BCAST.clips || []).filter(c => { const [se, , id] = c.tag.split('-'); return se === season && id === S.cid; });
    if (!list.length) return '';
    return `<div class="card mt reelcard"><h3>The season on tape <span class="muted small">${list.length} clip${list.length === 1 ? '' : 's'} from this season's broadcasts</span></h3>
      <div class="reel"><video class="reel-player" muted playsinline controls data-reel='${esc(JSON.stringify(list.map(c => ({ u: c.url, l: c.label, g: c.tag.split('-')[1] }))))}'></video><div class="reel-cap" aria-live="polite"></div></div></div>`;
  }  function tradesHTML() {
    const closed = S.phase !== 'office' || S.deadlinePassed;
    return `<h2 style="margin-top:28px">Trade block</h2>
      <p class="small muted" style="margin-top:-4px">${closed ? '<b>The trade deadline has passed.</b> ' : `Deadline after game ${Math.floor(UW.totalGames(S) * 2 / 3)}. `}Teams that hate you charge a “rivalry tax.” At 80+ rivalry they won't take your calls.</p>
      <div class="card"><div class="fit"><table class="trades"><tr><th>Team</th><th>Player</th><th>Ratings</th><th>Archetype</th><th>Age</th><th>Salary</th><th>For</th><th></th></tr>
      ${UW.TEAMS.map(t => (S.tradeBlock[t.id] || []).map(p => {
        const list = p.kind === 'bat' ? S.roster : S.pitchers;
        const ratings = p.kind === 'bat' ? `${rt(p.contact)}/${rt(p.power)}/${rt(p.speed)}` : `${rt(p.stuff)}/${rt(p.control)}`;
        return `<tr><td class="small who">${UW.ART.crest(t, 22)}<span>${esc(t.name)}<br><span class="muted">rivalry ${Math.round(S.opps[t.id].rivalry)}</span></span></td><td class="who">${UW.FX.playerFace(p, 26, t.color)}<span>${esc(p.name)}</span></td><td data-l="${p.kind === 'bat' ? 'Con/Pow/Spd' : 'Stuff/Ctl'}">${ratings}</td><td class="ar">${UW.ART.archArt(p.arch, 24)}${archHTML(p)}</td>
          <td class="num" data-l="Age">${p.age}</td><td class="num" data-l="Salary">${U.money(p.salary)}</td>
          <td data-l="For"><select id="tr-${esc(p.id)}" aria-label="Player to offer for ${esc(p.name)}">${list.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></td>
          <td><button class="tiny ghost" data-act="quote" data-id="${esc(p.id)}" ${closed ? 'disabled' : ''}>Ask</button></td></tr>`;
      }).join('')).join('')}</table></div></div>`;
  }
  function analyticsHTML() {
    const L = (S.gameLog || []).filter(x => x.season === (S.season || 1));
    const all = S.gameLog || [];
    if (!all.length) return '<h2>Malice Analytics</h2>' + UW.ART.empty('chart', 'Play some games. The data will come.');
    const runs = L.reduce((a, x) => a + x.runs, 0), mal = L.reduce((a, x) => a + x.malice, 0);
    const avgIre = L.length ? Math.round(L.reduce((a, x) => a + x.ire, 0) / L.length) : 0;
    const broke = L.filter(x => x.broke).length, share = runs ? Math.round(mal / runs * 100) : 0;
    const rs = Object.entries(S.ruleStats || {}).filter(([id, x]) => UW.RULES[id] && x.games >= 2).map(([id, x]) => ({ id, v: x.malice / x.games, ire: x.ire / x.games, g: x.games })).sort((a, b) => b.v - a.v).slice(0, 8);
    // The charts are laid out in HTML, so their labels stay the same size on a phone as on a desk.
    const step = m => [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find(s => m / s <= 4) || 1000;
    const axis = m => { const s = step(m), top = Math.ceil(m / s) * s; return { top, ticks: Array.from({ length: Math.round(top / s) + 1 }, (_, i) => i * s) }; };
    const yAxis = a => a.ticks.map(v => `<span class="yt" style="bottom:${v / a.top * 100}%"><em>${v}</em></span>`).join('');
    const nameOf = id => (UW.teamById(id) ? UW.teamById(id).name : id), slate = (S.series || []).map((s, i) => ({ opp: s.opp, from: i * 3 + 1, n: 3 }));
    // chart 1: every game of the season in its slot, malice runs stacked on the rest
    const N = Math.max(slate.length * 3, ...L.map(x => x.day)), extra = N - slate.length * 3, late = L.find(x => x.day > slate.length * 3);
    if (extra > 0) slate.push({ opp: late ? late.opp : '', from: N - extra + 1, n: extra });
    const byDay = {}; L.forEach(x => { byDay[x.day] = x; });
    const ry = axis(Math.max(4, ...L.map(x => x.runs))), best = L.length ? L.reduce((a, x) => (x.runs > a.runs ? x : a)) : null;
    const col = d => {
      const x = byDay[d]; if (!x) return '<div class="gc"></div>';
      const other = Math.max(0, x.runs - x.malice);
      return `<div class="gc" data-tip="Game ${x.day} vs ${esc(nameOf(x.opp))}: ${x.win ? 'won' : 'lost'} ${x.runs}-${x.ra}. ${x.malice.toFixed(1)} runs from malice${x.broke ? '. Broke their starter' : ''}.">
        ${x.broke ? '<b class="ko" aria-hidden="true"></b>' : ''}${x === best ? `<em class="cap">${x.runs}</em>` : ''}${x.malice > .05 ? `<i class="m" style="height:${x.malice / ry.top * 100}%"></i>` : ''}${other > .05 ? `<i class="o" style="height:${other / ry.top * 100}%"></i>` : ''}${x.runs ? '' : '<i class="z"></i>'}</div>`;
    };
    const cells = f => Array.from({ length: N }, (_, i) => f(i + 1)).join('');
    const season = `<div class="ch-season" style="--n:${N}" role="img" aria-label="Runs per game, split into malice runs and other runs, with wins and losses. The game log below has every number.">
        <div class="plot">${yAxis(ry)}<div class="gcs">${cells(col)}</div></div>
        <div class="wl">${cells(d => { const x = byDay[d]; return `<span class="${x ? (x.win ? 'w' : 'l') : ''}">${x ? (x.win ? 'W' : 'L') : ''}</span>`; })}</div>
        <div class="opps">${slate.map(s => `<span style="grid-column: ${s.from} / span ${s.n}" class="${byDay[s.from] ? '' : 'later'}">${s.opp && UW.teamById(s.opp) ? UW.ART.crest(UW.teamById(s.opp), 20) : ''}<em>${esc(nameOf(s.opp))}</em></span>`).join('')}</div></div>`;
    // chart 2: rule efficiency
    const maxV = Math.max(.1, ...rs.map(r => r.v));
    const rule = rs.map(r => `<div class="rb" data-tip="${esc(UW.RULES[r.id].name)}: ${r.v.toFixed(2)} malice runs per game used (${r.g} games, ${Math.round(r.ire)} ire a game)"><span class="nm">${UW.ART.icon(r.id, '#5b5246')}<span>${esc(UW.RULES[r.id].name)}</span></span><span class="tr"><i style="width:${Math.max(.6, r.v / maxV * 100)}%"></i></span><b>${r.v.toFixed(2)}</b></div>`).join('');
    // chart 3: ire against runs, this season over the ones before it
    const past = all.filter(x => x.season !== (S.season || 1)).slice(-90), ix = axis(Math.max(50, ...past.concat(L).map(x => x.ire))), iy = axis(Math.max(4, ...past.concat(L).map(x => x.runs)));
    const dot = (x, cls) => `<i class="dot ${cls}" style="left:${x.ire / ix.top * 100}%;bottom:${x.runs / iy.top * 100}%" data-tip="${cls === 'old' ? `Season ${x.season}, game` : 'Game'} ${x.day}: ${x.ire} ire, ${x.runs} run${x.runs === 1 ? '' : 's'} (${x.malice.toFixed(1)} from malice)"></i>`;
    const pitchers = [];
    UW.TEAMS.forEach(t => S.opps[t.id].starters.forEach(sp => { if (sp.hist.faced) pitchers.push({ sp, t }); }));
    pitchers.sort((a, b) => (b.sp.hist.chased + b.sp.hist.ejected) - (a.sp.hist.chased + a.sp.hist.ejected));
    return `<h2>Malice Analytics <span class="muted small">Season ${S.season || 1}</span></h2>
      <div class="tiles">
        <div class="tile"><div class="k">Malice runs</div><div class="v" data-count="${mal.toFixed(1)}">${mal.toFixed(1)}</div><div class="x">${L.length > 1 ? UW.ART.spark(L.map(x => x.malice), 120, 22, '#c2281d') : ''}</div></div>
        <div class="tile"><div class="k">Share of all runs</div><div class="v">${share}%</div><div class="x"><span class="split" aria-hidden="true"><i style="flex:${Math.max(0, mal)}"></i><i style="flex:${Math.max(.01, runs - mal)}"></i></span></div></div>
        <div class="tile"><div class="k">Ire per game</div><div class="v" data-count="${avgIre}">${avgIre}</div><div class="x">${L.length > 1 ? UW.ART.spark(L.map(x => x.ire), 120, 22, '#c2281d') : ''}</div></div>
        <div class="tile"><div class="k">Starters broken</div><div class="v">${broke}/${L.length}</div><div class="x"><span class="pips" aria-hidden="true">${L.slice(-30).map(x => `<i class="${x.broke ? 'on' : ''}"></i>`).join('')}</span></div></div>
      </div>
      <div class="printout mt"><h3>Runs per game: from malice vs everything else</h3>${insight(L, rs)}
        <div class="legend small"><span><i class="m"></i>Malice runs</span><span><i class="o"></i>Other runs</span><span><i class="z"></i>Shut out</span><span><b class="ko"></b>Broke their starter</span></div>
        ${L.length ? season : UW.ART.empty('chart', 'No games this season yet.')}</div>
      <div class="grid g2 mt">
        <div class="printout"><h3>Which rules make runs <span class="muted small">malice runs per game used</span></h3>
          ${rs.length ? `<div class="ch-rules">${rule}</div>` : '<div class="small muted">Not enough data yet.</div>'}</div>
        <div class="printout"><h3>Ire vs runs <span class="muted small">one dot per game</span></h3>
          ${past.length ? '<div class="legend small"><span><i class="dk m"></i>This season</span><span><i class="dk p"></i>Earlier seasons</span></div>' : ''}
          <div class="ch-dots" role="img" aria-label="Scatter of ire generated against runs scored"><div class="yl">runs scored</div><div class="plot">${yAxis(iy)}${past.map(x => dot(x, 'old')).join('')}${L.map(x => dot(x, '')).join('')}</div>
            <div class="xt">${ix.ticks.map(v => `<em style="left:${v / ix.top * 100}%">${v}</em>`).join('')}</div><div class="xl">ire generated</div></div></div>
      </div>
      <div class="printout mt"><h3>Where the ire came from <span class="muted small">ire in each game, series by series</span></h3>
        ${L.length ? UW.ART.ireHeatmap(L, slate) : UW.ART.empty('chart', 'No games this season yet.')}</div>
      <details class="card mt"><summary><b>The pitchers you've broken</b> (table)</summary>
        <table><tr><th>Pitcher</th><th>Team</th><th>Faced</th><th>Chased</th><th>Ejected</th><th>Hit your guys</th><th></th></tr>
        ${pitchers.slice(0, 12).map(({ sp, t }) => `<tr><td>${esc(sp.name)}${sp.ace ? ' ★' : ''}</td><td>${esc(t.name)}</td><td class="num">${sp.hist.faced}</td><td class="num">${sp.hist.chased}</td><td class="num">${sp.hist.ejected}</td><td class="num">${sp.hist.beaned}</td><td>${sp.nemesis ? '<span class="pen">nemesis</span>' : ''}</td></tr>`).join('')}</table></details>
      <details class="card mt"><summary><b>Game log</b> (table)</summary>
        <table><tr><th>G</th><th>Opp</th><th>Score</th><th>Ire</th><th>Malice</th><th>Broke starter</th></tr>${L.slice().reverse().map(x => `<tr><td class="num">${x.day}</td><td>${esc(UW.teamById(x.opp) ? UW.teamById(x.opp).name : x.opp)}</td><td>${x.win ? 'W' : 'L'} ${x.runs}-${x.ra}</td><td class="num">${x.ire}</td><td class="num">${x.malice.toFixed(1)}</td><td>${x.broke ? `inning ${x.inn}` : ''}</td></tr>`).join('')}</table></details>`;
  }
  function leagueHTML() {
    const rows = UW.standingsSorted(S);
    const nemeses = [];
    UW.TEAMS.forEach(t => S.opps[t.id].starters.forEach(sp => { if (sp.nemesis || sp.hist.faced) nemeses.push({ sp, t }); }));
    nemeses.sort((a, b) => UW.nemesisScore(b.sp) - UW.nemesisScore(a.sp));
    const lr = Object.entries(S.leagueResist).filter(e => e[1] >= 0.03).sort((a, b) => b[1] - a[1]);
    const top = rows[0], back = r => { const gb = ((top.w - r.w) + (r.l - top.l)) / 2; return gb <= 0 ? '–' : gb % 1 ? `${Math.floor(gb) || ''}½` : String(gb); };
    const crestOf = (id, name, size) => UW.ART.crest(id !== 'us' ? UW.teamById(id) : { id: 'us', name: name.split(' ').pop(), city: name, color: '#b8241b' }, size);
    // one line of the schedule: who, where, and a tile for each of the three games
    const series = (x, i) => {
      const res = S.results.filter(q => !q.playoff && Math.floor(q.day / 3) === i), T = UW.teamById(x.opp), w = res.filter(q => q.win).length, l = res.length - w;
      const now = i === S.sIdx && S.phase === 'office', over = res.length >= 3;
      const verdict = over ? (w === 3 ? 'Swept them' : l === 3 ? 'Swept' : w > l ? `Won ${w}–${l}` : `Lost ${w}–${l}`) : now ? (res.length ? `${w}–${l}, playing now` : 'Up next') : '';
      return `<li class="${now ? 'now' : over ? 'over' : ''}"><span class="n">${i + 1}</span>${UW.ART.crest(T, 32)}<span class="who"><b>${x.home ? 'vs' : 'at'} ${esc(T.name)}</b><small>${x.home ? 'Home' : esc(T.city)}</small></span>
        <span class="games">${[0, 1, 2].map(k => { const q = res[k]; return q ? `<span class="gm ${q.win ? 'w' : 'l'}"><b>${q.win ? 'W' : 'L'}</b> ${q.us}–${q.them}${q.malice >= 1 ? `<em title="Malice runs">${q.malice.toFixed(1)} malice</em>` : ''}</span>` : '<span class="gm"></span>'; }).join('')}</span>
        <span class="vd ${over ? (w > l ? 'good' : 'bad') : ''}">${verdict}</span></li>`;
    };
    return `<div class="grid g2 leaguepage">
      <div>
      <div class="card"><h3>Standings <button class="ghost tiny" data-act="editor">League editor</button></h3>
        <table class="stand"><tr><th></th><th>Team</th><th class="num">W</th><th class="num">L</th><th class="num" title="Games behind first place">GB</th><th title="Your last 10 games; for other teams, their games against you">Form</th></tr>
        ${rows.map((r, i) => {
          const form = r.id === 'us' ? S.results.slice(-10) : S.results.filter(x => x.opp === r.id).slice(-6).map(x => ({ win: !x.win, us: x.them, them: x.us }));
          return `<tr class="${r.id === 'us' ? 'us' : ''}"><td class="num">${i + 1}</td><td><span class="tm">${crestOf(r.id, r.name, 28)}<span>${esc(r.name)}</span></span></td><td class="num">${r.w}</td><td class="num">${r.l}</td><td class="num">${back(r)}</td><td>${UW.ART.form(form)}</td></tr>${i === 3 ? '<tr class="cut"><td colspan="6"><span>Playoff line: the top four go through</span></td></tr>' : ''}`;
        }).join('')}
        </table>
        <div class="small muted">Form: your last 10 games. For other teams, how they've done against you.</div>
      </div>
      <div class="card mt"><h3>Schedule <span class="muted small">three games a series</span></h3>
        <ol class="sched${S.series.length > 14 ? ' tight' : ''}">${S.series.map(series).join('')}</ol>
      </div>
      </div>
      <div>
        <div class="card mapcard"><h3>The league map <span class="muted small">rivalry lines glow as feuds grow</span></h3>${UW.ART.leagueMap(S)}</div>
        <div class="card mt"><h3>Rivalries</h3>
          ${UW.TEAMS.slice().sort((p, q) => S.opps[q.id].rivalry - S.opps[p.id].rivalry).map(t => `<div class="rivrow">${UW.ART.crest(t, 30)}${meter(`${t.city} ${t.name}`, S.opps[t.id].rivalry, 'tilt', S.opps[t.id].rivalry >= 40 ? 'grudge' : '')}</div>`).join('')}
          <div class="small muted">High rivalry: opponents start games tilted. With Rivalry Engineering, your ire against them is +25%.</div>
        </div>
        <div class="card mt"><h3>Pitchers who know you</h3>
          ${nemeses.length ? `<ul class="knows">${nemeses.slice(0, 8).map(({ sp, t }) => `<li>${UW.ART.moodFace(sp, Math.min(95, UW.nemesisScore(sp) * 14 + sp.hist.ejected * 30), 60, 38)}<span><b>${esc(sp.name)}</b>${sp.nemesis ? ' <span class="pen">nemesis</span>' : ''}<small>${esc(t.name)}</small></span>
            <span class="marks">${[[sp.hist.ejected, 'ejected', 'bad'], [sp.hist.chased, 'chased', ''], [sp.hist.beaned, 'hit your guys', 'hbp']].filter(x => x[0]).map(([n, w, k]) => `<i class="${k}">${w}${n > 1 ? ` ×${n}` : ''}</i>`).join('') || '<i class="none">faced you</i>'}</span></li>`).join('')}</ul>`
            : `<div class="nobody"><div aria-hidden="true">${UW.ART.vacant(64).repeat(3)}</div><div class="small muted">Nobody yet. Rattle the same pitcher often enough and his picture goes up here.</div></div>`}
        </div>
        <div class="card mt"><h3>League-wide adaptation</h3>
          ${lr.length ? `<div class="small">Every team has watched your film. These draw less ire everywhere:</div><div class="adapt">${lr.map(([t, v]) => `<span>${UW.TAGS[t].split(' (')[0]}</span><i><u style="width:${Math.min(100, v * 200).toFixed(0)}%"></u></i><b>−${pct(v)}</b>`).join('')}</div>` : '<div class="small muted">The league hasn\'t caught on yet.</div>'}
          ${Object.keys(S.copied).length ? `<div class="small mt out">Copycats: ${Object.keys(S.copied).map(id => esc(R(id).name)).join(', ')}</div>` : ''}
        </div>
      </div>
    </div>`;
  }  function clubhouseHTML() {
    const players = UW.allPlayers(S);
    const sp = Object.keys(S.sponsors || {}).filter(k => S.sponsors[k]);
    const umps = Object.entries(S.umps || {}).sort((a, b) => b[1].grudge - a[1].grudge);
    return `<div class="grid" style="grid-template-columns: minmax(0, 1fr) 320px">
      <div><div class="card"><h3>The clubhouse <span class="muted small">team morale ${Math.round(S.morale)}</span></h3>
        <div class="fit"><table class="roster"><tr><th>Player</th><th>Archetype</th><th>Mood</th><th>Age</th><th>Salary</th><th>Yrs</th><th>Rule uses</th><th>Season ire</th></tr>
        ${players.map(p => `<tr><td class="cb"><button class="linkish" data-act="pcard" data-id="${esc(p.id)}" title="Open his baseball card">${UW.FX.playerFace(p, 26)} ${esc(p.name)}</button> <span class="small muted">${p.kind === 'bat' ? esc(p.pos) : 'SP'}</span></td><td class="ar">${UW.ART.archArt(p.arch, 24)}${archHTML(p)}</td>
          <td class="md"><div class="mini" title="Mood ${Math.round(p.mood)}"><i style="width:${Math.round(p.mood)}%;background:${p.mood >= 65 ? '#3c8a4a' : p.mood >= 40 ? '#c9a227' : '#c2281d'}"></i></div></td>
          <td class="num" data-l="Age">${p.age || '?'}</td><td class="num" data-l="Salary">${U.money(p.salary || 0)}</td><td class="num" data-l="Yrs">${p.years}</td>
          <td class="num" data-l="Uses">${p.careerTrig || 0}</td><td class="num" data-l="Ire">${Math.round(p.stats.ire)}</td></tr>`).join('')}
        </table></div>
        <div class="small muted mt">Mood moves with wins, losses and how you use each player. Ballplayers hate executing rules (but may come around). Villains, Showboats and Divas sulk without the spotlight. Very unhappy players demand trades. Mood adds or subtracts a few points of contact/stuff.</div>
      </div>
      ${farmHTML()}
      <div class="card mt"><h3>Clubhouse feed</h3>${(S.feed || []).length ? S.feed.filter((f, i, a) => a.findIndex(x => x.text === f.text && x.who === f.who) === i).slice(0, 8).map(f => { const q = players.find(x => x.name === f.who); return `<div class="said">${q ? UW.FX.playerFace(q, 38) : UW.ART.umpFace(f.who, 38)}<div class="bub"><div class="small"><b>${esc(f.who)}</b> <span class="muted">game ${f.day}</span></div>${esc(f.text)}</div></div>`; }).join('') : UW.ART.empty('feed', 'Quiet so far.')}</div>
      </div>
      <div>
        <div class="card"><h3>Fans</h3>
          ${meter('Dirtbag Faithful', S.fans.faithful, 'ire', '')}
          ${meter('Traditionalist season-ticket holders', S.fans.trad, 'comp', '')}
          <div class="small muted">Both buy tickets. The Faithful love chaos; traditionalists leave when you're awful to people.</div>
        </div>
        <div class="card mt"><h3>Sponsors</h3>
          ${sp.length ? sp.map(k => `<div class="siderow sign">${UW.ART.sponsorSign(k)}<div class="small"><b>${UW.SPONSORS[k].name}</b><br>${U.money(UW.sponsorPay(S, k))} a game. ${UW.SPONSORS[k].desc}</div></div>`).join('') : '<div class="small muted">No sponsors. Nobody wants to be associated with you.</div>'}
        </div>
        <div class="card mt"><h3>Umpires who know you</h3>
          ${umps.length ? umps.map(([n, u]) => `<div class="siderow">${UW.ART.umpFace(n, 38)}<div class="small"><b>${esc(n)}</b> <span class="muted">${u.games} game${u.games === 1 ? '' : 's'}</span><div class="grudge"><span>grudge</span><div class="mini"><i style="width:${Math.max(0, Math.min(100, Math.round(u.grudge)))}%;background:#c2281d"></i></div><b>${Math.round(u.grudge)}</b></div></div></div>`).join('') : '<div class="small muted">No history yet.</div>'}
        </div>
        <div class="card mt"><h3>Your ballpark</h3>
          ${UW.ART.blueprint(S.stadium)}
          ${Object.entries(UW.STADIUM).map(([id, u], i) => { const own = (S.stadium || {})[id]; return `<div class="uprow ${own ? 'own' : ''}"><span class="no">${i + 1}</span><div class="small"><b>${u.name}</b><br>${u.desc}</div>${own ? '<span class="built">Built</span>' : `<button class="tiny" data-act="stadium" data-id="${id}" aria-label="Build ${esc(u.name)} for ${U.money(u.cost)}" ${S.money < u.cost ? 'disabled' : ''}>${U.money(u.cost)}</button>`}</div>`; }).join('')}
        </div>
        <div class="card mt"><h3>The Commissioner</h3>
          <div class="siderow vale">${UW.ART.portrait('commissioner', S.vendetta ? 'angry' : 'neutral', S.vendetta ? 'point' : 'neutral', 64)}<div class="small"><b>Vendetta level ${S.vendetta || 0}</b><span class="vend" aria-hidden="true">${Array.from({ length: Math.max(5, S.vendetta || 0) }, (_, i) => `<i class="${i < (S.vendetta || 0) ? 'on' : ''}"></i>`).join('')}</span>${S.vendetta ? `All heat +${S.vendetta * 10}%. ` : 'He has no strong feelings about you yet. '}Cools by one each offseason.</div></div>
        </div>
      </div>
    </div>`;
  }  function marketHTML() {
    const hidden = !S.faScouted;
    const left = 3 - (S.day % 3);
    return `<h2>Free Agent Market <span class="muted small">Budget ${U.money(S.money)} · new pool in ${left} game${left === 1 ? '' : 's'}</span></h2>
      <p class="small muted" style="margin-top:-4px">Prices are set by traditional scouts, who only look at the numbers. ${hidden ? '<b>Interview Free Agents</b> (office action) to see who they really are.' : ''}</p>
      <div class="fa-cards">
        ${S.fa.map((f, n) => {
          const list = f.kind === 'bat' ? S.roster : S.pitchers;
          const stats = f.kind === 'bat' ? [['CON', f.contact], ['POW', f.power], ['SPD', f.speed]] : [['STF', f.stuff], ['CTL', f.control], ['STA', f.stamina]];
          return `<div class="facard" style="--r:${((n * 37) % 5) - 2}deg">
            <div class="fa-photo">${UW.ART.cardPhoto(hidden ? Object.assign({}, f, { arch: 'none' }) : f)}</div>
            <div class="fa-name">${esc(f.name)}</div><div class="fa-pos">${f.kind === 'bat' ? 'Hitter' : 'Starting pitcher'}</div>
            <div class="fa-arch">${archHTML(f, hidden)}</div>
            <div class="fa-stats">${stats.map(([k, v]) => `<div class="fa-stat"><span>${k}</span><i style="--v:${Math.max(0, Math.min(100, v))}%"></i><b>${v}</b></div>`).join('')}</div>
            <div class="fa-price">${U.money(f.price)}</div>
            <label class="small">Replace <select id="rel-${esc(f.id)}">${list.map(p => `<option value="${esc(p.id)}">${esc(p.name)} (${p.kind === 'bat' ? esc(p.pos) + ' ' + p.contact + '/' + p.power + '/' + p.speed : p.stuff + '/' + p.control})</option>`).join('')}</select></label>
            <button class="tiny" data-act="sign" data-id="${esc(f.id)}" ${S.money < f.price ? 'disabled' : ''}>Sign</button></div>`;
        }).join('')}
      </div>
      <p class="small muted">Ratings set a player's salary. Villains, Showboats and Divas cost $0.15M a year more. ${UW.unlockedArch().length ? `Unlocked archetypes in the pool: ${UW.unlockedArch().map(a => UW.ARCHETYPES[a].name).join(', ')}.` : 'Achievements can unlock new archetypes for this pool.'}</p>
      ${UW.featureOn(S, 'trades') ? tradesHTML() : ''}`;
  }  function armsHTML() {
    const found = Object.entries(S.rules).filter(([, st]) => st.status !== 'locked')
      .map(([id, st]) => ({ id, st, season: (st.found || {}).season || 1, day: (st.found || {}).day || 0 }))
      .sort((x, y) => x.season - y.season || x.day - y.day);
    const combos = UW.COMBOS.filter(c => S.combos[c.id]);
    const written = S.written; // already in the order they happened
    const repeals = S.repeals || [];
    // every amendment has a number, and the trick that caused it carries the same one
    const nums = id => written.map((w, i) => (w.rule === id ? i + 1 : 0)).filter(Boolean);
    const legal = found.filter(f => UW.usable(S, f.id)).length, most = Math.max(1, ...found.map(f => f.st.total));
    const stamp = { banned: 'Banned', closed: 'Closed', loophole: 'Loophole' };
    const when = (season, day) => ((S.season || 1) > 1 ? `season ${season || 1}, ` : '') + `game ${day + 1}`;
    return `<h2>The Arms Race <button class="ghost tiny" data-act="exportnb">📓 Export the notebook</button></h2>
      <p class="small muted" style="margin-top:-4px">Every trick you find goes in your notebook. Use one too much and the league writes a rule against it.</p>
      <div class="card armscore"><span class="who">${UW.ART.character('coach', legal >= found.length / 2 ? 'smug' : 'neutral', 62)}<span><b>${legal}</b> still legal</span></span>
        <div class="tug" role="img" aria-label="${legal} of your ${found.length} tricks are still legal"><i style="width:${(legal / Math.max(1, found.length) * 100).toFixed(0)}%"></i></div>
        <span class="who law"><span><b>${written.length}</b> written into law</span>${UW.ART.character('commissioner', written.length > 2 ? 'angry' : written.length ? 'neutral' : 'smug', 62)}</span></div>
      <div class="arms spread">
        <div class="book mine"><h3>📓 Your notebook <span class="muted small">${found.length} rules · ${combos.length} combination${combos.length === 1 ? '' : 's'}</span></h3>
          ${found.map(f => `<div class="trick ${stamp[f.st.status] ? 'st-' + f.st.status : ''}"><span class="pic">${UW.ART.ruleArt(f.id, R(f.id).kind)}</span>
            <div><b>${esc(R(f.id).name)}</b>${nums(f.id).map(n => `<span class="amno" title="Amendment ${n}">${n}</span>`).join('')}${f.st.how === 'opponents' ? ' <span class="small pen">learned from the enemy</span>' : f.st.how === 'archives' ? ' <span class="small pen">from the archives</span>' : ''}
              <div class="use"><i style="width:${(f.st.total / most * 100).toFixed(0)}%"></i></div><div class="small muted">${f.st.total ? `Used ${f.st.total}×` : 'Not used yet'} · found in ${when(f.season, f.day)}</div></div>
            ${stamp[f.st.status] ? `<span class="tstamp">${stamp[f.st.status]}</span>` : ''}</div>`).join('')}
          ${combos.length ? `<h4>Combinations</h4>${combos.map(c => `<div class="small tcombo"><b>${esc(c.name)}</b> ${esc(c.desc)}</div>`).join('')}` : ''}
        </div>
        <div class="book theirs"><h3>⚖️ The official rulebook <span class="muted small">${written.length} amendment${written.length === 1 ? '' : 's'}</span></h3>
          ${written.length ? written.map((w, i) => `<div class="amend"><span class="amno">${i + 1}</span><div><q>${esc(UW.curl(w.text))}</q>
            <div class="small">${UW.RULES[w.rule] ? `Because of <b>${esc(R(w.rule).name)}</b>. ` : ''}Written ${UW.writtenWhen(S, w)}${w.closed ? '. <b>Loophole closed.</b>' : ''}</div></div></div>`).join('') : '<div class="small muted">Untouched. For now.</div>'}
          ${repeals.filter(r => UW.RULES[r.rule]).map(r => `<div class="entry repeal"><span class="d">S${r.season}</span> <i>Repealed:</i> ${esc(R(r.rule).name)}</div>`).join('')}
          <div class="seal" aria-hidden="true">${UW.ART.leagueSeal(written.length ? 92 : 132)}</div>
        </div>
      </div>`;
  }
  // Legacy perks, each with its picture: the same cards on the Career page and in the offseason
  function perksHTML() {
    return `<div class="perks">${Object.entries(UW.LEGACY).map(([id, l]) => `<div class="perk${S.legacy[id] ? ' own' : ''}">${UW.ART.actionArt(id, 46)}<b>${l.name}</b><span class="small">${l.desc}</span>${S.legacy[id] ? '<span class="has">Yours</span>' : `<button class="tiny" data-act="legacy" data-id="${id}" aria-label="Buy ${l.name}" ${S.legacyPts <= 0 ? 'disabled' : ''}>Buy</button>`}</div>`).join('')}</div>`;
  }
  const bigStats = list => `<div class="bigstats">${list.map(([v, label]) => `<div><b>${v}</b><span>${label}</span></div>`).join('')}</div>`;
  function careerHTML() {
    const c = S.career;
    const got = UW.achievements();
    const thin = c.patience <= 25;
    return `<div class="card ownercard">${UW.ART.portrait('owner', thin ? 'angry' : c.patience >= 60 ? 'smug' : 'neutral', undefined, 96)}
        <div><h3>The owner <button class="ghost tiny right" data-act="yearbook">Open this season's yearbook</button></h3>
          ${meter('Owner patience', c.patience, 'comp', thin ? 'on thin ice' : '')}
          <div class="small muted">Missing the playoffs costs patience (more if you finish under .500). Titles buy a lot of goodwill. At zero, you're fired.</div></div>
        ${bigStats([[c.titles, c.titles === 1 ? 'title' : 'titles'], [(c.malice || 0).toFixed(1), 'career malice runs'], [S.written.length, 'rules written because of you']])}
      </div>
      <div class="card mt"><h3>Achievements <span class="muted small">${Object.keys(UW.ACHIEVEMENTS).filter(k => got[k]).length} of ${Object.keys(UW.ACHIEVEMENTS).length}</span> <button class="ghost tiny right" data-act="achievements">Open the trophy case</button></h3>
        <div class="trophycase shelf">${Object.entries(UW.ACHIEVEMENTS).map(([id, a]) => `<div class="plaque ${got[id] ? 'got' : ''}" title="${esc(a.desc)}"><div class="cup">${UW.ART.award(id, !!got[id], 56)}</div><div class="pl-name">${a.name}${got[id] ? '' : '<span class="sr-only">, not earned yet</span>'}</div></div>`).join('')}</div>
      </div>
      <div class="grid g2 mt">
      <div>
        <div class="card"><h3>Season by season</h3>
          ${c.seasons.length ? `<table><tr><th>Season</th><th>Record</th><th>Result</th><th>Malice</th><th>Bans</th></tr>
            ${c.seasons.map(x => `<tr><td class="num">${x.season}</td><td>${x.w}-${x.l}</td><td>${{ champion: '🏆&nbsp;Champion', lost: 'Lost in the playoffs', missed: 'Missed playoffs' }[x.outcome]}</td><td class="num">${x.malice}</td><td class="num">${x.written}</td></tr>`).join('')}</table>` : '<div class="small muted">First season in progress.</div>'}
        </div>
        <div class="card mt"><h3>Legacy perks <span class="muted small">${S.legacyPts} point${S.legacyPts === 1 ? '' : 's'} to spend</span></h3>
          ${perksHTML()}
          <div class="small muted mt">Earn one point per season, plus one for a title.</div>
        </div>
        ${wallHTML()}
      </div>
      <div>
        ${leadersHTML()}
        <div class="card mt"><h3>Season highlights</h3>
          ${S.highlights.length ? `<ul class="clips scraps">${S.highlights.slice(-8).reverse().map((h, i) => `<li><span class="pv-shot" aria-hidden="true">${UW.ART.photoCrop(UW.ART.photoKind(h.text, S.teamName), i)}</span><span><span class="d">Season ${h.season}, game ${h.day}</span>${esc(UW.curl(h.text))}</span></li>`).join('')}</ul>` : '<div class="small muted">Nothing memorable yet. Work on that.</div>'}
        </div>
      </div>
    </div>`;
  }  function offseasonHTML() {
    const o = S.offseason;
    const all = UW.allPlayers(S);
    const exp = all.filter(p => o.expiring.includes(p.id));
    return `<div class="hdr offhdr"><div class="calflip" aria-hidden="true"><div class="pg new"><b>SEASON</b><span>${S.season + 1}</span></div><div class="pg old"><b>SEASON</b><span>${S.season}</span></div></div><div class="team">${esc(S.teamName)} — Offseason<small>Heading into Season ${S.season + 1} · Budget ${U.money(S.money)} · Payroll ${U.money(UW.payroll(S))} · ${S.rp} RP</small></div></div>
      <div class="officewall-wrap mt winter">${UW.ART.officeWall(S)}</div>
      ${exp.length ? `<div class="card mt"><h3>Expiring contracts <span class="muted small">${exp.length} to decide</span></h3>
        <div class="small muted">Anyone unresolved walks when the season starts. Famous (high-ire) players and unhappy ones ask for more. Keep everyone and the payroll goes from ${U.money(UW.payroll(S))} to <b>${U.money(UW.payroll(S) + exp.reduce((t, p) => t + p.ask - p.salary, 0))}</b>.</div>
        <div class="contracts mt">${exp.map(p => `<div class="contract">
                <div class="ct-head">PLAYER CONTRACT · RENEWAL</div>
                <div class="ct-who">${UW.FX.playerFace(p, 40)}<div><div class="ct-name">${esc(p.name)}</div><div class="small">${archHTML(p)} · age ${p.age} · mood ${Math.round(p.mood)}</div></div></div>
                <div class="ct-rate">${(p.kind !== 'pit' ? [[p.pos, ''], ['Con', p.contact], ['Pow', p.power], ['Spd', p.speed]] : [['Pitcher', ''], ['Stuff', p.stuff], ['Control', p.control]]).map(([k, v]) => `<span>${k}${v === '' ? '' : ` <b>${rt(v)}</b>`}</span>`).join('')}</div>
                <div class="ct-terms">Asking <b>${U.money(p.ask)}</b> a year for <b>${p.askYears}</b> year${p.askYears === 1 ? '' : 's'}. Now on ${U.money(p.salary)}.</div>
                <div class="ct-sign"><span aria-hidden="true">x ______________</span><span class="ct-btns"><button class="tiny" data-act="resign" data-id="${esc(p.id)}">Re-sign</button> <button class="tiny ghost" data-act="release" data-id="${esc(p.id)}">Let go</button></span></div></div>`).join('')}</div>
        <div class="mt"><button class="ghost" data-act="assistoff">Let the assistant handle contracts</button></div></div>` : '<div class="card mt"><h3>Expiring contracts</h3><div class="small muted">Everyone is signed.</div></div>'}
      <div class="grid g2 mt offgrid">
        <div>
          <div class="card"><h3>The draft board <span class="muted small">rookies</span></h3>
            ${o.rookies.length ? `<div class="draftboard">${o.rookies.map((r, n) => `<div class="draftcard" style="--r:${((n * 29) % 5) - 2}deg">
                <div class="dc-pin"></div>${UW.FX.playerFace(r, 44)}<div class="dc-name">${esc(r.name)}</div><div class="small">${r.kind === 'bat' ? 'Hitter' : 'Pitcher'} · age ${r.age}</div>
                <div class="dc-rate">${r.kind === 'bat' ? `${rt(r.contact)}/${rt(r.power)}/${rt(r.speed)}` : `${rt(r.stuff)}/${rt(r.control)}`}</div><div>${archHTML(r)}</div>
                <label class="small">Replace <select id="rk-${esc(r.id)}">${(r.kind === 'bat' ? S.roster : S.pitchers).map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>
                <button class="tiny" data-act="rookie" data-id="${esc(r.id)}">Sign</button></div>`).join('')}</div>
              <div class="small muted">Young players improve every year. Veterans past 30 decline. Everyone retires by 37.</div>` : '<div class="small muted">No rookies left.</div>'}
          </div>
          <div class="card mt withart">${UW.ART.actionArt('mentor', 46)}<div><h3>Mentorship ${o.mentored ? '<span class="muted small">(done)</span>' : ''}</h3>
            <div class="small">A Veteran spends the winter turning one Ballplayer into something useful.</div>
            ${o.mentored ? '' : `<div class="mt">${all.filter(p => p.arch === 'none').map(p => `<button class="tiny ghost" data-act="mentor" data-id="${esc(p.id)}">${UW.FX.playerFace(p, 22)} ${esc(p.name)}</button>`).join(' ') || '<span class="small muted">No Ballplayers.</span>'}</div>`}
          </div></div>
        </div>
        <div>
          <div class="card"><h3>Legacy perks <span class="muted small">${S.legacyPts} to spend</span></h3>
            ${perksHTML()}
          </div>
          <div class="card mt withart">${UW.ART.actionArt('camp', 46)}<div><h3>Training camp <span class="muted small">${2 - o.trained} left · 4 RP each</span></h3>
            <select id="trainP" aria-label="Who trains">${all.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select>
            <select id="trainS" aria-label="What to train"><option value="contact">Contact</option><option value="power">Power</option><option value="speed">Speed</option><option value="stuff">Stuff (P)</option><option value="control">Control (P)</option></select>
            <button class="tiny" data-act="train" ${o.trained >= 2 || S.rp < 4 ? 'disabled' : ''}>Train (+3)</button>
          </div></div>
        </div>
      </div>
      <div class="offgo mt">${exp.length ? `<span class="small">${exp.length} contract${exp.length === 1 ? '' : 's'} still open. ${exp.length === 1 ? 'That player walks' : 'Those players walk'} when you start.</span>` : '<span class="small">Every contract is settled.</span>'}<button class="big red" data-act="nextseason">Begin Season ${S.season + 1} →</button></div>`;
  }
  function endHTML() {
    const st = S.standings.us;
    const totalUses = Object.values(S.rules).reduce((a, r) => a + r.total, 0);
    const semi = UW.lostSemi(S);
    const titles = {
      champion: ['CHAMPIONS.', st.w / Math.max(1, st.w + st.l) < .55 ? 'You were objectively bad at baseball. It didn\'t matter.' : 'The best team in the league, and the least invited.'],
      lost: [semi ? 'OUT IN THE SEMIS.' : 'RUNNERS-UP.', (semi ? 'One series short of the big one.' : 'So close.') + ' The ' + (S.playoff ? esc(UW.teamById(S.playoff.opp).name) : 'league') + ' remember everything you did. So does everyone else.'],
      missed: S.career && !S.career.fired ? ['MISSED THE PLAYOFFS.', 'The owner is "evaluating." Keep the notebook close.'] : ['FIRED.', 'The owner thanks you for "an interesting season" and asks you to leave the notebook.']
    }[S.outcome];
    const best = Object.entries(S.rules).sort((a, b) => b[1].total - a[1].total)[0];
    const nems = [];
    UW.TEAMS.forEach(t => S.opps[t.id].starters.forEach(sp => sp.nemesis && nems.push(sp.name)));
    if (!S._celebrated) { S._celebrated = true; setTimeout(() => { if (S && S.outcome === 'champion') UW.ART.confetti(); else if (S && S.career && S.career.fired) UW.ART.pinkSlip(S.teamName); }, 300); }
    const fired = S.career && S.career.fired, look = S.outcome === 'champion' ? ['parade', '#e3ae2a', S.teamName] : fired ? ['firedDesk', '#b8241b', 'Clear out your desk.'] : S.outcome === 'lost' ? ['runnersUp', '#aab4bb', semi ? 'Final four. First in the notebook.' : 'Second place. First in the notebook.'] : ['missedOut', '#5b86b0', 'See you in spring.'];
    const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    return `${S.outcome === 'champion' && !S._trophySeen ? `<div class="title-moment" role="dialog" aria-label="Champions"><div class="tm-inner">${UW.ART.trophy(170)}
        <div class="tm-head">${UW.ART.lettered('CHAMPIONS', { color: '#e3ae2a' })}</div><div class="pen">${esc(S.teamName)}</div><div class="small">Season ${S.season || 1} · ${S.malice.toFixed(1)} malice runs · ${S.written.length} rule${S.written.length === 1 ? '' : 's'} written about you</div>
        <div class="flexrow mt" style="justify-content:center"><button data-act="savepng" data-k="season">${UW.ART.ui('download', 15)} Save the front page</button><button class="ghost" data-act="trophyok">Continue</button></div></div></div>` : ''}
    <div class="end">
      <div class="end-art">${UW.ART[look[0]](S)}</div>
      <h1 class="lettered-h">${UW.ART.lettered(titles[0].replace(/\.$/, ''), { color: look[1], sub: look[2] })}<span class="sr-only">${titles[0]}</span></h1>
      <p style="text-align:center;font-size:18px">${titles[1]}</p>
      <div class="grid g3 mt">
        <div class="card endcard"><h3>${UW.ART.crest({ id: 'us', name: S.teamName.split(' ').pop(), city: S.teamName, color: '#b8241b' }, 34)}The record</h3>
          <div class="endbig">${st.w}–${st.l}<small>regular season</small></div>
          <dl>${S.playoff ? row(semi ? 'Semifinal' : 'Championship Series', `${S.playoff.w}–${S.playoff.l}`) : ''}${row('Malice runs', S.malice.toFixed(1))}${row('Villainy', Math.round(S.villainy))}${row('Budget', U.money(S.money))}</dl></div>
        <div class="card endcard"><h3>${UW.ART.actionArt('notebook2', 38)}The notebook</h3>
          <div class="endbig">${totalUses}<small>rules executed</small></div>
          <dl>${row('Favorite', best && best[1].total ? esc(R(best[0]).name) : 'None yet')}${row('Combos discovered', `${UW.COMBOS.filter(c => S.combos[c.id]).length} of ${UW.COMBOS.length}`)}${row('Nemeses made', nems.length)}</dl>${nems.length ? `<div class="small muted">${nems.map(esc).join(', ')}</div>` : ''}</div>
        <div class="card endcard"><h3>${UW.ART.actionArt('archives', 38)}Your legacy</h3>
          <div class="endbig">${S.written.length}<small>official rule${S.written.length === 1 ? '' : 's'} written because of you</small></div>
          ${S.written.length ? S.written.map(w => `<div class="small endrule">${esc(UW.curl(w.text))}</div>`).join('') : `<div class="small muted">The rulebook survived the year unchanged. ${fired ? 'You did not.' : 'There is always next season.'}</div>`}</div>
      </div>
      ${S.highlights && S.highlights.filter(h => h.season === S.season).length ? `<div class="card mt"><h3>Season ${S.season} recap</h3><div class="recap">${S.highlights.filter(h => h.season === S.season).slice(-8).map((h, i) => `<figure style="--i:${i}"><div class="photo">${UW.ART.photoCrop(UW.ART.photoKind(h.text, S.teamName), i)}</div><figcaption><small>Game ${h.day}</small>${esc(UW.curl(h.text))}</figcaption></figure>`).join('')}</div></div>` : ''}
      <div class="mt flexrow" style="justify-content:center"><button class="ghost" data-act="share">📋 Copy season card</button><button class="ghost" data-act="savepng" data-k="season">${UW.ART.ui('download', 15)} Save as image</button></div>
      ${reelHTML()}
      <div class="card mt"><h3>The yearbook <span class="muted small">signed by people who hate you</span></h3>${UW.ART.yearbook(S)}</div>
      <div class="card mt"><h3>Season in headlines</h3><ul class="clips two">${S.headlines.filter((h, i, L) => L.findIndex(x => x.text === h.text) === i).slice(0, 12).map(h => `<li><span class="d">G${h.day + 1}</span>${esc(UW.curl(h.text))}</li>`).join('')}</ul></div>
      ${S.scenario ? `<div class="ban-notice mt" style="text-align:center"><h3>Scenario: ${UW.SCENARIOS[S.scenario].name} — ${S.scenarioResult === 'won' ? '🏆 COMPLETE' : 'FAILED'}</h3><div class="small">${UW.scenarioStatus(S).progress}</div></div>` : ''}
      <div class="card mt endowner">${UW.ART.portrait('owner', fired ? 'angry' : S.outcome === 'champion' ? 'smug' : 'neutral', '', 84)}<div><h3>The owner</h3>${meter('Owner patience', S.career.patience, 'comp', S.career.fired ? 'FIRED' : '')}
        <div class="small">${S.career.fired ? '<b>You\'ve been fired.</b> Your notebook has been confiscated "for review."' : `Legacy points to spend: <b>${S.legacyPts}</b>. Titles: <b>${S.career.titles}</b>.`}</div></div></div>
      <div class="mt" style="text-align:center">
        ${!S.career.fired && !S.scenario ? `<button class="big red" data-act="offseason">Go to the offseason →</button> ` : ''}
        <button class="big ${S.career.fired || S.scenario ? 'red' : 'ghost'}" data-act="reset">${S.career.fired ? 'Start a new career' : 'New career'}</button></div>
    </div>`;
  }
  // what the game cost and what it paid (v26): amounts line up in a column, everything else gets a line and an emblem
  const NOTE_ART = [[/copycat/i, 'intel_copycat'], [/complaint|vendetta|rule change/i, 'gavel'], [/remember this|umpire/i, 'exump'], [/deadline|^series/i, 'daily'], [/record/i, 'rulemaker'], [/rival gm/i, 'intel_marked']];
  function ledgerHTML(notes) {
    const rows = notes.map(n => ({ n, m: /^([+−-]\$?\d[\d.]*M?)( RP)?:? (.+)$/.exec(n) })), money = rows.filter(r => r.m), rest = rows.filter(r => !r.m);
    if (!rows.length) return '';
    const what = r => r.m[2] ? `RP: ${r.m[3]}` : r.m[3];
    return `<div class="ledger mt"><h3>The ledger</h3>${money.length ? `<ul class="lg-sums">${money.map(r => `<li class="${r.m[1][0] === '+' ? 'plus' : 'less'}">${UW.ART.playArt(r.m[1].includes('$') ? 'pg_money' : 'pg_rp', 26)}<b>${esc(r.m[1])}</b><span>${esc(what(r))}</span></li>`).join('')}</ul>` : ''}
      ${rest.length ? `<ul class="lg-notes">${rest.map(r => `<li>${UW.ART.playArt((NOTE_ART.find(x => x[0].test(r.n)) || [0, 'intel_file'])[1], 26)}<span>${esc(r.n.replace(/^[^\w+−-]+/, ''))}</span></li>`).join('')}</ul>` : ''}</div>`;
  }
  // Our side of the box score (v27): faces, quiet zeros, and a total that matches the scoreboard
  function boxHTML(box) {
    const cols = [['pa', 'PA'], ['h', 'H'], ['hr', 'HR'], ['bb', 'BB'], ['k', 'K'], ['ire', 'Ire']], best = Math.max(...box.map(b => b.ire));
    const cell = (b, k) => `<td class="num ${!b[k] ? 'zero' : (k === 'hr' || (k === 'h' && b.h >= 3) || (k === 'ire' && b.ire === best)) ? 'hot' : ''}">${b[k] || 0}</td>`;
    return `<table class="box v27"><tr><th>Batter</th>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr>
        ${box.map(b => `<tr><td>${UW.FX.playerFace(UW.allPlayers(S).find(p => p.name === b.name) || { id: b.name, name: b.name, arch: b.arch }, 24, '#b8241b')}${esc(b.name)}${b.sub ? ' <small>sub</small>' : ''}</td>${cols.map(c => cell(b, c[0])).join('')}</tr>`).join('')}
        <tr class="tot"><td>Total</td>${cols.map(c => `<td class="num">${box.reduce((a, b) => a + (b[c[0]] || 0), 0)}</td>`).join('')}</tr></table>`;
  }
  const said = (face, who, role, text, cls) => `<div class="qcard ${cls || ''}">${face}<div><div class="pn">${esc(who)}${esc(role)}</div><div class="pl">${esc(UW.curl(text))}</div></div></div>`;

  function postHTML(rep) {
    const T = UW.teamById(rep.opp);
    const ban = rep.ban ? R(rep.ban) : null;
    const byRule = Object.entries(rep.ireByRule).filter(e => e[1] >= 1).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const maxIre = byRule.length ? byRule[0][1] : 1;
    const runs = rep.score.us;
    const incidents = rep.events.filter(e => ['brawl', 'retaliation', 'pitcherEjected', 'umpEject', 'chased', 'pitcherMeltdown', 'hitBack'].includes(e.type)).length;
    const photo0 = UW.ART.photoFor(rep.events, rep);
    const paper = UW.ART.paperFor(rep, S), story = UW.ART.lede(rep, S), pq = UW.ART.pullQuote(rep);
    return `<div class="paper paper-${paper.kind} sev${paper.sev}">
      <div class="masthead"><span class="mh-name">${esc(paper.name)}</span><span>${esc(paper.tag)}</span></div>
      <div class="dateline"><span>${UW.ART.dateline(S, paper)}</span><span class="kicker">${esc(paper.kicker)}</span></div>
      <h2 class="big-head typed" data-type="${esc(UW.curl(whole(rep.headlines[0])))}">${esc(UW.curl(whole(rep.headlines[0])))}</h2>
      <div class="broadsheet">
        <figure class="photo">${UW.ART.newsPhoto(photo0[0], photo0[2])}<figcaption class="caption">${photo0[1]}</figcaption></figure>
        <div class="story">${story.map((t, i) => `<p${i === 0 ? ' class="lede"' : ''}>${esc(UW.curl(whole(t)))}</p>`).join('')}
          ${pq ? `<blockquote class="pull">“${esc(UW.curl(pq.text))}”<cite>— ${esc(pq.who)}</cite></blockquote>` : ''}
          ${rep.column ? `<p class="column"><b>The column:</b> ${esc(UW.curl(rep.column))}</p>` : ''}</div>
      </div></div>
      <div class="finalrow">${UW.ART.crest({ id: 'us', name: String(S.teamName).split(' ').pop(), city: S.teamName, color: '#b8241b' }, 58)}<div><div class="final ${rep.win ? 'w' : 'l'}">${rep.win ? 'WIN' : 'LOSS'} ${rep.score.us}–${rep.score.them}</div><div class="fr-vs">vs ${esc(T.name)}${rep.series ? ` · <b>Series ${rep.series.won ? 'won' : 'lost'} ${rep.series.w}-${rep.series.l}</b>` : ''}</div></div>${UW.ART.crest(T, 58)}
        <div class="pgstats">${[['pg_ire', rep.ire, 'Ire'], ['pg_heat', '+' + rep.heat, 'Heat'], ['pg_incident', incidents, incidents === 1 ? 'Incident' : 'Incidents']].map(([a, v, l]) => `<div>${UW.ART.playArt(a, 36)}<b>${v}</b><span>${l}</span></div>`).join('')}</div></div>
      <div class="malice-box mt">
        <div><span class="big-num">${rep.malice.toFixed(1)}</span> of your ${runs} run${runs === 1 ? '' : 's'} came from malice
          <div class="small muted">Walks, hanging pitches, wild pitches and errors you caused, compared with a calm pitcher and no tricks.</div></div>
        ${byRule.length ? `<div class="bars">${byRule.map(([id, v]) => `<div class="barrow"><span class="bthumb" aria-hidden="true">${id === 'coach' ? UW.ART.playArt('assault', 28) : UW.ART.ruleArt(id, R(id).kind)}</span><span>${id === 'coach' ? 'Coach signals' : esc(R(id).name)}</span>
          <i style="width:${Math.max(4, v / maxIre * 100)}%"></i><b>${Math.round(v)}</b></div>`).join('')}</div>` : '<div class="small muted">No ire generated.</div>'}
      </div>
      ${rep.why ? `<div class="why mt">${esc(rep.why)}</div>` : ''}
      ${UW.ART.analysts(rep, S)}
      ${ban ? `<div class="ban-notice slam"><span class="gavel-slam" aria-hidden="true">${UW.ART.playArt('gavel', 58)}</span>${S.rules[rep.ban].status === 'closed' ? UW.ART.lettered('CLOSED FOREVER', { color: '#b8241b', sub: ban.name, flat: true }) : ''}<h3>${UW.COMMISSIONER} has amended the rulebook</h3>
        <div class="presser-wrap">${UW.ART.presser(ban.name)}</div>
        <div class="written typed" style="font:italic 14px Georgia,serif" data-type="${esc(ban.written)}">${esc(ban.written)}</div>
        <div class="small mt"><b>${esc(ban.name)}</b> is ${S.rules[rep.ban].status === 'closed' ? '<b>permanently closed</b>' : 'now <b>banned</b>. Find a loophole in the Rulebook, or move on'}. It has been removed from your game plan.</div></div>` : ''}
      ${rep.investigation ? `<div class="ban-notice probe">${UW.ART.exhibit('hearing', {})}<h3>Investigation opened</h3><div class="small">The league is looking into <b>${esc(R(rep.investigation).name)}</b>. You'll be called to a hearing.</div></div>` : ''}
      ${rep.combos.length ? `<h3 class="mt">📓 New notebook entries</h3><div class="combos">${rep.combos.map(id => UW.ART.comboCard(UW.COMBOS.find(x => x.id === id))).join('')}</div>` : ''}
      ${rep.levelUps.length ? `<div class="mt small">${rep.levelUps.map(l => `<span class="chip">⬆ ${esc(R(l.id).name)} reached Lv${l.level}</span>`).join(' ')}</div>` : ''}
      ${(rep.confirmed || []).length ? `<div class="mt small">${rep.confirmed.map(id => `<span class="chip">🔬 Confirmed: ${esc(R(id).name)} ×${S.rules[id].mult.toFixed(2)}</span>`).join(' ')}</div>` : ''}
      ${(rep.learned || []).length ? `<div class="mt small">${rep.learned.map(id => `<span class="chip">📓 Learned from the enemy: ${esc(R(id).name)}</span>`).join(' ')}</div>` : ''}
      ${(rep.achievements || []).length ? `<div class="ach-pop mt">${rep.achievements.map(achLine).join('')}</div>` : ''}
      ${(rep.box || []).length ? `<details class="mt"><summary><b>Box score</b></summary>${boxHTML(rep.box)}</details>` : ''}
      ${(rep.quotes || []).length ? `<h3 class="mt">In the clubhouse</h3><div class="qcards">${rep.quotes.map(q => said(UW.FX.playerFace(UW.allPlayers(S).find(p => p.name === q.who) || { id: q.who, name: q.who, arch: q.arch }, 50, '#b8241b'), q.who, '', q.text)).join('')}
        ${rep.oppQuote ? said(UW.ART.managerBust(rep.oppQuote.who, T.color, 46), rep.oppQuote.who, `, ${T.name}`, rep.oppQuote.text, 'opp') : ''}</div>
        ${!rep.statementDone ? `<h3 class="mt">Your team statement</h3><div class="stmts">${[['back', 'stm_back', 'We stand by our guys.'], ['sorry', 'opt_sorry', 'We apologize.'], ['none', 'stm_none', 'No comment.']].map(([id, a, t]) => `<button class="ghost" data-act="statement" data-id="${id}">${UW.ART.playArt(a, 34)}<b>“${t}”</b></button>`).join('')}</div>` : ''}` : ''}
      ${rep.awards ? `<div class="ach-pop mt">🏅 <b>Season awards</b> — MVP: ${esc(rep.awards.mvp.name)}${rep.awards.mvp.ours ? ' (yours!)' : ''} · Villain of the Year: ${esc(rep.awards.voty.name)}${rep.awards.voty.ours ? ' (yours, obviously)' : ''} · Cy Young: ${esc(rep.awards.cy.name)}</div>` : ''}
      <div class="mt flexrow">${lastReplay ? '<button class="ghost tiny" data-act="replay">▶ Watch the replay</button>' : ''}<button class="ghost tiny" data-act="savepng" data-k="front">${UW.ART.ui('download', 14)} Save front page as image</button><button class="ghost tiny" data-act="print">Print the paper</button></div>
      <div id="clips">${clipsHTML(`${S.season || 1}-${S.day}-${S.cid}`)}</div>
      ${rep.headlines.length > 1 ? '<h3 class="mt">Also in the papers</h3>' : ''}
      ${rep.headlines.slice(1).map(h => `<div class="paper-clip">${esc(UW.curl(h))}</div>`).join('')}
      ${ledgerHTML(rep.notes)}
      <div class="mt"><button class="big" data-act="closeModal">${S.phase === 'over' ? 'See how it ended →' : 'Back to the office →'}</button></div>`;
  }
  return { clipsHTML, analyticsHTML, leagueHTML, clubhouseHTML, marketHTML, armsHTML, careerHTML, offseasonHTML, endHTML, postHTML };
};
