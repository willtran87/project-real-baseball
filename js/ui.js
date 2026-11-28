// Unwritten — UI layer
(function () {
  const U = UW.util;
  const app = document.getElementById('app');
  const modalRoot = document.createElement('div');
  document.body.appendChild(modalRoot);

  let S = null;          // season state
  let tab = 'office';
  let rulePage = 0, pageTurned = false, lastTabKey = '', vtNext = false, inVT = false;
  let lcPicked = null, newPin = false, heatRose = false, lastHeat = null, lastPhase = null, titleSeqDone = false;
  let lastReplay = null;      // { pre, seed, rec, auto } for the last game played
  let tutStep = -1;           // guided first game
  let narrate = false;
  try { narrate = localStorage.getItem('uw-narrate') === '1'; } catch (e) { /* ignore */ }
  const newCareerOpts = { randomLeague: false, ironman: false };
  const subtab = { notebook: 'rules', team: 'clubhouse', league: 'standings' };
  let G = null;          // live game
  let timer = null;
  let paused = false;
  let speed = 'normal';
  let modal = null;
  let proj = null;       // cached projection {key, data}
  let newPhil = 'villain', newLen = 'full';
  let autoDecide = false;
  try { autoDecide = localStorage.getItem('uw-auto') === '1'; } catch (e) { /* ignore */ }
  const SPEEDS = { slow: 1000, normal: 450, fast: 110, highlights: 30 };
  let newDiff = 'gm';
  speed = (() => { try { return localStorage.getItem('uw-speed') || 'highlights'; } catch (e) { return 'highlights'; } })();
  const TIPS = {
    'Ire': 'How angry the opposing pitcher is. Above ~26 he may throw at your hitters; grudges lower that bar.',
    'Composure': 'Below 75 he starts leaking walks, wild pitches and hanging pitches. Ire drains it.',
    'tilt': 'How worked up the opposing team is. High tilt: more strikeouts and errors, but at 70+ they rally.',
    'YOUR tilt': 'How worked up YOUR team is. Opponents\' dirty tricks raise it: more strikeouts and errors for you. Ice Men dampen it.',
    'Umpire patience': 'Every complaint costs patience. At zero, someone is ejected and the zone turns against you.',
    'Rivalry': 'Grows with every bit of ire you generate against this team. High rivalry: they start games tilted and play dirtier.',
    'League heat': 'Every rule you use adds heat (less for deniable rules). 60: fines. 70: investigation. 100: a rule gets banned.',
    'Owner patience': 'Missing goals and the playoffs costs patience. At zero, you are fired.'
  };

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const R = id => UW.RULES[id];
  const findPlayer = id => UW.allPlayers(S).find(p => p.id === id);
  const persist = () => S && !S.exhibition && UW.save(S);
  let view = (() => { try { return localStorage.getItem('uw-view') || 'broadcast'; } catch (e) { return 'broadcast'; } })();
  let assistantLog = [];
  let briefingLog = [];
  let perfAcc = { n: 0, ms: 0 };
  let codeInput = '';
  const exhib = { opp: 'lumberjacks', kit: 'starter', diff: 'gm' };
  const pct = x => Math.round(x * 100) + '%';

  const focusOn = () => { const v = localStorageGet('uw-focus'); return v === '1' || (v === null && typeof window !== 'undefined' && window.innerWidth < 600); };
  function localStorageGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function toast(msg) {
    if (!msg) return;
    const t = document.getElementById('toast');
    t.innerHTML = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 3200);
  }

  // =========================================================================
  // Render root
  // =========================================================================
  // Tab changes and closing a modal cross-fade with the View Transitions API where supported.
  function render() {
    if (vtNext && !G && typeof document !== 'undefined' && document.startViewTransition && !UW.FX.reducedMotion) {
      vtNext = false;
      const vt = document.startViewTransition(() => { inVT = true; try { renderNow(); } finally { inVT = false; } });
      [vt.ready, vt.finished, vt.updateCallbackDone].forEach(pr => pr && pr.catch && pr.catch(() => {})); // an interrupted transition is fine
      return;
    }
    vtNext = false;
    renderNow();
  }
  // The title sequence: the light towers come on one bank at a time, then the name. Once per visit.
  function showTitleSeq() {
    if (!document.createElement || !document.body || !document.body.appendChild || S) return;
    const el = document.createElement('div');
    if (!el.classList) return;
    el.className = 'titleseq'; el.setAttribute('role', 'presentation'); el.title = 'Click to skip';
    el.innerHTML = `<svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="tsg"><stop offset="0" stop-color="#fff6d0" stop-opacity=".55"/><stop offset=".35" stop-color="#fff6d0" stop-opacity=".16"/><stop offset="1" stop-color="#fff6d0" stop-opacity="0"/></radialGradient></defs><rect width="1000" height="400" fill="#0b0f1a"/>
        <path d="M0 300 Q500 220 1000 300 V400 H0Z" fill="#163a25"/><path d="M380 400 L500 300 L620 400Z" fill="#b07a4a" opacity=".8"/>
        ${[120, 330, 670, 880].map((x, i) => `<g class="tower" style="--i:${i}"><rect x="${x - 3}" y="90" width="6" height="200" fill="#1c2030"/><rect x="${x - 34}" y="70" width="68" height="26" fill="#1c2030"/>${Array.from({ length: 8 }, (_, j) => `<circle class="bulb" cx="${x - 26 + (j % 4) * 17}" cy="${77 + Math.floor(j / 4) * 12}" r="4.5"/>`).join('')}<circle class="glow" cx="${x}" cy="84" r="190" fill="url(#tsg)"/></g>`).join('')}
      </svg><div class="ts-word">UNWRITTEN</div><div class="ts-tag">a sabermetrics simulator for antagonism</div>`;
    const done = () => { if (el.parentNode) el.parentNode.removeChild(el); };
    el.addEventListener('click', done);
    document.body.appendChild(el);
    setTimeout(done, 3600);
  }
  function zoomToGame() {
    if (UW.FX.reducedMotion || !document.querySelector || !document.createElement) return;
    const win = document.querySelector('.officewall-wrap');
    if (!win || !win.getBoundingClientRect) return;
    const r = win.getBoundingClientRect(), w = r.width * .38, x = r.left + r.width * .3;
    const el = document.createElement('div');
    if (!el.classList) return;
    el.className = 'zoomwin';
    el.style.cssText = `left:${x}px;top:${r.top + 10}px;width:${w}px;height:${r.height - 14}px`;
    document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => { el.style.cssText = 'left:0;top:0;width:100vw;height:100vh'; el.classList.add('go'); }));
    setTimeout(() => el.classList.add('out'), 650);
    setTimeout(() => el.remove && el.remove(), 1200);
  }
  function phaseCard(phase) {
    if (!document.createElement || !document.body || !document.body.appendChild) return;
    const el = document.createElement('div');
    if (!el.classList) return;
    el.className = 'phasecard'; el.setAttribute('role', 'status');
    el.innerHTML = `<div class="pc-kicker">Season ${S.season || 1}</div><div class="pc-name">${UW.ART.PHASE_NAMES[phase]}</div>`;
    document.body.appendChild(el);
    setTimeout(() => el.remove && el.remove(), UW.FX.reducedMotion ? 1400 : 2300);
  }
  function renderNow() {
    heatRose = !!(S && lastHeat !== null && S.heat > lastHeat); lastHeat = S ? S.heat : null;
    if (!S) app.innerHTML = titleHTML();
    else if (G) renderGameShell();
    else if (S.phase === 'over') app.innerHTML = endHTML();
    else if (S.phase === 'offseason') app.innerHTML = offseasonHTML();
    else {
      const key = tab + '/' + (subtab[tab] || '');
      const turn = lastTabKey && lastTabKey !== key && !inVT;
      lastTabKey = key;
      app.innerHTML = headerHTML() + tabsHTML() + `<div id="tab" class="${turn ? 'turn' : ''}">${tabHTML()}</div>`;
      pageTurned = false;
    }
    if (UW.ART && UW.ART.countUp) UW.ART.countUp(app);
    if (S && !G && !modal && S.events.length && S.phase !== 'offseason' && (S.phase !== 'over' || S.events.some(e => e.type === 'storyEnd'))) {
      if (S.assistant && S.assistant.on) assistantLog = UW.assistantRun(S).concat(assistantLog).slice(0, 8);
      if (S.events.length) { modal = { type: 'briefing' }; briefingLog = []; }
    }
    if (document.body && document.body.className !== undefined) {
      document.body.className = document.body.className.replace(/\bpaper-\w+\b/g, '').trim() + ' paper-' + UW.cosmetic();
      if (UW.FX.reducedMotion) document.body.classList.add('rm');
      if (localStorageGet('uw-cb') === '1') document.body.classList.add('cb'); else document.body.classList.remove('cb');
      if (localStorageGet('uw-night') === '1') document.body.classList.add('night'); else document.body.classList.remove('night');
      if (localStorageGet('uw-cursor') === '1') document.body.classList.add('pencursor'); else document.body.classList.remove('pencursor');
      if (localStorageGet('uw-hc') === '1') document.body.classList.add('hc'); else document.body.classList.remove('hc');
      if (localStorageGet('uw-readable') === '1') document.body.classList.add('readable'); else document.body.classList.remove('readable');
      if (document.body.classList.toggle) document.body.classList.toggle('playoffs', !!(S && S.phase === 'playoffs'));
    }
    if (app.style) app.style.cssText = S && !G ? UW.ART.wear(S) : '';
    // the season's look, and a title card when it turns (Opening Day, the deadline, September...)
    const phase = S ? UW.ART.seasonPhase(S) : null;
    if (document.body && document.body.className !== undefined) document.body.className = document.body.className.replace(/\bseason-\w+\b/g, '').trim() + (phase ? ' season-' + phase : '');
    if (phase && lastPhase && phase !== lastPhase && !G) phaseCard(phase);
    lastPhase = phase;
    renderModal();
    UW.ART.installFilters();
    UW.ART.iconizeDOM(app); UW.ART.iconizeDOM(modalRoot);
    if (S && S.phase === 'over') startReel();
  }

  // =========================================================================
  // Title
  // =========================================================================
  function titleHTML() {
    const saves = UW.listSaves();
    const today = UW.dailyResults()[UW.todayStr()];
    const ach = UW.achievements();
    const scen = Object.entries(UW.SCENARIOS).filter(([, sc]) => !sc.ladder);
    const mode = (act, ico, name, sub, extra) => `<button class="mode" data-act="${act}" ${extra || ''}><span class="ico">${UW.ART.modeIcon(ico)}</span><span><b>${name}</b><span>${sub}</span></span></button>`;
    if (!titleSeqDone && !UW.FX.reducedMotion) setTimeout(showTitleSeq, 0);
    titleSeqDone = true;
    // v17: show what a player is ready for. A first-timer gets one button; the daily challenge and
    // league codes appear after a few games; the ladder and scenarios after a season. Nothing is
    // locked: everything else sits under "More ways to play".
    const veteran = UW.hall().length > 0 || Object.keys(ach).length > 0;
    const anySave = saves.some(x => x.S), firstTime = !veteran && !anySave;
    const played = veteran || saves.some(x => x.S && x.S.day >= 5);
    const firstEmpty = (saves.find(x => !x.S) || saves[0]).n;
    const quick = `<div class="quickstart card">
        <label class="small muted" for="teamName">Your team</label>
        <input id="teamName" type="text" value="Port Hollis Dirtbags" maxlength="32">
        <button class="big" data-act="new" data-n="${firstEmpty}">Play ball →</button>
        <div class="small muted">A 30-game season as the Villains. The coach will show you the rest as you go.</div></div>`;
    return `<div class="title-screen">
      <div class="hero-art">${UW.ART.titleHero()}
        <div class="hero-title"><h1 class="wordmark" aria-label="Unwritten">${[...'UN'].map((ch, i) => `<span class="ltr" style="--i:${i}" aria-hidden="true">${ch}</span>`).join('')}<span class="strike" aria-hidden="true">${[...'WRITTEN'].map((ch, i) => `<span class="ltr" style="--i:${i + 2}">${ch}</span>`).join('')}<span class="pencil">${UW.ART.ui('pen', 38)}</span></span></h1><div class="tag">a sabermetrics simulator for antagonism</div></div></div>
      <p class="pitch">You are the General Manager of a bad baseball team. Your new coach has a theory:
      baseball's unwritten rules aren't etiquette. <b>They're exploitable mechanics.</b> Document them. Weaponize them. Make everyone else lose their minds.</p>
      ${firstTime ? quick : ''}
      ${firstTime ? '<details class="drawer more"><summary>More ways to play <span class="muted small">team styles, season length, difficulty, coaches, challenges</span></summary>' : ''}
      <div class="title-main">
        <div class="cover">
          <div class="label">PROPERTY OF THE GM</div>
          <h2>A new notebook</h2>
          ${firstTime ? '' : '<input id="teamName" type="text" value="Port Hollis Dirtbags" maxlength="32" aria-label="Team name">'}
          <div class="phils">${Object.entries(UW.PHILOSOPHIES).map(([id, ph]) => `<button class="phil ${newPhil === id ? 'on' : ''}" data-act="phil" data-id="${id}"><b>${ph.name}</b><i>${ph.blurb}</i><span>${ph.desc}</span></button>`).join('')}</div>
          <div class="flexrow small"><span>Season</span>
            <button class="ghost tiny ${newLen === 'short' ? 'on' : ''}" data-act="len" data-id="short">15 games</button>
            <button class="ghost tiny ${newLen === 'full' ? 'on' : ''}" data-act="len" data-id="full">30 games</button>
            <span style="margin-left:10px">Difficulty</span>
            ${Object.entries(UW.DIFF).map(([id, d]) => `<button class="ghost tiny ${newDiff === id ? 'on' : ''}" data-act="diff" data-id="${id}" title="${esc(d.desc)}">${d.name}</button>`).join('')}</div>
          <div class="flexrow small mt"><span>Coach</span>${Object.entries(UW.COACHES).map(([id, c]) => `<button class="ghost tiny ${(UW.newOpts.coach || 'ray') === id ? 'on' : ''}" data-act="coach" data-id="${id}" title="${esc(c.perk)}" ${UW.coachUnlocked(id) ? '' : 'disabled'}>${UW.coachUnlocked(id) ? '' : '🔒 '}${c.name.split(',')[0]}</button>`).join('')}</div>
          <div class="flexrow small mt">
            <label><input type="checkbox" data-act="opt" data-id="randomLeague" ${newCareerOpts.randomLeague ? 'checked' : ''}> Randomized league</label>
            <label><input type="checkbox" data-act="opt" data-id="ironman" ${newCareerOpts.ironman ? 'checked' : ''}> Ironman</label></div>
          <div class="slots">${saves.map(({ n, S: sv }) => `<div class="slot"><div class="small muted">SLOT ${n}</div>
            ${sv ? `<b>${esc(sv.teamName)}</b><div class="small muted">Season ${sv.season || 1} · game ${sv.day + 1} · ${sv.standings.us.w}-${sv.standings.us.l}${sv.career && sv.career.titles ? ` · ${sv.career.titles}🏆` : ''}${sv.story ? ' · story' : sv.scenario ? ' · challenge' : sv.daily ? ' · daily' : ''}</div>
              <div class="flexrow mt"><button class="tiny" data-act="continue" data-n="${n}">Continue</button><button class="tiny ghost" data-act="delslot" data-n="${n}" aria-label="Delete slot ${n}">✕</button></div>`
              : `<div class="small muted">Empty</div><button class="tiny mt" data-act="new" data-n="${n}">Start here →</button>`}</div>`).join('')}</div>
        </div>
        <div>
          ${(() => { const sv = saves.find(x => x.S); return sv ? `<div class="card resume clip"><div class="small muted">PICK UP WHERE YOU LEFT OFF</div>
            <div class="flexrow" style="flex-wrap:nowrap">${UW.ART.crest({ id: 'us', name: sv.S.teamName.split(' ').pop(), city: sv.S.teamName, color: '#b8241b' }, 40)}<div><b>${esc(sv.S.teamName)}</b><div class="small muted">Season ${sv.S.season || 1} · game ${sv.S.day + 1} · ${sv.S.standings.us.w}-${sv.S.standings.us.l}</div></div>
            <button class="right" data-act="continue" data-n="${sv.n}">Continue →</button></div></div>` : ''; })()}
          <div class="modes">
            ${mode('story', 'story', 'Story', `The Unwritten Act${ach.scn_story ? ' ✓' : ''}`)}
            ${mode('exhibition', 'exhibition', 'Exhibition', 'One game, nothing saved')}
            ${played || firstTime ? mode('daily', 'daily', 'Daily challenge', today ? `Played today: ${today.w}-${today.l}` : UW.todayStr()) : ''}
            ${mode('importsave', 'import', 'Import a save', 'Paste a save code')}
          </div>
          ${played || firstTime ? '' : '<div hidden>'}<div class="card mt"><h3>League code <span class="muted small">same league for everyone who enters it</span></h3>
            <div class="flexrow"><input type="text" id="codeIn" class="small-input" placeholder="UNW-XXXXXX-0S1N" value="${esc(codeInput)}" aria-label="League code">
              <button class="tiny" data-act="playcode">Play</button><button class="tiny ghost" data-act="newcode">New code</button></div>
            ${(() => { const d = UW.duels()[codeInput.toUpperCase()]; return d ? `<div class="small mt">Duel: ${d.map(x => `<b>${esc(x.team)}</b> ${x.w}-${x.l}, ${x.malice} malice`).join(' · ')}</div>` : ''; })()}</div>${played || firstTime ? '' : '</div>'}
          <div class="flexrow mt small">
            <button class="ghost tiny" data-act="achievements">🏆 ${Object.keys(ach).filter(k => !k.startsWith('scn_')).length}/${Object.keys(UW.ACHIEVEMENTS).length}</button>
            <button class="ghost tiny" data-act="hall">Hall of GMs (${UW.hall().length})</button>
            <button class="ghost tiny" data-act="settings">⚙ Settings</button>
            <button class="ghost tiny" data-act="report">📋 Playtest report</button>
          </div>
          <div class="theory mt" aria-label="How it works: write the rule, he loses it, you score">
            <div>${UW.ART.ui('notebook', 34)}<span>write the rule</span></div><i>→</i>
            <div>${UW.ART.ui('fire', 34)}<span>he loses it</span></div><i>→</i>
            <div>${UW.ART.ui('ball', 34)}<span>you score</span></div></div>
        </div>
      </div>
      <div style="max-width:1020px;margin:0 auto">
        ${firstTime || veteran ? '' : '<details class="drawer more"><summary>More ways to play <span class="muted small">the ladder, scenarios, rule packs</span></summary>'}
        <details class="drawer" ${veteran ? 'open' : ''}><summary>The Ladder <span class="muted small">eight escalating challenges</span></summary>
          <div class="grid g4 mt">${UW.LADDER.map((d, i) => `<div class="scn ${ach['scn_' + d.id] ? 'done' : ''}"><div class="small muted">RUNG ${i + 1}</div><b>${d.name.replace(/^Rung \d+: /, '')}</b><div class="small">${d.desc}</div>
            ${UW.ladderUnlocked(i) ? `<button class="tiny mt" data-act="scenario" data-id="${d.id}">${ach['scn_' + d.id] ? 'Replay' : 'Climb'}</button>` : '<div class="small muted mt">🔒 Locked</div>'}</div>`).join('')}</div></details>
        <details class="drawer"><summary>Scenarios <span class="muted small">${scen.filter(([id]) => ach['scn_' + id]).length}/${scen.length} beaten</span></summary>
          <div class="grid g3 mt">${scen.map(([id, sc]) => `<div class="scn ${ach['scn_' + id] ? 'done' : ''}"><b>${sc.name}</b>${ach['scn_' + id] ? ' <span class="pen">✓</span>' : ''}<div class="small">${sc.desc}</div>
            <div class="small muted">${UW.PHILOSOPHIES[sc.phil].name} · ${sc.length === 'short' ? '15' : '30'} games</div><button class="tiny mt" data-act="scenario" data-id="${id}">Play</button></div>`).join('')}</div></details>
        <details class="drawer"><summary>Rule packs &amp; extras</summary>
          <div class="flexrow small mt">
            <span>Rule packs: ${UW.listPacks().length ? UW.listPacks().map(pk => `<span class="chip">${esc(pk.name)} (${Object.keys(pk.rules).length})</span>`).join('') : '<span class="muted">none</span>'}</span>
            <label class="filebtn">Load pack (.json)<input type="file" accept=".json,application/json" data-chg="pack" hidden></label>
            <button class="ghost tiny" data-act="samplepack">Install sample pack</button>
            ${UW.listPacks().length ? '<button class="ghost tiny" data-act="clearpacks">Remove packs</button>' : ''}
            <button class="ghost tiny" data-act="sound">${UW.FX.soundOn ? '🔊 Sound on' : '🔈 Sound off'}</button>
            <button class="ghost tiny" data-act="voice">${UW.FX.voiceOn ? '📢 Announcer on' : '📢 Announcer off'}</button>
            <button class="ghost tiny" data-act="rm">${UW.FX.reducedMotion ? 'Reduced motion: on' : 'Reduced motion: off'}</button>
            <button class="ghost tiny" data-act="narrate">${narrate ? 'Narration: on' : 'Narration: off'}</button>
          </div></details>
        <details class="drawer"><summary>How it works</summary>
          <ul class="small" style="padding-left:18px">
            <li><b>Research</b> unwritten rules. <b>Assign</b> them to players whose personalities amplify them.</li>
            <li><b>Scout</b> opposing pitchers to learn what makes them snap. Ire drains composure; low composure means walks and hanging pitches.</li>
            <li>During games you make the <b>big calls</b>: admire the homer? push him over the edge? hit back?</li>
            <li>Angry pitchers <b>retaliate</b>, furious teams <b>rally</b>, opponents <b>adapt</b>, and the league <b>copies you</b>.</li>
            <li>At 100 heat, the Commissioner writes your favorite trick into the official rulebook.</li></ul></details>
        ${firstTime || veteran ? '' : '</details>'}
      </div>
      ${firstTime ? '</details>' : ''}
    </div>`;
  }

  // =========================================================================
  // Office header & tabs
  // =========================================================================
  function headerHTML() {
    const st = S.standings.us;
    let sub;
    if (S.phase === 'playoffs') sub = `CHAMPIONSHIP SERIES vs ${UW.teamById(S.playoff.opp).name} — ${S.playoff.w}-${S.playoff.l}`;
    else {
      const si = UW.seriesInfo(S);
      sub = `Game ${S.day + 1}/${UW.totalGames(S)} · <b>${st.w}-${st.l}</b> · series game ${si.game} (${si.w}-${si.l})`;
    }
    const ident = (S.identity ? ` · ${UW.IDENTITIES[S.identity].name}` : '') + (UW.BCAST.defending && UW.BCAST.defending(S) ? ' · <span class="defchip">Defending champions</span>' : '');
    return `<div class="hdr">
      <div class="team"><span class="mgr-av" title="You. ${['Clean-cut, for now.', 'A little loose around the collar.', 'Stubble. A toothpick. It is happening.', 'Sunglasses indoors.', 'Fully villainous.'][UW.ART.managerLevel(S)]}">${UW.ART.manager(UW.ART.managerLevel(S), 44)}</span>${UW.ART.crest({ id: 'us', name: S.teamName.split(' ').pop(), city: S.teamName, color: '#b8241b' }, 40)}<div>${esc(S.teamName)}<small>Season ${S.season || 1} · ${sub}${ident}</small>
        ${S.scenario ? (() => { const sc = UW.scenarioStatus(S); return `<small class="scn-chip">Scenario: <b>${sc.name}</b> — ${sc.progress}${sc.failed ? ' · <span class="out">FAILED</span>' : sc.done ? ' · ✓' : ''}</small>`; })() : ''}</div></div>
      <div class="stats">
        ${S.phase === 'playoffs' ? `<div class="ps-logo">${UW.ART.postseason(104)}</div>` : ''}
        <div class="stat hero" title="Runs you manufactured by making people angry. The number this whole game is about."><div class="v ${bumped('malice', S.malice.toFixed(1))}" ${fromOf('malice', S.malice)}>${S.malice.toFixed(1)}</div><div class="k">Malice runs</div>${UW.ART.spark((S.gameLog || []).filter(x => x.season === (S.season || 1)).slice(-14).map(x => x.malice), 76, 16, '#b8241b')}</div>
        <div class="stat"><div class="v" style="color:${S.money < 0 ? 'var(--red)' : 'inherit'}" ${fromOf('money', S.money, 'money')}>${U.money(S.money)}</div><div class="k">Budget</div></div>
        ${stat(S.rp, 'Research')}
        <div class="stat" title="${esc(TIPS['League heat'])}"><div class="v" style="color:${S.heat >= 60 ? 'var(--red)' : 'inherit'}">${Math.round(S.heat)}</div><div class="k">Heat</div>
          ${(S.heatHist || []).length > 1 ? UW.ART.spark(S.heatHist.slice(-14), 70, 16, '#a3520c') : `<div class="heatbar"><i style="width:${Math.min(100, S.heat)}%"></i></div>`}</div>
      </div>
    </div>
    <div class="subline small muted">Coach: ${UW.COACHES[S.coach || 'ray'].name} · Villainy ${Math.round(S.villainy)} · Clubhouse mood ${Math.round(S.morale)} · Payroll ${U.money(UW.payroll(S))} · ${S.actions}/2 office actions left</div>`;
  }
  const stat = (v, k) => `<div class="stat"><div class="v ${bumped(k, v)}" ${fromOf(k, v)}>${v}</div><div class="k">${k}</div></div>`;
  // header numbers tick from where they were to where they are now
  const prevNums = {};
  function fromOf(k, v, fmt) {
    const was = prevNums[k]; prevNums[k] = +v;
    if (was === undefined || was === +v || !isFinite(+v)) return '';
    return `data-count="${+v}" data-from="${was}"${fmt ? ` data-fmt="${fmt}"` : ''}`;
  }
  const lastStats = {};
  function bumped(k, v) { const was = lastStats[k]; lastStats[k] = String(v); return was !== undefined && was !== String(v) ? 'bump' : ''; }

  const OLD_TABS = { rulebook: ['notebook', 'rules'], research: ['notebook', 'research'], arms: ['notebook', 'arms'], clubhouse: ['team', 'clubhouse'], market: ['team', 'market'], career: ['league', 'career'], standings: ['league', 'standings'] };
  function setTab(t) {
    if (OLD_TABS[t]) { tab = OLD_TABS[t][0]; subtab[tab] = OLD_TABS[t][1]; } else tab = t;
  }
  function subTabsFor(t) {
    if (t === 'notebook') return [['rules', 'The Rulebook'], ['research', 'Research'], ['arms', 'The Arms Race']].filter(([id]) => id !== 'arms' || UW.featureOn(S, 'arms'));
    if (t === 'team') return [['clubhouse', 'Clubhouse'], ['market', UW.featureOn(S, 'trades') ? 'Market & Trades' : 'Market']].filter(([id]) => UW.featureOn(S, id));
    if (t === 'league') return [['standings', 'Standings & Rivals'], ['analytics', 'Malice Analytics'], ['shame', 'Hall of Shame']].filter(([id]) => id !== 'analytics' || UW.featureOn(S, 'analytics')).concat(UW.featureOn(S, 'career') ? [['career', 'Career']] : []);
    return [];
  }
  function tabsHTML() {
    const T = [['office', 'Front Office'], ['plan', 'Game Plan'], ['notebook', 'The Notebook'], ['team', 'The Team'], ['league', 'League']]
      .filter(([id]) => id !== 'team' || UW.featureOn(S, 'market') || UW.featureOn(S, 'clubhouse'));
    const subs = subTabsFor(tab);
    if (subs.length && !subs.some(x => x[0] === subtab[tab])) subtab[tab] = subs[0][0];
    return `<div class="tabs">${T.map(([id, n]) => `<button class="${tab === id ? 'on' : ''}" data-act="tab" data-tab="${id}">${n}</button>`).join('')}
      <span class="spacer"></span>
      ${S.code ? `<button class="ghost tiny" data-act="copytext" data-t="${S.code}" title="League code: share it for a duel">${S.code}</button>` : ''}
      ${S.story ? '<span class="chip">📖 Story</span>' : ''}${S.exhibition ? '<span class="chip">⚡ Exhibition</span>' : ''}
      <button class="ghost tiny" data-act="settings" aria-label="Settings">⚙</button>
      <button class="ghost tiny" data-act="sound" aria-label="Toggle sound">${UW.FX.soundOn ? '🔊' : '🔈'}</button>
      <button class="ghost tiny" data-act="quit">Save &amp; quit</button></div>
      ${subs.length > 1 ? `<div class="subtabs">${subs.map(([id, n]) => `<button class="${subtab[tab] === id ? 'on' : ''}" data-act="sub" data-id="${id}">${n}</button>`).join('')}</div>` : ''}`;
  }

  function tabHTML() {
    switch (tab) {
      case 'plan': return planHTML();
      case 'office': return officeHTML() + `<div class="mt">${deskHTML()}</div>`; // v17: tonight first; the desk (its items are also tabs and actions) below
      case 'notebook': return subtab.notebook === 'research' ? researchHTML() : subtab.notebook === 'arms' ? armsHTML() : rulebookHTML();
      case 'team': return subtab.team === 'market' ? marketHTML() : clubhouseHTML();
      case 'league': return subtab.league === 'career' ? careerHTML() : subtab.league === 'analytics' ? analyticsHTML() : subtab.league === 'shame' ? shameHTML() : leagueHTML();
      default: return officeHTML();
    }
  }

  function analyticsHTML() {
    const L = (S.gameLog || []).filter(x => x.season === (S.season || 1));
    const all = S.gameLog || [];
    if (!all.length) return '<h2>Malice Analytics</h2>' + UW.ART.empty('chart', 'Play some games. The data will come.');
    const runs = L.reduce((a, x) => a + x.runs, 0), mal = L.reduce((a, x) => a + x.malice, 0);
    const avgIre = L.length ? Math.round(L.reduce((a, x) => a + x.ire, 0) / L.length) : 0;
    const broke = L.filter(x => x.broke).length;
    const rs = Object.entries(S.ruleStats || {}).filter(([id, x]) => UW.RULES[id] && x.games >= 2).map(([id, x]) => ({ id, v: x.malice / x.games, ire: x.ire / x.games, g: x.games })).sort((a, b) => b.v - a.v).slice(0, 8);
    // chart 1: stacked bars per game — malice runs vs other runs
    const W = 640, H = 170, pad = 28, n = Math.max(1, L.length), bw = Math.max(3, Math.min(18, (W - pad * 2) / n - 2));
    const maxR = Math.max(4, ...L.map(x => x.runs));
    const y = v => H - 18 - (v / maxR) * (H - 34);
    const bars = L.map((x, i) => {
      const cx = pad + i * ((W - pad * 2) / n), other = Math.max(0, x.runs - x.malice);
      return `<g data-tip="Game ${x.day}: ${x.runs} runs, ${x.malice.toFixed(1)} from malice${x.broke ? ' — broke their starter' : ''} (${x.win ? 'W' : 'L'})">
        <rect x="${cx}" y="${y(other)}" width="${bw}" height="${Math.max(0, H - 18 - y(other))}" fill="#2b6cb0" rx="2"/>
        <rect x="${cx}" y="${y(x.runs) }" width="${bw}" height="${Math.max(0, y(other) - y(x.runs) - (x.malice > 0.05 ? 2 : 0))}" fill="#c2281d" rx="2"/>
        ${x.runs === 0 ? `<rect x="${cx}" y="${H - 21}" width="${bw}" height="3" rx="1" fill="#8a7f6a"/>` : ''}
        ${i === 0 || (i + 1) % 5 === 0 ? `<text x="${cx + bw / 2}" y="${H - 3}" class="axis" text-anchor="middle">${x.day}</text>` : ''}
        <rect x="${cx - 1}" y="0" width="${bw + 2}" height="${H}" fill="transparent"/></g>`;
    }).join('');
    const grid = [0, Math.round(maxR / 2), maxR].map(v => `<line x1="${pad}" x2="${W - 6}" y1="${y(v)}" y2="${y(v)}" stroke="#d8ccb0" stroke-width="1"/><text x="4" y="${y(v) + 4}" class="axis">${v}</text>`).join('');
    // chart 2: rule efficiency (single series, horizontal bars, direct labels)
    const maxV = Math.max(0.1, ...rs.map(r => r.v));
    const rule = rs.map((r, i) => `<g data-tip="${UW.RULES[r.id].name}: ${r.v.toFixed(2)} malice runs per game used (${r.g} games, ${Math.round(r.ire)} ire/game)"><rect x="0" y="${i * 22}" width="600" height="22" fill="transparent"/>
      <text x="0" y="${i * 22 + 14}" class="lbl">${UW.RULES[r.id].name}</text>
      <rect x="170" y="${i * 22 + 3}" width="${Math.max(3, r.v / maxV * 380)}" height="14" rx="3" fill="#c2281d"/>
      <text x="${176 + r.v / maxV * 380}" y="${i * 22 + 14}" class="val">${r.v.toFixed(2)}</text></g>`).join('');
    // chart 3: ire vs runs (single-series scatter)
    const maxI = Math.max(50, ...all.map(x => x.ire)), maxRR = Math.max(4, ...all.map(x => x.runs));
    const dots = all.slice(-120).map(x => `<g data-tip="${x.ire} ire → ${x.runs} runs (${x.malice.toFixed(1)} malice)"><circle cx="${30 + x.ire / maxI * 590}" cy="${150 - x.runs / maxRR * 130}" r="10" fill="transparent"/><circle cx="${30 + x.ire / maxI * 590}" cy="${150 - x.runs / maxRR * 130}" r="4" fill="#c2281d" fill-opacity=".55" stroke="#fffbea" stroke-width="2"/></g>`).join('');
    const pitchers = [];
    UW.TEAMS.forEach(t => S.opps[t.id].starters.forEach(sp => { if (sp.hist.faced) pitchers.push({ sp, t }); }));
    pitchers.sort((a, b) => (b.sp.hist.chased + b.sp.hist.ejected) - (a.sp.hist.chased + a.sp.hist.ejected));
    return `<h2>Malice Analytics <span class="muted small">Season ${S.season || 1}</span></h2>
      <div class="tiles">
        <div class="tile"><div class="k">Malice runs</div><div class="v" data-count="${mal.toFixed(1)}">${mal.toFixed(1)}</div></div>
        <div class="tile"><div class="k">Share of all runs</div><div class="v">${runs ? Math.round(mal / runs * 100) : 0}%</div></div>
        <div class="tile"><div class="k">Ire per game</div><div class="v" data-count="${avgIre}">${avgIre}</div></div>
        <div class="tile"><div class="k">Starters broken</div><div class="v">${broke}/${L.length}</div></div>
      </div>
      <div class="printout mt"><h3>Runs per game: from malice vs everything else</h3>${insight(L, rs)}
        <div class="legend small"><span><i style="background:#c2281d"></i>Malice runs</span><span><i style="background:#2b6cb0"></i>${L.length > 20 ? 'All runs (line)' : 'Other runs'}</span><span><i style="background:#8a7f6a;height:3px"></i>Shut out</span><span class="muted">x-axis: game number</span></div>
        ${L.length ? (L.length > 20 ? runsLine(L, W, H, pad, y, grid) : `<svg viewBox="0 0 ${W} ${H}" class="chart" style="max-width:${Math.max(360, L.length * 46 + 80)}px" role="img" aria-label="Runs per game, split into malice runs and other runs">${grid}${bars}</svg>`) : UW.ART.empty('chart', 'No games this season yet.')}</div>
      <div class="grid g2 mt">
        <div class="printout"><h3>Which rules make runs <span class="muted small">malice runs per game used</span></h3>
          ${rs.length ? `<svg viewBox="0 0 600 ${rs.length * 22 + 6}" class="chart" role="img" aria-label="Malice runs per game by rule">${rule}</svg>` : '<div class="small muted">Not enough data yet.</div>'}</div>
        <div class="printout"><h3>Ire vs runs <span class="muted small">every game, career</span></h3>
          <svg viewBox="0 0 640 170" class="chart" role="img" aria-label="Scatter of ire generated versus runs scored">
            <line x1="30" x2="630" y1="150" y2="150" stroke="#b5a988"/><line x1="30" x2="30" y1="10" y2="150" stroke="#b5a988"/>
            <text x="560" y="166" class="axis">ire →</text><text x="2" y="16" class="axis">runs</text>${dots}</svg></div>
      </div>
      <div class="printout mt"><h3>Where the ire came from <span class="muted small">ire per game, each series this season</span></h3>
        ${L.length ? UW.ART.ireHeatmap(L) : UW.ART.empty('chart', 'No games this season yet.')}</div>
      <details class="card mt"><summary><b>The pitchers you've broken</b> (table)</summary>
        <table><tr><th>Pitcher</th><th>Team</th><th>Faced</th><th>Chased</th><th>Ejected</th><th>Hit your guys</th><th></th></tr>
        ${pitchers.slice(0, 12).map(({ sp, t }) => `<tr><td>${esc(sp.name)}${sp.ace ? ' ★' : ''}</td><td>${t.name}</td><td class="num">${sp.hist.faced}</td><td class="num">${sp.hist.chased}</td><td class="num">${sp.hist.ejected}</td><td class="num">${sp.hist.beaned}</td><td>${sp.nemesis ? '<span class="pen">nemesis</span>' : ''}</td></tr>`).join('')}</table></details>
      <details class="card mt"><summary><b>Game log</b> (table)</summary>
        <table><tr><th>G</th><th>Opp</th><th>Score</th><th>Ire</th><th>Malice</th><th>Broke starter</th></tr>${L.slice().reverse().map(x => `<tr><td class="num">${x.day}</td><td>${UW.teamById(x.opp) ? UW.teamById(x.opp).name : x.opp}</td><td>${x.win ? 'W' : 'L'} ${x.runs}-${x.ra}</td><td class="num">${x.ire}</td><td class="num">${x.malice.toFixed(1)}</td><td>${x.broke ? `inning ${x.inn}` : ''}</td></tr>`).join('')}</table></details>`;
  }

  // Past 20 games, bars get too thin to read: total runs as a line, malice runs as a filled band under it
  function runsLine(L, W, H, pad, y, grid) {
    const n = L.length, x = i => pad + 6 + i * ((W - pad * 2 - 12) / (n - 1));
    const tot = L.map((g, i) => `${x(i).toFixed(1)},${y(g.runs).toFixed(1)}`).join(' ');
    const mal = L.map((g, i) => `${x(i).toFixed(1)},${y(g.malice).toFixed(1)}`).join(' ');
    const base = y(0).toFixed(1);
    const hits = L.map((g, i) => `<g data-tip="Game ${g.day}: ${g.runs} runs, ${g.malice.toFixed(1)} from malice (${g.win ? 'W' : 'L'})"><rect x="${(x(i) - 6).toFixed(1)}" y="0" width="12" height="${H}" fill="transparent"/><circle cx="${x(i).toFixed(1)}" cy="${y(g.runs).toFixed(1)}" r="2.6" fill="#2b6cb0"/></g>`).join('');
    const ticks = L.map((g, i) => i === 0 || (i + 1) % 10 === 0 ? `<text x="${x(i)}" y="${H - 3}" class="axis" text-anchor="middle">${g.day}</text>` : '').join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Runs per game as a line, with malice runs filled beneath">${grid}
      <polygon points="${x(0).toFixed(1)},${base} ${mal} ${x(n - 1).toFixed(1)},${base}" fill="#c2281d" fill-opacity=".85"/>
      <polyline points="${tot}" fill="none" stroke="#2b6cb0" stroke-width="2" stroke-linejoin="round"/>${hits}${ticks}</svg>`;
  }

  function insight(L, rs) {
    if (!L.length) return '';
    const share = L.reduce((a, x) => a + x.malice, 0) / Math.max(1, L.reduce((a, x) => a + x.runs, 0));
    const top = rs[0] ? UW.RULES[rs[0].id].name : null;
    const note = share >= 0.3 ? `${Math.round(share * 100)}% of our runs are malice. The system works.` : share >= 0.12 ? `${Math.round(share * 100)}% malice. ${top ? top + ' is carrying us.' : 'Push harder.'}` : 'We\'re basically just playing baseball. Unacceptable.';
    return `<div class="margin-note">${esc(note)}</div>`;
  }

  function shameHTML() {
    const H = (S.shame || []).slice().reverse();
    return `<h2>The Hall of Shame <button class="ghost tiny" data-act="yearbook">Open the yearbook</button></h2><p class="small muted" style="margin-top:-4px">Every front page you'd rather your mother didn't see.</p>
      ${H.length ? `<div class="shame-wall">${H.map(x => `<div class="shame"><div class="photo">${UW.ART.newsPhoto(/^[a-z]+$/.test(x.photo) ? x.photo : 'celebrate')}</div><div class="big-head">${esc(x.head)}</div><div class="small muted">Season ${x.season}, game ${x.day} · ${x.win ? 'W' : 'L'} ${x.score} vs ${esc(x.opp)}</div></div>`).join('')}</div>` : UW.ART.empty('shame', 'Nothing shameful yet. Disappointing.')}`;
  }

  function notebookDoc() {
    const rules = Object.entries(S.rules).filter(([, st]) => st.status !== 'locked');
    const combos = UW.COMBOS.filter(c => S.combos[c.id]);
    const e = esc;
    return `<!doctype html><html><head><meta charset="utf-8"><title>${e(S.teamName)} — The Notebook</title>
      <style>body{font:15px/1.5 Georgia,serif;max-width:760px;margin:30px auto;padding:0 20px;background:#f3ecd9;color:#23201b}
      h1{font-family:'Courier New',monospace;border-bottom:3px double #23201b}h2{font-family:'Courier New',monospace;margin-top:28px}
      .r{border-left:4px solid #c2281d;padding:4px 10px;margin:10px 0;background:#fffbea}.m{color:#5a5346;font-size:13px}.b{color:#c2281d;font-weight:bold}
      @media print{body{background:#fff}}</style></head><body>
      <h1>THE NOTEBOOK — ${e(S.teamName)}</h1><p class="m">Property of the GM. Season ${S.season || 1}. ${combos.length} combinations discovered. ${S.written.length} rules written into the official rulebook because of this document.</p>
      <h2>The Unwritten Rules</h2>${rules.map(([id, st]) => `<div class="r"><b>${e(UW.RULES[id].name)}</b> ${st.status === 'banned' || st.status === 'closed' ? '<span class="b">[BANNED]</span>' : ''}<br>${e(UW.RULES[id].desc)}<div class="m">Trigger: ${e(UW.RULES[id].trigger)} · Used ${st.total}× · Deniability ${UW.denyOf(S, id)}</div></div>`).join('')}
      <h2>Combinations</h2>${combos.length ? combos.map(c => `<div class="r"><b>${e(c.name)}</b>: ${e(c.desc)}</div>`).join('') : '<p class="m">None yet.</p>'}
      <h2>The Official Rulebook, as amended because of us</h2>${S.written.map(w => `<div class="r m">${e(w.text)}</div>`).join('') || '<p class="m">Untouched.</p>'}
      <h2>Field notes</h2>${(S.highlights || []).slice(-10).map(h => `<p class="m">S${h.season} G${h.day}: ${e(h.text)}</p>`).join('')}
      </body></html>`;
  }

  function armsHTML() {
    const found = Object.entries(S.rules).filter(([, st]) => st.status !== 'locked')
      .map(([id, st]) => ({ id, st, season: (st.found || {}).season || 1, day: (st.found || {}).day || 0 }))
      .sort((x, y) => x.season - y.season || x.day - y.day);
    const combos = UW.COMBOS.filter(c => S.combos[c.id]);
    const written = S.written.slice().sort((x, y) => (x.season || 1) - (y.season || 1) || x.day - y.day);
    const repeals = S.repeals || [];
    return `<h2>The Arms Race <button class="ghost tiny" data-act="exportnb">📓 Export the notebook</button></h2>
      <p class="small muted" style="margin-top:-4px">Your notebook on the left. The official rulebook — amended because of you — on the right.</p>
      <div class="arms">
        <div class="book mine"><h3>📓 Your notebook <span class="muted small">${found.length} rules · ${combos.length} combos</span></h3>
          ${found.map(f => `<div class="entry"><span class="d">S${f.season} G${f.day + 1}</span> <b>${R(f.id).name}</b>
            ${f.st.status === 'banned' ? '<span class="chip">banned</span>' : f.st.status === 'closed' ? '<span class="chip">closed</span>' : f.st.status === 'loophole' ? '<span class="chip">loophole</span>' : ''}
            ${f.st.how === 'opponents' ? '<span class="small pen">learned from the enemy</span>' : f.st.how === 'archives' ? '<span class="small pen">from the archives</span>' : ''}
            <span class="small muted">used ${f.st.total}×</span></div>`).join('')}
          ${combos.length ? `<div class="small mt"><b>Combos:</b> ${combos.map(c => c.name).join(' · ')}</div>` : ''}
        </div>
        <div class="book theirs"><h3>⚖️ The official rulebook <span class="muted small">${written.length} amendments</span></h3>
          ${written.length ? written.map(w => `<div class="entry"><span class="d">S${w.season || 1} G${w.day + 1}</span> ${esc(w.text)} ${w.closed ? '<span class="chip">loophole closed</span>' : ''}</div>`).join('') : '<div class="small muted">Untouched. For now.</div>'}
          ${repeals.map(r => `<div class="entry repeal"><span class="d">S${r.season}</span> <i>Repealed:</i> ${R(r.rule).name}</div>`).join('')}
        </div>
      </div>`;
  }

  // =========================================================================
  // Front office
  // =========================================================================
  function deskHTML() {
    const notices = UW.modsOf(S).length + (S.investigation ? 1 : 0);
    const pin = newPin; newPin = false;
    return `<div class="officewall-wrap">${UW.ART.officeWall(S)}</div><div class="desk ${pin ? 'newpin' : ''}">${UW.ART.desk({ events: S.events.length, notices, clippings: (S.shame || []).length, season: S.season || 1, letters: S.written.length, trophies: (S.career || {}).titles || 0, level: UW.ART.managerLevel(S) })}<div class="deskhint">your desk — click things</div></div>`;
  }
  function officeHTML() {
    const oppId = UW.nextOpp(S);
    const T = UW.teamById(oppId), O = S.opps[oppId], sp = UW.nextStarter(S);
    const home = UW.isHome(S);
    const active = activeRuleIds();
    const missing = UW.allPlayers(S).filter(p => p.injured > 0 || p.suspended > 0);
    const si = S.phase === 'playoffs' ? null : UW.seriesInfo(S);
    const race = UW.playoffRace(S);
    // Tonight is the focal point; everything else is a quieter supporting panel below it.
    return `<div class="card tape tonight">
        <div class="tn-sky" aria-hidden="true">${UW.ART.skyline(T)}</div>
        <div class="tn-grid">
          <div class="tn-who">
            <div class="kicker">${S.phase === 'playoffs' ? `CHAMPIONSHIP SERIES — GAME ${S.playoff.w + S.playoff.l + 1} (${S.playoff.w}-${S.playoff.l})` : `TONIGHT · SERIES ${S.sIdx + 1} — GAME ${si.game} OF 3 · ${si.w}-${si.l}`}</div>
            <h2 class="flexrow">${UW.ART.crest(T, 56)} <span>${home ? 'vs' : 'at'} ${T.city} ${T.name}</span></h2>
            <div class="small">${esc(T.blurb)}</div>
            <div class="flexrow small mt">
              <span>Record <b>${S.standings[oppId].w}-${S.standings[oppId].l}</b></span>
              <span>OFF ${T.off} · PIT ${T.pit} · DEF ${T.def}</span>
              <span>Traditionalism ×${T.tradition}</span>
            </div>
            ${meter('Rivalry', O.rivalry, 'tilt', O.rivalry >= 40 ? 'They hate you' : '')}
            ${UW.MANAGERS[oppId] ? `<div class="small mgr-line">${UW.ART.managerBust(UW.MANAGERS[oppId].name, T.color, 34)}<b>Manager:</b> ${UW.MANAGERS[oppId].name} <span class="chip">${UW.MANAGERS[oppId].label}</span> ${UW.MANAGERS[oppId].note}</div>` : ''}
          </div>
          <div class="tn-go">
            <div class="small"><b>Tonight's tactics:</b> ${active.length ? active.map(id => `<span class="chip">${R(id).name}</span>`).join('') : '<span class="muted">None. You\'re just... playing baseball?</span>'}
              <button class="ghost tiny" data-act="tab" data-tab="plan">Edit plan</button></div>
            ${missing.length ? `<div class="small mt out">Unavailable: ${missing.map(p => `${esc(p.name)} (${p.injured ? 'injured ' + p.injured : 'suspended ' + p.suspended})`).join(', ')}</div>` : ''}
            ${umpHTML()}
            ${UW.modsOf(S).map(m => `<div class="ban-notice small" style="margin:8px 0">📢 ${esc(m.text)} <span class="muted">${m.permanent ? '(permanent)' : `(${m.until - S.day} game${m.until - S.day === 1 ? '' : 's'} left)`}</span></div>`).join('')}
            ${projHTML()}
            <div class="mt flexrow tn-cta"><button class="big red" data-act="play">Play Ball →</button>
              <button class="ghost" data-act="project" title="${UW.projectCost(S) ? 'Costs 1 RP. Free for Analysts or with Composure Analytics.' : 'Free'}">Run the numbers${UW.projectCost(S) ? ' (1 RP)' : ''}</button></div>
          </div>
        </div>
      </div>
      <div class="office-sub mt">
        <div class="col">
          <div class="dossier card" style="background:var(--news)">${dossierHTML(sp, O)}</div>
          ${intelHTML(O)}
        </div>
        <div class="col">
          <div class="card">
            <h3>Office <span class="muted small">(${S.actions} action${S.actions === 1 ? '' : 's'} left today)</span>
              <label class="small right"><input type="checkbox" data-act="assist" data-id="on" ${S.assistant && S.assistant.on ? 'checked' : ''}> Assistant GM</label></h3>
            ${assistantLog.length ? `<div class="small muted">Assistant: ${assistantLog.slice(0, 3).map(esc).join(' · ')}</div>` : ''}
            <div class="actions">
              ${Object.entries(UW.ACTIONS).map(([id, a]) => `<button class="action" data-act="action" data-id="${id}" ${S.actions <= 0 || !a.can(S) ? 'disabled' : ''}>
                <b>${a.dyn ? '⭐ ' + a.dyn(S).name : a.name}</b><span>${a.dyn ? a.dyn(S).desc : a.desc}</span></button>`).join('')}
            </div>
          </div>
          ${race && S.day >= Math.floor(UW.totalGames(S) * 0.5) ? `<div class="card mt race ${race.final ? 'final' : ''}"><h3>${race.final ? '🏁 Final week' : 'The playoff race'}</h3><div><b>#${race.rank}</b> · ${race.line}</div></div>` : ''}
          ${UW.featureOn(S, 'career') && S.goals ? `<div class="card mt"><h3>The owner's goals <span class="muted small">patience ${Math.round(S.career.patience)}</span></h3>
            ${S.goals.map(id => { const ok = UW.OWNER_GOALS[id].check(S); return `<div class="small">${ok ? '✅' : '⬜'} ${UW.OWNER_GOALS[id].name}</div>`; }).join('')}
            <div class="small muted">Each met goal: +7 patience. Each missed: −5.</div></div>` : ''}
        </div>
        <div class="col">
          <div class="card clip">
            <h3>${UW.COMMISSIONER}</h3>
            <div class="thermo ${heatRose ? 'rise' : ''}">${UW.ART.thermo(S.heat)}<div style="flex:1">${meter('League heat', S.heat, 'ire', S.heat >= 100 ? 'NEW RULE INCOMING' : S.heat >= 60 ? 'Fines every game' : 'Watching')}</div>${UW.ART.character('commissioner', S.heat >= 70 ? 'angry' : S.heat >= 40 ? 'neutral' : 'smug', 56)}</div>
            ${S.investigation ? `<div class="ban-notice small" style="margin:6px 0"><b>⚖️ Under investigation:</b> ${R(S.investigation.rule).name}. If heat hits 100, this is the rule that gets banned.</div>` : ''}
            <div class="small muted">Heat cools ${S.heatDecay} per game. At <b>60</b>: fines. At <b>70</b>: an investigation opens on your most-used tactic. At <b>100</b>: it's written into the rulebook.
            ${S.written.length ? `<br>Rules written because of you: <b>${S.written.length}</b>` : ''}</div>
          </div>
          <div class="card mt">
            <h3>Press clippings</h3>
            <ul class="clips">${S.headlines.slice(0, 6).map(h => `<li><span class="d">G${h.day + 1}</span>${esc(h.text)}</li>`).join('')}</ul>
          </div>
        </div>
      </div>`;
  }

  function intelHTML(O) {
    const rows = [];
    if (O.counter) rows.push(`<li><b>Counter-scouting:</b> ${UW.COUNTERS[O.counter]}</li>`);
    if (O.carry && O.carry.tilt > 5) rows.push(`<li><b>Carryover:</b> they start tilted (${Math.round(O.carry.tilt)}) after yesterday.</li>`);
    if (O.carry && O.carry.warned) rows.push(`<li><b>Carryover:</b> benches will be warned before first pitch.</li>`);
    const marked = S.roster.filter(p => O.grudges[p.id]);
    if (marked.length) rows.push(`<li><b>Marked men:</b> ${marked.map(p => `${esc(p.name)} <span class="pen">${'✖'.repeat(O.grudges[p.id])}</span>`).join(', ')} — they'll be targeted, at lower ire.</li>`);
    const des = Object.entries(O.resist).filter(e => e[1] >= 0.05).sort((a, b) => b[1] - a[1]);
    const cc = Object.keys(S.copied || {});
    if (cc.length) rows.push(`<li><b>League copycats:</b> everyone now uses ${cc.map(id => UW.RULES[id].name).join(', ')} on your pitchers.</li>`);
    if (des.length) rows.push(`<li><b>Desensitized:</b> ${des.map(([t, v]) => `${UW.TAGS[t].split(' (')[0]} −${pct(v)}`).join(', ')}. Mix it up.</li>`);
    const file = Object.entries(O.file || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => {
      const [pid, rid] = k.split('|');
      const p = UW.allPlayers(S).find(x => x.id === pid);
      return p && UW.RULES[rid] ? `${esc(p.name)} → ${UW.RULES[rid].name} (${n}×)` : null;
    }).filter(Boolean);
    if (file.length) rows.push(`<li><b>Their file on you:</b> ${file.join('; ')}. They're expecting it.</li>`);
    if (S.rivalBook && S.rivalGM && S.rivalGM.team === UW.nextOpp(S) && S.rivalBook.rules.length) rows.push(`<li><b>Their notebook:</b> ${S.rivalBook.rules.map(r => UW.RULES[r].name).join(', ')}.</li>`);
    const R0 = S.rivalGM;
    if (R0 && R0.team === UW.nextOpp(S) && R0.stage > 0) rows.push(`<li><b>Rival GM:</b> ${R0.name} runs this team and has made you his life's work${R0.copied ? ` (they now use ${UW.RULES[R0.copied].name})` : ''}.</li>`);
    if (!rows.length) return '';
    return `<div class="card mt intel"><h3>Intel &amp; adaptation</h3><ul class="small">${rows.join('')}</ul></div>`;
  }

  function projKey() { return S.day + '|' + JSON.stringify(UW.allPlayers(S).map(p => p.rules)) + JSON.stringify(S.plan) + UW.nextStarter(S).known.join(); }
  function projHTML() {
    if (!proj || proj.key !== projKey()) return '';
    const d = proj.data;
    const showWin = S.phil === 'analyst' || S.research.composure;
    const fz = proj.fuzzy;
    const r = (x, f) => fz ? `${f(x * 0.7)}–${f(x * 1.3)}` : f(x);
    return `<div class="proj mt"><div class="muted small">PROJECTION — ${d.n} simulated games, based on what you've scouted</div>
      <div class="flexrow">
        <span><b>${r(d.ire, Math.round)}</b> ire</span><span><b>${r(d.heat, x => x.toFixed(1))}</b> heat</span>
        <span><b>${d.malice.toFixed(1)}</b> malice runs</span><span><b>${d.retal.toFixed(2)}</b> retaliations</span>
        <span><b>${pct(d.chasedPct)}</b> starter broken</span>
        ${showWin ? `<span><b>${pct(d.winPct)}</b> win</span>` : '<span class="muted">win odds: Analyst only</span>'}
      </div></div>`;
  }

  function moodOf(ire) {
    return ire < 15 ? 'Calm' : ire < 40 ? 'Annoyed' : ire < 65 ? 'Seething' : ire < 88 ? 'Volcanic' : 'Gone';
  }

  function historyLine(sp) {
    const h = sp.hist;
    if (!h.faced) return '';
    const bits = [`faced ${h.faced}×`];
    if (h.ejected) bits.push(`ejected ${h.ejected}×`);
    if (h.chased) bits.push(`chased ${h.chased}×`);
    if (h.beaned) bits.push(`hit your guys ${h.beaned}×`);
    return `<div class="small mt"><b>History with you:</b> ${bits.join(', ')}. ${sp.nemesis ? '' : `<span class="muted">Nemesis at 4 points (${UW.nemesisScore(sp)}/4).</span>`}</div>`;
  }

  function dossierHTML(sp) {
    const nem = sp.nemesis ? '<span class="stamp" style="font-size:13px;margin-left:8px">NEMESIS</span>' : '';
    if (!sp.scouted) {
      return `<div class="nm">${esc(sp.name)} ${nem}</div>
        <div class="small">Temperament: <span class="redacted">VOLATILE</span> · Composure: <span class="redacted">00</span></div>
        <div class="small mt">Known triggers: <span class="redacted">celebrations, dugout chatter</span></div>
        ${historyLine(sp)}
        <div class="pen small mt">No dossier. Scout him from the office →</div>`;
    }
    const notable = UW.notableTags(sp);
    const unknown = notable.filter(t => !sp.known.includes(t)).length;
    const rows = sp.known.map(t => [t, sp.triggers[t]]).sort((a, b) => b[1] - a[1]);
    return `<div class="nm">${esc(sp.name)} <span class="nick">"${esc(sp.nick)}"</span> ${nem}</div>
      <div class="small">Temperament: <b>${UW.TEMPERS[sp.temper].label}</b> · Composure <b>${sp.comp}</b> · Stuff ${sp.stuff} · Control ${sp.control}</div>
      <div class="mt">${rows.map(([t, m]) => `<div class="trig ${m >= 1.4 ? 'hot' : m <= 0.6 ? 'cold' : ''}">
        <span>${UW.TAGS[t]}</span><span class="bar"><i style="width:${Math.min(100, m / 2.3 * 100)}%"></i></span>
        <span class="rating">×${m.toFixed(1)}</span></div>`).join('')}
        ${unknown ? `<div class="trig"><span class="redacted">unknown trigger</span><span class="bar"></span><span class="rating">×?</span></div>`.repeat(unknown) : ''}</div>
      <div class="small muted">${unknown ? `${unknown} more notable trait${unknown > 1 ? 's' : ''} — scout again.` : 'Fully scouted.'} Red = trigger. Blue = shrugs it off.</div>
      ${historyLine(sp)}`;
  }

  function meter(label, v, cls, note) {
    const hint = TIPS[label] || TIPS[Object.keys(TIPS).find(k => label.endsWith(k)) || ''] || '';
    return `<div class="meter ${cls}" ${hint ? `title="${esc(hint)}"` : ''} role="meter" aria-label="${esc(label)}" aria-valuenow="${Math.round(v)}" aria-valuemin="0" aria-valuemax="100"><div class="lbl"><span>${label}${note ? ' · <span class="pen">' + note + '</span>' : ''}</span><b>${Math.round(v)}</b></div>
      <div class="track"><i style="width:${U.clamp(v, 0, 100)}%"></i></div></div>`;
  }

  function activeRuleIds() {
    const set = new Set();
    S.roster.forEach(p => p.injured <= 0 && p.suspended <= 0 && p.rules.forEach(r => set.add(r)));
    S.plan.forEach(r => set.add(r));
    S.pitchers[S.rotation % 3].rules.forEach(r => set.add(r));
    return [...set].filter(r => UW.usable(S, r));
  }

  // =========================================================================
  // Game plan
  // =========================================================================
  // v17: rules are cards. Tap a card, then the slot it goes in (or drag it there). Tap a filled slot
  // with no card picked to clear it. Every card and slot is a real button, so keyboards work too.
  let rulePick = null;
  function ruleTray(kinds, label) {
    const ids = Object.keys(UW.RULES).filter(id => kinds.includes(R(id).kind) && UW.usable(S, id));
    if (!ids.length) return '';
    return `<div class="rtray" role="group" aria-label="${label}"><span class="small muted">${label}:</span>
      ${ids.map(id => { const lv = UW.ruleLevel(S, id); return `<button class="rchip k-${R(id).kind} ${rulePick === id ? 'on' : ''}" data-act="rpick" data-id="${id}" draggable="true" data-drag-rule="${id}" aria-pressed="${rulePick === id}" title="${esc(R(id).desc || '')}">${R(id).name}${lv > 1 ? ` <i>Lv${lv}</i>` : ''}</button>`; }).join('')}
      ${rulePick && kinds.includes(R(rulePick).kind) ? '<span class="small pen">now tap a slot →</span>' : ''}</div>`;
  }
  function ruleSlot(pid, slot, kinds, current, who) {
    const can = rulePick && kinds.includes(R(rulePick).kind);
    const lbl = current ? `${R(current).name}, assigned to ${who}. Activate to ${can ? 'replace it with ' + R(rulePick).name : 'clear it'}.` : `Empty rule slot for ${who}.${can ? ' Activate to place ' + R(rulePick).name + '.' : ' Pick a rule card first.'}`;
    return `<button class="rslot ${current ? 'full k-' + R(current).kind : ''} ${can ? 'can' : ''}" data-act="rslot" data-pid="${pid}" data-slot="${slot}" data-kinds="${kinds.join(',')}" aria-label="${esc(lbl)}">${current ? `${R(current).name}${UW.ruleLevel(S, current) > 1 ? ' <i>Lv' + UW.ruleLevel(S, current) + '</i>' : ''}<span class="x" aria-hidden="true">${can ? '⇄' : '×'}</span>` : `<span class="plus">${can ? '+ ' + R(rulePick).name : '+ rule'}</span>`}</button>`;
  }

  const moodDot = p => { const m = p.mood === undefined ? 60 : p.mood; return `<span class="mood-dot" title="Mood ${Math.round(m)}" style="background:${m >= 65 ? '#3c8a4a' : m >= 40 ? '#c9a227' : '#c2281d'}"></span>`; };
  const rt = v => `<span class="rating ${v >= 62 ? 'r-hi' : v <= 45 ? 'r-lo' : ''}">${v}</span>`;
  const archHTML = (a, hidden) => hidden ? '<span class="arch sealed" title="Interview free agents (office action) to open the file">sealed file</span>'
    : `<span class="arch ${a === 'none' ? 'none' : ''}" title="${esc(UW.ARCHETYPES[a].desc)}">${UW.ARCHETYPES[a].name}</span>`;

  function planHTML() {
    const status = p => p.injured > 0 ? `<span class="out">INJ ${p.injured}</span>` : p.suspended > 0 ? `<span class="out">SUSP ${p.suspended}</span>` : '';
    const O = S.opps[UW.nextOpp(S)];
    const mark = p => O.grudges[p.id] ? ` <span class="pen" title="Marked by next opponent">${'✖'.repeat(O.grudges[p.id])}</span>` : '';
    return `<div class="grid" style="grid-template-columns: minmax(0, 1fr) 272px">
      <div>
        <div class="card">
          <h3>Batting order</h3>
          ${ruleTray(['batter'], 'Hitter rules')}
          <table>
            <tr><th>#</th><th>Player</th><th>Pos</th><th>Con</th><th>Pow</th><th>Spd</th><th>Archetype</th><th>Rule 1</th><th>Rule 2</th><th></th></tr>
            ${S.roster.map((p, i) => `<tr>
              <td class="num">${i + 1}</td>
              <td class="who">${UW.FX.playerFace(p, 26)}<span>${esc(p.name)}${mark(p)} ${status(p)} ${moodDot(p)}</span></td><td>${p.pos}</td>
              <td>${rt(p.contact)}</td><td>${rt(p.power)}</td><td>${rt(p.speed)}</td>
              <td>${archHTML(p.arch)}</td>
              <td>${ruleSlot(p.id, 0, ['batter'], p.rules[0], esc(p.name))}</td>
              <td>${ruleSlot(p.id, 1, ['batter'], p.rules[1], esc(p.name))}</td>
              <td style="white-space:nowrap"><button class="tiny ghost" data-act="move" data-i="${i}" data-d="-1">▲</button><button class="tiny ghost" data-act="move" data-i="${i}" data-d="1">▼</button></td>
            </tr>`).join('')}
          </table>
        </div>
        <div class="card mt">
          <h3>Rotation</h3>
          ${ruleTray(['pitcher'], 'Pitcher rules')}
          <table>
            <tr><th></th><th>Pitcher</th><th>Stuff</th><th>Control</th><th>Stamina</th><th>Archetype</th><th>Rule</th></tr>
            ${S.pitchers.map((p, i) => `<tr>
              <td>${i === S.rotation % 3 ? '<span class="pen">next →</span>' : ''}</td>
              <td class="who">${UW.FX.playerFace(p, 26)}<span>${esc(p.name)} ${status(p)}</span></td>
              <td>${rt(p.stuff)}</td><td>${rt(p.control)}</td><td class="num">${p.stamina}</td>
              <td>${archHTML(p.arch)}</td>
              <td>${ruleSlot(p.id, 0, ['pitcher'], p.rules[0], esc(p.name))}</td>
            </tr>`).join('')}
          </table>
          ${Object.keys(S.copied).length ? `<div class="small mt out">Copycats active: ${Object.keys(S.copied).map(id => R(id).name).join(', ')} — opponents use these on your pitchers. Ice Men are immune; Hotheads suffer 50% more.</div>` : ''}
        </div>
        ${projHTML()}
        <div class="mt"><button class="ghost" data-act="project">Run the numbers on this plan</button></div>
      </div>
      <div>
        ${lineupCardHTML()}
        <div class="card tape mt">
          <h3>Team tactics</h3>
          <div class="small muted" style="margin-bottom:8px">Dugout-wide and front-office schemes. Three slots.</div>
          ${ruleTray(['team', 'office'], 'Team tactics')}
          ${[0, 1, 2].map(i => `<div style="margin:6px 0">${ruleSlot('plan', i, ['team', 'office'], S.plan[i], 'the team')}</div>`).join('')}
        </div>
        <div class="card mt">
          <h3>Archetypes</h3>
          ${Object.values(UW.ARCHETYPES).map(a => `<div class="small" style="margin:4px 0"><span class="arch ${a.name === 'Ballplayer' ? 'none' : ''}">${a.name}</span> — ${a.desc}</div>`).join('')}
        </div>
      </div>
    </div>`;
  }

  // The lineup card: the batting order as the manager would hand it to the umpire.
  // Drag a name to a new slot (the table's arrows still work, and are the keyboard path).
  function lineupCardHTML() {
    const opp = UW.teamById(UW.nextOpp(S));
    return `<div class="lineupcard" role="list" aria-label="Lineup card. Drag to reorder.">
      <div class="lc-head"><span>${esc(String(S.teamName).split(' ').pop().toUpperCase())}</span><span>vs ${esc(opp.name)}</span></div>
      ${S.roster.map((p, i) => `<div class="lc-row ${lcPicked === i ? 'picked' : ''}" role="button" tabindex="0" aria-pressed="${lcPicked === i}" aria-label="${esc(p.name)}, batting ${i + 1}. ${lcPicked === null ? 'Select to move' : lcPicked === i ? 'Selected. Choose a slot' : 'Move the selected player here'}" draggable="true" data-drag="${i}" data-act="lcpick" data-i="${i}"><span class="lc-n">${i + 1}</span>${UW.FX.playerFace(p, 24)}<span class="lc-name">${esc(p.name)}</span><span class="lc-pos">${p.pos}</span></div>`).join('')}
      <div class="lc-foot">${lcPicked !== null ? '<b>Now tap where he bats.</b> ' : 'Drag, or tap a name then its new slot. '}Manager's signature: <span class="pen">${esc(String(S.teamName).split(' ')[0])}</span></div></div>`;
  }

  // =========================================================================
  // Rulebook
  // =========================================================================
  function rulebookHTML() {
    const ids = Object.keys(UW.RULES);
    const found = UW.COMBOS.filter(c => S.combos[c.id]).length;
    return `<h2>The Unwritten Rulebook <button class="ghost tiny" data-act="print">Print the rulebook</button></h2>
      <p class="small muted" style="margin-top:-4px">Property of the GM. If found, please do not return to the League Office. Rules level up with use (+15% ire, +5 deniability per level).</p>
      ${(() => {
        const per = 6, pages = Math.max(1, Math.ceil(ids.length / per));
        rulePage = Math.min(rulePage, pages - 1);
        return `<div class="book-nav"><button class="ghost tiny" data-act="rpage" data-d="-1" ${rulePage === 0 ? 'disabled' : ''}>◀ Previous page</button>
          <span class="small muted">Pages ${rulePage * 2 + 1}–${rulePage * 2 + 2} of ${pages * 2}</span>
          <button class="ghost tiny" data-act="rpage" data-d="1" ${rulePage >= pages - 1 ? 'disabled' : ''}>Next page ▶</button></div>
          <div class="spread ${pageTurned ? 'turn' : ''}" style="--pages:${Math.min(12, S.written.length)}"><div class="rulebook-grid">${ids.slice(rulePage * per, rulePage * per + per).map(ruleCard).join('')}</div></div>`;
      })()}
      ${authorHTML()}
      <h2 style="margin-top:28px">Combinations <span class="muted small">${found}/${UW.COMBOS.length} discovered</span></h2>
      <p class="small muted" style="margin-top:-4px">Discovered when both rules fire in the same game. Once known, the bonus applies whenever both are in play.</p>
      <div class="grid g3">${UW.COMBOS.map(c => {
        const known = S.combos[c.id];
        const bothKnown = c.rules.every(r => S.rules[r].status !== 'locked');
        return `<div class="combo ${known ? 'found' : ''}">
          <div class="nm">${known ? c.name : '???'}${c.rules.length === 3 ? ' <span class="chip">3-rule</span>' : ''}</div>
          ${known ? `<div class="small">${c.desc}</div><div class="small mt">${c.rules.map(r => `<span class="chip">${R(r).name}</span>`).join(' + ')}</div>`
            : `<div class="small pen">${bothKnown || (S.comboHints || {})[c.id] ? c.hint : 'Requires rules you haven\'t discovered.'}</div>`}
        </div>`;
      }).join('')}</div>
      <h2 style="margin-top:28px">The Written Rules</h2>
      <p class="small muted" style="margin-top:-4px">Amendments to the official rulebook, made specifically because of you.</p>
      ${S.written.length ? S.written.map(w => `<div class="paper-clip"><b>Game ${w.day + 1}:</b> ${esc(w.text)} ${w.closed ? '<span class="chip">loophole closed</span>' : ''}</div>`).join('')
        : '<div class="small muted">None yet. The league still thinks you\'re just enthusiastic.</div>'}`;
  }

  function ruleCard(id) {
    const r = R(id), st = S.rules[id];
    const node = UW.RESEARCH.find(n => n.unlocks.includes(id));
    const top = (nm, kind) => `<div class="rc-top"><div class="rc-ico">${UW.ART.icon(id, '#f8f1df')}</div><div><div class="kind">${kind}</div><div class="nm">${nm}</div></div></div>`;
    if (st.status === 'locked') {
      const lead = (S.leads || {})[id];
      return `<div class="rule locked k-${r.kind}">${top(r.name, r.kind)}<div class="rc-body"><div class="desc muted">${node ? `Undiscovered. Research <b>${node.name}</b> (${UW.BRANCHES.find(b => b.id === node.branch).name}).` : 'Undiscovered. Rumored to be somewhere in the league archives.'}
        ${lead ? `<br><span class="pen">Opponents have used it on you ${lead}/3 times.</span>` : ''}</div></div></div>`;
    }
    const banned = st.status === 'banned', closed = st.status === 'closed', loop = st.status === 'loophole';
    const lvl = UW.ruleLevel(S, id), nxt = UW.nextLevelAt(S, id);
    const inv = S.investigation && S.investigation.rule === id;
    const hypo = st.confirmed === false;
    const how = { opponents: 'Learned from the enemy', archives: 'Found in the archives', pack: 'From a rule pack' }[st.how];
    return `<div class="rule k-${r.kind} lv${lvl} ${banned ? 'banned' : ''} ${closed ? 'closed' : ''}">
      ${top(r.name, `${r.kind} · Lv${lvl}${st.branch ? ' · ' + st.branch : ''}`)}
      ${banned ? '<span class="stamp">BANNED</span>' : closed ? '<span class="stamp">CLOSED</span>' : ''}
      <div class="rc-body">${UW.ART.stickyFor(S, id)}
      <div class="flexrow small">${loop ? '<span class="chip">LOOPHOLE</span>' : ''}${S.copied[id] ? '<span class="chip">COPIED</span>' : ''}${inv ? '<span class="chip" style="border-color:var(--red);color:var(--red)">UNDER INVESTIGATION</span>' : ''}${r.custom ? '<span class="chip">YOUR INVENTION</span>' : ''}</div>
      <div class="desc ${banned || closed ? 'struck' : ''}">${esc(r.desc)}</div>
      <div class="small"><b>Trigger:</b> ${esc(r.trigger)}</div>
      <div class="eff">${esc(r.effect)}</div>
      ${how ? `<div class="small pen">${how}</div>` : ''}
      ${hypo ? `<div class="hypo">🔬 HYPOTHESIS — true strength unknown until tested ${UW.HYPO_TESTS}× (${st.tests || 0}/${UW.HYPO_TESTS}). Could be ×0.80–×1.25.</div>`
        : st.mult && st.mult !== 1 ? `<div class="small">Field-tested strength: <b>×${st.mult.toFixed(2)}</b></div>` : ''}
      ${lvl >= 3 && !st.branch && !banned && !closed ? `<div class="mt small"><b>Mastered — specialize:</b>
        <button class="tiny" data-act="branch" data-id="${id}" data-b="refined">Refined (+15 deniability)</button>
        <button class="tiny" data-act="branch" data-id="${id}" data-b="amplified">Amplified (+25% ire)</button></div>` : ''}
      ${!r.ire && st.total ? '<div class="small muted">Its value comes from non-ire effects, so malice credit undercounts it.</div>' : ''}
      ${(S.ruleStats || {})[id] ? (() => { const x = S.ruleStats[id]; return `<div class="small statline">Career: ${x.games} games · ${Math.round(x.wins / x.games * 100)}% wins · ${x.malice.toFixed(1)} malice runs</div>`; })() : ''}
      <div class="props"><span>Ire ${hypo ? '?' : (r.ire || '—')}</span><span>Deny ${UW.denyOf(S, id)}</span>${r.tag ? `<span>${UW.TAGS[r.tag].split(' (')[0]}</span>` : ''}<span>Used ${st.total}${nxt ? '/' + nxt : ''}</span></div>
      ${st.total ? `<div class="tally-row">${UW.ART.tally(st.total)}</div>` : ''}
      ${banned || closed ? `<div class="written">${esc(r.written)}</div>` : ''}
      ${banned ? `<div class="mt"><button class="tiny" data-act="loophole" data-id="${id}" ${S.rp < UW.loopholeCost(S) ? 'disabled' : ''}>Find a loophole (${UW.loopholeCost(S)} RP)</button></div>` : ''}
      </div></div>`;
  }

  // =========================================================================
  // Research
  // =========================================================================
  function researchHTML() {
    return `<h2>Research Notebook <span class="muted small">${S.rp} RP available</span></h2>
      <p class="small muted" style="margin-top:-4px">Earn RP from games (+2, +1 per win, +1 per combo), series wins, breaking your nemesis, Film Study and the occasional coach experiment.</p>
      <div class="cork tree"><div class="grid g4">${UW.BRANCHES.map(b => `<div class="branch">
        <h3>${b.name}</h3><div class="small muted" style="margin:-4px 0 10px">${b.blurb}</div>
        ${UW.RESEARCH.filter(n => n.branch === b.id).map(n => {
          const done = S.research[n.id];
          const avail = n.req.every(r => S.research[r]);
          return `<div class="node ${done ? 'done' : avail ? '' : 'locked'}">
            ${done ? '' : `<span class="cost">${n.cost} RP</span>`}
            <div class="nm">${n.name}</div>
            <div class="small">${n.desc}</div>
            ${n.unlocks.length ? `<div class="unl">Unlocks: ${n.unlocks.map(r => R(r).name).join(', ')}</div>` : ''}
            ${!done && avail ? `<button class="tiny mt" data-act="research" data-id="${n.id}" ${S.rp < n.cost ? 'disabled' : ''}>Research</button>` : ''}
          </div>`;
        }).join('')}
      </div>`).join('')}</div></div>`;
  }

  // =========================================================================
  // Market
  // =========================================================================
  function marketHTML() {
    const hidden = !S.faScouted;
    const left = 3 - (S.day % 3);
    return `<h2>Free Agent Market <span class="muted small">Budget ${U.money(S.money)} · new pool in ${left} game${left === 1 ? '' : 's'}</span></h2>
      <p class="small muted" style="margin-top:-4px">Prices are set by traditional scouts, who only look at the numbers. ${hidden ? '<b>Interview Free Agents</b> (office action) to see who they really are.' : ''}</p>
      <div class="fa-cards">
        ${S.fa.map((f, n) => {
          const list = f.kind === 'bat' ? S.roster : S.pitchers;
          const stats = f.kind === 'bat' ? [['CON', f.contact], ['POW', f.power], ['SPD', f.speed]] : [['STF', f.stuff], ['CTL', f.control], ['STA', f.stamina]];
          return `<div class="facard" style="--r:${((n * 37) % 5) - 2}deg">
            <div class="fa-photo">${UW.FX.playerFace(hidden ? Object.assign({}, f, { arch: 'none' }) : f, 72)}</div>
            <div class="fa-name">${esc(f.name)}</div><div class="fa-pos">${f.kind === 'bat' ? 'Hitter' : 'Starting pitcher'}</div>
            <div class="fa-arch">${archHTML(f.arch, hidden)}</div>
            <div class="fa-stats">${stats.map(([k, v]) => `<div class="fa-stat"><span>${k}</span><i style="--v:${Math.max(0, Math.min(100, v))}%"></i><b>${v}</b></div>`).join('')}</div>
            <div class="fa-price">${U.money(f.price)}</div>
            <label class="small">Replace <select id="rel-${f.id}">${list.map(p => `<option value="${p.id}">${esc(p.name)} (${p.kind === 'bat' ? p.pos + ' ' + p.contact + '/' + p.power + '/' + p.speed : p.stuff + '/' + p.control})</option>`).join('')}</select></label>
            <button class="tiny" data-act="sign" data-id="${f.id}" ${S.money < f.price ? 'disabled' : ''}>Sign</button></div>`;
        }).join('')}
      </div>
      <p class="small muted">Signed players get a contract at their traditional-stats salary. ${UW.unlockedArch().length ? `Unlocked archetypes in the pool: ${UW.unlockedArch().map(a => UW.ARCHETYPES[a].name).join(', ')}.` : 'Achievements can unlock new archetypes for this pool.'}</p>
      ${UW.featureOn(S, 'trades') ? tradesHTML() : ''}`;
  }

  // =========================================================================
  // League
  // =========================================================================
  function leagueHTML() {
    const rows = UW.standingsSorted(S);
    const nemeses = [];
    UW.TEAMS.forEach(t => S.opps[t.id].starters.forEach(sp => { if (sp.nemesis || sp.hist.faced) nemeses.push({ sp, t }); }));
    nemeses.sort((a, b) => UW.nemesisScore(b.sp) - UW.nemesisScore(a.sp));
    const lr = Object.entries(S.leagueResist).filter(e => e[1] >= 0.03).sort((a, b) => b[1] - a[1]);
    return `<div class="grid g2">
      <div class="card"><h3>Standings <button class="ghost tiny" data-act="editor">League editor</button></h3>
        <table><tr><th></th><th>Team</th><th>W</th><th>L</th><th title="Your last 10 games; for other teams, their games against you">Form</th></tr>
        ${rows.map((r, i) => {
          const form = r.id === 'us' ? S.results.slice(-10) : S.results.filter(x => x.opp === r.id).slice(-6).map(x => ({ win: !x.win, us: x.them, them: x.us }));
          return `<tr class="${r.id === 'us' ? 'us' : ''}"><td class="num">${i + 1}</td><td>${r.id !== 'us' ? UW.ART.crest(UW.teamById(r.id), 18) + ' ' : ''}${esc(r.name)}${i === 3 ? ' <span class="small muted">— playoff line (top 4)</span>' : ''}</td><td class="num">${r.w}</td><td class="num">${r.l}</td><td>${UW.ART.form(form)}</td></tr>`;
        }).join('')}
        </table>
        <div class="small muted">Form: your last 10 games. For other teams, how they've done against you.</div>
        <h3 class="mt">Schedule</h3>
        <table><tr><th>#</th><th>Series</th><th>Results</th></tr>${S.series.map((s, i) => {
          const res = S.results.filter(x => !x.playoff && Math.floor(x.day / 3) === i);
          const T = UW.teamById(s.opp);
          return `<tr${i === S.sIdx && S.phase === 'office' ? ' class="us"' : ''}><td class="num">${i + 1}</td><td>${s.home ? 'vs' : 'at'} ${T.name}</td>
            <td>${res.map(r => `<span class="${r.win ? 'wl-w' : 'wl-l'}">${r.win ? 'W' : 'L'}</span> ${r.us}-${r.them}${r.malice >= 1 ? ` <span class="small pen">${r.malice.toFixed(1)}m</span>` : ''}`).join(' · ')}</td></tr>`;
        }).join('')}</table>
      </div>
      <div>
        <div class="card mapcard"><h3>The league map <span class="muted small">rivalry lines glow as feuds grow</span></h3>${UW.ART.leagueMap(S)}</div>
        <div class="card mt"><h3>Rivalries</h3>
          ${UW.TEAMS.map(t => meter(`${t.city} ${t.name}`, S.opps[t.id].rivalry, 'tilt', S.opps[t.id].rivalry >= 40 ? 'grudge' : '')).join('')}
          <div class="small muted">High rivalry: opponents start games tilted. With Rivalry Engineering, your ire against them is +25%.</div>
        </div>
        <div class="card mt"><h3>Pitchers who know you</h3>
          ${nemeses.length ? `<table>${nemeses.slice(0, 8).map(({ sp, t }) => `<tr><td>${esc(sp.name)}${sp.nemesis ? ' <span class="pen">☠ nemesis</span>' : ''}</td><td class="small">${t.name}</td>
            <td class="small">${sp.hist.ejected ? 'ej ' + sp.hist.ejected + ' · ' : ''}${sp.hist.chased ? 'chased ' + sp.hist.chased + ' · ' : ''}${sp.hist.beaned ? 'HBP ' + sp.hist.beaned : ''}</td></tr>`).join('')}</table>`
            : '<div class="small muted">Nobody yet. Give it time.</div>'}
        </div>
        <div class="card mt"><h3>League-wide adaptation</h3>
          ${lr.length ? `<div class="small">Every team has watched your film: ${lr.map(([t, v]) => `${UW.TAGS[t].split(' (')[0]} −${pct(v)}`).join(', ')}.</div>` : '<div class="small muted">The league hasn\'t caught on yet.</div>'}
          ${Object.keys(S.copied).length ? `<div class="small mt out">Copycats: ${Object.keys(S.copied).map(id => R(id).name).join(', ')}</div>` : ''}
        </div>
      </div>
    </div>`;
  }

  // =========================================================================
  // Umpire, clubhouse, career, offseason, achievements
  // =========================================================================
  function umpHTML() {
    const u = UW.UMPIRES.find(x => x.name === S.nextUmp);
    if (!u) return '';
    const mem = (S.umps || {})[u.name] || { grudge: 0, games: 0 };
    return `<div class="small mt ump-line">${UW.ART.umpFace(u.name, 30)}<b>Tonight's umpire:</b> ${esc(u.name)} — ${esc(u.note)}
      ${mem.games ? ` Worked ${mem.games} of your games.` : ''} ${mem.grudge >= 5 ? `<span class="pen">Grudge ${Math.round(mem.grudge)}</span>${mem.grudge >= 50 ? ' (bigger strike zone for you)' : ''}` : ''}</div>`;
  }

  function achLine(id) {
    const a = UW.ACHIEVEMENTS[id] || { name: ((UW.SCENARIOS[id.replace('scn_', '')] || {}).name || id) + ' (scenario)', desc: 'Scenario complete' };
    return `<div>🏆 <b>${a.name}</b> — ${a.desc}${a.unlocks ? ` <span class="pen">Unlocks ${UW.ARCHETYPES[a.unlocks].name} in free agency</span>` : ''}</div>`;
  }

  function hallHTML() {
    const h = UW.hall();
    return `<h2>Hall of GMs</h2>
      ${h.length ? `<div class="gmhall">${h.slice(0, 12).map(x => `<figure class="gmframe ${/fired/i.test(x.reason || '') ? 'fired' : ''}">
          <div class="gm-pic">${UW.ART.manager(Math.max(0, Math.min(4, Math.floor((x.malice || 0) / 12 + (x.written || 0) * .6))), 96)}</div>
          <figcaption><div class="gm-team">${esc(x.team)}</div><div class="small">${x.seasons} season${x.seasons === 1 ? '' : 's'} · ${x.w}-${x.l} · ${x.titles || 0} title${x.titles === 1 ? '' : 's'}</div><div class="small muted">${esc(String(x.reason || ''))}${x.date ? ' · ' + x.date : ''}</div></figcaption></figure>`).join('')}</div>
        <details class="mt"><summary class="small">The full record (table)</summary><table><tr><th>Team</th><th>Seasons</th><th>Record</th><th>Titles</th><th>Rules written</th><th>Malice</th><th>How it ended</th></tr>
        ${h.map(x => `<tr><td>${esc(x.team)}<div class="small muted">${UW.PHILOSOPHIES[x.phil] ? UW.PHILOSOPHIES[x.phil].name : ''} · ${(UW.DIFF[x.difficulty] || UW.DIFF.gm).name}</div></td><td class="num">${x.seasons}</td><td>${x.w}-${x.l}</td><td class="num">${x.titles}</td><td class="num">${x.written}</td><td class="num">${x.malice}</td><td>${x.reason === 'fired' ? 'Fired' : 'Retired'} <span class="small muted">${x.date}</span></td></tr>`).join('')}</table>
</details>`
        : '<div class="small muted">No finished careers yet. Get fired, or retire, to be remembered.</div>'}
      <div class="mt"><button data-act="closeModal">Close</button></div>`;
  }

  function achievementsHTML() {
    const got = UW.achievements();
    const list = Object.entries(UW.ACHIEVEMENTS), n = list.filter(([id]) => got[id]).length;
    // the trophy case: earned trophies shine, the rest are dusty outlines with their plaque
    return `<h2>The trophy case <span class="muted small">${n} of ${list.length}</span></h2>
      <div class="trophycase">${list.map(([id, a]) => `<div class="plaque ${got[id] ? 'got' : ''}">
        <div class="cup">${got[id] ? UW.ART.trophy(54) : '<svg viewBox="0 0 120 150" width="54" height="68" aria-hidden="true"><path d="M34 20H86V52Q86 86 60 90Q34 86 34 52Z M34 30H18Q16 58 38 62 M86 30H102Q104 58 82 62" fill="none" stroke="#8a7f6d" stroke-width="5" stroke-dasharray="6 5"/><rect x="46" y="96" width="28" height="16" fill="none" stroke="#8a7f6d" stroke-width="5" stroke-dasharray="6 5"/></svg>'}</div>
        <div class="pl-name">${a.name}</div><div class="small">${a.desc}</div>
        ${a.unlocks ? `<div class="small pen">Unlocks: ${UW.ARCHETYPES[a.unlocks].name}</div>` : ''}
        ${got[id] ? `<div class="small muted">${got[id].date} · ${esc(got[id].team)}</div>` : ''}</div>`).join('')}</div>
      <div class="mt"><button data-act="closeModal">Close</button></div>`;
  }

  function clubhouseHTML() {
    const players = UW.allPlayers(S);
    const sp = Object.keys(S.sponsors || {}).filter(k => S.sponsors[k]);
    const umps = Object.entries(S.umps || {}).sort((a, b) => b[1].grudge - a[1].grudge);
    return `<div class="grid" style="grid-template-columns: minmax(0, 1fr) 320px">
      <div><div class="card"><h3>The clubhouse <span class="muted small">team morale ${Math.round(S.morale)}</span></h3>
        <table><tr><th>Player</th><th>Archetype</th><th>Mood</th><th>Age</th><th>Salary</th><th>Yrs</th><th>Rule uses</th><th>Season ire</th></tr>
        ${players.map(p => `<tr><td><button class="linkish" data-act="pcard" data-id="${p.id}" title="Open his baseball card">${UW.FX.playerFace(p, 26)} ${esc(p.name)}</button> <span class="small muted">${p.kind === 'bat' ? p.pos : 'SP'}</span></td><td>${archHTML(p.arch)}</td>
          <td style="min-width:110px"><div class="mini"><i style="width:${Math.round(p.mood)}%;background:${p.mood >= 65 ? '#3c8a4a' : p.mood >= 40 ? '#c9a227' : '#c2281d'}"></i></div></td>
          <td class="num">${p.age || '?'}</td><td class="num">${U.money(p.salary || 0)}</td><td class="num">${p.years}</td>
          <td class="num">${p.careerTrig || 0}</td><td class="num">${Math.round(p.stats.ire)}</td></tr>`).join('')}
        </table>
        <div class="small muted mt">Mood moves with wins, losses and how you use each player. Ballplayers hate executing rules (but may come around). Villains, Showboats and Divas sulk without the spotlight. Very unhappy players demand trades. Mood adds or subtracts a few points of contact/stuff.</div>
      </div>
      ${farmHTML()}
      <div class="card mt"><h3>Clubhouse feed</h3>${(S.feed || []).length ? S.feed.filter((f, i, a) => a.findIndex(x => x.text === f.text && x.who === f.who) === i).slice(0, 8).map(f => `<div class="small quote"><b>${esc(f.who)}:</b> ${esc(f.text)} <span class="muted">G${f.day}</span></div>`).join('') : UW.ART.empty('feed', 'Quiet so far.')}</div>
      </div>
      <div>
        <div class="card"><h3>Fans</h3>
          ${meter('Dirtbag Faithful', S.fans.faithful, 'ire', '')}
          ${meter('Traditionalist season-ticket holders', S.fans.trad, 'comp', '')}
          <div class="small muted">Both buy tickets. The Faithful love chaos; traditionalists leave when you're awful to people.</div>
        </div>
        <div class="card mt"><h3>Sponsors</h3>
          ${sp.length ? sp.map(k => `<div class="small"><b>${UW.SPONSORS[k].name}</b> — ${U.money(UW.SPONSORS[k].pay)}/game. ${UW.SPONSORS[k].desc}</div>`).join('') : '<div class="small muted">No sponsors. Nobody wants to be associated with you.</div>'}
        </div>
        <div class="card mt"><h3>Umpires who know you</h3>
          ${umps.length ? umps.map(([n, u]) => `<div class="small">${esc(n)} — grudge <b>${Math.round(u.grudge)}</b> · ${u.games} games</div>`).join('') : '<div class="small muted">No history yet.</div>'}
        </div>
        <div class="card mt"><h3>Your ballpark</h3>
          ${Object.entries(UW.STADIUM).map(([id, u]) => `<div class="small" style="margin:5px 0">${(S.stadium || {})[id] ? '✅' : `<button class="tiny" data-act="stadium" data-id="${id}" ${S.money < u.cost ? 'disabled' : ''}>${U.money(u.cost)}</button>`} <b>${u.name}</b> — ${u.desc}</div>`).join('')}
        </div>
        <div class="card mt"><h3>The Commissioner</h3>
          <div class="small">Vendetta level <b>${S.vendetta || 0}</b>${S.vendetta ? ` — all heat +${S.vendetta * 10}%` : ''}. Cools by one each offseason.</div>
        </div>
      </div>
    </div>`;
  }

  function tradesHTML() {
    const closed = S.deadlinePassed && S.phase === 'office';
    return `<h2 style="margin-top:28px">Trade block</h2>
      <p class="small muted" style="margin-top:-4px">${closed ? '<b>The trade deadline has passed.</b> ' : `Deadline after game ${Math.floor(UW.totalGames(S) * 2 / 3)}. `}Teams that hate you charge a "rivalry tax." At 80+ rivalry they won't take your calls.</p>
      <div class="card"><table><tr><th>Team</th><th>Player</th><th>Ratings</th><th>Archetype</th><th>Age</th><th>Salary</th><th>For</th><th></th></tr>
      ${UW.TEAMS.map(t => (S.tradeBlock[t.id] || []).map(p => {
        const list = p.kind === 'bat' ? S.roster : S.pitchers;
        const ratings = p.kind === 'bat' ? `${rt(p.contact)}/${rt(p.power)}/${rt(p.speed)}` : `${rt(p.stuff)}/${rt(p.control)}`;
        return `<tr><td class="small who">${UW.ART.crest(t, 22)}<span>${t.name}<br><span class="muted">rivalry ${Math.round(S.opps[t.id].rivalry)}</span></span></td><td class="who">${UW.FX.playerFace(p, 26)}<span>${esc(p.name)}</span></td><td>${ratings}</td><td>${archHTML(p.arch)}</td>
          <td class="num">${p.age}</td><td class="num">${U.money(p.salary)}</td>
          <td><select id="tr-${p.id}">${list.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></td>
          <td><button class="tiny ghost" data-act="quote" data-id="${p.id}" ${closed ? 'disabled' : ''}>Ask</button></td></tr>`;
      }).join('')).join('')}</table></div>`;
  }

  function leadersHTML() {
    const bat = S.roster.filter(p => p.stats.pa > 0);
    const top = (f, label, fmt) => { const p = bat.slice().sort((a, b) => f(b) - f(a))[0]; return p ? `<div class="small">${label}: <b>${esc(p.name)}</b> ${fmt(f(p))}</div>` : ''; };
    const R0 = S.records || {};
    return `<div class="card mt"><h3>Team leaders</h3>
        ${top(p => p.stats.ire, 'Ire generated', v => Math.round(v))}
        ${top(p => p.stats.hr, 'Home runs', v => v)}
        ${top(p => p.stats.pa > 15 ? p.stats.h / Math.max(1, p.stats.pa - p.stats.bb) : 0, 'Average', v => v.toFixed(3).replace(/^0/, ''))}
        ${top(p => p.stats.hbp || 0, 'Hit by retaliation', v => v)}
      </div>
      <div class="card mt"><h3>Franchise records</h3>
        <div class="small">Malice runs in a game: <b>${R0.maliceGame || 0}</b> · in a season: <b>${R0.maliceSeason || 0}</b> · wins in a season: <b>${R0.winsSeason || 0}</b> · rules banned in a season: <b>${R0.bansSeason || 0}</b></div>
        ${(S.awards || []).length ? `<h3 class="mt">Awards</h3>${S.awards.map(a => `<div class="small">S${a.season}: MVP ${esc(a.mvp.name)}${a.mvp.ours ? ' ★' : ''} · VOTY ${esc(a.voty.name)}${a.voty.ours ? ' ★' : ''} · Cy ${esc(a.cy.name)}</div>`).join('')}` : ''}
        ${(S.wall || []).length ? `<h3 class="mt">The wall</h3>${S.wall.map(w => `<div class="small">🏛️ <b>${esc(w.name)}</b> — ${UW.ARCHETYPES[w.arch] ? UW.ARCHETYPES[w.arch].name : ''}, ${w.seasons} seasons, ${w.trig} rules executed</div>`).join('')}` : ''}
      </div>`;
  }

  function careerHTML() {
    const c = S.career;
    const got = UW.achievements();
    return `<div class="grid g2">
      <div>
        <div class="card"><h3>The owner <button class="ghost tiny right" data-act="yearbook">Open this season's yearbook</button></h3>
          ${meter('Owner patience', c.patience, 'comp', c.patience <= 25 ? 'on thin ice' : '')}
          <div class="small muted">Missing the playoffs costs patience (more if you finish under .500). Titles buy a lot of goodwill. At zero, you're fired.</div>
        </div>
        <div class="card mt"><h3>Career</h3>
          <div class="small">Titles: <b>${c.titles}</b> · Career malice runs: <b>${(c.malice || 0).toFixed(1)}</b> · Rules written because of you: <b>${S.written.length}</b></div>
          ${c.seasons.length ? `<table class="mt"><tr><th>Season</th><th>Record</th><th>Result</th><th>Malice</th><th>Bans</th></tr>
            ${c.seasons.map(x => `<tr><td class="num">${x.season}</td><td>${x.w}-${x.l}</td><td>${{ champion: '🏆 Champion', lost: 'Runner-up', missed: 'Missed playoffs' }[x.outcome]}</td><td class="num">${x.malice}</td><td class="num">${x.written}</td></tr>`).join('')}</table>` : '<div class="small muted mt">First season in progress.</div>'}
        </div>
        <div class="card mt"><h3>Legacy perks <span class="muted small">${S.legacyPts} point${S.legacyPts === 1 ? '' : 's'} to spend</span></h3>
          ${Object.entries(UW.LEGACY).map(([id, l]) => `<div class="small" style="margin:5px 0">${S.legacy[id] ? '✅' : `<button class="tiny" data-act="legacy" data-id="${id}" ${S.legacyPts <= 0 ? 'disabled' : ''}>Buy</button>`} <b>${l.name}</b> — ${l.desc}</div>`).join('')}
          <div class="small muted">Earn one point per season, plus one for a title.</div>
        </div>
      </div>
      <div>
        ${leadersHTML()}
        <div class="card"><h3>Season highlights</h3>
          ${S.highlights.length ? `<ul class="clips">${S.highlights.slice(-10).reverse().map(h => `<li><span class="d">S${h.season} G${h.day}</span>${esc(h.text)}</li>`).join('')}</ul>` : '<div class="small muted">Nothing memorable yet. Work on that.</div>'}
        </div>
        <div class="card mt"><h3>Achievements <span class="muted small">${Object.keys(UW.ACHIEVEMENTS).filter(k => got[k]).length}/${Object.keys(UW.ACHIEVEMENTS).length}</span></h3>
          ${Object.entries(UW.ACHIEVEMENTS).map(([id, a]) => `<span class="chip" title="${esc(a.desc)}" style="${got[id] ? '' : 'opacity:.45'}">${got[id] ? '🏆' : '🔒'} ${a.name}</span>`).join(' ')}
        </div>
      </div>
    </div>`;
  }

  function offseasonHTML() {
    const o = S.offseason;
    const all = UW.allPlayers(S);
    const exp = all.filter(p => o.expiring.includes(p.id));
    return `<div class="calflip" aria-hidden="true"><div class="pg new"><b>SEASON</b><span>${S.season + 1}</span></div><div class="pg old"><b>SEASON</b><span>${S.season}</span></div></div>
      <div class="hdr"><div class="team">${esc(S.teamName)} — Offseason<small>Heading into Season ${S.season + 1} · Budget ${U.money(S.money)} · Payroll ${U.money(UW.payroll(S))} · ${S.rp} RP</small></div></div>
      <div class="officewall-wrap mt winter">${UW.ART.officeWall(S)}</div>
      <div class="grid g2 mt">
        <div>
          <div class="card"><h3>Expiring contracts</h3>
            ${exp.length ? `<div class="contracts">${exp.map(p => `<div class="contract">
                <div class="ct-head">PLAYER CONTRACT · RENEWAL</div>
                <div class="ct-who">${UW.FX.playerFace(p, 40)}<div><div class="ct-name">${esc(p.name)}</div><div class="small">${archHTML(p.arch)} · age ${p.age} · mood ${Math.round(p.mood)}</div></div></div>
                <div class="ct-terms">Asking <b>${U.money(p.ask)}</b> a year for <b>${p.askYears}</b> year${p.askYears === 1 ? '' : 's'}.</div>
                <div class="ct-sign"><span>signed: ________________</span><span class="ct-btns"><button class="tiny" data-act="resign" data-id="${p.id}">Re-sign</button> <button class="tiny ghost" data-act="release" data-id="${p.id}">Let go</button></span></div></div>`).join('')}</div>
              <div class="small muted">Anyone unresolved walks when the season starts. Famous (high-ire) players and unhappy ones ask for more.</div>` : '<div class="small muted">Nobody\'s contract is up.</div>'}
          </div>
          <div class="card mt"><h3>The draft board <span class="muted small">rookies</span></h3>
            ${o.rookies.length ? `<div class="draftboard">${o.rookies.map((r, n) => `<div class="draftcard" style="--r:${((n * 29) % 5) - 2}deg">
                <div class="dc-pin"></div>${UW.FX.playerFace(r, 44)}<div class="dc-name">${esc(r.name)}</div><div class="small">${r.kind === 'bat' ? 'Hitter' : 'Pitcher'} · age ${r.age}</div>
                <div class="dc-rate">${r.kind === 'bat' ? `${rt(r.contact)}/${rt(r.power)}/${rt(r.speed)}` : `${rt(r.stuff)}/${rt(r.control)}`}</div><div>${archHTML(r.arch)}</div>
                <label class="small">Replace <select id="rk-${r.id}">${(r.kind === 'bat' ? S.roster : S.pitchers).map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label>
                <button class="tiny" data-act="rookie" data-id="${r.id}">Sign</button></div>`).join('')}</div>
              <div class="small muted">Young players improve every year. Veterans past 30 decline. Everyone retires by 37.</div>` : '<div class="small muted">No rookies left.</div>'}
          </div>
        </div>
        <div>
          <div class="card"><h3>Mentorship ${o.mentored ? '<span class="muted small">(done)</span>' : ''}</h3>
            <div class="small">A Veteran spends the winter turning one Ballplayer into something useful.</div>
            ${o.mentored ? '' : `<div class="mt">${all.filter(p => p.arch === 'none').map(p => `<button class="tiny ghost" data-act="mentor" data-id="${p.id}">${esc(p.name)}</button>`).join(' ') || '<span class="small muted">No Ballplayers.</span>'}</div>`}
          </div>
          <div class="card mt"><h3>Training camp <span class="muted small">${2 - o.trained} left · 4 RP each</span></h3>
            <select id="trainP">${all.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>
            <select id="trainS"><option value="contact">Contact</option><option value="power">Power</option><option value="speed">Speed</option><option value="stuff">Stuff (P)</option><option value="control">Control (P)</option></select>
            <button class="tiny" data-act="train" ${o.trained >= 2 || S.rp < 4 ? 'disabled' : ''}>Train (+3)</button>
          </div>
          <div class="card mt"><h3>Legacy perks <span class="muted small">${S.legacyPts} to spend</span></h3>
            ${Object.entries(UW.LEGACY).map(([id, l]) => `<div class="small" style="margin:5px 0">${S.legacy[id] ? '✅' : `<button class="tiny" data-act="legacy" data-id="${id}" ${S.legacyPts <= 0 ? 'disabled' : ''}>Buy</button>`} <b>${l.name}</b> — ${l.desc}</div>`).join('')}
          </div>
          <div class="mt"><button class="ghost" data-act="assistoff">Let the assistant handle contracts</button> <button class="big red" data-act="nextseason">Begin Season ${S.season + 1} →</button></div>
        </div>
      </div>`;
  }

  function farmHTML() {
    if (!(S.farm || []).length) return '';
    return `<div class="card mt"><h3>The farm <span class="muted small">prospects develop every game; their personality is shaped by your identity</span></h3>
      <table><tr><th>Prospect</th><th>Age</th><th>Con/Pow/Spd</th><th>Ceiling</th><th>Becomes</th><th>Replace</th><th></th></tr>
      ${S.farm.map(p => `<tr><td>${UW.FX.playerFace(p, 22)} ${esc(p.name)}</td><td class="num">${p.age}</td><td>${rt(p.contact)}/${rt(p.power)}/${rt(p.speed)}</td>
        <td>${'★'.repeat(p.potential)}</td><td class="small pen">${S.identity ? UW.IDENTITIES[S.identity].name + ' mold' : 'unknown'}</td>
        <td><select id="fm-${p.id}">${S.roster.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></td>
        <td><button class="tiny" data-act="promote" data-id="${p.id}">Call up</button></td></tr>`).join('')}</table></div>`;
  }

  function authorHTML() {
    const usable = Object.keys(UW.RULES).filter(id => UW.usable(S, id));
    const mine = Object.keys(S.customRules || {});
    return `<div class="card mt author"><h3>✍️ Invent a rule <span class="muted small">${UW.authorCost} RP · ${mine.length}/3 inventions</span></h3>
      <div class="small">Combine two rules you know into something new. It fires every time you bat. When the league bans it, they'll have to write your name for it into the rulebook.</div>
      <div class="flexrow mt"><select id="au-a">${usable.map(id => `<option value="${id}">${R(id).name}</option>`).join('')}</select> +
        <select id="au-b">${usable.map((id, i) => `<option value="${id}" ${i === 1 ? 'selected' : ''}>${R(id).name}</option>`).join('')}</select>
        <input type="text" id="au-name" class="small-input" placeholder="Name it" maxlength="40">
        <button class="tiny" data-act="author" ${mine.length >= 3 || S.rp < UW.authorCost ? 'disabled' : ''}>Invent</button></div></div>`;
  }

  function editorHTML() {
    return `<h2>League editor</h2><p class="small muted">Rename teams and change their colors. Only this save is affected.</p>
      <table>${UW.TEAMS.map(t => `<tr><td>${UW.FX.logo(t, 26)}</td><td><input type="text" class="small-input" id="ed-c-${t.id}" value="${esc(t.city)}"></td>
        <td><input type="text" class="small-input" id="ed-n-${t.id}" value="${esc(t.name)}"></td><td><input type="color" id="ed-k-${t.id}" value="${t.color}"></td></tr>`).join('')}</table>
      <div class="mt flexrow"><button data-act="saveeditor">Save</button><button class="ghost" data-act="closeModal">Cancel</button></div>`;
  }

  const HANDLES = ['@DugoutDiaries', '@BleacherCreature', '@StatsNerd88', '@OldSchoolOscar', '@DirtbagFaithful', '@UmpWatch', '@TradPurist', '@HotDogHank'];
  function feedFor(e) {
    const el = document.getElementById('feed');
    if (!el || !G) return;
    const t = e.text.replace(/<[^>]+>/g, '');
    let post = null;
    if (e.t === 'hr') post = ['this is the most disrespectful home run I have ever seen and I love it', 'GONE. the pitcher is staring at the dugout. he knows.'];
    else if (e.t === 'big' && /EJECTED|tossed/i.test(t)) post = ['EJECTED LMAOOO', 'this umpire has had ENOUGH', 'the ejection count for this team is a public health issue'];
    else if (e.t === 'big' && /BENCHES CLEAR|CHARGES/i.test(t)) post = ['BENCHES CLEARING 🥊🥊🥊', 'a relief pitcher just ran 300 feet to stand near a fight'];
    else if (e.t === 'combo') post = ['wait they have NAMES for these??', 'someone leak the rest of this notebook immediately'];
    else if (e.t === 'rule' && Math.random() < 0.25) post = ['this is bush league and I can\'t look away', 'the unwritten rules are being rewritten in real time', 'my grandfather is screaming at the TV'];
    else if (e.t === 'hrthem' && Math.random() < 0.5) post = ['karma', 'they had that coming'];
    if (!post) return;
    const d = document.createElement('div');
    d.className = 'post';
    d.innerHTML = `<b>${UW.util.pick(HANDLES)}</b> ${esc(UW.util.pick(post))}`;
    el.insertBefore(d, el.firstChild);
    while (el.childNodes && el.childNodes.length > 6) el.removeChild(el.lastChild);
  }

  const TUTORIAL = [
    'Welcome to your first game. The <b>scoreboard</b> is up top. Your job is not to win at baseball — it\'s to make their pitcher <b>lose his mind</b>.',
    'This is their <b>pitcher\'s face</b>. Watch the <b>Ire</b> meter rise as your rules fire, and his <b>Composure</b> fall. Below 75 composure, he starts walking people and hanging pitches.',
    'Every run you get because he was rattled is a <b>malice run</b>. That\'s your score. It pops up gold when it happens.',
    'On the left: <b>Your call</b> (once per game, at the top of your half-inning), <b>Coach\'s signals</b>, and <b>Manage</b>. When the game pauses with a decision, the numbers are the odds. Ready? Play ball.'
  ];
  function showCoach() {
    const el = document.getElementById('coach');
    if (!el) return;
    document.querySelectorAll && document.querySelectorAll('.spot').forEach(x => x.classList.remove('spot'));
    if (tutStep < 0 || tutStep >= TUTORIAL.length) { el.hidden = true; el.classList && el.classList.remove('spotting'); return; }
    el.hidden = false;
    // spotlight the thing this step is about, and dim the rest
    const target = document.querySelector && document.querySelector(['#sb', '#dos', view === 'broadcast' ? '.bcastcard' : '#fieldsvg', '#sig'][tutStep]);
    if (target && target.classList) { target.classList.add('spot'); el.classList.add('spotting'); if (target.scrollIntoView) target.scrollIntoView({ block: 'center', behavior: UW.FX.reducedMotion ? 'auto' : 'smooth' }); }
    el.innerHTML = `<div class="coach-bubble" role="dialog" aria-label="Coach">${UW.ART.character('coach', 'smug', 72)}<div><b>Coach:</b> ${TUTORIAL[tutStep]}<div class="mt"><button class="tiny" data-act="coachnext">${tutStep === TUTORIAL.length - 1 ? 'Play ball →' : 'Next →'}</button> <button class="tiny ghost" data-act="coachskip">Skip tutorial</button></div></div></div>`;
  }

  // =========================================================================
  // Live game
  // =========================================================================
  function renderGameShell() {
    G._lastIre = G.oppP.ire; G._lastStep = -1; G._lastLi = G.li;
    app.innerHTML = `<div class="hdr"><div class="team">${esc(S.teamName)} ${G.home ? 'vs' : 'at'} ${G.T.city} ${G.T.name}
        <small>${S.phase === 'playoffs' ? 'Championship Series' : `Game ${S.day + 1} · Series game ${UW.seriesInfo(S).game} of 3`} · Umpire ${esc(G.ump.name)}</small></div></div>
      <div class="game mt">
        <div class="scoreboard" id="sb"></div>
        <div class="sr-only" id="bcast-say" aria-live="polite"></div>
        <div class="card bcastcard"><canvas id="bcast" width="960" height="400" role="img" aria-label="Broadcast view of the field"></canvas>
          <div class="photobar" id="photobar" hidden role="toolbar" aria-label="Photo mode">
            <button class="tiny" data-act="pz" data-d="-1" aria-label="Zoom out">−</button><button class="tiny" data-act="pz" data-d="1" aria-label="Zoom in">+</button>
            <button class="tiny" data-act="pm" data-x="40" data-y="0" aria-label="Pan left">←</button><button class="tiny" data-act="pm" data-x="-40" data-y="0" aria-label="Pan right">→</button>
            <button class="tiny" data-act="pm" data-x="0" data-y="30" aria-label="Pan up">↑</button><button class="tiny" data-act="pm" data-x="0" data-y="-30" aria-label="Pan down">↓</button>
            <button class="tiny red" data-act="psave">Save photo</button><button class="tiny ghost" data-act="pexit">Done</button></div></div>
        <div class="clipboard">
          <div class="card fieldcard"><div id="fieldsvg"></div></div>
          <div class="card dossier mt" id="dos"></div>
          <div class="card mt" id="fld"></div>
          <div class="card mt" id="sig"></div>
        </div>
        <div>
          <div class="ctl" id="ctl"></div>
          <div id="flash" class="flash" aria-live="polite"></div><div id="malpop" class="malpop"></div>
          <div id="dec"></div>
          <div class="log" id="log" role="log" aria-live="${narrate ? 'polite' : 'off'}"></div>
          <div class="card mt feedcard"><h3>#Unwritten <span class="muted small">live reactions</span></h3><div id="feed" class="feed"></div></div>
          <div id="coach" class="coach" hidden></div>
        </div>
      </div>`;
    G._shown = 0;
    updateGame();
  }

  function updateGame() {
    if (!G || !document.getElementById('sb')) return;
    const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    try { updateGameInner(); } finally {
      perfAcc.n++; perfAcc.ms += (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
      if (perfAcc.n >= 60) { if (UW.plog) UW.plog('perf', { ms: +(perfAcc.ms / perfAcc.n).toFixed(2) }); perfAcc = { n: 0, ms: 0 }; }
    }
  }
  function updateGameInner() {
    const g = G;
    const innings = Math.max(9, g.inning);
    const away = g.home ? 'them' : 'us', home = g.home ? 'us' : 'them';
    const nm = side => { const full = side === 'us' ? S.teamName : `${g.T.city} ${g.T.name}`, shown = side === 'us' ? esc(S.teamName) : g.T.name; return `<span class="full">${shown}</span><abbr class="code" title="${esc(full)}">${UW.ART.code(full)}</abbr>`; };
    const cell = (side, i) => {
      const v = g.line[side][i];
      if (v !== undefined) return v;
      if (g.done && side === home && i === innings - 1 && i >= 8) return 'X';
      return '';
    };
    G._prevCells = G._prevCells || {};
    const cellHTML = (side, i) => { const v = cell(side, i), k = side + i, ch = v !== '' && G._prevCells[k] !== undefined && G._prevCells[k] !== v; G._prevCells[k] = v; return v === '' ? '' : `<span class="cellv ${ch ? 'flip' : ''}">${v}</span>`; };
    const row = side => `<tr><td class="tm">${nm(side)}</td>${Array.from({ length: innings }, (_, i) => `<td>${cellHTML(side, i)}</td>`).join('')}
      <td class="r">${g.score[side]}</td><td>${g.hits[side]}</td><td>${g.errs[side]}</td></tr>`;
    const B = g.bases;
    document.getElementById('sb').innerHTML = `<table><tr><th></th>${Array.from({ length: innings }, (_, i) => `<th>${i + 1}</th>`).join('')}<th>R</th><th>H</th><th>E</th></tr>
      ${row(away)}${row(home)}</table>
      <div class="sit">
        <div class="diamond"><i class="b2 ${B[1] ? 'on' : ''}"></i><i class="b3 ${B[2] ? 'on' : ''}"></i><i class="b1 ${B[0] ? 'on' : ''}"></i></div>
        <div>${g.done ? 'FINAL' : (g.top ? '▲ ' : '▼ ') + g.inning}</div>
        <div class="outs">${[0, 1, 2].map(i => `<i class="${i < g.outs ? 'on' : ''}"></i>`).join('')} outs</div>
        <div>Your pitcher: ${esc(g.ourP.name)}${g.ourP.comp < g.ourP.base - 8 ? ` <span style="color:var(--gold)">(rattled ${Math.round(g.ourP.comp)})</span>` : ''}</div>
        <div class="right">Malice runs: <b style="color:var(--gold)">${g.malice.toFixed(1)}</b></div>
      </div>`;

    const P = g.oppP;
    const sp = g.oppStarter;
    const knownHot = P.starter && sp.scouted ? sp.known.filter(t => sp.triggers[t] >= 1.4).map(t => UW.TAGS[t].split(' (')[0]) : [];
    document.getElementById('dos').innerHTML = `<div class="muted small">OPPOSING PITCHER${P.starter ? '' : ' (RELIEF)'}${P.starter && sp.nemesis ? ' · <span class="pen">NEMESIS</span>' : ''}</div>
      <div class="flexrow" style="flex-wrap:nowrap">${UW.ART.moodFace(P, P.ire, P.comp, 64)}<div>
      <div class="nm">${esc(P.name)}${P.nick ? ` <span class="nick">"${esc(P.nick)}"</span>` : ''}</div>
      <div class="mood">${moodOf(P.ire)}</div></div></div>
      ${view !== 'broadcast' ? `<div class="gauge-wrap">${UW.ART.gauge(P.ire, P.comp, 150)}</div>` : ''}
      ${meter('Ire', P.ire, 'ire', P.ire >= 55 ? 'may retaliate' : '')}
      ${meter('Composure', P.comp, 'comp', P.comp < 25 ? 'cracking' : P.comp < 75 ? 'leaking runs' : '')}
      <div class="small muted">Batters faced ${P.bf}/${P.stamina}${P.starter ? (knownHot.length ? ' · Triggers: ' + knownHot.join(', ') : sp.scouted ? ' · No known triggers' : ' · Unscouted') : ''}</div>`;

    const umpPct = g.ump.hostile ? 0 : g.ump.pat / g.ump.max * 100;
    document.getElementById('fld').innerHTML = `<div class="flexrow" style="flex-wrap:nowrap;margin-bottom:4px">${UW.FX.face(100 - umpPct, umpPct, 40)}<div class="small"><b>${esc(g.ump.name)}</b><br><span class="muted">${g.ump.hostile ? 'Hostile.' : umpPct < 40 ? 'Losing patience.' : 'Tolerating you.'}</span></div></div>
      ${meter(g.T.name + ' tilt', g.tilt, 'tilt', g.tilt >= 70 ? 'RALLY MODE' : g.tilt >= 50 ? 'pressing' : '')}
      ${meter('Umpire patience', g.ump.hostile ? 0 : g.ump.pat / g.ump.max * 100, 'ump', g.ump.hostile ? 'HOSTILE' : g.ump.grudge >= 50 ? 'holds a grudge' : '')}
      ${meter('YOUR tilt', g.ourTilt, 'ours', g.ourTilt >= 60 ? 'losing it' : g.ourTilt >= 30 ? 'rattled' : '')}
      <div class="flexrow small">
        <span>Heat: <b>${Math.round(g.heatGain)}</b></span>
        <span>Ire: <b>${Math.round(g.ireTotal)}</b></span>
        ${g.warned ? '<span class="out">BENCHES WARNED</span>' : ''}
        ${g.fuse > 0 ? '<span class="out">FUSE LIT</span>' : ''}
        ${g.provoke > 0 ? '<span class="out">PROVOKED</span>' : ''}
        ${g.cool > 0 ? '<span class="chip">cooled</span>' : ''}
        ${g.O.counter ? `<span class="chip" title="${esc(UW.COUNTERS[g.O.counter])}">countering ${UW.TAGS[g.O.counter].split(' (')[0].toLowerCase()}</span>` : ''}
      </div>`;

    document.getElementById('sig').innerHTML = `<h3>Your call <span class="muted small">top of your half-inning, once each</span></h3>
      <div class="plays">${Object.entries(UW.PLAYS).map(([id, p]) => `<button class="ghost tiny ${g.halfPlay === id ? 'on' : ''}" data-act="call" data-id="${id}" title="${esc(p.desc)}" ${UW.Game.canCall(g, id) ? '' : 'disabled'}>${(g.playsUsed || {})[id] ? '✓ ' : ''}${p.name}</button>`).join('')}</div>
      <h3 class="mt">Coach's signals <span class="muted small">${g.signals} left</span></h3>
      <div class="signals">${Object.entries(UW.SIGNALS).map(([id, s]) => `<button data-act="signal" data-id="${id}" ${g.signals <= 0 || g.done || g.isReplay ? 'disabled' : ''}>${s.name}<span>${s.desc}</span></button>`).join('')}</div>
      <h3 class="mt">Manage</h3>
      <div class="plays">${Object.entries(UW.MANAGE).map(([id, x]) => `<button class="ghost tiny" data-act="manage" data-id="${id}" title="${esc(x.desc)}" ${!g.isReplay && UW.Game.canManage(g, id) ? '' : 'disabled'}>${x.name}</button>`).join('')}</div>
      ${g.weather && g.weather !== 'clear' ? `<div class="small muted mt">☁ ${UW.WEATHER[g.weather].label}</div>` : ''}`;

    document.getElementById('ctl').innerHTML = g.isReplay && g.done
      ? `<button class="big" data-act="closereplay">End replay ←</button>`
      : g.done && !g.pending
      ? `<button class="big red" data-act="postgame">Postgame report →</button>`
      : `<button data-act="pause" class="${paused ? 'on' : ''}">${paused ? '▶ Resume' : '❚❚ Pause'}</button>
         ${Object.keys(SPEEDS).map(s => `<button class="ghost ${speed === s ? 'on' : ''}" data-act="speed" data-s="${s}">${s}</button>`).join('')}
         <button class="ghost" data-act="step">Step</button>
         <label class="small auto"><input type="checkbox" data-act="auto" ${autoDecide ? 'checked' : ''}> auto-decide</label>
         <button class="ghost tiny" data-act="sound">${UW.FX.soundOn ? '🔊' : '🔈'}</button>
         <button class="ghost tiny ${focusOn() ? 'on' : ''}" data-act="focus" title="Focus: just the game, the controls and the decision">Focus</button>
         ${view === 'broadcast' ? `<button class="ghost tiny" data-act="photo" title="Photo mode: hold the frame, hide the graphics, save a PNG">${UW.ART.ui('download', 13)} Photo</button>` : ''}
         <button class="ghost right" data-act="simend">Sim to end</button>`;
    const pb = document.getElementById('photobar');
    if (pb) pb.hidden = !UW.BCAST.photo.on;

    // turning-point stamps and malice pops
    if (g.flashes && g.flashes.length) {
      const f = g.flashes.shift();
      const fl = document.getElementById('flash');
      if (fl) {
        fl.innerHTML = `${UW.ART.splat()}<div class="stamp-big">${esc(f.big)}</div><div class="stamp-small">${esc(f.small)}</div>`;
        fl.className = 'flash show';
        UW.FX.play(['brawl', 'pitcherEjected', 'pitcherMeltdown', 'umpEject'].includes(f.type) ? 'whistle' : 'roar');
        clearTimeout(fl._t); fl._t = setTimeout(() => (fl.className = 'flash'), 1500);
        if (view === 'broadcast') {
          if (f.type === 'brawl') UW.BCAST.event('brawl');
          if (f.type === 'pitcherEjected' || f.type === 'umpEject') UW.BCAST.event('eject');
          if (['brawl', 'pitcherEjected', 'umpEject'].includes(f.type)) UW.BCAST.event('freeze', { text: f.big });
        }
        if (['brawl', 'pitcherEjected', 'umpEject', 'pitcherMeltdown'].includes(f.type)) { jolt(f.type === 'brawl' ? 'hard' : 'soft'); buzz(f.type === 'brawl' ? [60, 40, 90] : [50]); }
      }
    }
    if (G._lastMal === undefined) G._lastMal = 0;
    if (g.malice - G._lastMal >= 0.1) {
      const mp = document.getElementById('malpop');
      if (view === 'broadcast') UW.BCAST.event('float', { text: `+${(g.malice - G._lastMal).toFixed(1)} MALICE` });
      if (mp) { mp.textContent = `+${(g.malice - G._lastMal).toFixed(1)} MALICE`; mp.className = 'malpop show'; clearTimeout(mp._t); mp._t = setTimeout(() => (mp.className = 'malpop'), 1300); }
      tip('malice', 'That pop was a malice run: a run you got because the pitcher was rattled. That\'s the stat this whole game is about.');
      G._lastMal = g.malice;
    }
    UW.ART.iconizeDOM(document.getElementById('ctl')); UW.ART.iconizeDOM(document.getElementById('sig'));
    if (g.pending) tip('decision', 'The numbers under each option are the odds. Press 1–3 to choose.');
    const gameEl = app.querySelector('.game');
    if (gameEl) gameEl.classList.toggle('tense', !!g.pending);
    const dec = document.getElementById('dec');
    dec.setAttribute('aria-live', 'assertive');
    dec.innerHTML = g.pending ? `<div class="decision">
        <div class="muted small">THE GM'S CALL</div>
        <div class="q">${g.pending.text}</div>
        <div class="opts">${g.pending.options.map((o, i) => `<button data-act="decide" data-id="${o.id}" class="${o.id === g.pending.def ? 'def' : ''}"><kbd>${i + 1}</kbd> ${o.label}<span>${o.desc}</span>${o.odds ? `<em class="odds">${o.odds}</em>` : ''}</button>`).join('')}</div>
      </div>` : '';

    const logEl = document.getElementById('log');
    if (!logEl._wired) { logEl._wired = true; G._stick = true; if (logEl.addEventListener) logEl.addEventListener('scroll', () => { if (G) G._stick = logEl.scrollHeight - logEl.scrollTop - logEl.clientHeight < 50; }); }
    const atBottom = G._stick !== false;
    for (; G._shown < g.log.length; G._shown++) {
      const e = g.log[G._shown];
      const d = document.createElement('div');
      d.className = e.t;
      d.innerHTML = e.text;  // engine text is generated from our own data
      feedFor(e);
      logEl.appendChild(d);
      if (G._fxReady) UW.FX.onLog(e, document.getElementById('fieldsvg'));
    }
    G._fxReady = true;
    UW.FX.field(document.getElementById('fieldsvg'), g);
    const gameEl2 = app.querySelector('.game');
    if (gameEl2 && gameEl2.classList) { gameEl2.classList.toggle('view-broadcast', view === 'broadcast'); gameEl2.classList.toggle('view-manager', view !== 'broadcast'); gameEl2.classList.toggle('focus', focusOn()); }
    if (view === 'broadcast') {
      const cv = document.getElementById('bcast');
      UW.BCAST.attach(cv, () => G);
      if (cv && cv.setAttribute) { const on = ['first', 'second', 'third'].filter((b, i) => g.bases[i]); cv.setAttribute('aria-label', `Broadcast. ${g.done ? 'Final' : (g.top ? 'Top' : 'Bottom') + ' of the ' + g.inning}. ${g.T.name} ${g.score.them}, ${esc(S.teamName)} ${g.score.us}. ${g.outs} out${g.outs === 1 ? '' : 's'}${on.length ? ', runner' + (on.length > 1 ? 's' : '') + ' on ' + on.join(' and ') : ''}. ${g.oppP.name} pitching, ire ${Math.round(g.oppP.ire)}.`); }
      const spike = g.oppP.ire - (G._lastIre || 0);
      if (g.stepN !== G._lastStep) {
        const fresh = g.log.slice(G._bcLog || 0);
        G._bcLog = g.log.length;
        const txt = fresh.map(e => e.text).join(' ');
        const last = fresh.length ? String(fresh[fresh.length - 1].text || '').replace(/<[^>]+>/g, '') : '';
        const play = UW.BCAST.classify(fresh.filter(e => e.t === 'pbp').map(e => e.text).join(' '));
        const basesBefore = G._bcBases || [0, 0, 0]; G._bcBases = g.bases.map(b => b ? 1 : 0);
        if (last) UW.BCAST.caption(last);
        if (!G._tarp && /rain delay|tarp|rain(ed)? out|pouring/i.test(txt)) { G._tarp = true; UW.BCAST.event('tarp'); }
        // a pitching change gets its own graphic
        if (G._lastOpp && G._lastOpp !== g.oppP.name) UW.BCAST.event('lower', { title: g.oppP.name, sub: `Now pitching for the ${g.T.name}`, tag: 'Pitching change', color: g.T.color, svg: UW.ART.moodFace(g.oppP, g.oppP.ire, g.oppP.comp, 84) });
        G._lastOpp = g.oppP.name;
        // between half-innings, the line score wraps across the frame
        if (G._lastTop !== undefined && G._lastTop !== g.top && g.top && g.inning > 1 && !g.done) {
          const awayName = g.home ? g.T.name : String(S.teamName).split(' ').pop(), homeName = g.home ? String(S.teamName).split(' ').pop() : g.T.name;
          const as = g.home ? g.score.them : g.score.us, hs = g.home ? g.score.us : g.score.them;
          UW.BCAST.event('wrap', { text: `END OF ${g.inning - 1} · ${awayName.toUpperCase()} ${as} — ${homeName.toUpperCase()} ${hs}` });
        }
        G._lastTop = g.top;
        if (fresh.some(e => e.t === 'hr' || e.t === 'hrthem')) { const ours = fresh.some(e => e.t === 'hr'); UW.BCAST.event('hr', { ours }); if (ours) { buzz([40, 30, 40]); setTimeout(() => UW.FX.play('swell'), 1800); } }
        else if (play && (play.kind === '1B' || play.kind === '2B' || play.kind === '3B' || speed !== 'highlights')) UW.BCAST.event('play', Object.assign({ bases: basesBefore }, play));
        else UW.BCAST.event('pitch', { swing: /swing|whiff|chases|grounds|flies|pops|lines out|fouls/.test(txt) });
        if (/BENCHES CLEAR|CHARGES|drills|plants one/.test(txt)) UW.BCAST.event('shake');
        if (/goes in hard|slides in late|delivery truck/.test(txt)) UW.BCAST.event('dust');
        if (spike >= 18) UW.BCAST.event('dugout', { label: `CAM 5 · THE ${String(S.teamName).split(' ').pop().toUpperCase()} DUGOUT IS ENJOYING THIS` });
        if (/strikes out|goes down (looking|swinging)|punched out|caught looking/.test(txt)) UW.BCAST.event('kdirt');
        if (spike >= 10) {
          tip('ire', 'That jump is ire. Every rule your hitters trigger rattles their pitcher; a rattled pitcher walks people and hangs pitches. That is where malice runs come from.');
          UW.BCAST.event('banner', { text: `IRE SPIKE +${Math.round(spike)} — ${g.oppP.name.toUpperCase()}` });
          UW.BCAST.event('react', { svg: UW.ART.moodFace(g.oppP, g.oppP.ire, g.oppP.comp, 120), label: `REACTION CAM · ${g.oppP.name.toUpperCase().slice(0, 16)}` });
          UW.BCAST.event('float', { text: `+${Math.round(spike)} IRE`, color: '#ff6b5e' });
        }
        if (fresh.some(e => e.t === 'combo')) UW.BCAST.event('banner', { text: 'NOTEBOOK DISCOVERY', color: '#c9a51c' });
        if (!G._tapeShown) {
          G._tapeShown = true;
          const first = S.phase === 'playoffs' ? S.playoff.w + S.playoff.l === 0 : UW.seriesInfo(S).game === 1;
          if (first && !g.isReplay) {
            const them = S.standings[g.T.id] || { w: 0, l: 0 }, us = S.standings.us;
            G._tapeUntil = Date.now() + 4600;
            UW.FX.play('sting');
            UW.BCAST.event('tape', { title: S.phase === 'playoffs' ? 'CHAMPIONSHIP SERIES · GAME 1' : 'SERIES OPENER · TALE OF THE TAPE',
              nameA: S.teamName, recA: `${us.w}-${us.l}`, colorA: '#8f1d16', gmA: UW.ART.manager(UW.ART.managerLevel(S), 60), gmNameA: 'Your GM',
              gmB: UW.MANAGERS[g.T.id] ? UW.ART.managerBust(UW.MANAGERS[g.T.id].name, g.T.color, 60) : '', gmNameB: UW.MANAGERS[g.T.id] ? UW.MANAGERS[g.T.id].name : '', crestA: UW.ART.crest({ id: 'us', name: S.teamName.split(' ').pop(), city: S.teamName, color: '#b8241b' }, 96),
              nameB: `${g.T.city} ${g.T.name}`, recB: `${them.w}-${them.l}`, colorB: UW.BCAST.clash(g.T.color || '#25508f', '#b8241b') ? '#2c3445' : (g.T.color || '#25508f'), crestB: UW.ART.crest(g.T, 96), rivalry: (S.opps[g.T.id] || {}).rivalry || 0 });
          }
        }
        const ace = g.oppStarter;
        if (ace.ace && g.oppP.starter && !G._aceShown && !(G._tapeUntil && Date.now() < G._tapeUntil)) { G._aceShown = true; UW.BCAST.event('card', { title: `${ace.name}`, sub: `"${ace.nick}" — ace`, body: ace.bio }); }
      }
    }
    if (view === 'broadcast' && g.done && !G._endFx) { G._endFx = true; if (g.win && g.home && !g.top) { UW.BCAST.event('walkoff'); UW.FX.play('organ'); buzz([30, 30, 30, 30, 80]); } }
    G._lastIre = g.oppP.ire; G._lastStep = g.stepN;
    const weBatNow = g.home ? !g.top : g.top;
    if (G._lastLi !== g.li && view === 'broadcast' && weBatNow) {
      const nb = g.lineup[g.li % 9];
      G._introduced = G._introduced || {};
      if (nb && !G._introduced[nb.id || nb.name]) { G._introduced[nb.id || nb.name] = true; const st = nb.stats || {}, ab = Math.max(0, (st.pa || 0) - (st.bb || 0)); UW.BCAST.event('lower', { title: nb.name, sub: ab ? `${nb.pos}${UW.BCAST.bats(nb) === 'L' ? ' · bats left' : ''} · ${(st.h / ab).toFixed(3).replace(/^0/, '')} · ${st.hr || 0} HR this season` : `${nb.pos}${UW.BCAST.bats(nb) === 'L' ? ' · bats left' : ''} · first at-bat this season`, tag: nb.arch && nb.arch !== 'none' && UW.ARCHETYPES[nb.arch] ? UW.ARCHETYPES[nb.arch].name : '', color: '#b8241b', svg: UW.FX.playerFace(nb, 84) }); }
    }
    if (G._lastLi !== g.li) { G._lastLi = g.li; const nb = g.lineup[g.li % 9]; if (weBatNow && nb && ['showboat', 'diva'].includes(nb.arch)) UW.FX.play('stinger'); }
    UW.FX.music(g.done ? null : Math.max(g.tilt, g.oppP.ire));
    while (logEl.childNodes && logEl.childNodes.length > 400 && logEl.firstChild) logEl.removeChild(logEl.firstChild);
    if (g.pending && G._dinged !== g.pending) { G._dinged = g.pending; UW.FX.play('tension'); setTimeout(() => UW.FX.play('ding'), 600); }
    UW.FX.ambience(g.done ? null : Math.max(g.tilt, g.oppP.ire, g.ourTilt));
    if (atBottom) logEl.scrollTop = logEl.scrollHeight;
  }

  // Highlights mode races through routine at-bats and slows down for anything notable.
  const NOTABLE = new Set(['rule', 'combo', 'big', 'hr', 'hrthem', 'warn', 'echo']);
  function nextDelay(before) {
    const base = baseDelay(before);
    if (view !== 'broadcast' || speed === 'fast' || UW.FX.reducedMotion || G.auto && speed === 'highlights' && G.done) return base;
    // the broadcast needs time to show a play: a pitch ~0.75 s, a hit and its camera cut ~2.3 s,
    // a home run with its trot (and our replay) 5.6–8.8 s. Highlights still race through routine pitches.
    const fresh = G.log.slice(before), txt = fresh.map(e => e.text).join(' ');
    const play = UW.BCAST.classify(fresh.filter(e => e.t === 'pbp').map(e => e.text).join(' '));
    let need = speed === 'highlights' ? 0 : 750;
    if (fresh.some(e => e.t === 'hr')) need = 8800;
    else if (fresh.some(e => e.t === 'hrthem')) need = 5600;
    else if (/BENCHES CLEAR|EJECTED/.test(txt)) need = 3400;
    else if (play && (speed !== 'highlights' || /^[123]B$/.test(play.kind))) need = Math.max(UW.BCAST.playMs(play.kind), UW.BCAST.camLeft()) + 250;
    else if (fresh.some(e => e.t === 'inning') && speed !== 'highlights') need = 1800;
    // a third out on CAM 3 is followed by the line score: wait for both
    if (play && fresh.some(e => e.t === 'inning') && speed !== 'highlights') need = Math.max(need, Math.max(UW.BCAST.playMs(play.kind), UW.BCAST.camLeft()) + 1900);
    // nothing happens under the series-opener card: the first pitch waits for it
    if (G._tapeUntil && Date.now() < G._tapeUntil) need = Math.max(need, G._tapeUntil - Date.now() + 250);
    return Math.max(base, need);
  }
  function baseDelay(before) {
    if (speed !== 'highlights') return SPEEDS[speed];
    const fresh = G.log.slice(before);
    const scoring = G.bases[1] || G.bases[2];
    if (G.pending || fresh.some(e => NOTABLE.has(e.t)) || (scoring && G.inning >= 7)) return 1100;
    if (fresh.some(e => e.t === 'inning')) return 250;
    return 35;
  }
  function tip(id, text) {
    let seen = {};
    try { seen = JSON.parse(localStorage.getItem('uw-tips') || '{}'); } catch (e) { /* ignore */ }
    if (seen[id]) return;
    seen[id] = 1;
    try { localStorage.setItem('uw-tips', JSON.stringify(seen)); } catch (e) { /* ignore */ }
    toast('💡 ' + text);
  }

  function startTimer() {
    stopTimer();
    const tick = () => {
      timer = null;
      if (!G) return;
      if (paused || G.pending) { timer = setTimeout(tick, 150); return; }
      const before = G.log.length;
      UW.Game.step(G);
      updateGame();
      if (G.done && !G.pending) return;
      timer = setTimeout(tick, nextDelay(before));
    };
    timer = setTimeout(tick, 200);
  }
  function stopTimer() { if (timer) clearTimeout(timer); timer = null; UW.FX.ambience(null); UW.FX.music(null); }

  // A physical jolt on the game screen and a phone buzz for the big moments
  function jolt(kind) {
    if (UW.FX.reducedMotion) return;
    const el = app.querySelector && app.querySelector('.game');
    if (!el || !el.classList) return;
    el.classList.remove('jolt-hard', 'jolt-soft'); void el.offsetWidth; el.classList.add('jolt-' + kind);
    setTimeout(() => el.classList.remove('jolt-' + kind), 500);
  }
  function buzz(pattern) { try { if (!UW.FX.reducedMotion && typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* optional */ } }

  function finishGame() {
    stopTimer();
    if (lastReplay) lastReplay.rec = G.rec.slice();
    S.gameInProgress = null;
    S._lastWeather = G.weather;
    const rep = UW.Game.apply(S, G);
    G = null;
    proj = null;
    persist();
    modal = { type: 'post', rep };
    tab = 'office';
    render();
  }

  // =========================================================================
  // Modals
  // =========================================================================
  function typeHeadlines(root) {
    if (!root.querySelectorAll || UW.FX.reducedMotion) return;
    root.querySelectorAll('[data-type]').forEach(el => {
      const full = el.getAttribute('data-type') || '';
      if (el._typed) return; el._typed = true;
      let i = 0; el.textContent = '';
      UW.FX.play('type');
      const t = setInterval(() => { i += 2; el.textContent = full.slice(0, i); if (i >= full.length) { clearInterval(t); el.textContent = full; } }, 18);
    });
  }

  // Clips recorded off the broadcast during the game (they finish encoding a few seconds after the moment)
  function clipsHTML(tag) {
    const list = UW.BCAST.clipsFor ? UW.BCAST.clipsFor(tag) : [];
    if (!list.length) return '';
    return `<h3 class="mt">Tape room <span class="muted small">clips from tonight's broadcast</span></h3><div class="clips-row">${list.map((c, i) => `<figure class="clip-fig"><video src="${c.url}" muted loop playsinline preload="metadata" onmouseenter="this.play()" onmouseleave="this.pause()"></video>
      <figcaption>${esc(c.label)} <a class="tiny-link" href="${c.url}" download="unwritten-${esc(tag)}-${i + 1}.webm">Save clip</a></figcaption></figure>`).join('')}</div>`;
  }
  if (UW.BCAST) UW.BCAST.onclip = () => { const el = document.getElementById('clips'); if (el && modal && modal.type === 'post' && S) el.innerHTML = clipsHTML(`${S.season || 1}-${S.day}`); };
  function reelHTML() {
    const season = String(S.season || 1), list = (UW.BCAST.clips || []).filter(c => c.tag.split('-')[0] === season);
    if (!list.length) return '';
    return `<div class="card mt reelcard"><h3>The season on tape <span class="muted small">${list.length} clip${list.length === 1 ? '' : 's'} from this session's broadcasts</span></h3>
      <div class="reel"><video class="reel-player" muted playsinline controls data-reel='${esc(JSON.stringify(list.map(c => ({ u: c.url, l: c.label, g: c.tag.split('-')[1] }))))}'></video><div class="reel-cap" aria-live="polite"></div></div></div>`;
  }
  function startReel() {
    const v = document.querySelector && document.querySelector('.reel-player');
    if (!v || v._reel) return;
    v._reel = true;
    let i = 0; const L = JSON.parse(v.dataset.reel || '[]'), cap = document.querySelector('.reel-cap');
    const go = () => { const c = L[i % L.length]; v.src = c.u; if (cap) cap.textContent = `Game ${c.g} · ${c.l}`; v.play && v.play().catch(() => {}); i++; };
    v.addEventListener('ended', go); go();
  }

  function renderModal() {
    if (!modal) { modalRoot.innerHTML = ''; return; }
    let body = '';
    if (modal.type === 'intro') body = introHTML();
    if (modal.type === 'post') body = postHTML(modal.rep);
    if (modal.type === 'event' || modal.type === 'briefing') body = S ? briefingHTML() : '';
    if (modal.type === 'settings') body = settingsHTML();
    if (modal.type === 'styleguide') body = styleGuideHTML();
    if (modal.type === 'pcard') body = playerCardHTML(modal.id);
    if (modal.type === 'papers') body = `<div class="masthead">THE DAILY BOX SCORE <span>ALL THE NEWS ABOUT YOU</span></div>${(S.headlines || []).slice(0, 12).map((h, i) => i === 0 ? `<div class="frontpage"><div class="photo">${UW.ART.newsPhoto('batflip')}</div><div><div class="big-head">${esc(h.text)}</div></div></div>` : `<div class="paper-clip"><span class="small muted">G${h.day + 1}</span> ${esc(h.text)}</div>`).join('')}<div class="mt"><button data-act="closeModal">Fold the paper</button></div>`;
    if (modal.type === 'fax') body = `<h2>📠 League notices</h2>${S.investigation ? `<div class="ban-notice"><h3>Investigation</h3>The league is looking into <b>${R(S.investigation.rule).name}</b>.</div>` : ''}${UW.modsOf(S).map(m => `<div class="paper-clip">${esc(m.text)}</div>`).join('') || (!S.investigation ? '<p class="muted">The fax machine is quiet. Suspiciously quiet.</p>' : '')}<div class="small muted">Rules written because of you: ${S.written.length}</div><div class="mt"><button data-act="closeModal">Close</button></div>`;
    if (modal.type === 'exhibition') body = exhibitionHTML();
    if (modal.type === 'savecode') body = saveCodeHTML();
    if (!body && modal.type === 'event') { modal = null; modalRoot.innerHTML = ''; return; }
    if (modal.type === 'achievements') body = achievementsHTML();
    if (modal.type === 'previously' && S) { const st = S.standings.us; body = `<div class="previously"><div class="pv-kicker">Previously, on</div><div class="pv-team">${esc(S.teamName)}</div>
      <div class="pv-line">Season ${S.season || 1} · <b>${st.w}-${st.l}</b> · ${S.malice.toFixed(1)} malice runs · heat ${Math.round(S.heat)} · ${S.written.length} rule${S.written.length === 1 ? '' : 's'} written about you</div>
      <ol class="pv-heads">${S.headlines.slice(0, 3).map(h => `<li><span class="d">G${h.day + 1}</span>${esc(h.text)}</li>`).join('')}</ol>
      <button class="big red" data-act="closeModal">Previously is over. Continue →</button></div>`; }
    if (modal.type === 'yearbook') body = `<h2>The yearbook</h2>${UW.ART.yearbook(S)}<div class="mt flexrow"><button data-act="closeModal">Close the yearbook</button><button class="ghost" data-act="print">Print it</button></div>`;
    if (modal.type === 'hall') body = hallHTML();
    if (modal.type === 'editor') body = editorHTML();
    if (modal.type === 'report') body = `<h2>Playtest report</h2><p class="small muted">Everything here stays on this computer. Copy it and send it to whoever is tuning the game.</p>
      <textarea class="report" readonly>${esc(UW.playReport())}</textarea>
      <div class="mt flexrow"><button data-act="copyreport">Copy</button><button class="ghost" data-act="clearreport">Clear log</button><button class="ghost" data-act="closeModal">Close</button></div>`;
    const news = modal.type === 'post' || modal.type === 'papers';
    modalRoot.innerHTML = `<div class="modal-bg"><div class="modal ${news ? 'news' : ''} ${modal.type === 'intro' ? 'intro' : ''} m-${modal.type}" role="dialog" aria-modal="true" ${news && S ? `style="${UW.ART.wear(S)}"` : ''}>${body}</div></div>`;
    typeHeadlines(modalRoot);
    if (modal.type === 'post' && modal.rep && modal.rep.ban && !modal.rep._gavel) { modal.rep._gavel = true; setTimeout(() => UW.FX.play('gavel'), 420); }
  }



  function briefingHTML() {
    const evs = S.events;
    const title = S.phase === 'playoffs' ? 'Playoff briefing' : `Morning briefing — Game ${S.day + 1}`;
    return `<div class="muted small">${esc(S.teamName.toUpperCase())} · FRONT OFFICE</div><h2>☕ ${title}</h2>
      ${assistantLog.length ? `<div class="paper-clip small"><b>Your assistant handled:</b><br>${assistantLog.map(esc).join('<br>')}</div>` : ''}
      ${briefingLog.length ? `<div class="small mt">${briefingLog.map(m => `✔ ${m}`).join('<br>')}</div>` : ''}
      ${evs.map((ev, i) => { const E = UW.EVENTS[ev.type], c = ev.ctx || {}; return `<div class="brief-item">
        <div class="small muted">${({ hearing: 'LEAGUE OFFICE', hearing2: 'LEAGUE OFFICE', story: 'STORY', storyEnd: 'STORY', draft: 'SERIES PREP', presser: 'PRESS', unlock: 'COACH', identity: 'COACH', crisis: 'CRISIS', dynasty: 'OWNER' })[ev.type] || 'CLUBHOUSE'}</div>
        <div class="who">${(([who, ex]) => UW.ART.portrait(who, ex, UW.ART.poseFor(ev.type), 84))(UW.ART.speakerFor(ev.type))}</div><div>
        <h3>${E.title(S, c)}</h3><div class="small">${E.text(S, c)}</div>
        <div class="opts mt">${E.options(S, c).map(o => `<button data-act="bevent" data-i="${i}" data-id="${o.id}" ${o.disabled ? 'disabled' : ''}>${o.label}${o.desc ? `<span>${o.desc}</span>` : ''}</button>`).join('')}</div></div></div>`; }).join('')}
      ${evs.length ? '' : '<div class="mt"><button class="big" data-act="closeModal">To the office →</button></div>'}`;
  }

  function playerCardHTML(pid) {
    const p = UW.allPlayers(S).find(x => x.id === pid);
    if (!p) return '';
    const st = p.stats, avg = st.pa - st.bb > 0 ? (st.h / (st.pa - st.bb)).toFixed(3).replace(/^0/, '') : '.000';
    const bat = p.kind === 'bat';
    return `<div class="bcard-wrap">
      <div class="bcard front"><div class="bcard-photo">${UW.FX.playerFace(p, 150)}</div>
        <div class="bcard-name">${esc(p.name)}</div><div class="bcard-pos">${bat ? p.pos : 'PITCHER'} · ${esc(S.teamName)}</div>
        <div class="bcard-arch">${UW.ARCHETYPES[p.arch].name}</div></div>
      <div class="bcard back"><h3>${esc(p.name)}</h3><div class="small">Age ${p.age} · ${U.money(p.salary || 0)}/yr · ${p.years} yr left · mood ${Math.round(p.mood)}</div>
        <table class="box mt"><tr><th>${bat ? 'CON' : 'STF'}</th><th>${bat ? 'POW' : 'CTL'}</th><th>${bat ? 'SPD' : 'STA'}</th></tr>
        <tr><td class="num">${bat ? p.contact : p.stuff}</td><td class="num">${bat ? p.power : p.control}</td><td class="num">${bat ? p.speed : p.stamina}</td></tr></table>
        <table class="box mt"><tr><th>G</th><th>PA</th><th>AVG</th><th>HR</th><th>BB</th><th>K</th><th>IRE</th></tr>
        <tr><td class="num">${st.g}</td><td class="num">${st.pa}</td><td class="num">${avg}</td><td class="num">${st.hr}</td><td class="num">${st.bb}</td><td class="num">${st.k}</td><td class="num">${Math.round(st.ire)}</td></tr></table>
        <div class="small mt"><b>Rules:</b> ${p.rules.length ? p.rules.map(r => R(r).name).join(', ') : 'none'} · <b>Career rule uses:</b> ${p.careerTrig || 0}</div>
        <div class="pen mt">${esc(UW.ARCHETYPES[p.arch].desc)}</div></div></div>
      <div class="mt"><button data-act="closeModal">Close</button></div>`;
  }

  function styleGuideHTML() {
    const sw = (n, v) => `<div class="sg-sw" style="background:var(${v});${["paper", "card", "news"].includes(n) ? "color:#1f1b16;text-shadow:none" : ""}">${n}</div>`;
    const t0 = UW.TEAMS[0];
    return `<h2>Style guide</h2><p class="small muted">Every component, in the current theme. See docs/ART_DIRECTION.md.</p>
      <h3>Inks & surfaces</h3><div class="sg-row">${[['paper', '--paper'], ['card', '--card'], ['news', '--news'], ['ink', '--ink'], ['red', '--red'], ['blue', '--blue'], ['gold', '--gold'], ['green', '--green'], ['field', '--field']].map(([n, v]) => sw(n, v)).join('')}</div>
      <h3>Type</h3><div style="font:900 30px var(--f-head)">Playfair headline</div><div style="font:20px var(--f-type)">Special Elite typewriter</div><div class="pen" style="font-size:18px">Permanent Marker note</div><div>IBM Plex Sans body, 0123456789 tabular</div>
      <h3 class="mt">Buttons</h3><div class="sg-row"><button>Primary</button><button class="red">Accent</button><button class="ghost">Ghost</button><button class="tiny">Tiny</button><button disabled>Disabled</button><button class="big red">Big</button></div>
      <div class="opts" style="max-width:360px"><button class="def">Choice (default)<span>With a description</span><em class="odds">Odds 12% → 31%</em></button></div>
      <h3 class="mt">Cards & props</h3><div class="sg-row"><div class="card tape" style="width:160px">Taped card</div><div class="card note" style="width:160px">Sticky note</div><div class="card clip" style="width:160px">Paperclip</div><span class="stamp">BANNED</span><span class="chip">chip</span></div>
      <h3 class="mt">Meters</h3>${meter('Ire', 64, 'ire')}${meter('Composure', 42, 'comp')}<div class="sg-row">${UW.ART.gauge(72, 30, 150)}${UW.ART.thermo(66)}${UW.ART.spark([1, 3, 2, 5, 4, 7], 90, 24)}</div>
      <h3 class="mt">Rule card</h3><div style="max-width:280px">${ruleCard('admire')}</div>
      <h3 class="mt">Illustration</h3><div class="sg-row">${UW.ART.crest(t0, 50)}${['commissioner', 'coach', 'rival', 'kessler', 'ump', 'owner'].map(c => UW.ART.character(c, 'smug', 56)).join('')}</div>
      <h3 class="mt">You, by malice level</h3><div class="sg-row">${[0, 1, 2, 3, 4].map(l => UW.ART.manager(l, 64)).join('')}</div>
      <h3 class="mt">Team kits</h3><div class="sg-kits">${UW.TEAMS.map(t => `<div class="sg-kit" style="--tc:${t.color}">${UW.ART.crest(t, 40)}${UW.ART.jersey(t, true, 64)}${UW.ART.jersey(t, false, 64)}<div class="sg-kit-name" style="font-family:${UW.ART.letterFont(t.id)}">${esc(t.name)}</div><div class="small muted">${esc((UW.KITS[t.id] || {}).motto || '')}</div><div class="sg-board" style="background:${((UW.KITS[t.id] || {}).board || {}).bg || '#0c140e'};color:${((UW.KITS[t.id] || {}).board || {}).ink || '#e3ae2a'}">▲ 7 · 2 OUT</div></div>`).join('')}</div>
      <h3 class="mt">The papers</h3><div class="sg-papers">${[['broadsheet', 'THE DAILY BOX SCORE', 'Wins, mostly clean'], ['tabloid', 'THE DAILY SCREAMER', 'Incidents, bans, big ire'], ['rival', 'THE GRANITE CITY COURIER', 'Losses to a team that hates you']].map(([k, n, w]) => `<div class="paper paper-${k} sg-paper"><div class="masthead"><span class="mh-name">${n}</span></div><div class="big-head">Headline sample</div><div class="small">${w}</div></div>`).join('')}</div>
      <div class="grid g3 mt">${['brawl', 'batflip', 'ejection', 'bunt', 'gavel', 'trophy'].map(k => `<div class="frontpage" style="display:block"><div class="photo">${UW.ART.newsPhoto(k)}</div><div class="small">${k}</div></div>`).join('')}</div>
      <div class="mt"><button data-act="closeModal">Close</button></div>`;
  }

  function settingsHTML() {
    const off = (S && S.settings && S.settings.off) || {};
    const A = (S && S.assistant) || {};
    return `<h2>⚙ Settings</h2>
      ${S ? `<h3>Systems <span class="muted small">turn off what you don't enjoy (this save)</span></h3>
        <div class="toggles">${Object.entries(UW.TOGGLES).map(([k, n]) => `<label><input type="checkbox" data-act="toggle" data-id="${k}" ${off[k] ? '' : 'checked'}> ${n}</label>`).join('')}</div>
        <h3 class="mt">Assistant GM</h3>
        <label><input type="checkbox" data-act="assist" data-id="on" ${A.on ? 'checked' : ''}> Let the assistant spend office actions and answer routine events</label><br>
        <label><input type="checkbox" data-act="assist" data-id="scout" ${A.scout !== false ? 'checked' : ''}> Assistant scouts first</label>
        <label><input type="checkbox" data-act="assist" data-id="daily" ${A.daily !== false ? 'checked' : ''}> Uses the daily opportunity</label>` : ''}
      ${(() => {
        // grouped switches: each row says what it is, what it does, and whether it's on
        const sw = (act, on, label, desc, attrs) => `<div class="setrow"><div><div class="sr-label">${label}</div>${desc ? `<div class="small muted">${desc}</div>` : ''}</div>
          <button class="switch ${on ? 'on' : ''}" data-act="${act}" ${attrs || ''} role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${label}"><i></i></button></div>`;
        const pick = (act, val, label, desc, attrs) => `<div class="setrow"><div><div class="sr-label">${label}</div>${desc ? `<div class="small muted">${desc}</div>` : ''}</div><button class="ghost tiny" data-act="${act}" ${attrs || ''}>${val}</button></div>`;
        return `<div class="setgrid mt">
          <section class="setcard"><h3>Sound</h3>
            ${sw('sound', UW.FX.soundOn, 'Sound effects', 'Crack of the bat, the crowd, the gavel')}
            ${sw('music', UW.FX.musicOn, 'Stadium organ', 'Plays along with the tension')}
            ${sw('voice', UW.FX.voiceOn, 'PA announcer', 'Your browser reads the big moments aloud')}
          </section>
          <section class="setcard"><h3>Display</h3>
            ${pick('setview', view === 'broadcast' ? 'Broadcast' : 'Manager', 'Game view', 'The TV broadcast, or the dugout clipboard', `data-id="${view === 'broadcast' ? 'manager' : 'broadcast'}"`)}
            ${sw('night', localStorageGet('uw-night') === '1', 'Night game', 'Chalkboard surfaces, light ink')}
            ${pick('detail', UW.BCAST.detail(), 'Broadcast detail', 'Lower it on slower machines')}
            ${sw('captions', UW.BCAST.captions(), 'Broadcast captions', 'Play-by-play under the action')}
            ${pick('styleguide', 'Open', 'Style guide', 'Every component, kit and paper')}
          </section>
          <section class="setcard"><h3>Accessibility</h3>
            ${sw('rm', UW.FX.reducedMotion, 'Reduced motion', 'Cross-fades and still frames instead of movement')}
            ${sw('hc', localStorageGet('uw-hc') === '1', 'High contrast', 'Plain surfaces, black ink, strong edges')}
            ${sw('readable', localStorageGet('uw-readable') === '1', 'Plain reading font', 'Replaces the typewriter and marker fonts')}
            ${sw('cb', localStorageGet('uw-cb') === '1', 'Colorblind patterns', 'Patterns on top of color in meters and charts')}
            ${sw('cursor', localStorageGet('uw-cursor') === '1', 'Pen & stamp cursors', 'Just for fun')}
          </section></div>`;
      })()}
      ${UW.FX.voices().length ? `<div class="small mt">Announcer voice: <select data-chg="voice"><option value="">Default</option>${UW.FX.voices().map(v => `<option ${UW.FX.voiceName() === v ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div>` : ''}
      <h3 class="mt">Notebook paper <span class="muted small">unlocked by challenges (${UW.challengesDone()} done)</span></h3>
      <div class="flexrow">${Object.entries(UW.COSMETICS).map(([id, c]) => `<button class="ghost tiny ${UW.cosmetic() === id ? 'on' : ''}" data-act="paper" data-id="${id}" ${UW.challengesDone() >= c.need ? '' : 'disabled'}>${UW.challengesDone() >= c.need ? '' : '🔒 '}${c.name}${c.need ? ` (${c.need})` : ''}</button>`).join('')}</div>
      <h3 class="mt">Saves</h3>
      <div class="small muted">Saves live in this browser. Clearing site data deletes them, so keep a backup.</div>
      <div class="flexrow mt">${S ? '<button class="ghost tiny" data-act="exportsave">Export save code</button>' : ''}<button class="ghost tiny" data-act="backup">Download a backup (everything)</button>
        <label class="ghost tiny filebtn">Restore a backup<input type="file" accept="application/json,.json" data-chg="restore" hidden></label></div>
      ${(() => { const bk = UW.autosaves(UW.slot); return bk.length ? `<div class="small mt">Earlier autosaves of slot ${UW.slot}: ${bk.map(b => `<button class="ghost tiny" data-act="autosave" data-i="${b.i}" title="${new Date(b.at).toLocaleString()}">${esc(b.label)}</button>`).join(' ')}</div>` : ''; })()}
      <div class="small muted mt">Keys: <kbd>P</kbd> play ball · <kbd>Space</kbd> pause · <kbd>S</kbd> step · <kbd>1</kbd>–<kbd>3</kbd> decide · <kbd>Esc</kbd> close</div>
      <div class="mt"><button data-act="closeModal">Done</button></div>`;
  }

  function exhibitionHTML() {
    return `<h2>⚡ Exhibition</h2><p class="small muted">One game. No career, no consequences, nothing saved.</p>
      <div class="flexrow small"><label>Opponent <select data-chg="exhib" data-id="opp">${UW.BASE_TEAMS.map(t => `<option value="${t.id}" ${exhib.opp === t.id ? 'selected' : ''}>${t.city} ${t.name}</option>`).join('')}</select></label>
        <label>Loadout <select data-chg="exhib" data-id="kit"><option value="starter" ${exhib.kit === 'starter' ? 'selected' : ''}>Starter kit</option><option value="all" ${exhib.kit === 'all' ? 'selected' : ''}>The whole notebook</option></select></label>
        <label>Difficulty <select data-chg="exhib" data-id="diff">${Object.entries(UW.DIFF).map(([id, d]) => `<option value="${id}" ${exhib.diff === id ? 'selected' : ''}>${d.name}</option>`).join('')}</select></label></div>
      <div class="mt"><button class="big red" data-act="startexhib">Play ball →</button> <button class="ghost" data-act="closeModal">Cancel</button></div>`;
  }

  function saveCodeHTML() {
    return `<h2>Save code</h2>${modal.code ? `<p class="small muted">Copy this somewhere safe. Paste it into "Import save" on any machine.</p><textarea class="report" readonly>${esc(modal.code)}</textarea>
      <div class="mt flexrow"><button data-act="copycode">Copy</button><button class="ghost" data-act="closeModal">Close</button></div>`
      : `<p class="small muted">Paste a save code. It goes into the first empty slot.</p><textarea class="report" id="importcode"></textarea>
      <div class="mt flexrow"><button data-act="doimport">Import</button><button class="ghost" data-act="closeModal">Cancel</button></div>`}`;
  }

  function introHTML() {
    return `<div class="folder-tab">PERSONNEL · CONFIDENTIAL</div><h2>MEMO — From the desk of your new Head Coach</h2>
      <div class="paper-clip" style="font-family:var(--f-type);font-size:14.5px;line-height:1.6">
      GM —<br><br>
      We are not a good baseball team. Our hitters are average. Our pitchers are worse. Everyone else in this league is trying to play baseball.<br><br>
      <b>That's their weakness.</b><br><br>
      Baseball runs on a code nobody wrote down. Break it and people get <i>upset</i>. Upset pitchers lose composure. Pitchers without composure walk people and hang sliders. I call the runs we get that way <b>malice runs</b>, and I want a lot of them.<br><br>
      1. <b>Scout</b> their starter. Every pitcher has triggers.<br>
      2. <b>Assign</b> rules to the right guys. Dutch is a Showboat; let him admire his home runs.<br>
      3. In games, <b>make the calls</b>: when to push a pitcher over the edge, when to hit back, when to back off.<br>
      4. We play <b>three-game series</b>. What you do on Monday, they remember on Tuesday.<br>
      5. They'll <b>adapt</b>. Use a trick too much and they stop reacting. Then the whole league copies it. Then the Commissioner bans it.<br><br>
      Let's go make some enemies.<br>— Coach</div>
      <div class="mt"><button class="big" data-act="closeModal">Let's get to work →</button></div>`;
  }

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
      <h2 class="big-head typed" data-type="${esc(rep.headlines[0] || '')}">${esc(rep.headlines[0] || '')}</h2>
      <div class="broadsheet">
        <figure class="photo">${UW.ART.newsPhoto(photo0[0], photo0[2])}<figcaption class="caption">${photo0[1]}</figcaption></figure>
        <div class="story">${story.map((t, i) => `<p${i === 0 ? ' class="lede"' : ''}>${esc(t)}</p>`).join('')}
          ${pq ? `<blockquote class="pull">“${esc(pq.text)}”<cite>— ${esc(pq.who)}</cite></blockquote>` : ''}
          ${rep.column ? `<p class="column"><b>The column:</b> ${esc(rep.column)}</p>` : ''}</div>
      </div></div>
      <div class="final ${rep.win ? 'w' : 'l'}">${rep.win ? 'WIN' : 'LOSS'} ${rep.score.us}–${rep.score.them} <span style="font-size:20px" class="muted">vs ${T.name}</span></div>
      ${rep.series ? `<div class="small"><b>Series ${rep.series.won ? 'won' : 'lost'} ${rep.series.w}-${rep.series.l}.</b></div>` : ''}
      <div class="malice-box mt">
        <div><span class="big-num">${rep.malice.toFixed(1)}</span> of your ${runs} run${runs === 1 ? '' : 's'} came from malice
          <div class="small muted">Walks, hanging pitches, wild pitches and errors you caused, compared with a calm pitcher and no tricks.</div></div>
        ${byRule.length ? `<div class="bars">${byRule.map(([id, v]) => `<div class="barrow"><span>${id === 'coach' ? 'Coach signals' : R(id).name}</span>
          <i style="width:${Math.max(4, v / maxIre * 100)}%"></i><b>${Math.round(v)}</b></div>`).join('')}</div>` : '<div class="small muted">No ire generated.</div>'}
      </div>
      ${rep.why ? `<div class="why mt">${esc(rep.why)}</div>` : ''}
      ${UW.ART.analysts(rep, S)}
      <div class="flexrow mt"><span class="chip">Ire: ${rep.ire}</span><span class="chip">Heat: +${rep.heat}</span>${incidents ? `<span class="chip">Incidents: ${incidents}</span>` : ''}</div>
      ${ban ? `<div class="ban-notice slam"><span class="gavel-slam" aria-hidden="true">${UW.ART.ui('gavel', 48)}</span>${S.rules[rep.ban].status === 'closed' ? UW.ART.lettered('CLOSED FOREVER', { color: '#b8241b', sub: ban.name, flat: true }) : ''}<h3>${UW.COMMISSIONER} has amended the rulebook</h3>
        <div class="presser-wrap">${UW.ART.presser(ban.name)}</div>
        <div class="written typed" style="font:italic 14px Georgia,serif" data-type="${esc(ban.written)}">${esc(ban.written)}</div>
        <div class="small mt"><b>${ban.name}</b> is ${S.rules[rep.ban].status === 'closed' ? '<b>permanently closed</b>' : 'now <b>banned</b>. Find a loophole in the Rulebook, or move on'}. It has been removed from your game plan.</div></div>` : ''}
      ${rep.investigation ? `<div class="ban-notice"><h3>⚖️ Investigation opened</h3><div class="small">The league is looking into <b>${R(rep.investigation).name}</b>. You'll be called to a hearing.</div></div>` : ''}
      ${rep.combos.length ? `<h3 class="mt">📓 New notebook entries</h3>${rep.combos.map(id => { const c = UW.COMBOS.find(x => x.id === id); return `<div class="combo found"><div class="nm">${c.name}</div><div class="small">${c.desc}</div></div>`; }).join('')}` : ''}
      ${rep.levelUps.length ? `<div class="mt small">${rep.levelUps.map(l => `<span class="chip">⬆ ${R(l.id).name} reached Lv${l.level}</span>`).join(' ')}</div>` : ''}
      ${(rep.confirmed || []).length ? `<div class="mt small">${rep.confirmed.map(id => `<span class="chip">🔬 Confirmed: ${R(id).name} ×${S.rules[id].mult.toFixed(2)}</span>`).join(' ')}</div>` : ''}
      ${(rep.learned || []).length ? `<div class="mt small">${rep.learned.map(id => `<span class="chip">📓 Learned from the enemy: ${R(id).name}</span>`).join(' ')}</div>` : ''}
      ${(rep.achievements || []).length ? `<div class="ach-pop mt">${rep.achievements.map(achLine).join('')}</div>` : ''}
      ${(rep.box || []).length ? `<details class="mt"><summary><b>Box score</b></summary><table class="box"><tr><th>Batter</th><th>PA</th><th>H</th><th>HR</th><th>BB</th><th>K</th><th>Ire</th></tr>
        ${rep.box.map(b => `<tr><td>${esc(b.name)}</td><td class="num">${b.pa}</td><td class="num">${b.h}</td><td class="num">${b.hr}</td><td class="num">${b.bb}</td><td class="num">${b.k}</td><td class="num">${b.ire}</td></tr>`).join('')}</table></details>` : ''}
      ${(rep.quotes || []).length ? `<h3 class="mt">In the clubhouse</h3>${rep.quotes.map(q => `<div class="quote">${esc(q.who)}: ${esc(q.text)}</div>`).join('')}
        ${rep.oppQuote ? `<div class="quote opp">${esc(rep.oppQuote.who)} (${UW.teamById(rep.opp).name}): ${esc(rep.oppQuote.text)}</div>` : ''}
        ${!rep.statementDone ? `<div class="small mt"><b>Team statement:</b> <button class="tiny" data-act="statement" data-id="back">"We stand by our guys."</button> <button class="tiny ghost" data-act="statement" data-id="sorry">"We apologize."</button> <button class="tiny ghost" data-act="statement" data-id="none">"No comment."</button></div>` : ''}` : ''}
      ${rep.awards ? `<div class="ach-pop mt">🏅 <b>Season awards</b> — MVP: ${esc(rep.awards.mvp.name)}${rep.awards.mvp.ours ? ' (yours!)' : ''} · Villain of the Year: ${esc(rep.awards.voty.name)}${rep.awards.voty.ours ? ' (yours, obviously)' : ''} · Cy Young: ${esc(rep.awards.cy.name)}</div>` : ''}
      <div class="mt flexrow">${lastReplay ? '<button class="ghost tiny" data-act="replay">▶ Watch the replay</button>' : ''}<button class="ghost tiny" data-act="savepng" data-k="front">${UW.ART.ui('download', 14)} Save front page as image</button><button class="ghost tiny" data-act="print">Print the paper</button></div>
      <div id="clips">${clipsHTML(`${S.season || 1}-${S.day}`)}</div>
      ${rep.headlines.length > 1 ? '<h3 class="mt">Also in the papers</h3>' : ''}
      ${rep.headlines.slice(1).map(h => `<div class="paper-clip">${esc(h)}</div>`).join('')}
      <div class="small mt">${rep.notes.map(esc).join(' · ')}</div>
      <div class="mt"><button class="big" data-act="closeModal">${S.phase === 'over' ? 'See how it ended →' : 'Back to the office →'}</button></div>`;
  }

  // =========================================================================
  // End
  // =========================================================================
  function endHTML() {
    const st = S.standings.us;
    const totalUses = Object.values(S.rules).reduce((a, r) => a + r.total, 0);
    const titles = {
      champion: ['CHAMPIONS.', 'You were objectively bad at baseball. It didn\'t matter.'],
      lost: ['RUNNERS-UP.', 'So close. The ' + (S.playoff ? UW.teamById(S.playoff.opp).name : 'league') + ' remember everything you did. So does everyone else.'],
      missed: S.career && !S.career.fired ? ['MISSED THE PLAYOFFS.', 'The owner is "evaluating." Keep the notebook close.'] : ['FIRED.', 'The owner thanks you for "an interesting season" and asks you to leave the notebook.']
    }[S.outcome];
    const best = Object.entries(S.rules).sort((a, b) => b[1].total - a[1].total)[0];
    const nems = [];
    UW.TEAMS.forEach(t => S.opps[t.id].starters.forEach(sp => sp.nemesis && nems.push(sp.name)));
    if (!S._celebrated) { S._celebrated = true; setTimeout(() => { if (S && S.outcome === 'champion') UW.ART.confetti(); else if (S && S.career && S.career.fired) UW.ART.pinkSlip(S.teamName); }, 300); }
    return `${S.outcome === 'champion' && !S._trophySeen ? `<div class="title-moment" role="dialog" aria-label="Champions"><div class="tm-inner">${UW.ART.trophy(170)}
        <div class="tm-head">${UW.ART.lettered('CHAMPIONS', { color: '#e3ae2a' })}</div><div class="pen">${esc(S.teamName)}</div><div class="small">Season ${S.season || 1} · ${S.malice.toFixed(1)} malice runs · ${S.written.length} rules written about you</div>
        <div class="flexrow mt" style="justify-content:center"><button data-act="savepng" data-k="season">${UW.ART.ui('download', 15)} Save the front page</button><button class="ghost" data-act="trophyok">Continue</button></div></div></div>` : ''}
    <div class="end">
      <div class="end-art">${S.outcome === 'champion' ? UW.ART.parade(S) : S.career && S.career.fired ? UW.ART.firedDesk(S) : UW.ART.titleHero()}</div>
      ${S.outcome === 'champion' || (S.career && S.career.fired) ? `<h1 class="lettered-h">${UW.ART.lettered(titles[0].replace(/\.$/, ''), { color: S.outcome === 'champion' ? '#e3ae2a' : '#b8241b', sub: S.outcome === 'champion' ? S.teamName : 'Clear out your desk.' })}<span class="sr-only">${titles[0]}</span></h1>` : `<h1 class="pen">${titles[0]}</h1>`}
      <p style="text-align:center;font-size:18px">${titles[1]}</p>
      <div class="grid g3 mt">
        <div class="card"><h3>The record</h3>
          <div>Regular season: <b>${st.w}-${st.l}</b></div>
          ${S.playoff ? `<div>Championship Series: <b>${S.playoff.w}-${S.playoff.l}</b></div>` : ''}
          <div>Malice runs: <b>${S.malice.toFixed(1)}</b></div>
          <div>Villainy: <b>${Math.round(S.villainy)}</b> · Budget: <b>${U.money(S.money)}</b></div></div>
        <div class="card"><h3>The notebook</h3>
          <div>Rules executed: <b>${totalUses}</b> times</div>
          <div>Favorite: <b>${best && best[1].total ? R(best[0]).name : '—'}</b></div>
          <div>Combos discovered: <b>${UW.COMBOS.filter(c => S.combos[c.id]).length}/${UW.COMBOS.length}</b></div>
          <div>Nemeses made: <b>${nems.length}</b>${nems.length ? ` <span class="small">(${nems.map(esc).join(', ')})</span>` : ''}</div></div>
        <div class="card"><h3>Your legacy</h3>
          <div>Official rules written because of you: <b>${S.written.length}</b></div>
          ${S.written.map(w => `<div class="small" style="font-style:italic;margin-top:4px">${esc(w.text)}</div>`).join('')}</div>
      </div>
      ${S.highlights && S.highlights.filter(h => h.season === S.season).length ? `<div class="card mt"><h3>Season ${S.season} recap</h3><div class="montage">${S.highlights.filter(h => h.season === S.season).slice(-8).map((h, i) => `<div class="reel" style="animation-delay:${i * 0.9}s"><span class="d">G${h.day}</span> ${esc(h.text)}</div>`).join('')}</div></div>` : ''}
      <div class="mt flexrow" style="justify-content:center"><button class="ghost" data-act="share">📋 Copy season card</button><button class="ghost" data-act="savepng" data-k="season">${UW.ART.ui('download', 15)} Save as image</button></div>
      ${reelHTML()}
      <div class="card mt"><h3>The yearbook <span class="muted small">signed by people who hate you</span></h3>${UW.ART.yearbook(S)}</div>
      <div class="card mt"><h3>Season in headlines</h3><ul class="clips">${S.headlines.slice(0, 12).map(h => `<li><span class="d">G${h.day + 1}</span>${esc(h.text)}</li>`).join('')}</ul></div>
      ${S.scenario ? `<div class="ban-notice mt" style="text-align:center"><h3>Scenario: ${UW.SCENARIOS[S.scenario].name} — ${S.scenarioResult === 'won' ? '🏆 COMPLETE' : 'FAILED'}</h3><div class="small">${UW.scenarioStatus(S).progress}</div></div>` : ''}
      <div class="card mt"><h3>The owner</h3>${meter('Owner patience', S.career.patience, 'comp', S.career.fired ? 'FIRED' : '')}
        <div class="small">${S.career.fired ? '<b>You\'ve been fired.</b> Your notebook has been confiscated "for review."' : `Legacy points to spend: <b>${S.legacyPts}</b>. Titles: <b>${S.career.titles}</b>.`}</div></div>
      <div class="mt" style="text-align:center">
        ${!S.career.fired && !S.scenario ? `<button class="big red" data-act="offseason">Go to the offseason →</button> ` : ''}
        <button class="big ${S.career.fired || S.scenario ? 'red' : 'ghost'}" data-act="reset">${S.career.fired ? 'Start a new career' : 'New career'}</button></div>
    </div>`;
  }

  // =========================================================================
  // Events
  // =========================================================================
  app.addEventListener('click', onClick);
  modalRoot.addEventListener('click', onClick);
  // drag a name on the lineup card to a new slot
  let dragFrom = null;
  let dragRule = null;
  app.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('[data-drag-rule]'); if (c) { dragRule = c.dataset.dragRule; try { e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', dragRule); } catch (err) { /* ignore */ } } });
  app.addEventListener('dragover', e => { const sl = dragRule && e.target.closest && e.target.closest('.rslot'); if (sl && sl.dataset.kinds.split(',').includes(R(dragRule).kind)) { e.preventDefault(); sl.classList.add('over'); } });
  app.addEventListener('dragleave', e => { const sl = e.target.closest && e.target.closest('.rslot'); if (sl) sl.classList.remove('over'); });
  app.addEventListener('drop', e => { const sl = dragRule && e.target.closest && e.target.closest('.rslot'); if (!sl) return; e.preventDefault(); const id = dragRule; dragRule = null; if (sl.dataset.kinds.split(',').includes(R(id).kind)) setSlot(sl.dataset.pid, +sl.dataset.slot, id); });
  app.addEventListener('dragend', () => { dragRule = null; });
  app.addEventListener('dragstart', e => { const r = e.target.closest && e.target.closest('[data-drag]'); if (!r) return; dragFrom = +r.dataset.drag; r.classList.add('dragging'); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragFrom)); } catch (err) { /* ignore */ } });
  app.addEventListener('dragover', e => { const r = e.target.closest && e.target.closest('[data-drag]'); if (r && dragFrom !== null) { e.preventDefault(); app.querySelectorAll('.lc-row.over').forEach(x => x.classList.remove('over')); r.classList.add('over'); } });
  app.addEventListener('drop', e => {
    const r = e.target.closest && e.target.closest('[data-drag]'); if (!r || dragFrom === null) return;
    e.preventDefault();
    let i = dragFrom; const to = +r.dataset.drag; dragFrom = null;
    while (i < to) { UW.moveLineup(S, i, 1); i++; }
    while (i > to) { UW.moveLineup(S, i, -1); i--; }
    persist(); render();
  });
  app.addEventListener('dragend', () => { dragFrom = null; app.querySelectorAll('.dragging, .over').forEach(x => x.classList.remove('dragging', 'over')); });
  // Chart tooltips: any element with data-tip shows a small floating label on hover or focus
  (() => {
    if (!document.body || !document.body.appendChild) return;
    const tipEl = document.createElement('div');
    if (!tipEl.classList) return;
    tipEl.className = 'charttip'; tipEl.setAttribute && tipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(tipEl);
    const show = (e, t) => { tipEl.textContent = t.getAttribute('data-tip'); tipEl.classList.add('show'); const x = e.clientX || 0, y = e.clientY || 0; tipEl.style.left = Math.min(x + 14, (window.innerWidth || 1e4) - 260) + 'px'; tipEl.style.top = (y + 16) + 'px'; };
    [app, modalRoot].forEach(root => {
      root.addEventListener('mouseover', e => { const t = e.target && e.target.closest && e.target.closest('[data-tip]'); if (t) show(e, t); else tipEl.classList.remove('show'); });
      root.addEventListener('mousemove', e => { const t = e.target && e.target.closest && e.target.closest('[data-tip]'); if (t) show(e, t); });
      root.addEventListener('mouseleave', () => tipEl.classList.remove('show'));
    });
  })();
  // change events come from the page and from modals (Settings lives in a modal)
  const onChange = e => {
    const el = e.target.closest('[data-chg]');
    if (el && el.dataset.chg === 'slot') setSlot(el.dataset.pid, +el.dataset.slot, el.value);
    if (el && el.dataset.chg === 'voice') { UW.FX.setVoiceName(el.value); UW.FX.say('This is your announcer.'); }
    if (el && el.dataset.chg === 'exhib') exhib[el.dataset.id] = el.value;
    if (el && el.dataset.chg === 'restore' && el.files && el.files[0]) {
      const fr = new FileReader();
      fr.onload = () => {
        try {
          const b = JSON.parse(String(fr.result));
          if (!b || b.unwritten !== 1 || !b.data) throw new Error('not a backup');
          if (typeof confirm === 'function' && !confirm(`Restore the backup from ${String(b.saved || '').slice(0, 10)}? It replaces the saves in this browser.`)) return;
          Object.entries(b.data).forEach(([k, v]) => { if (/^(unwritten|uw-)/.test(k)) localStorage.setItem(k, v); });
          location.reload();
        } catch (err) { toast('That file isn\'t an Unwritten backup.'); }
      };
      fr.readAsText(el.files[0]);
    }
    if (el && el.dataset.chg === 'pack' && el.files && el.files[0]) {
      const fr = new FileReader();
      fr.onload = () => { const err = UW.loadPack(String(fr.result)); toast(err || 'Rule pack loaded. Its rules appear in your notebook.'); if (S) UW.registerCustom(S); render(); };
      fr.readAsText(el.files[0]);
    }
  };
  app.addEventListener('change', onChange);
  modalRoot.addEventListener('change', onChange);
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute && e.target.getAttribute('role') === 'button' && e.target.dataset && e.target.dataset.act) { e.preventDefault(); e.target.click(); return; }
    if (e.key === 'Enter' && e.target.id === 'teamName') onClick({ target: app.querySelector('[data-act="new"]'), preventDefault() {} });
    if (G && G.pending && /^[1-3]$/.test(e.key)) {
      const o = G.pending.options[+e.key - 1];
      if (o) { logAct({ act: 'decide', id: o.id }); UW.Game.decide(G, o.id); updateGame(); }
    }
    if (G && e.key === ' ' && e.target === document.body) { e.preventDefault(); paused = !paused; updateGame(); }
    const typing = e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '');
    if (!typing && e.key === 'Escape' && modal && !['briefing', 'event'].includes(modal.type)) { modal = null; render(); }
    if (!typing && (e.key === 'p' || e.key === 'P') && S && !G && !modal && S.phase !== 'over' && S.phase !== 'offseason') onClick({ target: { closest: () => ({ dataset: { act: 'play' }, disabled: false }) }, preventDefault() {} });
    if (!typing && (e.key === 's' || e.key === 'S') && G && !G.pending) onClick({ target: { closest: () => ({ dataset: { act: 'step' }, disabled: false }) }, preventDefault() {} });
  });

  function pickFreeSlot() {
    const free = UW.listSaves().find(x => !x.S);
    if (free) { UW.slot = free.n; return true; }
    if (typeof confirm === 'function' && !confirm('All three save slots are full. Overwrite slot 3?')) return false;
    UW.slot = 3; return true;
  }

  function setSlot(pid, slot, ruleId) {
    const arr = pid === 'plan' ? S.plan : findPlayer(pid).rules;
    if (ruleId && arr.includes(ruleId) && arr[slot] !== ruleId) { toast('Already assigned there.'); render(); return; }
    const next = arr.slice();
    next[slot] = ruleId || null;
    const clean = next.filter(Boolean);
    if (pid === 'plan') S.plan = clean; else findPlayer(pid).rules = clean;
    persist();
    render();
  }

  function logAct(d) {
    if (!UW.plog) return;
    switch (d.act) {
      case 'tab': UW.plog('tab', { tab: d.tab }); break;
      case 'sub': UW.plog('tab', { tab: tab + '/' + d.id }); break;
      case 'decide': if (G && G.pending) UW.plog('decide', { kind: G.pending.kind, opt: d.id, def: d.id === G.pending.def }); break;
      case 'signal': case 'call': UW.plog(d.act, { id: d.id }); break;
      case 'action': UW.plog('action', { id: d.id }); break;
      case 'simend': UW.plog('simEnd'); break;
      case 'speed': UW.plog('speed', { speed: d.s }); break;
      case 'quit': UW.plog('quit', { day: S && S.day }); break;
      case 'new': case 'scenario': case 'daily': UW.plog('newCareer', { mode: d.act, id: d.id }); break;
      case 'play': UW.plog('gameStart'); gameStartedAt = Date.now(); break;
      case 'postgame': UW.plog('gameEnd', { sec: Math.round((Date.now() - gameStartedAt) / 1000), win: G && G.win, ire: G && Math.round(G.ireTotal) }); break;
    }
  }
  let gameStartedAt = Date.now();

  function onClick(e) {
    const el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el || el.disabled) return;
    const d = el.dataset;
    logAct(d);
    if (d.act === 'opt') { newCareerOpts[d.id] = el.checked; return; }
    if (d.act === 'toggle') { S.settings = S.settings || { off: {} }; S.settings.off[d.id] = !el.checked; persist(); return; }
    if (d.act === 'assist') { S.assistant = S.assistant || {}; S.assistant[d.id] = el.checked; persist(); if (d.id === 'on' && el.checked) { assistantLog = UW.assistantRun(S); render(); } return; }
    if (d.act === 'auto') {
      autoDecide = el.checked;
      try { localStorage.setItem('uw-auto', autoDecide ? '1' : '0'); } catch (err) { /* ignore */ }
      if (G) { G.auto = autoDecide; if (autoDecide && G.pending) UW.Game.decide(G, G.pending.def); updateGame(); }
      return;
    }
    if (e.preventDefault) e.preventDefault();
    switch (d.act) {
      case 'phil': newPhil = d.id; break;
      case 'scenario': {
        const name = (document.getElementById('teamName').value || '').replace(/[<>&"]/g, '').trim() || 'Port Hollis Dirtbags';
        if (!pickFreeSlot()) return;
        UW.newOpts = Object.assign({}, newCareerOpts);
        S = UW.newScenario(d.id, name); tab = 'office'; modal = { type: 'intro' }; persist(); break;
      }
      case 'achievements': modal = { type: 'achievements' }; break;
      case 'sound': UW.FX.toggleSound(); if (G) { updateGame(); return; } break;
      case 'branch': if (UW.setBranch(S, d.id, d.b)) { toast(`${R(d.id).name}: ${d.b === 'refined' ? 'Refined' : 'Amplified'}.`); persist(); } break;
      case 'quote': {
        const yours = document.getElementById('tr-' + d.id).value;
        const q = UW.tradeQuote(S, d.id, yours);
        if (q.err) { toast(q.err); return; }
        const msg = `${q.them.name} for ${q.you.name}${q.cash ? ` plus ${U.money(q.cash)}` : ', straight up'}${q.tax > 1.05 ? ` (rivalry tax ×${q.tax.toFixed(2)})` : ''}. Accept?`;
        if (typeof confirm === 'function' && !confirm(msg)) return;
        toast(UW.doTrade(S, d.id, yours) || 'Trade complete. The phones are ringing.');
        persist(); break;
      }
      case 'legacy': toast(UW.buyLegacy(S, d.id)); persist(); break;
      case 'offseason': UW.startOffseason(S); persist(); break;
      case 'resign': toast(UW.offResign(S, d.id)); persist(); break;
      case 'release': toast(UW.offRelease(S, d.id)); persist(); break;
      case 'rookie': toast(UW.offSignRookie(S, d.id, document.getElementById('rk-' + d.id).value)); persist(); break;
      case 'mentor': toast(UW.offMentor(S, d.id)); persist(); break;
      case 'train': toast(UW.offTrain(S, document.getElementById('trainP').value, document.getElementById('trainS').value)); persist(); break;
      case 'nextseason': {
        const notes = UW.nextSeason(S); tab = 'office'; persist();
        toast(notes.length ? notes.slice(0, 3).map(esc).join('<br>') : `Season ${S.season} begins.`);
        break;
      }
      case 'len': newLen = d.id; break;
      case 'new': {
        const name = (document.getElementById('teamName').value || '').replace(/[<>&"]/g, '').trim() || 'Port Hollis Dirtbags';
        if (d.n) UW.slot = +d.n;
        UW.newOpts = Object.assign({}, newCareerOpts);
        S = UW.newState(name, newPhil, newLen, newDiff);
        tab = 'office';
        modal = { type: 'intro' };
        persist();
        break;
      }
      case 'continue': {
        UW.slot = +d.n || 1; S = UW.load(); if (S) { UW.migrate(S); UW.ensureTeams(S); } tab = 'office';
        const ir = S && UW.resumeIronman(S);
        if (ir) { persist(); modal = { type: 'post', rep: ir }; }
        else if (S && S.day > 0 && (S.headlines || []).length) modal = { type: 'previously' };
        break;
      }
      case 'delslot': if (typeof confirm !== 'function' || confirm('Delete this save? This cannot be undone.')) { const sv = UW.load(+d.n); if (sv) UW.addToHall(sv, 'retired'); UW.clearSave(+d.n); } break;
      case 'diff': newDiff = d.id; break;
      case 'daily': {
        const name = (document.getElementById('teamName').value || '').replace(/[<>&"]/g, '').trim() || 'Port Hollis Dirtbags';
        if (!pickFreeSlot()) return;
        S = UW.newDaily(name); tab = 'office'; modal = { type: 'intro' }; persist();
        toast(`Daily challenge: same league and roster as everyone else today. Saved in slot ${UW.slot}.`);
        break;
      }
      case 'hall': modal = { type: 'hall' }; break;
      case 'yearbook': modal = { type: 'yearbook' }; break;
      case 'stadium': toast(UW.buyStadium(S, d.id)); persist(); break;
      case 'rm': UW.FX.reducedMotion = !UW.FX.reducedMotion; try { localStorage.setItem('uw-rm', UW.FX.reducedMotion ? '1' : '0'); } catch (err) { /* ignore */ } document.body.classList.toggle('rm', UW.FX.reducedMotion); break;
      case 'share': {
        const st = S.standings.us;
        const txt = S.daily ? UW.dailyShare(S) : `UNWRITTEN — ${esc(S.teamName)}, Season ${S.season || 1}\n${st.w}-${st.l} · ${({ champion: '🏆 Champion', lost: '🥈 Runner-up', missed: '❌ Missed playoffs' })[S.outcome] || ''}\n${S.malice.toFixed(1)} malice runs · villainy ${Math.round(S.villainy)} · ${S.written.length} rules written because of me`;
        try { navigator.clipboard.writeText(txt); toast('Copied to clipboard.'); } catch (err) { toast(esc(txt).replace(/\n/g, '<br>')); }
        return;
      }
      case 'quit': persist(); S = null; modal = null; stopTimer(); G = null; break;
      case 'reset': UW.addToHall(S, S && S.career && S.career.fired ? 'fired' : 'retired'); UW.clearSave(); S = null; modal = null; break;
      case 'tab': if (tab !== d.tab) vtNext = true; setTab(d.tab); break;
      case 'sub': if (subtab[tab] !== d.id) vtNext = true; subtab[tab] = d.id; break;
      case 'call': if (UW.Game.callPlay(G, d.id)) updateGame(); return;
      case 'report': modal = { type: 'report' }; break;
      case 'copyreport': try { navigator.clipboard.writeText(UW.playReport()); toast('Copied.'); } catch (err) { toast('Select the text and copy it manually.'); } return;
      case 'clearreport': UW.clearPlaylog(); toast('Playtest log cleared.'); break;
      case 'action': toast(UW.doAction(S, d.id)); persist(); break;
      case 'research':
        if (UW.doResearch(S, d.id)) { const n = UW.RESEARCH.find(x => x.id === d.id); toast(`Researched: ${n.name}${n.unlocks.length ? ' — new rules in the Rulebook' : ''}`); persist(); }
        break;
      case 'loophole': if (UW.doLoophole(S, d.id)) { toast('Loophole found. Technically, this is fine.'); persist(); } break;
      case 'move': UW.moveLineup(S, +d.i, +d.d); persist(); break;
      case 'sign': {
        const rel = document.getElementById('rel-' + d.id).value;
        const err = UW.sign(S, d.id, rel);
        toast(err || 'Signed. The scouts are confused. Good.');
        persist();
        break;
      }
      case 'project': {
        const cost = UW.projectCost(S);
        if (S.rp < cost) { toast('Projections cost 1 RP (free for Analysts or with Composure Analytics).'); return; }
        S.rp -= cost;
        proj = { key: projKey(), data: UW.project(S, 40), fuzzy: UW.projectFuzzy(S) };
        if (cost) toast('−1 RP for the projection.');
        persist(); break;
      }
      case 'event': {
        const msg = UW.resolveEvent(S, d.id);
        modal = null;
        persist();
        toast(msg);
        break;
      }
      case 'play': {
        const pre = JSON.stringify(S);
        G = UW.Game.create(S, { auto: autoDecide });
        UW.BCAST.clipTag = `${S.season || 1}-${S.day + 1}`;
        zoomToGame();
        lastReplay = { pre, seed: G.seed, auto: autoDecide, rec: null };
        if (S.ironman) { S.gameInProgress = { seed: G.seed }; persist(); }
        paused = false;
        render();
        if (S.tutorial && S.season === 1 && S.day === 0 && !S.scenario && !S.daily && !autoDecide) { tutStep = 0; paused = true; showCoach(); }
        startTimer();
        return;
      }
      case 'coachnext': tutStep++; showCoach(); if (tutStep >= TUTORIAL.length) { paused = false; S.tutorial = false; updateGame(); } return;
      case 'coachskip': tutStep = -1; showCoach(); paused = false; S.tutorial = false; updateGame(); return;
      case 'manage': if (UW.Game.manage(G, d.id)) updateGame(); return;
      case 'replay': {
        if (!lastReplay || !lastReplay.rec) return;
        const pre = JSON.parse(lastReplay.pre);
        UW.ensureTeams(pre);
        G = UW.Game.create(pre, { seed: lastReplay.seed, replay: lastReplay.rec, auto: lastReplay.auto });
        G.isReplay = true; modal = null; paused = false;
        render(); startTimer();
        UW.ensureTeams(S);
        return;
      }
      case 'closereplay': stopTimer(); G = null; render(); return;
      case 'statement': if (S.lastGame) { toast(UW.teamStatement(S, d.id)); modal.rep.statementDone = true; persist(); } break;
      case 'promote': toast(UW.promote(S, d.id, document.getElementById('fm-' + d.id).value)); persist(); break;
      case 'author': {
        const err = UW.authorRule(S, document.getElementById('au-a').value, document.getElementById('au-b').value, document.getElementById('au-name').value);
        toast(err || 'Invented. Assign it in the Game Plan (team tactics).'); persist(); break;
      }
      case 'editor': modal = { type: 'editor' }; break;
      case 'saveeditor': UW.TEAMS.forEach(t => UW.renameTeam(S, t.id, document.getElementById('ed-c-' + t.id).value, document.getElementById('ed-n-' + t.id).value, document.getElementById('ed-k-' + t.id).value)); modal = null; persist(); toast('League updated.'); break;
      case 'voice': UW.FX.toggleVoice(); if (G) { updateGame(); return; } break;
      case 'narrate': narrate = !narrate; try { localStorage.setItem('uw-narrate', narrate ? '1' : '0'); } catch (err) { /* ignore */ } break;
      case 'samplepack': toast(UW.loadPack(UW.SAMPLE_PACK) || 'Sample pack installed. Its rules appear in new careers (and this one).'); if (S) UW.registerCustom(S); break;
      case 'clearpacks': UW.clearPacks(); toast('Rule packs removed (new careers only).'); break;
      case 'pause': paused = !paused; updateGame(); return;
      case 'speed': speed = d.s; try { localStorage.setItem('uw-speed', speed); } catch (err) { /* ignore */ } startTimer(); updateGame(); return;
      case 'step': paused = true; if (G.pending) return; UW.Game.step(G); updateGame(); return;
      case 'simend': UW.Game.simToEnd(G); updateGame(); stopTimer(); return;
      case 'signal': UW.Game.signal(G, d.id); updateGame(); return;
      case 'decide': UW.Game.decide(G, d.id); updateGame(); if (!timer && !G.done) startTimer(); return;
      case 'postgame': finishGame(); return;
      case 'closeModal':
        if (modal && modal.type === 'post' && !UW.FX.reducedMotion && !modal._folding) {
          const m = modalRoot.querySelector && modalRoot.querySelector('.modal');
          if (m && m.classList && typeof m.animate === 'function') { modal._folding = true; m.classList.add('folding'); setTimeout(() => { modal = null; newPin = true; render(); }, 520); return; }
        }
        vtNext = true; modal = null; if (S && S.exhibition && !G) { S = null; } break;
      case 'bevent': {
        const i = +d.i; const ev = S.events.splice(i, 1)[0]; S.events.unshift(ev);
        const title = UW.EVENTS[ev.type].title(S, ev.ctx || {});
        const msg = UW.resolveEvent(S, d.id);
        briefingLog.push(`<b>${title}</b>${msg ? ': ' + esc(msg).replace(/&lt;br&gt;/g, ' ') : ''}`);
        persist();
        if (!S.events.length && !(S.story && S.story.finished === true && S.phase === 'over')) { modal = { type: 'briefing' }; }
        break;
      }
      case 'settings': modal = { type: 'settings' }; break;
      case 'night': try { localStorage.setItem('uw-night', localStorageGet('uw-night') === '1' ? '0' : '1'); } catch (err) { /* ignore */ } break;
      case 'styleguide': modal = { type: 'styleguide' }; break;
      case 'pcard': modal = { type: 'pcard', id: d.id }; break;
      case 'trophyok': S._trophySeen = true; break;
      case 'savepng': {
        const st = S.standings.us;
        const opts = d.k === 'front' && modal && modal.rep
          ? { headline: modal.rep.headlines[0] || `${esc(S.teamName)} ${modal.rep.win ? 'win' : 'lose'} ${modal.rep.score.us}-${modal.rep.score.them}`, sub: `Season ${S.season || 1}, game ${S.day} · ${modal.rep.malice.toFixed(1)} malice runs · ire ${modal.rep.ire}` }
          : { headline: S.outcome === 'champion' ? `${esc(S.teamName)} are champions. Nobody is happy about it.` : `${esc(S.teamName)} finish ${st.w}-${st.l}`, sub: `Season ${S.season || 1} · ${S.malice.toFixed(1)} malice runs · ${S.written.length} rules written about them` };
        UW.ART.saveImage(S, opts, `unwritten-${d.k}-s${S.season || 1}.png`).then(ok => toast(ok ? 'Image saved.' : 'Could not make the image in this browser.'));
        return;
      }
      case 'briefing': if (S.events.length) { modal = { type: 'briefing' }; briefingLog = []; } else { toast('No messages. The phone just sits there.'); return; } break;
      case 'papers': modal = { type: 'papers' }; break;
      case 'fax': modal = { type: 'fax' }; break;
      case 'rpage': rulePage = Math.max(0, rulePage + (+d.d)); pageTurned = true; break;
      case 'music': UW.FX.toggleMusic(); break;
      case 'setview': view = d.id; try { localStorage.setItem('uw-view', view); } catch (err) { /* ignore */ } if (G) { updateGame(); return; } break;
      case 'lcpick': {
        const i = +d.i;
        if (lcPicked === null || lcPicked === i) { lcPicked = lcPicked === i ? null : i; break; }
        let k = lcPicked; lcPicked = null;
        while (k < i) { UW.moveLineup(S, k, 1); k++; }
        while (k > i) { UW.moveLineup(S, k, -1); k--; }
        persist(); break;
      }
      case 'rpick': rulePick = rulePick === d.id ? null : d.id; render(); return;
      case 'rslot': {
        const kinds = String(d.kinds || '').split(','), arr = d.pid === 'plan' ? S.plan : findPlayer(d.pid).rules, cur = arr[+d.slot];
        if (rulePick && kinds.includes(R(rulePick).kind)) { setSlot(d.pid, +d.slot, rulePick); return; }
        if (rulePick) { toast(`${R(rulePick).name} doesn't go there.`); return; }
        if (cur) { setSlot(d.pid, +d.slot, ''); return; }
        toast('Pick a rule card first, then tap this slot.'); return;
      }
      case 'autosave': {
        if (typeof confirm === 'function' && !confirm('Go back to this autosave? Your current progress in this slot is replaced (it stays in the list).')) return;
        if (UW.restoreAutosave(UW.slot, +d.i)) { S = UW.load(UW.slot); UW.ensureTeams(S); G = null; modal = null; tab = 'office'; toast('Autosave restored.'); render(); }
        return;
      }
      case 'backup': {
        const all = {}; Object.keys(localStorage).filter(k => /^(unwritten|uw-)/.test(k)).forEach(k => { all[k] = localStorage.getItem(k); });
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ unwritten: 1, saved: new Date().toISOString(), data: all }, null, 1)], { type: 'application/json' }));
        a.download = `unwritten-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); toast('Backup downloaded: every save, achievement and setting.'); return;
      }
      case 'focus': try { localStorage.setItem('uw-focus', focusOn() ? '0' : '1'); } catch (err) { /* ignore */ } updateGame(); return;
      case 'photo': UW.BCAST.photo.on = true; UW.BCAST.photo.zoom = 1; UW.BCAST.photo.dx = 0; UW.BCAST.photo.dy = 0; paused = true; UW.BCAST.photoMove(0, 0, 0); updateGame(); return;
      case 'pz': UW.BCAST.photoMove(+d.d * .2, 0, 0); return;
      case 'pm': UW.BCAST.photoMove(0, +d.x, +d.y); return;
      case 'pexit': UW.BCAST.photo.on = false; updateGame(); return;
      case 'psave': UW.BCAST.photoSave().then(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `unwritten-photo-g${S.day + 1}.png`; a.click(); toast('Photo saved.'); }); return;
      case 'print': {
        const m = !!modal; document.body.classList.toggle('print-modal', m);
        const done = () => { document.body.classList.remove('print-modal'); window.removeEventListener('afterprint', done); };
        window.addEventListener('afterprint', done); window.print(); return;
      }
      case 'detail': { const order = ['high', 'medium', 'low'], cur = UW.BCAST.detail(); try { localStorage.setItem('uw-detail', order[(order.indexOf(cur) + 1) % 3]); } catch (err) { /* ignore */ } break; }
      case 'captions': try { localStorage.setItem('uw-captions', UW.BCAST.captions() ? '0' : '1'); } catch (err) { /* ignore */ } break;
      case 'readable': try { localStorage.setItem('uw-readable', localStorageGet('uw-readable') === '1' ? '0' : '1'); } catch (err) { /* ignore */ } break;
      case 'hc': try { localStorage.setItem('uw-hc', localStorageGet('uw-hc') === '1' ? '0' : '1'); } catch (err) { /* ignore */ } break;
      case 'cursor': try { localStorage.setItem('uw-cursor', localStorageGet('uw-cursor') === '1' ? '0' : '1'); } catch (err) { /* ignore */ } break;
      case 'cb': try { localStorage.setItem('uw-cb', localStorageGet('uw-cb') === '1' ? '0' : '1'); } catch (err) { /* ignore */ } break;
      case 'paper': UW.setCosmetic(d.id); break;
      case 'coach': UW.newOpts = Object.assign({}, UW.newOpts, { coach: d.id }); newCareerOpts.coach = d.id; break;
      case 'story': {
        const name = (document.getElementById('teamName').value || '').replace(/[<>&"]/g, '').trim() || 'Port Hollis Dirtbags';
        if (!pickFreeSlot()) return;
        S = UW.newStory(name); tab = 'office'; persist(); break;
      }
      case 'exhibition': modal = { type: 'exhibition' }; break;
      case 'startexhib': {
        const name = ((document.getElementById('teamName') || {}).value || '').replace(/[<>&"]/g, '').trim() || 'Port Hollis Dirtbags';
        S = UW.newExhibition(name, exhib.opp, exhib.kit, exhib.diff); modal = null; tab = 'office';
        onClick({ target: { closest: () => ({ dataset: { act: 'play' }, disabled: false }) }, preventDefault() {} });
        return;
      }
      case 'playcode': {
        codeInput = (document.getElementById('codeIn').value || '').trim().toUpperCase();
        const name = (document.getElementById('teamName').value || '').replace(/[<>&"]/g, '').trim() || 'Port Hollis Dirtbags';
        if (!UW.parseCode(codeInput)) { toast('That code doesn\'t look right. Format: UNW-XXXXXX-0S1N'); render(); return; }
        if (!pickFreeSlot()) return;
        S = UW.newFromCode(codeInput, name); tab = 'office'; persist();
        toast(`League ${S.code}. Share the code: whoever finishes with the better record wins the duel.`);
        break;
      }
      case 'newcode': codeInput = UW.randomCode({ phil: newPhil, length: newLen, difficulty: newDiff, random: !!newCareerOpts.randomLeague }); break;
      case 'copytext': try { navigator.clipboard.writeText(d.t); toast('Copied ' + esc(d.t)); } catch (err) { toast(esc(d.t)); } return;
      case 'exportsave': modal = { type: 'savecode', code: UW.exportSave(S) }; break;
      case 'importsave': modal = { type: 'savecode' }; break;
      case 'copycode': try { navigator.clipboard.writeText(modal.code); toast('Save code copied.'); } catch (err) { toast('Select the text and copy it.'); } return;
      case 'doimport': {
        const r = UW.importSave(document.getElementById('importcode').value);
        if (r.err) { toast(r.err); return; }
        if (!pickFreeSlot()) return;
        S = r.S; UW.ensureTeams(S); UW.save(S); modal = null; tab = 'office'; toast(`Imported into slot ${UW.slot}.`);
        break;
      }
      case 'assistoff': toast((UW.assistantOffseason(S).slice(0, 4).map(esc).join('<br>')) || 'Nothing to do.'); persist(); break;
      case 'exportnb': {
        try {
          const blob = new Blob([notebookDoc()], { type: 'text/html' });
          const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (S.teamName.replace(/\W+/g, '-') || 'team') + '-notebook.html'; a.click();
          toast('Notebook exported. Open it, print it, frame it.');
        } catch (err) { toast('Export is not supported in this browser.'); }
        return;
      }
    }
    render();
  }

  if (UW.FX.reducedMotion) document.body.classList.add('rm');
  if (UW.plog) UW.plog('session');
  UW.BCAST.onSay = t => { const el = document.getElementById && document.getElementById('bcast-say'); if (el) el.textContent = t; };
  if (UW.BCAST.loadClips) UW.BCAST.loadClips();
  if (UW.ART.loadArtPack) UW.ART.loadArtPack().then(n => { if (n) { toast(`Art pack loaded: ${n} image${n === 1 ? '' : 's'}.`); render(); } });
  if (UW.FX.loadAudioPack) UW.FX.loadAudioPack().then(n => { if (n) toast(`Audio pack loaded: ${n} recording${n === 1 ? '' : 's'}.`); });
  render();
})();
