// Unwritten — UI layer
(function () {
  const U = UW.util;
  const app = document.getElementById('app');
  const modalRoot = document.createElement('div');
  document.body.appendChild(modalRoot);

  let S = null;          // season state
  let tab = 'office';
  let rulePage = 0, pageTurned = false, lastTabKey = '', vtNext = false, inVT = false;
  let lcPicked = null, newPin = false, heatRose = false, lastHeat = null, lastPhase = null, duePhase = null, titleSeqDone = false;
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
    'tilt': 'How worked up the opposing team is. High tilt: more strikeouts and errors, but past 75 they rally.',
    'YOUR tilt': 'How worked up YOUR team is. Opponents\' dirty tricks raise it: more strikeouts and errors for you. Ice Men dampen it.',
    'Umpire patience': 'Every complaint costs patience. At zero, someone is ejected and the zone turns against you.',
    'Rivalry': 'Grows with every bit of ire you generate against this team. High rivalry: they start games tilted and play dirtier.',
    'League heat': 'Every rule you use adds heat (less for deniable rules). 60: fines. 70: investigation. 100: a rule gets banned.',
    'Owner patience': 'Missing goals and the playoffs costs patience. At zero, you are fired.'
  };

  const esc = s => UW.escHtml(s).replace(/ &quot;(\w+)&quot; /g, ' “$1” '); // Lou “Pinch” Pagano; the saved name keeps its plain quotes, faces are drawn from it
  const headlineHTML = t => esc(UW.curl(t)).replace(/\d+-\d+/g, '<span class="nb">$&</span>'); // a score never splits across two lines
  const R = id => UW.RULES[id];
  const findPlayer = id => UW.allPlayers(S).find(p => p.id === id);
  // During an Ironman game the save is the club as it was before the first pitch, plus the game's seed: leaving can't count its opening twice (v28)
  let ironSnap = null;
  const persist = () => { if (S && !S.exhibition) { UW.save(ironSnap && G && !G.isReplay ? ironSnap : S); try { localStorage.setItem('uw-last-slot', String(UW.slot)); } catch (e) { /* ignore */ } } };
  const typedTeam = () => UW.cleanPlain((document.getElementById('teamName') || {}).value, 32) || 'Port Hollis Dirtbags';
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
    const plain = String(msg).replace(/<br\s*\/?>/gi, '\n');
    t.innerHTML = esc(UW.curl(plain)).replace(/\n/g, '<br>');
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), Math.max(3200, plain.length * 55)); // long enough to read
    toast._screen = screenKey();
  }

  // =========================================================================
  // Render root
  // =========================================================================
  // Tab changes and closing a modal cross-fade with the View Transitions API where supported.
  // which screen is up: a toast belongs to the screen it was raised on
  const screenKey = () => (G ? 'game' : S ? 'office:' + tab : 'title') + (modal ? ':m' : '');
  // Everything the page remembers about one career. A different career starts with a clean desk (v28).
  let deskOf = null;
  function clearDesk() {
    if (S === deskOf) return;
    deskOf = S; rulePick = null; proj = null; assistantLog = []; lastReplay = null; ironSnap = null;
  }
  function render() {
    clearDesk();
    const tt = document.getElementById && document.getElementById('toast');
    if (tt && tt.classList && toast._screen && toast._screen.split(':m')[0] !== screenKey().split(':m')[0]) tt.classList.remove('show');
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
  // Redrawing a page throws away the control the keyboard was on. Find the same one again (v28).
  const focusSel = () => {
    const a = document.activeElement;
    if (!a || a === document.body || !a.attributes || !a.getAttribute) return null;
    if (a.id) return `[id=${JSON.stringify(a.id)}]`;
    const at = [...a.attributes].filter(x => x.name.startsWith('data-'));
    return at.length ? at.map(x => `[${x.name}=${JSON.stringify(x.value)}]`).join('') : null;
  };
  const focusOnSel = (root, sel) => { const el = sel && root.querySelector ? root.querySelector(sel) : null; if (el && el.focus) el.focus({ preventScroll: true }); return !!el; };
  // Replace a panel only when its contents changed, and keep the keyboard where it was
  function setHTML(el, html) {
    if (el._html === html) return false;
    const sel = el.contains && el.contains(document.activeElement) ? focusSel() : null;
    el._html = html; el.innerHTML = html;
    focusOnSel(el, sel);
    return true;
  }
  function renderNow() {
    const held = app.contains && app.contains(document.activeElement) ? focusSel() : null;
    drawPage();
    focusOnSel(app, held);
    renderModal();
    UW.ART.installFilters();
    UW.ART.iconizeDOM(app); UW.ART.iconizeDOM(modalRoot);
    if (S && S.phase === 'over') startReel();
  }
  function drawPage() {
    heatRose = !!(S && lastHeat !== null && S.heat > lastHeat); lastHeat = S ? S.heat : null;
    if (!S) {
      // choosing an option redraws the title: keep the sections that were open and the name typed so far
      const was = [...app.querySelectorAll('.title-screen details')].map(d => d.open), typed = (document.getElementById('teamName') || {}).value;
      app.innerHTML = titleHTML();
      const now = app.querySelectorAll('.title-screen details');
      if (was.length === now.length) now.forEach((d, i) => { d.open = was[i]; });
      if (typed) document.getElementById('teamName').value = typed;
    }
    else if (G) renderGameShell();
    else if (S.phase === 'over') app.innerHTML = endHTML();
    else if (S.phase === 'offseason') app.innerHTML = offseasonHTML();
    else {
      if (!modal && S.assistant && S.assistant.on && (S.actions > 0 || S.events.length)) { // before drawing, so the page shows what was done
        const did = UW.assistantRun(S); if (did.length) { assistantLog = did.slice(0, 8); persist(); }
      }
      const key = tab + '/' + (subtab[tab] || '');
      const turn = lastTabKey && lastTabKey !== key && !inVT;
      lastTabKey = key;
      app.innerHTML = headerHTML() + tabsHTML() + `<div id="tab" class="${turn ? 'turn' : ''}">${tabHTML()}</div>`;
      pageTurned = false;
    }
    if (UW.ART && UW.ART.countUp) UW.ART.countUp(app);
    if (S && !G && !modal && S.events.length && S.phase !== 'offseason' && (S.phase !== 'over' || S.events.some(e => e.type === 'storyEnd'))) {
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
    if (!S) duePhase = null; else if (phase && lastPhase && phase !== lastPhase) duePhase = phase;
    if (duePhase && !G && !modal) { phaseCard(duePhase); duePhase = null; } // not over the morning paper: it waits until you put it down
    lastPhase = phase;
  }

  // =========================================================================
  // Title
  // =========================================================================
  function titleHTML() {
    const saves = UW.listSaves();
    const today = UW.dailyResults()[UW.todayStr()];
    const ach = UW.achievements();
    const scen = Object.entries(UW.SCENARIOS).filter(([, sc]) => !sc.ladder);
    const mode = (act, ico, name, sub, extra) => `<button class="mode" data-act="${act}" ${extra || ''}><span class="ico">${UW.ART.playArt(ico, 46)}</span><span><b>${name}</b><span>${sub}</span></span></button>`;
    const whenOf = sv => ({ playoffs: 'playoffs', offseason: 'offseason', over: 'season over' })[sv.phase] || `game ${sv.day + 1}`;
    const crestOf = (sv, size) => UW.ART.crest({ id: 'us', name: sv.teamName.split(' ').pop(), city: sv.teamName, color: '#b8241b' }, size);
    const wantCoach = newCareerOpts.coach || UW.newOpts.coach || 'ray', coachId = UW.coachUnlocked(wantCoach) ? wantCoach : 'ray';
    const pick = (act, id, on, name, hint) => `<button class="ghost tiny ${on ? 'on' : ''}" data-act="${act}" data-id="${id}" aria-pressed="${!!on}" title="${esc(hint || '')}">${name}</button>`;
    // a challenge card: its picture, what it asks, and where you stand with it
    const quest = (id, d, kicker, name, open, foot) => { const won = !!ach['scn_' + id]; return `<div class="scn ${won ? 'done' : ''} ${open ? '' : 'shut'}">${UW.ART.playArt(id, 58)}
            <div class="qb">${kicker ? `<div class="small muted">${kicker}</div>` : ''}<b>${name}</b><div class="small">${d.desc}</div>${foot ? `<div class="small muted">${foot}</div>` : ''}
            ${open ? `<button class="tiny mt" data-act="scenario" data-id="${id}">${won ? 'Play again' : kicker ? 'Climb' : 'Play'}</button>` : '<div class="small muted mt">🔒 Beat the rung below first</div>'}</div>${won ? '<span class="won">Beaten</span>' : ''}</div>`; };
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
          <div class="phils">${Object.entries(UW.PHILOSOPHIES).map(([id, ph]) => `<button class="phil ${newPhil === id ? 'on' : ''}" data-act="phil" data-id="${id}" aria-pressed="${newPhil === id}">${UW.ART.playArt(id, 52)}<b>${ph.name}</b><i>${ph.blurb}</i><span>${ph.desc}</span></button>`).join('')}</div>
          <dl class="nbopts"><dt>Season</dt><dd class="flexrow">${pick('len', 'short', newLen === 'short', '15 games')}${pick('len', 'full', newLen === 'full', '30 games')}</dd>
            <dt>Difficulty</dt><dd class="flexrow">${Object.entries(UW.DIFF).map(([id, d]) => pick('diff', id, newDiff === id, d.name, d.desc)).join('')}<div class="small say">${UW.DIFF[newDiff].desc}</div></dd>
            <dt>Coach</dt><dd><div class="coaches">${Object.entries(UW.COACHES).map(([id, c]) => { const ok = UW.coachUnlocked(id), a = UW.ACHIEVEMENTS[c.unlock], nm = c.name.split(',')[0]; return `<button class="coachpick ${coachId === id ? 'on' : ''}" data-act="coach" data-id="${id}" aria-pressed="${coachId === id}" aria-label="${esc(nm)}${ok ? '' : `, locked. ${esc(a.desc)}`}" title="${esc(ok ? c.perk : `${c.perk} To unlock: ${a.desc}`)}" ${ok ? '' : 'disabled'}>${UW.ART.playArt(id, 50)}<span>${esc(nm.replace(/^Coach |^Dr\. | ".*"/g, ''))}</span></button>`; }).join('')}</div>
              <div class="small say"><b>${esc(UW.COACHES[coachId].name)}.</b> ${esc(UW.COACHES[coachId].perk)}${coachId === 'ray' ? '' : ' <span class="muted">The story, the daily challenge and league codes always start with Ray.</span>'}</div></dd>
            <dt>Extras</dt><dd class="nbtoggles">
              <label><input type="checkbox" data-act="opt" data-id="randomLeague" ${newCareerOpts.randomLeague ? 'checked' : ''}><span><b>Randomized league</b> New pitchers, tactics and manager styles.</span></label>
              <label><input type="checkbox" data-act="opt" data-id="ironman" ${newCareerOpts.ironman ? 'checked' : ''}><span><b>Ironman</b> Leave mid-game and your coach finishes it for you.</span></label></dd></dl>
          <div class="slots">${saves.map(({ n, S: sv }) => `<div class="slot ${sv ? 'used' : ''}"><div class="small muted">SLOT ${n}</div>
            ${sv ? `${crestOf(sv, 34)}<b>${esc(sv.teamName)}</b><div class="small muted">Season ${sv.season || 1} · ${whenOf(sv)} · ${sv.standings.us.w}-${sv.standings.us.l}${sv.career && sv.career.titles ? ` · ${sv.career.titles}🏆` : ''}${sv.story ? ' · story' : sv.scenario ? ' · challenge' : sv.daily ? ' · daily' : ''}</div>
              <div class="flexrow mt"><button class="tiny" data-act="continue" data-n="${n}">Continue</button><button class="tiny ghost" data-act="delslot" data-n="${n}" aria-label="Delete slot ${n}">✕</button></div>`
              : `<div class="small muted">Empty</div><button class="tiny mt" data-act="new" data-n="${n}">Start here →</button>`}</div>`).join('')}</div>
        </div>
        <div>
          ${(() => { const sv = saves.find(x => x.S && x.n === +localStorageGet('uw-last-slot')) || saves.find(x => x.S); return sv ? `<div class="card resume clip"><div class="small muted">PICK UP WHERE YOU LEFT OFF</div>
            <div class="flexrow" style="flex-wrap:nowrap">${crestOf(sv.S, 40)}<div><b>${esc(sv.S.teamName)}</b><div class="small muted">Season ${sv.S.season || 1} · ${whenOf(sv.S)} · ${sv.S.standings.us.w}-${sv.S.standings.us.l}</div></div>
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
            ${[['write the rule', 'Research the tricks nobody banned, then hand them to the right troublemaker.'], ['he loses it', 'Every trick adds ire. Ire eats a pitcher\'s composure.'], ['you score', 'Rattled pitchers walk people and hang pitches. Those are malice runs.']].map(([x, y], i) => `<div>${UW.ART.howPanel(i)}<p><span>${x}</span>${y}</p></div>`).join('')}</div>
        </div>
      </div>
      <div style="max-width:1020px;margin:0 auto">
        ${firstTime || veteran ? '' : '<details class="drawer more"><summary>More ways to play <span class="muted small">the ladder, scenarios, rule packs</span></summary>'}
        <details class="drawer" ${veteran ? 'open' : ''}><summary>The Ladder <span class="muted small">eight escalating challenges</span></summary>
          <div class="quests four mt">${UW.LADDER.map((d, i) => quest(d.id, d, `RUNG ${i + 1}`, d.name.replace(/^Rung \d+: /, ''), UW.ladderUnlocked(i))).join('')}</div></details>
        <details class="drawer"><summary>Scenarios <span class="muted small">${scen.filter(([id]) => ach['scn_' + id]).length}/${scen.length} beaten</span></summary>
          <div class="quests four mt">${scen.map(([id, sc]) => quest(id, sc, '', sc.name, true, `${UW.PHILOSOPHIES[sc.phil].name} · ${sc.length === 'short' ? '15' : '30'} games`)).join('')}</div></details>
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
    if (S.phase === 'playoffs') sub = `${UW.roundName(S).toUpperCase()} vs ${esc(UW.teamById(S.playoff.opp).name)} — ${S.playoff.w}-${S.playoff.l}`;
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
    ${statusHTML()}`;
  }
  // The strip under the header (v28): who's coaching, two dials, the payroll, and today's office actions as two tokens
  function statusHTML() {
    const coach = S.coach || 'ray', dial = (k, v, cls, hint) => `<div class="si si-${cls}" title="${esc(hint)}"><span>${k}</span><i class="dial" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, Math.round(v)))}%"></i></i><b>${Math.round(v)}</b></div>`;
    return `<div class="subline status"><div class="si si-coach">${UW.ART.playArt(coach, 28)}<span>Coach</span><b>${esc(UW.COACHES[coach].name.replace(/^Coach /, ''))}</b></div>
      ${dial('Villainy', S.villainy, 'vil', 'How much of a villain the league thinks you are, 0 to 100')}${dial('Clubhouse mood', S.morale, S.morale < 35 ? 'low' : 'mood', 'Your players\' average mood, 0 to 100')}
      <div class="si"><span>Payroll</span><b>${U.money(UW.payroll(S))}</b></div>
      <div class="si" role="img" aria-label="${S.actions} of 2 office actions left"><span>Office actions</span><span class="tokens">${[0, 1].map(n => `<i class="${n < S.actions ? 'on' : ''}"></i>`).join('')}${S.actions > 2 ? `<b>+${S.actions - 2}</b>` : ''}</span></div></div>`;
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
      ${S.code ? `<button class="ghost tiny" data-act="copytext" data-t="${esc(S.code)}" title="League code: share it for a duel">${esc(S.code)}</button>` : ''}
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







  function shameHTML() {
    const H = (S.shame || []).slice().reverse();
    return `<h2>The Hall of Shame <button class="ghost tiny" data-act="yearbook">Open the yearbook</button></h2><p class="small muted" style="margin-top:-4px">Every front page you'd rather your mother didn't see.</p>
      ${H.length ? `<div class="shame-wall">${H.map((x, i) => `<div class="shame"><div class="photo">${UW.ART.shamePhoto(H, i, S.teamName)}</div><div class="big-head">${headlineHTML(x.head)}</div><div class="small muted">Season ${x.season}, game ${x.day} · ${x.win ? 'W' : 'L'} ${x.score} vs ${esc(x.opp)}</div></div>`).join('')}${['Space reserved', 'For the next one', 'And the appeal'].slice(0, Math.max(0, 4 - H.length)).map(t => `<div class="shame-gap" aria-hidden="true"><span>${t}</span></div>`).join('')}</div>` : UW.ART.empty('shame', 'Nothing shameful yet. Disappointing.')}`;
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



  // =========================================================================
  // Front office
  // =========================================================================
  function deskHTML() {
    const notices = UW.modsOf(S).length + (S.investigation ? 1 : 0);
    const pin = newPin; newPin = false;
    return `<div class="officewall-wrap">${UW.ART.officeWall(S)}</div><div class="desk ${pin ? 'newpin' : ''}">${UW.ART.desk({ events: S.events.length, notices, clippings: (S.shame || []).length, season: S.season || 1, letters: S.written.length, trophies: (S.career || {}).titles || 0, level: UW.ART.managerLevel(S) })}<div class="deskhint">your desk — click things</div></div>`;
  }
  // The League, Team and between-game screens live in ui-league.js; these hand them the current state
  const screens = () => UW.UISCREENS({ S, R, U, esc, archHTML, meter, rt, pct, lastReplay });
  function analyticsHTML(...a) { return screens().analyticsHTML(...a); }
  function clipsHTML(...a) { return screens().clipsHTML(...a); }
  function leagueHTML(...a) { return screens().leagueHTML(...a); }
  function clubhouseHTML(...a) { return screens().clubhouseHTML(...a); }
  function marketHTML(...a) { return screens().marketHTML(...a); }
  function armsHTML(...a) { return screens().armsHTML(...a); }
  function careerHTML(...a) { return screens().careerHTML(...a); }
  function offseasonHTML(...a) { return screens().offseasonHTML(...a); }
  function endHTML(...a) { return screens().endHTML(...a); }
  function postHTML(...a) { return screens().postHTML(...a); }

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
            <div class="kicker">${S.phase === 'playoffs' ? `${UW.roundName(S).toUpperCase()} — GAME ${S.playoff.w + S.playoff.l + 1} (${S.playoff.w}-${S.playoff.l})` : `TONIGHT · SERIES ${S.sIdx + 1} — GAME ${si.game} OF 3 · ${si.w}-${si.l}`}</div>
            <h2 class="flexrow">${UW.ART.crest(T, 56)} <span>${home ? 'vs' : 'at'} ${esc(T.city)} ${esc(T.name)}</span></h2>
            <div class="small">${esc(T.blurb)}</div>
            <div class="flexrow small mt">
              <span>Record <b>${S.standings[oppId].w}-${S.standings[oppId].l}</b></span>
              <span>OFF ${T.off} · PIT ${T.pit} · DEF ${T.def}</span>
              <span>Traditionalism ×${T.tradition}</span>
            </div>
            ${meter('Rivalry', O.rivalry, 'tilt', O.rivalry >= 40 ? 'They hate you' : '')}
            ${UW.mgrOf(S, oppId) ? `<div class="small mgr-line">${UW.ART.managerBust(UW.mgrOf(S, oppId).name, T.color, 40)}<div><b>Manager:</b> ${UW.mgrOf(S, oppId).name} <span class="chip">${UW.mgrOf(S, oppId).label}</span> ${UW.mgrOf(S, oppId).note}</div></div>` : ''}
          </div>
          <div class="tn-go">
            <div class="small"><b>Tonight's tactics:</b> ${active.length ? active.map(id => `<span class="chip">${esc(R(id).name)}</span>`).join('') : '<span class="muted">None. You\'re just... playing baseball?</span>'}
              <button class="ghost tiny" data-act="tab" data-tab="plan">Edit plan</button></div>
            ${missing.length ? `<div class="small mt out">Unavailable: ${missing.map(p => `${esc(p.name)} (${p.injured ? 'injured ' + p.injured : 'suspended ' + p.suspended})`).join(', ')}</div>` : ''}
            ${umpHTML()}
            ${UW.modsOf(S).filter(m => !m.permanent).map(m => `<div class="ban-notice small" style="margin:8px 0">📢 ${esc(UW.curl(m.text))} <span class="muted">(${m.until - S.day} game${m.until - S.day === 1 ? '' : 's'} left)</span></div>`).join('')}
            ${inForceHTML()}
            ${projHTML()}
            <div class="mt flexrow tn-cta"><button class="big red" data-act="play">Play Ball →</button>
              <button class="ghost" data-act="project" title="${UW.projectCost(S) ? 'Costs 1 RP. Free for Analysts or with Composure Analytics.' : 'Free'}">Run the numbers${UW.projectCost(S) ? ' (1 RP)' : ''}</button></div>
          </div>
        </div>
      </div>
      ${bracketHTML()}
      <div class="office-sub mt">
        <div class="col">
          <div class="dossier card" style="background:var(--news)">${dossierHTML(sp, O)}</div>
          ${intelHTML(O)}
          <div class="card clip">
            <h3>${UW.COMMISSIONER}</h3>
            <div class="thermo ${heatRose ? 'rise' : ''}">${UW.ART.thermo(S.heat)}<div style="flex:1">${meter('League heat', S.heat, 'ire', S.heat >= 100 ? 'NEW RULE INCOMING' : S.heat >= 60 ? 'Fines every game' : 'Watching')}</div>${UW.ART.character('commissioner', S.heat >= 70 ? 'angry' : S.heat >= 40 ? 'neutral' : 'smug', 56)}</div>
            ${S.investigation ? `<div class="ban-notice small" style="margin:6px 0"><b>⚖️ Under investigation:</b> ${esc(R(S.investigation.rule).name)}. If heat hits 100, this is the rule that gets banned.</div>` : ''}
            <div class="small muted">Heat cools ${S.heatDecay} per game. At <b>60</b>: fines. At <b>70</b>: an investigation opens on your most-used tactic. At <b>100</b>: it's written into the rulebook.
            ${S.written.length ? `<br>Rules written because of you: <b>${S.written.length}</b>` : ''}</div>
          </div>
        </div>
        <div class="col">
          <div class="card">
            <h3>Office <span class="muted small">(${S.actions} action${S.actions === 1 ? '' : 's'} left today)</span>
              <label class="small right"><input type="checkbox" data-act="assist" data-id="on" ${S.assistant && S.assistant.on ? 'checked' : ''}> Assistant GM</label></h3>
            ${assistantLog.length ? `<div class="small muted">Assistant: ${assistantLog.slice(0, 3).map(esc).join(' · ')}</div>` : ''}
            <div class="actions">
              ${(() => { // v18: in the first season, office actions arrive over the first series: 3, then 6, then all
                const all = Object.entries(UW.ACTIONS), firstSeason = (S.season || 1) === 1 && !S.scenario && !S.daily;
                const shown = firstSeason && S.day === 0 ? 3 : firstSeason && S.day === 1 ? 6 : all.length;
                return all.slice(0, shown).map(([id, a]) => `<button class="action" data-act="action" data-id="${id}" ${S.actions <= 0 || !a.can(S) ? 'disabled' : ''}>
                ${UW.ART.actionArt(a.dyn ? S.dailyOp : id)}<b>${a.dyn ? '⭐ ' + a.dyn(S).name : a.name}</b><span>${a.dyn ? a.dyn(S).desc : a.desc}</span></button>`).join('') + (shown < all.length ? `<div class="small muted">${all.length - shown} more office actions open up over this first series.</div>` : '');
              })()}
            </div>
          </div>
          ${race && S.day >= Math.floor(UW.totalGames(S) * 0.5) ? `<div class="card mt race ${race.final ? 'final' : ''}"><h3>${race.final ? '🏁 Final week' : 'The playoff race'}</h3>${raceBars()}<div class="race-line"><b>#${race.rank}</b> · ${race.line}</div></div>` : ''}
          ${UW.featureOn(S, 'career') && S.goals ? goalsHTML() : ''}
          <div class="card mt clipcard">
            <h3>Press clippings</h3>
            <ul class="clips scraps">${S.headlines.slice(0, S.headlines.length > 6 ? 7 : S.headlines.length - (S.headlines.length > 1 && S.headlines.length % 2 ? 0 : S.headlines.length > 1 ? 1 : 0)).map((h, i) => `<li class="${i ? '' : 'lead'}"><span class="pv-shot" aria-hidden="true">${UW.ART.photoCrop(UW.ART.photoKind(h.text, S.teamName), i)}</span><span><span class="d">Game ${h.day + 1}</span>${headlineHTML(h.text)}</span></li>`).join('')}</ul>
          </div>
        </div>
      </div>`;
  }

  // Changes the league made to the game because of you. They never lift, so they are a list, not an alarm every morning (v28).
  function inForceHTML() {
    const L = UW.LEAGUE_CHANGES.filter(c => (S.leagueChanges || []).includes(c.id));
    return L.length ? `<div class="inforce small"><b>In force because of you</b><ul>${L.map(c => `<li title="${esc(UW.curl(c.text))}"><b>${esc(c.name)}</b> ${esc(c.short)}</li>`).join('')}</ul></div>` : '';
  }

  // Everyone's wins, best record first, with the playoff line where it falls (v27)
  function raceBars() {
    const rows = UW.standingsSorted(S), spots = Math.min(4, rows.length), top = Math.max(1, ...rows.map(r => r.w));
    return `<div class="racebars" role="img" aria-label="${esc(rows.map((r, i) => `${i + 1}. ${r.name} ${r.w}-${r.l}`).join(', '))}">${rows.map((r, i) => `${i === spots ? '<span class="race-cut"><span>Playoff line</span></span>' : ''}<div class="rcol ${r.id === 'us' ? 'us' : ''}"><b>${r.w}–${r.l}</b><i style="height:${Math.round(8 + 56 * r.w / top)}px"></i>${UW.ART.crest(r.id === 'us' ? { id: 'us', name: String(S.teamName).split(' ').pop(), city: S.teamName, color: '#b8241b' } : UW.teamById(r.id), 30)}</div>`).join('')}</div>`;
  }

  // The four playoff teams, drawn as a bracket. The other semifinal stays sealed until you have won yours.
  function bracketHTML() {
    const P = S.playoff, seeds = S.phase === 'playoffs' && P && P.seeds;
    if (!seeds || seeds.length < 4) return '';
    const first = seeds[4 - P.seed], rest = seeds.filter(id => id !== 'us' && id !== first), final = P.round === 2;
    const team = (id, wins, cls) => { const t = id === 'us' ? { id: 'us', name: S.teamName.split(' ').pop(), city: S.teamName, color: '#b8241b' } : UW.teamById(id); return `<div class="bt ${id === 'us' ? 'us' : ''} ${cls || ''}"><i>${seeds.indexOf(id) + 1}</i>${UW.ART.crest(t, 28)}<span>${esc(t.name)}</span>${wins === '' ? '' : `<b>${wins}</b>`}</div>`; };
    return `<div class="card mt bracket"><h3>The bracket <span class="muted small">best of three</span></h3><div class="bk">
        <div class="bk-semi"><div class="bm ${final ? '' : 'now'}"><small>Semifinal</small>${team('us', final ? '✓' : P.w)}${team(first, final ? '' : P.l, final ? 'gone' : '')}</div>
          <div class="bm"><small>Semifinal</small>${rest.map(id => team(id, final && id === P.other ? '✓' : '', final && id !== P.other ? 'gone' : '')).join('')}</div></div>
        <div class="bk-final"><div class="bm ${final ? 'now' : ''}"><small>Championship Series</small>${final ? team('us', P.w) + team(P.other, P.l) : '<div class="bt tbd"><span>Your semifinal</span></div><div class="bt tbd"><span>The other one</span></div>'}</div></div>
        <div class="bk-cup" aria-hidden="true">${UW.ART.trophy(84)}</div></div></div>`;
  }

  function intelHTML(O) {
    const rows = [], add = (art, html) => rows.push(`<li>${art === 'rival' ? UW.ART.character('rival', 'smug', 38) : UW.ART.playArt('intel_' + art, 38)}<div>${html}</div></li>`);
    if (O.counter) add('counter', `<b>Counter-scouting.</b> ${UW.COUNTERS[O.counter]}`);
    if (O.carry && O.carry.tilt > 5) add('carry', `<b>Carryover.</b> They start tilted (${Math.round(O.carry.tilt)}) after yesterday.`);
    if (O.carry && O.carry.warned) add('warned', '<b>Carryover.</b> Benches will be warned before first pitch.');
    const marked = S.roster.filter(p => O.grudges[p.id]);
    if (marked.length) add('marked', `<b>Marked men.</b> They'll be targeted, at lower ire.<div class="marks">${marked.map(p => `<span>${UW.FX.playerFace(p, 30, '#b8241b')}${esc(p.name)} <span class="pen">${'✖'.repeat(O.grudges[p.id])}</span></span>`).join('')}</div>`);
    const des = Object.entries(O.resist).filter(e => e[1] >= 0.05).sort((a, b) => b[1] - a[1]);
    const cc = Object.keys(S.copied || {});
    if (cc.length) add('copycat', `<b>League copycats.</b> Everyone now uses ${cc.map(id => esc(UW.RULES[id].name)).join(', ')} on your pitchers.`);
    if (des.length) add('numb', `<b>Desensitized.</b> Mix it up.<div class="numb">${des.map(([t, v]) => `<span>${UW.TAGS[t].split(' (')[0]}</span><i><u style="width:${Math.min(100, v * 100).toFixed(0)}%"></u></i><b>−${pct(v)}</b>`).join('')}</div>`);
    const file = Object.entries(O.file || {}).sort((a, b) => b[1] - a[1]).map(([k, n]) => {
      const [pid, rid] = k.split('|');
      const p = UW.allPlayers(S).find(x => x.id === pid);
      return p && UW.RULES[rid] ? `${esc(p.name)} → ${esc(UW.RULES[rid].name)} (${n}×)` : null;
    }).filter(Boolean).slice(0, 3); // the top three who are still here
    if (file.length) add('file', `<b>Their file on you.</b> They're expecting this:<ul>${file.map(f => `<li>${f}</li>`).join('')}</ul>`);
    if (S.rivalGM && S.rivalGM.team === UW.nextOpp(S) && UW.rivalTricks(S).length) add('book', `<b>Their notebook.</b> ${UW.rivalTricks(S).map(r => esc(UW.RULES[r].name)).join(', ')}.`);
    const R0 = S.rivalGM;
    if (R0 && R0.team === UW.nextOpp(S) && R0.stage > 0) add('rival', `<b>Rival GM.</b> ${esc(R0.name)} runs this team and has made you a life's work${R0.copied ? ` (they now use ${esc(UW.RULES[R0.copied].name)})` : ''}.`);
    if (!rows.length) return '';
    return `<div class="card mt intel"><h3>Intel &amp; adaptation</h3><ul class="small intel-list">${rows.join('')}</ul></div>`;
  }

  // The owner's goals, with how far along each one is
  function goalsHTML() {
    const st = S.standings.us, rank = UW.standingsSorted(S).findIndex(r => r.id === 'us') + 1;
    const far = {
      playoffs: () => [S.phase === 'playoffs' ? (S.playoff.round === 2 ? 1 : .75) : 0, S.phase === 'playoffs' ? (S.playoff.round === 2 ? 'You made it' : 'One series away') : `#${rank} now. The top 4 make the playoffs.`],
      winning: () => [st.w / Math.max(1, st.w + st.l) / .5, `${st.w}-${st.l}`],
      fewbans: () => [1, `${S.bansThisSeason || 0} banned so far`],
      attendance: () => [(S.fans.faithful + S.fans.trad) / 90, `${Math.round(S.fans.faithful + S.fans.trad)} of 90`],
      malice: () => [S.malice / 10, `${S.malice.toFixed(1)} of 10`],
      villain: () => [S.villainy / 60, `${Math.round(S.villainy)} of 60`],
      profit: () => [S.money / 5, `${U.money(S.money)} of $5M`],
      sweep: () => [0, 'Not yet']
    };
    const P = S.career.patience, thin = P <= 25;
    return `<div class="card mt goals"><h3>The owner's goals</h3><div class="goalgrid"><div class="goal-owner">${UW.ART.portrait('owner', thin ? 'angry' : P >= 60 ? 'smug' : 'neutral', undefined, 72)}${meter('Owner patience', P, 'comp', thin ? 'running out' : '')}</div>
      <ul>${S.goals.map(id => { const G0 = UW.OWNER_GOALS[id], ok = !!G0.check(S), [v, note] = far[id] ? far[id]() : [0, '']; return `<li class="${ok ? 'ok' : ''}"><span class="tick" aria-hidden="true">${ok ? '✓' : ''}</span><div><b>${G0.name}</b><span class="sr-only">${ok ? ' (on track)' : ' (not yet)'}</span><div class="far"><i style="width:${(ok ? 100 : U.clamp(v, 0, .97) * 100).toFixed(0)}%"></i></div><span class="small muted">${ok && id === 'sweep' ? 'Done' : note}</span></div></li>`; }).join('')}</ul></div>
      <div class="small muted">Judged at the end of the season. Each one you meet earns 7 patience, and each one you miss costs ${({ nightmare: '6.5', rookie: '3.5' })[S.difficulty] || '5'}.</div></div>`;
  }

  function projKey() { return S.day + '|' + JSON.stringify(UW.allPlayers(S).map(p => [p.id, p.injured, p.suspended, p.rules])) + JSON.stringify(S.plan) + UW.nextStarter(S).known.join(); }
  function projHTML() {
    if (!proj || proj.key !== projKey()) return '';
    const d = proj.data;
    const showWin = S.phil === 'analyst' || S.research.composure;
    const fz = proj.fuzzy;
    const r = (x, f) => fz ? `${f(x * 0.7)}–${f(x * 1.3)}` : f(x);
    const cells = [[r(d.ire, Math.round), 'ire'], [r(d.heat, x => x.toFixed(1)), 'league heat'], [d.malice.toFixed(1), 'malice runs'], [d.retal.toFixed(2), 'retaliations'], [pct(d.chasedPct), 'chance you break their starter']];
    if (showWin) cells.unshift([pct(d.winPct), 'chance you win']);
    return `<div class="proj mt"><div class="small"><b>Projection</b> from ${d.n} simulated games and what you've scouted</div>
      <div class="projgrid">${cells.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>${showWin ? '' : '<div class="small muted">Win odds take an Analyst, or Composure Analytics.</div>'}</div>`;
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
    const mug = `<div class="mug">${UW.FX.playerFace(sp, 74, UW.teamById(UW.nextOpp(S)).color)}<small>Tonight's starter</small></div>`;
    if (!sp.scouted) {
      return `${mug}<div class="nm">${esc(sp.name)} ${nem}</div>
        <div class="small">Temperament: <span class="redacted">VOLATILE</span> · Composure: <span class="redacted">00</span></div>
        <div class="small mt">Known triggers: <span class="redacted">celebrations, dugout chatter</span></div>
        ${historyLine(sp)}
        <div class="pen small mt">No dossier. Scout him from the office →</div>`;
    }
    const notable = UW.notableTags(sp);
    const unknown = notable.filter(t => !sp.known.includes(t)).length;
    const rows = sp.known.map(t => [t, sp.triggers[t]]).sort((a, b) => b[1] - a[1]);
    return `${mug}<div class="nm">${esc(sp.name)} <span class="nick">“${esc(sp.nick)}”</span> ${nem}</div>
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
    return `<div class="meter ${cls}" ${hint ? `title="${esc(hint)}"` : ''} role="meter" aria-label="${esc(label)}" aria-valuenow="${Math.round(v)}" aria-valuemin="0" aria-valuemax="100"><div class="lbl"><span>${esc(label)}${note ? ' · <span class="pen">' + esc(note) + '</span>' : ''}</span><b>${Math.round(v)}</b></div>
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
    return `<div class="rtray" role="group" aria-label="${esc(label)}"><span class="small muted">${esc(label)}:</span>
      ${ids.map(id => { const lv = UW.ruleLevel(S, id); return `<button class="rchip k-${esc(R(id).kind)} ${rulePick === id ? 'on' : ''}" data-act="rpick" data-id="${esc(id)}" draggable="true" data-drag-rule="${esc(id)}" aria-pressed="${rulePick === id}" title="${esc(R(id).desc || '')}">${esc(R(id).name)}${lv > 1 ? ` <i>Lv${lv}</i>` : ''}</button>`; }).join('')}
      ${rulePick && kinds.includes(R(rulePick).kind) ? '<span class="small pen">now tap a slot →</span>' : ''}</div>`;
  }
  function ruleSlot(pid, slot, kinds, current, who) {
    const can = rulePick && kinds.includes(R(rulePick).kind);
    const lbl = current ? `${R(current).name}, assigned to ${who}. Activate to ${can ? 'replace it with ' + R(rulePick).name : 'clear it'}.` : `Empty rule slot for ${who}.${can ? ' Activate to place ' + R(rulePick).name + '.' : ' Pick a rule card first.'}`;
    return `<button class="rslot ${current ? 'full k-' + esc(R(current).kind) : ''} ${can ? 'can' : ''}" data-act="rslot" data-pid="${esc(pid)}" data-slot="${slot}" data-kinds="${kinds.join(',')}" aria-label="${esc(lbl)}">${current ? `${esc(R(current).name)}${UW.ruleLevel(S, current) > 1 ? ' <i>Lv' + UW.ruleLevel(S, current) + '</i>' : ''}<span class="x" aria-hidden="true">${can ? '⇄' : '×'}</span>` : `<span class="plus">${can ? '+ ' + esc(R(rulePick).name) : '+ rule'}</span>`}</button>`;
  }

  const moodDot = p => { const m = p.mood === undefined ? 60 : p.mood; return `<span class="mood-dot" title="Mood ${Math.round(m)}" style="background:${m >= 65 ? '#3c8a4a' : m >= 40 ? '#c9a227' : '#c2281d'}"></span>`; };
  const rt = v => `<span class="rating ${v >= 62 ? 'r-hi' : v <= 45 ? 'r-lo' : ''}">${v}</span>`;
  const archText = p => (p.kind === 'pit' && UW.ARCHETYPES[p.arch].pit) || UW.ARCHETYPES[p.arch].desc;
  const archHTML = (p, hidden) => hidden ? '<span class="arch sealed" title="Interview free agents (office action) to open the file">sealed file</span>'
    : `<span class="arch ${p.arch === 'none' ? 'none' : ''}" title="${esc(archText(p))}">${UW.ARCHETYPES[p.arch].name}</span>`;

  function planHTML() {
    const status = p => p.injured > 0 ? `<span class="out">INJ ${p.injured}</span>` : p.suspended > 0 ? `<span class="out">SUSP ${p.suspended}</span>` : '';
    const O = S.opps[UW.nextOpp(S)];
    const mark = p => O.grudges[p.id] ? ` <span class="pen" title="Marked by next opponent">${'✖'.repeat(O.grudges[p.id])}</span>` : '';
    return `<div class="plangrid">
      <div>
        <div class="card">
          <h3>Batting order</h3>
          ${ruleTray(['batter'], 'Hitter rules')}
          <table class="plantable">
            <tr><th>#</th><th>Player</th><th>Pos</th><th>Con</th><th>Pow</th><th>Spd</th><th>Archetype</th><th>Rule 1</th><th>Rule 2</th><th></th></tr>
            ${S.roster.map((p, i) => `<tr>
              <td class="num">${i + 1}</td>
              <td class="who"><i class="pic">${UW.FX.playerFace(p, 26)}${moodDot(p)}</i><span>${esc(p.name)}${mark(p)} ${status(p)}</span></td><td class="st" data-l="Pos">${p.pos}</td>
              <td class="st" data-l="Con">${rt(p.contact)}</td><td class="st" data-l="Pow">${rt(p.power)}</td><td class="st" data-l="Spd">${rt(p.speed)}</td>
              <td class="ar">${UW.ART.archArt(p.arch, 24)}${archHTML(p)}</td>
              <td class="rs">${ruleSlot(p.id, 0, ['batter'], p.rules[0], esc(p.name))}</td>
              <td class="rs">${ruleSlot(p.id, 1, ['batter'], p.rules[1], esc(p.name))}</td>
              <td class="mv" style="white-space:nowrap"><button class="tiny ghost" data-act="move" data-i="${i}" data-d="-1" aria-label="Move ${esc(p.name)} up">▲</button><button class="tiny ghost" data-act="move" data-i="${i}" data-d="1" aria-label="Move ${esc(p.name)} down">▼</button></td>
            </tr>`).join('')}
          </table>
        </div>
        <div class="card mt">
          <h3>Rotation</h3>
          ${ruleTray(['pitcher'], 'Pitcher rules')}
          <table class="plantable rot">
            <tr><th></th><th>Pitcher</th><th>Stuff</th><th>Control</th><th>Stamina</th><th>Archetype</th><th>Rule</th></tr>
            ${S.pitchers.map((p, i) => `<tr>
              <td class="num">${i === S.rotation % 3 ? '<span class="pen">next →</span>' : ''}</td>
              <td class="who">${UW.FX.playerFace(p, 26)}<span>${esc(p.name)} ${status(p)}</span></td>
              <td class="st" data-l="Stuff">${rt(p.stuff)}</td><td class="st" data-l="Ctl">${rt(p.control)}</td><td class="st" data-l="Sta">${p.stamina}</td>
              <td class="ar">${UW.ART.archArt(p.arch, 24)}${archHTML(p)}</td>
              <td class="rs">${ruleSlot(p.id, 0, ['pitcher'], p.rules[0], esc(p.name))}</td>
            </tr>`).join('')}
          </table>
          ${Object.keys(S.copied).length ? `<div class="small mt out">Copycats active: ${Object.keys(S.copied).map(id => esc(R(id).name)).join(', ')} — opponents use these on your pitchers. Ice Men are immune; Hotheads suffer 50% more.</div>` : ''}
        </div>
        ${projHTML()}
        <div class="mt"><button class="ghost" data-act="project">Run the numbers on this plan${UW.projectCost(S) ? ' (1 RP)' : ''}</button></div>
      </div>
      <div class="planside">
        ${lineupCardHTML()}
        <div class="card tape mt">
          <h3>Team tactics</h3>
          <div class="small muted" style="margin-bottom:8px">Dugout-wide and front-office schemes. Three slots.</div>
          ${ruleTray(['team', 'office'], 'Team tactics')}
          ${[0, 1, 2].map(i => `<div style="margin:6px 0">${ruleSlot('plan', i, ['team', 'office'], S.plan[i], 'the team')}</div>`).join('')}
        </div>
        <div class="card mt infield"><h3>In the field</h3>${UW.ART.alignment(S)}</div>
      </div>
    </div>
    <div class="card mt">
      <h3>Archetypes</h3>
      <div class="archkey">${Object.entries(UW.ARCHETYPES).sort((x, y) => (x[0] === 'none') - (y[0] === 'none')).map(([id, a]) => { const n = S.roster.concat(S.pitchers).filter(p => p.arch === id).length; return `<div class="${n ? 'have' : ''}${id === 'none' ? ' plain' : ''}">${UW.ART.archArt(id, 46)}<b class="arch ${id === 'none' ? 'none' : ''}">${a.name}</b>${n ? `<i class="n" title="On your club">×${n}</i>` : ''}<span class="small">${a.desc}${a.pit ? `<span class="muted onmound"><b>On the mound:</b> ${a.pit}</span>` : ''}</span></div>`; }).join('')}</div>
    </div>`;
  }

  // The lineup card: the batting order as the manager would hand it to the umpire.
  // Drag a name to a new slot (the table's arrows still work, and are the keyboard path).
  function lineupCardHTML() {
    const opp = UW.teamById(UW.nextOpp(S));
    return `<div class="lineupcard" role="list" aria-label="Lineup card. Drag to reorder.">
      <div class="lc-head"><span>${esc(String(S.teamName).split(' ').pop().toUpperCase())}</span><span>vs ${esc(opp.name)}</span></div>
      ${S.roster.map((p, i) => `<div class="lc-row ${lcPicked === i ? 'picked' : ''}" role="button" tabindex="0" aria-pressed="${lcPicked === i}" aria-label="${esc(p.name)}, batting ${i + 1}. ${lcPicked === null ? 'Select to move' : lcPicked === i ? 'Selected. Choose a slot' : 'Move the selected player here'}" draggable="true" data-drag="${i}" data-act="lcpick" data-i="${i}"><span class="lc-n">${i + 1}</span>${UW.FX.playerFace(p, 24)}<span class="lc-name">${esc(p.name)}</span><span class="lc-pos">${p.pos}</span></div>`).join('')}
      <div class="lc-foot">${lcPicked !== null ? '<b>Now tap where he bats.</b> ' : 'Drag, or tap a name then its new slot. '}Manager's signature: <span class="pen">${esc(UW.COACHES[S.coach || 'ray'].name.split(',')[0].split(' ').pop())}</span></div></div>`;
  }

  // =========================================================================
  // Rulebook
  // =========================================================================
  let printing = false; // on paper the rulebook is every rule you know, not the six on this page (v28)
  function rulebookHTML() {
    const ids = Object.keys(UW.RULES), known = ids.filter(id => S.rules[id].status !== 'locked');
    const per = 6, pages = Math.max(1, Math.ceil(ids.length / per));
    rulePage = Math.min(rulePage, pages - 1);
    const show = printing ? known : ids.slice(rulePage * per, rulePage * per + per);
    return `<h2>The Unwritten Rulebook <span class="muted small">${known.length} of ${ids.length} found</span> <button class="ghost tiny" data-act="print">Print the rulebook</button></h2>
      <p class="small muted" style="margin-top:-4px">Property of the GM. If found, please do not return to the League Office. Rules level up with use (+15% ire, +5 deniability per level).</p>
      <div class="book-nav"><button class="ghost tiny" data-act="rpage" data-d="-1" ${rulePage === 0 ? 'disabled' : ''}>◀ Previous page</button>
        <span class="small muted">Pages ${rulePage * 2 + 1}–${rulePage * 2 + 2} of ${pages * 2}</span>
        <button class="ghost tiny" data-act="rpage" data-d="1" ${rulePage >= pages - 1 ? 'disabled' : ''}>Next page ▶</button></div>
      <div class="spread ${pageTurned ? 'turn' : ''}" style="--pages:${Math.min(12, S.written.length)}"><div class="rulebook-grid">${show.map(ruleCard).join('')}</div></div>
      ${authorHTML()}
      ${combosHTML()}
      ${writtenHTML()}`;
  }

  // Combinations (v28): the ones you've proved are pictures torn from their rules, the ones you could prove now are sealed
  // with a hint, and the rest are counted instead of repeating "you haven't found this" a dozen times.
  function combosHTML() {
    const found = UW.COMBOS.filter(c => S.combos[c.id]), hints = S.comboHints || {};
    const ready = c => c.rules.every(r => S.rules[r].status !== 'locked');
    const leads = UW.COMBOS.filter(c => !S.combos[c.id] && (ready(c) || hints[c.id])), rest = UW.COMBOS.length - found.length - leads.length;
    return `<h2 class="mt-l">Combinations <span class="muted small">${found.length}/${UW.COMBOS.length} discovered</span></h2>
      <p class="small muted" style="margin-top:-4px">Discovered when all of a combination's rules fire in the same game. Once known, the bonus applies whenever they are in play.</p>
      <div class="combos">${found.map(UW.ART.comboCard).join('')}
        ${leads.map(c => `<div class="combo lead"><div class="cb-pic">${UW.ART.hybridSealed(c.rules.length)}</div>
          <div class="cb-t"><span class="pen">${esc(c.hint)}</span><span class="cb-rules">${ready(c) ? `Not proved yet. You know ${c.rules.length === 3 ? 'all three' : 'both'} rules.` : 'A hint from the archives'}</span></div></div>`).join('')}</div>
      ${rest ? `<div class="cb-rest"><span aria-hidden="true">${UW.ART.envelopes(rest)}</span><span class="small muted">${rest} more combination${rest === 1 ? '' : 's'} need${rest === 1 ? 's' : ''} a rule you haven't found.</span></div>` : ''}`;
  }

  // The amendments, numbered like the Arms Race's official rulebook, each beside the trick that caused it (v28)
  function writtenHTML() {
    const L = S.written; // already in the order they happened
    return `<h2 class="mt-l">The Written Rules</h2>
      <p class="small muted" style="margin-top:-4px">Amendments to the official rulebook, made specifically because of you.</p>
      ${L.length ? `<div class="card amendments">${L.map((w, i) => `<div class="amend"><span class="amno">${i + 1}</span><div><q>${esc(UW.curl(w.text))}</q>
        <div class="small">${R(w.rule) ? `Because of <b>${esc(R(w.rule).name)}</b>. ` : ''}Written ${UW.writtenWhen(S, w)}${w.closed ? '. <b>Loophole closed.</b>' : ''}</div></div></div>`).join('')}</div>`
        : UW.ART.empty('book', 'None yet. The league still thinks you\'re just enthusiastic.')}`;
  }

  // One rule (v28): the plate, what it does, then its record like the back of a baseball card
  function ruleCard(id) {
    const r = R(id), st = S.rules[id];
    const node = UW.RESEARCH.find(n => n.unlocks.includes(id));
    const top = (nm, kind, extra) => `<div class="rc-top"><div class="rc-ico">${UW.ART.icon(id, '#f8f1df')}</div><div class="rc-id"><div class="kind">${esc(kind)}</div><div class="nm">${esc(nm)}</div></div>${extra || ''}</div>`;
    if (st.status === 'locked') {
      const lead = (S.leads || {})[id];
      return `<div class="rule locked k-${esc(r.kind)}">${top(r.name, r.kind)}${UW.ART.sealed(r.kind)}<div class="rc-body"><div class="desc muted">${node ? `Undiscovered. Research <b>${node.name}</b> (${UW.BRANCHES.find(b => b.id === node.branch).name}).` : 'Undiscovered. Rumored to be somewhere in the league archives.'}
        ${lead ? `<br><span class="pen">Opponents have used it on you ${lead}/3 times.</span>` : ''}</div></div></div>`;
    }
    const banned = st.status === 'banned', closed = st.status === 'closed', loop = st.status === 'loophole', dead = banned || closed;
    const lvl = UW.ruleLevel(S, id), nxt = UW.nextLevelAt(S, id), prev = lvl === 1 ? 0 : UW.levelAt(id)[lvl - 2];
    const inv = S.investigation && S.investigation.rule === id;
    const hypo = st.confirmed === false;
    const how = { opponents: 'Learned from the enemy', archives: 'Found in the archives', pack: 'From a rule pack' }[st.how];
    const x = (S.ruleStats || {})[id], law = /^(Rule [^:]+): (.+)$/.exec(UW.curl(r.written || ''));
    const cell = (k, v, hint) => `<div${hint ? ` title="${esc(hint)}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`;
    const branch = st.branch ? st.branch[0].toUpperCase() + st.branch.slice(1) : '';
    return `<div class="rule k-${esc(r.kind)} lv${lvl} ${banned ? 'banned' : ''} ${closed ? 'closed' : ''}">
      ${top(r.name, r.kind + (r.tag ? ' · ' + UW.TAGS[r.tag].split(' (')[0] : ''), `<span class="rc-lv" title="Level ${lvl} of 3${branch ? ', ' + branch : ''}"><span class="pips" aria-hidden="true">${[1, 2, 3].map(n => `<i class="${n <= lvl ? 'on' : ''}"></i>`).join('')}</span>Lv${lvl}</span>`)}
      <div class="rc-plate">${UW.ART.ruleArt(id, r.kind)}${dead ? `<span class="stamp">${banned ? 'BANNED' : 'CLOSED'}</span>` : ''}</div>
      <div class="rc-body">
      ${loop || S.copied[id] || inv || r.custom ? `<div class="flexrow small">${loop ? '<span class="chip">LOOPHOLE</span>' : ''}${S.copied[id] ? '<span class="chip">COPIED</span>' : ''}${inv ? '<span class="chip" style="border-color:var(--red);color:var(--red)">UNDER INVESTIGATION</span>' : ''}${r.custom ? '<span class="chip">YOUR INVENTION</span>' : ''}</div>` : ''}
      <div class="desc">${esc(r.desc)}</div>
      <div class="small"><b>Trigger:</b> ${esc(r.trigger)}</div>
      <div class="eff">${esc(r.effect)}</div>
      ${how ? `<div class="small pen">${how}</div>` : ''}
      ${hypo ? `<div class="hypo">🔬 <b>Hypothesis.</b> True strength unknown until it has fired ${UW.HYPO_TESTS} times (${st.tests || 0} so far). Could be ×0.80 to ×1.25.</div>`
        : st.mult && st.mult !== 1 ? `<div class="small">Field-tested strength: <b>×${st.mult.toFixed(2)}</b>${branch ? ` · <b>${branch}</b>` : ''}</div>` : branch ? `<div class="small"><b>${branch}</b></div>` : ''}
      ${!r.ire && st.total ? '<div class="small muted">Its value comes from non-ire effects, so malice credit undercounts it.</div>' : ''}
      ${lvl >= 3 && !st.branch && !dead ? `<div class="rc-master small"><b>Mastered. Specialize it:</b>
        <button class="tiny" data-act="branch" data-id="${esc(id)}" data-b="refined">Refined (+15 deniability)</button>
        <button class="tiny" data-act="branch" data-id="${esc(id)}" data-b="amplified">Amplified (+25% ire)</button></div>` : ''}
      ${dead ? `<div class="written">${law ? `<b>${esc(law[1])}</b>${esc(law[2])}` : esc(UW.curl(r.written))}</div>` : ''}
      ${banned ? `<div class="mt"><button class="tiny" data-act="loophole" data-id="${esc(id)}" ${S.rp < UW.loopholeCost(S) ? 'disabled' : ''}>Find a loophole (${UW.loopholeCost(S)} RP)</button></div>` : ''}
      <div class="rc-end">
        <dl class="rc-back">${cell('Ire', hypo ? '?' : (r.ire || '–'), 'Anger each time it fires')}${cell('Deny', UW.denyOf(S, id), 'Deniability: higher means less league heat')}${cell('Used', st.total)}${cell('Games', x ? x.games : 0)}${cell('Win %', x && x.games ? (x.wins / x.games).toFixed(3).replace(/^0/, '') : '–')}${cell('Malice', x ? x.malice.toFixed(1) : '0.0', 'Malice runs it has produced')}</dl>
        <div class="rc-next"><span class="bar" aria-hidden="true"><i style="width:${nxt ? Math.round((st.total - prev) / (nxt - prev) * 100) : 100}%"></i></span><span>${dead ? 'On hold while it\'s illegal' : nxt ? `${nxt - st.total} more use${nxt - st.total === 1 ? '' : 's'} to Lv${lvl + 1}` : 'Top level'}</span></div>
        <div class="rc-foot">${st.total ? `<span class="tally-row">${UW.ART.tally(st.total)}</span>` : '<span></span>'}${UW.ART.stickyFor(S, id)}</div>
      </div></div></div>`;
  }

  // =========================================================================
  // Research
  // =========================================================================
  function researchHTML() {
    return `<h2>Research Notebook <span class="muted small">${S.rp} RP available</span></h2>
      <p class="small muted" style="margin-top:-4px">Earn RP from games (+2, +1 per win, +1 per combo), series wins, breaking your nemesis, Film Study and the occasional coach experiment.</p>
      <div class="cork tree"><div class="grid g4">${UW.BRANCHES.map(b => `<div class="branch">
        <h3>${UW.ART.branchIcon(b.id)}${b.name}</h3><div class="small muted blurb">${b.blurb}</div>
        ${UW.RESEARCH.filter(n => n.branch === b.id).map((n, i, L) => {
          const next = L[i + 1], leads = next && next.req.includes(n.id), needs = n.req.filter(r => !S.research[r]).map(r => UW.RESEARCH.find(x => x.id === r).name);
          const done = S.research[n.id];
          const avail = n.req.every(r => S.research[r]);
          return `<div class="node ${done ? 'done' : avail ? '' : 'locked'} ${leads ? 'leads' : ''}">
            ${UW.ART.playArt('lab_' + n.id, 44)}${done ? '' : `<span class="cost">${n.cost} RP</span>`}
            <div class="nm">${n.name}</div>
            <div class="small">${n.desc}</div>
            ${n.unlocks.length ? `<div class="unl">Unlocks: ${n.unlocks.map(r => esc(R(r).name)).join(', ')}</div>` : ''}
            ${needs.length ? `<div class="needs">Needs ${needs.map(esc).join(' and ')} first</div>` : ''}
            ${!done && avail ? `<button class="tiny mt" data-act="research" data-id="${n.id}" ${S.rp < n.cost ? 'disabled' : ''}>Research</button>` : ''}
          </div>`;
        }).join('')}
      </div>`).join('')}</div></div>`;
  }

  // =========================================================================
  // Market
  // =========================================================================


  // =========================================================================
  // League
  // =========================================================================


  // =========================================================================
  // Umpire, clubhouse, career, offseason, achievements
  // =========================================================================
  function umpHTML() {
    const u = UW.umpByName(S.nextUmp);
    if (!u) return '';
    const mem = (S.umps || {})[u.name] || { grudge: 0, games: 0 };
    return `<div class="small mt ump-line">${UW.ART.umpFace(u.name, 40)}<div><b>Tonight's umpire:</b> ${esc(u.name)} — ${esc(u.note)}
      ${mem.games ? ` Worked ${mem.games} of your games.` : ''} ${mem.grudge >= 5 ? `<span class="pen">Grudge ${Math.round(mem.grudge)}</span>${mem.grudge >= 50 ? ' (bigger strike zone for you)' : ''}` : ''}</div></div>`;
  }



  // The card that stops the game (v26): a heading and a picture per kind of decision (ART.ruleArt 'call_<kind>'), an emblem per answer
  const CALLS = {
    pressure: ['Pressure point', { push: 'assault', steady: 'opt_stay', ease: 'cool' }],
    mound: ['Trouble on the mound', { visit: 'opt_visit', stay: 'opt_stay', pen: 'pull' }],
    edge: ['He\'s ready to throw at someone', { push: 'fuse', stew: 'lab_pace', back: 'cool' }],
    bunt: ['Bunt on a no-hitter?', { bunt: 'lab_sacred', swing: 'opt_bat' }],
    agitator: ['Late and close', { send: 'jockey', no: 'opt_bat' }],
    stall: ['Runners in scoring position', { stall: 'lab_pace', pull: 'pull', stay: 'opt_stay' }],
    response: ['They hit one of yours', { take: 'opt_base', hitback: 'opt_plunk', charge: 'opt_fist' }],
    ump: ['The umpire is nearly done with you', { keep: 'jockey', apologize: 'opt_sorry' }],
    homer: ['Gone. Now what?', { admire: 'lab_humiliation', subtle: 'lab_pace', usual: 'lab_humiliation', head: 'hitrun' }],
    rally: ['They\'re in Rally Mode', { ride: 'opt_stay', cool: 'cool', pour: 'opt_gas' }],
    rain: ['Rain delay', { stall: 'opt_tarp', play: 'opt_bat' }],
    showdown: ['Showdown', { take: 'opt_stay', protect: 'opt_bat', sit: 'fuse' }],
    error: ['They booted it', { rub: 'assault', classy: 'opt_tip' }]
  };
  function decisionHTML(q) {
    const [title, icons] = CALLS[q.kind] || ['Your call', {}];
    const text = q.text.replace(/^[^<\w]*(<b>(PRESSURE POINT|TROUBLE ON THE MOUND|SHOWDOWN):<\/b>)?\s*/, ''); // the heading already says it
    return `<div class="decision"><div class="dec-top">${CALLS[q.kind] ? UW.ART.ruleArt('call_' + q.kind, 'call') : ''}<div class="dec-head"><div class="muted small">THE GM'S CALL</div><h3>${UW.print(title)}</h3></div><div class="q">${UW.print(text)}</div></div>
        <div class="opts">${q.options.map((o, i) => `<button data-act="decide" data-id="${o.id}" class="${o.id === q.def ? 'def' : ''}" ${G && G.isReplay ? 'disabled' : ''}>${UW.ART.playArt(icons[o.id] || 'opt_stay', 40)}<b class="ol"><kbd>${i + 1}</kbd> ${UW.print(o.label)}</b><span>${UW.print(o.desc)}</span>${o.odds ? `<em class="odds">${o.odds}</em>` : ''}</button>`).join('')}</div>
      </div>`;
  }

  function hallHTML() {
    const h = UW.hall();
    const day = d => /^\d{4}-\d\d-\d\d$/.test(d || '') ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : String(d || '');
    const ended = x => { const r = String(x.reason || 'retired'); return r.charAt(0).toUpperCase() + r.slice(1); };
    const flags = n => n ? `<div class="gm-flags">${Array(Math.min(n, 3)).fill('<i aria-hidden="true"></i>').join('')}<b>${n} title${n === 1 ? '' : 's'}</b></div>` : '<div class="gm-flags none">No titles</div>';
    return `<h2>Hall of GMs</h2>
      ${h.length ? `<div class="gmhall">${h.slice(0, 12).map(x => `<figure class="gmframe ${/fired/i.test(x.reason || '') ? 'fired' : ''}">
          <div class="gm-pic">${UW.ART.manager(Math.max(0, Math.min(4, Math.floor((x.malice || 0) / 12 + (x.written || 0) * .6))), 96)}</div>
          <figcaption><div class="gm-team">${esc(x.team)}</div><div class="gm-rec">${x.w}–${x.l}</div>${flags(x.titles || 0)}<div class="small">${x.seasons} season${x.seasons === 1 ? '' : 's'} · ${x.written || 0} rule${x.written === 1 ? '' : 's'} written</div><div class="small gm-end">${esc(ended(x))}${x.date ? '<br>' + esc(day(x.date)) : ''}</div></figcaption></figure>`).join('')}</div>
        <details class="mt"><summary class="small">The full record (table)</summary><table><tr><th>Team</th><th>Seasons</th><th>Record</th><th>Titles</th><th>Rules written</th><th>Malice</th><th>How it ended</th></tr>
        ${h.map(x => `<tr><td>${esc(x.team)}<div class="small muted">${UW.PHILOSOPHIES[x.phil] ? UW.PHILOSOPHIES[x.phil].name : ''} · ${(UW.DIFF[x.difficulty] || UW.DIFF.gm).name}</div></td><td class="num">${x.seasons}</td><td>${x.w}-${x.l}</td><td class="num">${x.titles}</td><td class="num">${x.written}</td><td class="num">${x.malice}</td><td>${x.reason === 'fired' ? 'Fired' : 'Retired'} <span class="small muted">${esc(x.date)}</span></td></tr>`).join('')}</table>
</details>`
        : `<div class="gmhall vacant">${Array(4).fill('Reserved').map(n => `<figure class="gmframe"><div class="gm-pic">${UW.ART.vacant(96)}</div><figcaption><div class="gm-team">${n}</div></figcaption></figure>`).join('')}</div>
        <p>No finished careers yet. Get fired, or retire, to hang here.</p>`}
      <div class="mt"><button data-act="closeModal">Close</button></div>`;
  }

  function achievementsHTML() {
    const got = UW.achievements();
    const list = Object.entries(UW.ACHIEVEMENTS), n = list.filter(([id]) => got[id]).length;
    // the trophy case: earned trophies shine under a lamp, the rest are unlit shapes to wonder about
    return `<h2>The trophy case <span class="muted small">${n} of ${list.length}</span></h2>
      <div class="trophycase">${list.map(([id, a]) => `<div class="plaque ${got[id] ? 'got' : ''}">
        <div class="cup">${UW.ART.award(id, !!got[id])}</div>
        <div class="pl-name">${a.name}</div><div class="small">${a.desc}</div>
        ${a.unlocks ? `<div class="small pen">Unlocks: ${UW.ARCHETYPES[a.unlocks].name}</div>` : ''}
        ${got[id] ? `<div class="small muted">${esc(got[id].date)} · ${esc(got[id].team)}</div>` : ''}</div>`).join('')}</div>
      <div class="mt"><button data-act="closeModal">Close</button></div>`;
  }













  function authorHTML() {
    const usable = Object.keys(UW.RULES).filter(id => UW.usable(S, id));
    const mine = Object.keys(S.customRules || {});
    const opts = n => usable.map((id, i) => `<option value="${esc(id)}" ${i === n ? 'selected' : ''}>${esc(R(id).name)}</option>`).join('');
    const short = S.rp < UW.authorCost, full = mine.length >= 3, few = usable.length < 2;
    return `<div class="card mt author"><h3>Invent a rule <span class="muted small">${UW.authorCost} RP · ${mine.length} of 3 invented</span></h3>
      <div class="inv"><div class="inv-pic" id="au-pic">${UW.ART.hybrid(usable[0], usable[1] || usable[0])}</div>
        <div class="inv-form"><p class="small">Combine two rules you know into something new. It fires every time you bat. When the league bans it, they'll have to write your name for it into the rulebook.</p>
          <label><span>Half of this</span><select id="au-a">${opts(0)}</select></label><label><span>Half of that</span><select id="au-b">${opts(1)}</select></label>
          <label class="inv-name"><span>What you'll call it</span><input type="text" id="au-name" placeholder="Name it" maxlength="40"></label>
          <button data-act="author" ${full || few || short ? 'disabled' : ''}>Invent</button>${full ? '<p class="small muted">Your notebook only has room for three.</p>' : few ? '<p class="small muted">You need two rules the league still allows.</p>' : short ? `<p class="small muted">You have ${S.rp} RP.</p>` : ''}</div></div>
      ${mine.length ? `<div class="inv-list">${mine.map(id => `<figure>${UW.ART.ruleArt(id, 'team')}<figcaption>${esc(R(id).name)}</figcaption></figure>`).join('')}</div>` : ''}</div>`;
  }

  const edLook = t => UW.ART.crest(t, 46) + UW.ART.jersey(t, true, 52);
  function editorHTML() {
    return `<h2>League editor</h2><p class="small muted">Rename teams and change their colors. Only this save is affected.</p>
      <div class="edlist">${UW.TEAMS.map(t => `<div class="edrow" data-team="${esc(t.id)}"><span class="ed-look">${edLook(t)}</span><label><span>City</span><input type="text" class="small-input" id="ed-c-${esc(t.id)}" value="${esc(t.city)}"></label>
        <label><span>Name</span><input type="text" class="small-input" id="ed-n-${esc(t.id)}" value="${esc(t.name)}"></label><label class="ed-col"><span>Color</span><input type="color" id="ed-k-${esc(t.id)}" value="${esc(UW.cleanColor(t.color, '#555555'))}"></label></div>`).join('')}</div>
      <div class="mt flexrow"><button data-act="saveeditor">Save</button><button class="ghost" data-act="closeModal">Cancel</button></div>`;
  }

  // One line of the play log (v27): a scorer's mark in the gutter for each batter, and a bar with the running score for each half-inning
  function logRow(e, g) {
    const d = document.createElement('div'), them = e.top === g.home, mark = UW.ART.scoreMark(e); // visitors bat in the top
    d.className = [e.t].concat(mark ? mark[1].split(' ').filter(x => x !== 'them').map(x => 'mk-' + x) : [], them ? 'by-them' : []).join(' ');
    if (mark && d.setAttribute) d.setAttribute('data-m', mark[0]);
    const half = e.t === 'inning' && /^(Top|Bottom) (\S+) — (.+) batting$/.exec(e.text), last = e.t === 'inning' && /^FINAL/.test(e.text);
    if (half || last) { // how the half that just ended went
      const b = g._bar, r = b && (g.line[b.side][b.inn - 1] || 0);
      if (r && b.el.insertAdjacentHTML) b.el.insertAdjacentHTML('beforeend', `<span class="ib-runs">${r} run${r === 1 ? '' : 's'}</span>`);
      g._bar = null;
    }
    if (half) {
      const sum = (side, n) => (g.line[side] || []).slice(0, n).reduce((a, x) => a + (x || 0), 0), away = g.home ? 'them' : 'us', home = g.home ? 'us' : 'them';
      const code = side => esc(UW.ART.code(side === 'us' ? S.teamName : `${g.T.city} ${g.T.name}`));
      d.innerHTML = `${UW.ART.crest(them ? g.T : { id: 'us', name: String(S.teamName).split(' ').pop(), city: S.teamName, color: '#b8241b' }, 22)}<b>${half[1]} ${half[2]}</b><small>${esc(half[3])} batting</small><span class="ib-score">${code(away)} ${sum(away, e.top ? e.inn - 1 : e.inn)} · ${code(home)} ${sum(home, e.inn - 1)}</span>`;
      g._bar = { el: d, side: them ? 'them' : 'us', inn: e.inn };
    } else {
      if (e.t === 'inning') d.className += last ? ' last' : ' first';
      d.innerHTML = UW.print(e.text).replace(/^(Umpire|Scouting note|Starting|Opposing manager|Weather):/, '<span class="lbl">$1</span>'); // engine text is generated from our own data
    }
    return d;
  }

  const HANDLES = ['@DugoutDiaries', '@BleacherCreature', '@StatsNerd88', '@OldSchoolOscar', '@DirtbagFaithful', '@UmpWatch', '@TradPurist', '@HotDogHank'];
  function feedFor(e) {
    const el = document.getElementById('feed');
    if (!el || !G || UW.isOff(S, 'feed')) return;
    const t = e.text.replace(/<[^>]+>/g, '');
    let post = null;
    if (e.t === 'hr') post = ['this is the most disrespectful home run I have ever seen and I love it', 'GONE. the pitcher is staring at the dugout. he knows.'];
    else if (e.t === 'big' && /EJECTED|tossed/i.test(t)) post = ['EJECTED LMAOOO', 'this umpire has had ENOUGH', 'the ejection count for this team is a public health issue'];
    else if (e.t === 'big' && /BENCHES CLEAR|CHARGES/i.test(t)) post = ['BENCHES CLEARING 🥊🥊🥊', 'a relief pitcher just ran 300 feet to stand near a fight'];
    else if (e.t === 'combo') post = ['wait they have NAMES for these??', 'someone leak the rest of this notebook immediately'];
    else if (e.t === 'rule' && Math.random() < 0.25) post = ['this is bush league and I can\'t look away', 'the unwritten rules are being rewritten in real time', 'my grandfather is screaming at the TV'];
    else if (e.t === 'hrthem' && Math.random() < 0.5) post = ['karma', 'they had that coming'];
    if (!post) return;
    const fc = document.getElementById('feedcard'); if (fc) fc.hidden = false; // the card appears with its first reaction
    const d = document.createElement('div');
    d.className = 'post';
    const who = UW.util.pick(HANDLES);
    d.innerHTML = `${UW.ART.fan(who)}<div><b>${who}</b><small>${e.top ? 'top' : 'bottom'} of the ${UW.util.ordinal(e.inn)}</small><p>${esc(UW.util.pick(post))}</p></div>`;
    el.insertBefore(d, el.firstChild);
    while (el.childNodes && el.childNodes.length > 6) el.removeChild(el.lastChild);
  }

  const TUTORIAL = [
    'Welcome to your first game. This is the <b>scoreboard</b>. Your job is not to win at baseball — it\'s to make their pitcher <b>lose his mind</b>.',
    'This is their <b>pitcher\'s face</b>. Watch the <b>Ire</b> meter rise as your rules fire, and his <b>Composure</b> fall. Below 75 composure, he starts walking people and hanging pitches.',
    'Every run you get because he was rattled is a <b>malice run</b>. That\'s your score. It pops up gold when it happens.',
    'These are your levers. <b>Your call</b>: three plays, each usable once a game, at the top of your half-inning. Then <b>Coach\'s signals</b> and <b>Manage</b>. When the game pauses with a decision, the numbers are the odds. Ready? Play ball.'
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
    el.innerHTML = `<div class="coach-bubble" role="dialog" aria-label="Coach">${UW.ART.character('coach', 'smug', 72)}<div><div class="cb-top">Coach<span class="cb-dots" role="img" aria-label="Step ${tutStep + 1} of ${TUTORIAL.length}">${TUTORIAL.map((_, i) => `<i class="${i <= tutStep ? 'on' : ''}"></i>`).join('')}</span></div><p>${TUTORIAL[tutStep]}</p><div class="mt cb-btns"><button class="tiny" data-act="coachnext">${tutStep === TUTORIAL.length - 1 ? 'Play ball →' : 'Next →'}</button> <button class="tiny ghost" data-act="coachskip">Skip tutorial</button></div></div></div>`;
  }

  // =========================================================================
  // Live game
  // =========================================================================
  function renderGameShell() {
    G._lastIre = G.oppP.ire; G._lastStep = -1; G._lastLi = G.li;
    app.innerHTML = `<div class="hdr"><div class="team">${esc(S.teamName)} ${G.home ? 'vs' : 'at'} ${esc(G.T.city)} ${esc(G.T.name)}
        <small>${G.isReplay ? 'Replay · ' : ''}${G.S.phase === 'playoffs' ? UW.roundName(G.S) : `Game ${G.S.day + 1} · Series game ${UW.seriesInfo(G.S).game} of 3`} · Umpire ${esc(G.ump.name)}</small></div></div>
      <div class="game mt">
        <div class="scoreboard" id="sb"></div>
        <div class="sr-only" id="bcast-say" aria-live="polite"></div>
        <div class="card bcastcard"><canvas id="bcast" width="960" height="400" role="img" aria-label="Broadcast view of the field"></canvas>
          <div class="photobar" id="photobar" hidden role="toolbar" aria-label="Photo mode"><span class="pb-set"><b>Zoom</b>
            <button class="tiny ghost" data-act="pz" data-d="-1" aria-label="Zoom out">−</button><button class="tiny ghost" data-act="pz" data-d="1" aria-label="Zoom in">+</button></span><span class="pb-set"><b>Move</b>
            <button class="tiny ghost" data-act="pm" data-x="40" data-y="0" aria-label="Pan left">←</button><button class="tiny ghost" data-act="pm" data-x="-40" data-y="0" aria-label="Pan right">→</button>
            <button class="tiny ghost" data-act="pm" data-x="0" data-y="30" aria-label="Pan up">↑</button><button class="tiny ghost" data-act="pm" data-x="0" data-y="-30" aria-label="Pan down">↓</button></span>
            <span class="pb-set right"><button class="tiny red" data-act="psave">Save photo</button><button class="tiny ghost" data-act="pexit">Done</button></div></div>
        <div class="clipboard">
          <div class="card fieldcard"><div id="fieldsvg"></div></div>
          <div class="card dossier mt" id="dos"></div>
          <div class="card mt" id="fld"></div>
          <div class="card mt" id="sig"></div>
        </div>
        <div class="gamemain">
          <div class="ctl" id="ctl"></div>
          <div id="flash" class="flash" aria-live="polite"></div><div id="malpop" class="malpop"></div>
          <div id="dec"></div>
          <div class="log" id="log" role="log" aria-live="${narrate ? 'polite' : 'off'}"></div>
          <div class="card mt feedcard" id="feedcard" hidden><h3>#Unwritten <span class="muted small">live reactions</span></h3><div id="feed" class="feed"></div></div>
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
    const nm = side => { const full = side === 'us' ? S.teamName : `${g.T.city} ${g.T.name}`, shown = side === 'us' ? esc(S.teamName) : esc(g.T.name); return `<span class="full">${shown}</span><abbr class="code" title="${esc(full)}">${esc(UW.ART.code(full))}</abbr>`; };
    const cell = (side, i) => {
      const v = g.line[side][i];
      if (v !== undefined) return v;
      if (g.done && side === home && i === innings - 1 && i >= 8 && !g.events.some(e => e.type === 'rainCalled')) return 'X';
      return '';
    };
    G._prevCells = G._prevCells || {};
    const cellHTML = (side, i) => { const v = cell(side, i), k = side + i, ch = v !== '' && G._prevCells[k] !== undefined && G._prevCells[k] !== v; G._prevCells[k] = v; return v === '' ? '' : `<span class="cellv ${ch ? 'flip' : ''}">${v}</span>`; };
    const gone = i => (i < innings - 9 ? ' early' : ''); // a small board has room for nine: extra innings push the first ones off
    const row = side => `<tr><td class="tm">${nm(side)}</td>${Array.from({ length: innings }, (_, i) => `<td class="in${gone(i)}">${cellHTML(side, i)}</td>`).join('')}
      <td class="r">${g.score[side]}</td><td>${g.hits[side]}</td><td>${g.errs[side]}</td></tr>`;
    const B = g.bases;
    document.getElementById('sb').innerHTML = `<table><tr><th></th>${Array.from({ length: innings }, (_, i) => `<th class="in${gone(i)}">${i + 1}</th>`).join('')}<th>R</th><th>H</th><th>E</th></tr>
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
    document.getElementById('dos').innerHTML = `<div class="dos-head">${UW.ART.moodFace(P, P.ire, P.comp, 70, g.T.color)}<div><div class="muted small">OPPOSING PITCHER${P.starter ? '' : ' (RELIEF)'}${P.starter && sp.nemesis ? ' · <span class="pen">NEMESIS</span>' : ''}</div>
      <div class="nm">${esc(P.name)}${P.nick && !P.name.includes(P.nick) ? ` <span class="nick">“${esc(P.nick)}”</span>` : ''}</div>
      <div class="mood">${moodOf(P.ire)}</div></div></div>
      ${view !== 'broadcast' ? `<div class="gauge-wrap">${UW.ART.gauge(P.ire, P.comp, 150)}</div>` : ''}
      ${meter('Ire', P.ire, 'ire', P.ire >= 26 ? 'may retaliate' : '')}
      ${meter('Composure', P.comp, 'comp', P.comp < 25 ? 'cracking' : P.comp < 75 ? 'leaking runs' : '')}
      <div class="small muted">Batters faced ${P.bf}/${P.stamina}${P.starter ? (knownHot.length ? ' · Triggers: ' + knownHot.join(', ') : sp.scouted ? ' · No known triggers' : ' · Unscouted') : ''}</div>`;

    const umpPct = g.ump.hostile ? 0 : g.ump.pat / g.ump.max * 100;
    document.getElementById('fld').innerHTML = `<div class="flexrow" style="flex-wrap:nowrap;margin-bottom:4px">${UW.ART.umpFace(g.ump.name, 46, g.ump.hostile ? 5 : umpPct)}<div class="small"><b>${esc(g.ump.name)}</b><br><span class="muted">${g.ump.hostile ? 'Hostile.' : umpPct < 40 ? 'Losing patience.' : 'Tolerating you.'}</span></div></div>
      ${meter(g.T.name + ' tilt', g.tilt, 'tilt', g.rally ? 'RALLY MODE' : g.tilt >= 50 ? 'pressing' : '')}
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
      </div>
      <div class="ourarm"><div class="muted small">Your pitcher</div>
        <div class="flexrow" style="flex-wrap:nowrap">${UW.ART.moodFace(g.ourP.src || g.ourP, 0, g.ourP.comp, 46, '#b8241b')}<div class="small"><b>${esc(g.ourP.name)}</b><br><span class="muted">${g.ourP.starter ? `Batters faced ${g.ourP.bf}/${g.ourP.stamina}` : 'In relief'}</span></div></div>
        ${meter('Composure', g.ourP.comp, 'comp', g.ourP.comp < g.ourP.base - 8 ? 'rattled' : '')}</div>`;

    const callOpen = Object.keys(UW.PLAYS).some(id => UW.Game.canCall(g, id)), callsLeft = Object.keys(UW.PLAYS).filter(id => !(g.playsUsed || {})[id]).length;
    document.getElementById('sig').innerHTML = `<h3>Your call <span class="muted small">top of your half-inning, once each</span></h3>
      <div class="small ${callOpen ? 'pen' : 'muted'}" style="margin:-2px 0 6px">${g.done ? 'Game over.' : callOpen ? 'Open now: pick one before the first pitch.' : callsLeft ? `Opens at the top of your next half-inning (${callsLeft} left).` : 'All used this game.'}</div>
      <div class="calls">${Object.entries(UW.PLAYS).map(([id, p]) => { const used = (g.playsUsed || {})[id]; return `<button class="${g.halfPlay === id ? 'on' : ''} ${used ? 'used' : ''}" data-act="call" data-id="${id}" title="${esc(p.desc)}" ${UW.Game.canCall(g, id) && !g.isReplay ? '' : 'disabled'}>${UW.ART.playArt(id, 38)}<b>${p.name}</b>${used ? `<small>${g.halfPlay === id ? 'On now' : 'Used'}</small>` : ''}</button>`; }).join('')}</div>
      <h3 class="mt">Coach's signals <span class="muted small">${g.signals} left</span></h3>
      <div class="signals">${Object.entries(UW.SIGNALS).map(([id, s]) => `<button data-act="signal" data-id="${id}" ${g.signals <= 0 || g.done || g.isReplay ? 'disabled' : ''}>${UW.ART.playArt(id, 36)}<b>${s.name}</b><span>${s.desc}</span></button>`).join('')}</div>
      <h3 class="mt">Manage</h3>
      <div class="manage">${Object.entries(UW.MANAGE).map(([id, x]) => { const ok = !g.isReplay && UW.Game.canManage(g, id); return `<button data-act="manage" data-id="${id}" title="${esc(x.desc)}" ${ok ? '' : 'disabled'}>${UW.ART.playArt(id, 28)}<b>${x.name}</b>${x.when ? `<span>${x.when[0].toUpperCase() + x.when.slice(1)}</span>` : ''}</button>`; }).join('')}</div>
      ${g.weather && g.weather !== 'clear' ? `<div class="small muted mt">☁ ${UW.WEATHER[g.weather].label}</div>` : ''}`;

    const ctlNew = setHTML(document.getElementById('ctl'), g.isReplay && g.done
      ? `<button class="big" data-act="closereplay">End replay ←</button>`
      : g.done && !g.pending
      ? `<button class="big red" data-act="postgame">Postgame report →</button>`
      : `<button data-act="pause" class="${paused ? 'on' : ''}">${paused ? '▶ Resume' : '❚❚ Pause'}</button>
         <span class="seg" role="group" aria-label="Speed">${Object.keys(SPEEDS).map(s => `<button class="ghost ${speed === s ? 'on' : ''}" data-act="speed" data-s="${s}">${s}</button>`).join('')}</span>
         <button class="ghost" data-act="step">Step</button>
         ${g.isReplay ? '' : `<label class="small auto"><input type="checkbox" data-act="auto" ${autoDecide ? 'checked' : ''}> auto-decide</label>`}
         <button class="ghost tiny" data-act="sound">${UW.FX.soundOn ? '🔊' : '🔈'}</button>
         <button class="ghost tiny ${focusOn() ? 'on' : ''}" data-act="focus" title="Focus: just the game, the controls and the decision">Focus</button>
         ${view === 'broadcast' ? `<button class="ghost tiny" data-act="photo" title="Photo mode: hold the frame, hide the graphics, save a PNG">${UW.ART.ui('download', 13)} Photo</button>` : ''}
         ${g.isReplay ? '<button class="ghost right" data-act="closereplay">End replay</button>' : ''}
         <button class="ghost ${g.isReplay ? '' : 'right'}" data-act="simend">Sim to end</button>`);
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
    if (ctlNew) UW.ART.iconizeDOM(document.getElementById('ctl')); UW.ART.iconizeDOM(document.getElementById('sig'));
    if (g.pending) tip('decision', 'The numbers under each option are the odds. Press 1–3 to choose.');
    const gameEl = app.querySelector('.game');
    if (gameEl) gameEl.classList.toggle('tense', !!g.pending);
    const dec = document.getElementById('dec');
    dec.setAttribute('aria-live', 'assertive');
    setHTML(dec, g.pending ? decisionHTML(g.pending) : ''); // announced once, not on every redraw

    const logEl = document.getElementById('log');
    if (!logEl._wired) { logEl._wired = true; G._stick = true; if (logEl.addEventListener) logEl.addEventListener('scroll', () => { if (G) G._stick = logEl.scrollHeight - logEl.scrollTop - logEl.clientHeight < 50; }); }
    const atBottom = G._stick !== false;
    for (; G._shown < g.log.length; G._shown++) {
      const e = g.log[G._shown];
      logEl.appendChild(logRow(e, g));
      feedFor(e);
      if (G._fxReady) UW.FX.onLog(e, document.getElementById('fieldsvg'));
    }
    G._fxReady = true;
    UW.FX.field(document.getElementById('fieldsvg'), g, g.home ? S.teamName.split(' ').pop() : g.T.name);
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
          const first = !g.isReplay && (S.phase === 'playoffs' ? S.playoff.w + S.playoff.l === 0 : UW.seriesInfo(S).game === 1);
          if (first && !g.isReplay) {
            const them = S.standings[g.T.id] || { w: 0, l: 0 }, us = S.standings.us;
            G._tapeUntil = Date.now() + 4600;
            UW.FX.play('sting');
            UW.BCAST.event('tape', { title: S.phase === 'playoffs' ? `${UW.roundName(S).toUpperCase()} · GAME 1` : 'SERIES OPENER · TALE OF THE TAPE',
              nameA: S.teamName, recA: `${us.w}-${us.l}`, colorA: '#8f1d16', gmA: UW.ART.manager(UW.ART.managerLevel(S), 60), gmNameA: 'Your GM',
              gmB: g.mgr ? UW.ART.managerBust(g.mgr.name, g.T.color, 60) : '', gmNameB: g.mgr ? UW.curl(g.mgr.name) : '', crestA: UW.ART.crest({ id: 'us', name: S.teamName.split(' ').pop(), city: S.teamName, color: '#b8241b' }, 96),
              nameB: `${g.T.city} ${g.T.name}`, recB: `${them.w}-${them.l}`, colorB: UW.BCAST.clash(g.T.color || '#25508f', '#b8241b') ? '#2c3445' : (g.T.color || '#25508f'), crestB: UW.ART.crest(g.T, 96), rivalry: (S.opps[g.T.id] || {}).rivalry || 0 });
          }
        }
        const ace = g.oppStarter;
        if (ace.ace && g.oppP.starter && !G._aceShown && !(G._tapeUntil && Date.now() < G._tapeUntil)) { G._aceShown = true; UW.BCAST.event('card', { title: `${ace.name}`, sub: `“${ace.nick}” — ace`, body: ace.bio }); }
      }
    }
    if (view === 'broadcast' && g.done && !G._endFx) { G._endFx = true; if (g.win && g.home && !g.top && !g.events.some(e => e.type === 'rainCalled')) { UW.BCAST.event('walkoff'); UW.FX.play('organ'); buzz([30, 30, 30, 30, 80]); } }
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
    if (G && view === 'broadcast') UW.BCAST.event('note', { text }); // in the game, the note is pinned in the broadcast
    else toast('💡 ' + text);
  }

  // One step. In a replay it also gives the recorded answer to a waiting decision, or the usual one if none was kept.
  function stepOnce() {
    UW.Game.step(G);
    if (G.isReplay && G.pending && !(G.replay || []).some(r => r.type === 'decide' && r.n <= G.stepN)) UW.Game.decide(G, G.pending.def);
  }
  function startTimer() {
    stopTimer();
    const tick = () => {
      timer = null;
      if (!G) return;
      if (paused || (G.pending && !G.isReplay)) { timer = setTimeout(tick, 150); return; }
      const before = G.log.length;
      stepOnce();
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
    G = null; ironSnap = null;
    proj = null; assistantLog = [];
    persist();
    if (lastReplay) lastReplay.rep = rep; // ending a replay comes back to this page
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

  if (UW.BCAST) UW.BCAST.onclip = () => { const el = document.getElementById('clips'); if (el && modal && modal.type === 'post' && S) el.innerHTML = clipsHTML(`${S.season || 1}-${S.day}-${S.cid}`); };

  function startReel() {
    const v = document.querySelector && document.querySelector('.reel-player');
    if (!v || v._reel) return;
    v._reel = true;
    let i = 0; const L = JSON.parse(v.dataset.reel || '[]'), cap = document.querySelector('.reel-cap');
    const go = () => { const c = L[i % L.length]; v.src = c.u; if (cap) cap.textContent = `Game ${c.g} · ${c.l}`; v.play && v.play().catch(() => {}); i++; };
    v.addEventListener('ended', go); go();
  }

  // A dialog takes the keyboard when it opens, keeps it while it's up, and gives it back when it closes (v28).
  let dialogType = null, focusBack = null;
  function renderModal() {
    const inside = modalRoot.contains && modalRoot.contains(document.activeElement) ? focusSel() : null, was = dialogType;
    if (modal && !was) focusBack = focusSel();
    drawModal();
    const dlg = modalRoot.querySelector ? modalRoot.querySelector('.modal') : null;
    dialogType = modal ? modal.type : null;
    app.inert = !!modal; // the page behind can't be reached until the dialog is dealt with
    if (dlg && dlg.focus) {
      const h = dlg.querySelector('h1, h2, h3, .masthead, .pv-team'), name = h ? h.textContent.replace(/[^\p{L}\p{N}\p{P}\s]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 80) : '';
      dlg.setAttribute('aria-label', name || 'Message'); dlg.setAttribute('tabindex', '-1');
      if (was !== modal.type || !focusOnSel(modalRoot, inside)) dlg.focus({ preventScroll: true });
    } else if (!modal && was) { focusOnSel(app, focusBack); focusBack = null; }
  }
  function drawModal() {
    if (!modal) { modalRoot.innerHTML = ''; return; }
    let body = '';
    if (modal.type === 'intro') body = introHTML();
    if (modal.type === 'post') body = postHTML(modal.rep);
    if (modal.type === 'event' || modal.type === 'briefing') body = S ? briefingHTML() : '';
    if (modal.type === 'settings') body = settingsHTML();
    if (modal.type === 'styleguide') body = styleGuideHTML();
    if (modal.type === 'pcard') body = playerCardHTML(modal.id);
    if (modal.type === 'papers') body = `<div class="masthead">THE DAILY BOX SCORE <span>ALL THE NEWS ABOUT YOU</span></div>${(S.headlines || []).slice(0, 12).map((h, i) => i === 0 ? `<div class="frontpage"><div class="photo">${UW.ART.newsPhoto(UW.ART.photoKind(h.text, S.teamName))}</div><div><div class="big-head">${headlineHTML(h.text)}</div></div></div>` : `<div class="paper-clip"><span class="small muted">G${h.day + 1}</span> ${headlineHTML(h.text)}</div>`).join('') || '<p class="pen">Nothing about you yet. Enjoy it.</p>'}<div class="mt"><button data-act="closeModal">Fold the paper</button></div>`;
    if (modal.type === 'fax') body = `<h2>📠 League notices</h2>${!S.investigation && !UW.modsOf(S).length ? `<div class="faxidle">${UW.ART.fax(200)}<p class="pen">The fax machine is quiet. Suspiciously quiet.</p></div>`
      : `<div class="faxwin">${UW.ART.fax(220).replace('NO NEWS', 'NOTICE')}<div class="faxroll">${S.investigation ? `<div class="faxsheet case">${UW.ART.exhibit('hearing', {})}<div><b>Under investigation</b><br>The league is looking into ${esc(R(S.investigation.rule).name)}.</div></div>` : ''}${UW.modsOf(S).map(m => { const n = m.until - S.day; return `<div class="faxsheet"><div>${esc(m.text)}<div class="small">${m.permanent ? 'Permanent' : `${n} game${n === 1 ? '' : 's'} left`}</div></div></div>`; }).join('')}</div></div>`}<div class="small muted mt">Rules written because of you: ${S.written.length}</div><div class="mt"><button data-act="closeModal">Close</button></div>`;
    if (modal.type === 'exhibition') body = exhibitionHTML();
    if (modal.type === 'savecode') body = saveCodeHTML();
    if (!body && modal.type === 'event') { modal = null; modalRoot.innerHTML = ''; return; }
    if (modal.type === 'achievements') body = achievementsHTML();
    if (modal.type === 'previously' && S) { const st = S.standings.us; body = `<div class="previously">${UW.ART.crest({ id: 'us', name: String(S.teamName).split(' ').pop(), city: S.teamName, color: '#b8241b' }, 72)}<div class="pv-kicker">Previously, on</div><div class="pv-team">${esc(S.teamName)}</div>
      <div class="pv-line">Season ${S.season || 1} · <b>${st.w}-${st.l}</b> · ${S.malice.toFixed(1)} malice runs · heat ${Math.round(S.heat)} · ${S.written.length} rule${S.written.length === 1 ? '' : 's'} written about you</div>
      <ol class="pv-heads">${S.headlines.slice(0, 3).map((h, i) => `<li><span class="pv-shot" aria-hidden="true">${UW.ART.photoCrop(UW.ART.photoKind(h.text, S.teamName), i)}</span><span><span class="d">Game ${h.day + 1}</span>${headlineHTML(h.text)}</span></li>`).join('')}</ol>
      <button class="big red" data-act="closeModal">Previously is over. Continue →</button></div>`; }
    if (modal.type === 'yearbook') body = `<h2>The yearbook</h2>${UW.ART.yearbook(S)}<div class="mt flexrow"><button data-act="closeModal">Close the yearbook</button><button class="ghost" data-act="print">Print it</button></div>`;
    if (modal.type === 'hall') body = hallHTML();
    if (modal.type === 'editor') body = editorHTML();
    if (modal.type === 'report') body = `<div class="winhead">${UW.ART.playArt('analyst', 60)}<div><h2>Playtest report</h2><p class="small muted">Everything here stays on this computer. Copy it and send it to whoever is tuning the game.</p></div></div>
      <textarea class="report" readonly>${esc(UW.playReport())}</textarea>
      <div class="mt flexrow"><button data-act="copyreport">Copy</button><button class="ghost" data-act="clearreport">Clear log</button><button class="ghost" data-act="closeModal">Close</button></div>`;
    const news = modal.type === 'post' || modal.type === 'papers';
    const pc = document.querySelector && document.querySelector('.phasecard'); if (pc && pc.remove) pc.remove(); // whatever you open goes on top
    modalRoot.innerHTML = `<div class="modal-bg"><div class="modal ${news ? 'news' : ''} ${modal.type === 'intro' ? 'intro' : ''} m-${modal.type}" role="dialog" aria-modal="true" ${news && S ? `style="${UW.ART.wear(S)}"` : ''}>${body}</div></div>`;
    typeHeadlines(modalRoot);
    if (modal.type === 'post' && modal.rep && modal.rep.ban && !modal.rep._gavel) { modal.rep._gavel = true; setTimeout(() => UW.FX.play('gavel'), 420); }
  }



  function briefingHTML() {
    const evs = S.events;
    const title = S.phase === 'playoffs' ? 'Playoff briefing' : `Morning briefing — Game ${S.day + 1}`;
    return `<div class="muted small">${esc(S.teamName.toUpperCase())} · FRONT OFFICE</div><h2>☕ ${title}</h2>
      ${assistantLog.length ? `<div class="paper-clip small"><b>Your assistant handled:</b><br>${assistantLog.map(m => esc(UW.curl(m))).join('<br>')}</div>` : ''}
      ${briefingLog.length ? `<div class="small mt">${briefingLog.map(m => `✔ ${UW.print(m)}`).join('<br>')}</div>` : ''}
      ${evs.map((ev, i) => { const E = UW.EVENTS[ev.type], c = ev.ctx || {}; return `<div class="brief-item">
        <div class="small muted">${({ hearing: 'LEAGUE OFFICE', hearing2: 'LEAGUE OFFICE', story: 'STORY', storyEnd: 'STORY', draft: 'SERIES PREP', presser: 'PRESS', unlock: 'COACH', identity: 'COACH', crisis: 'CRISIS', dynasty: 'OWNER' })[ev.type] || 'CLUBHOUSE'}</div>
        <div class="who">${(([who, ex]) => UW.ART.portrait(who, ex, UW.ART.poseFor(ev.type), 84))(UW.ART.speakerFor(ev.type))}${UW.ART.exhibit(ev.type, c)}</div><div>
        <h3>${UW.print(E.title(S, c))}</h3><div class="small">${UW.print(E.text(S, c))}</div>
        <div class="opts mt">${E.options(S, c).map(o => `<button data-act="bevent" data-i="${i}" data-id="${o.id}" ${o.disabled ? 'disabled' : ''}>${UW.print(o.label)}${o.desc ? `<span>${UW.print(o.desc)}</span>` : ''}</button>`).join('')}</div></div></div>`; }).join('')}
      ${evs.length ? '' : '<div class="mt"><button class="big" data-act="closeModal">To the office →</button></div>'}`;
  }

  function playerCardHTML(pid) {
    const p = UW.allPlayers(S).find(x => x.id === pid);
    if (!p) return '';
    const st = p.stats, avg = st.pa - st.bb > 0 ? (st.h / (st.pa - st.bb)).toFixed(3).replace(/^0/, '') : '.000';
    const bat = p.kind === 'bat';
    return `<div class="bcard-wrap">
      <div class="bcard front"><div class="bcard-photo">${UW.ART.cardPhoto(p, { cap: '#c2281d', jersey: '#b8241b' })}</div>
        <div class="bcard-name">${esc(p.name)}</div><div class="bcard-pos">${bat ? p.pos : 'PITCHER'} · ${esc(S.teamName)}</div>
        <div class="bcard-arch">${UW.ARCHETYPES[p.arch].name}</div></div>
      <div class="bcard back"><div class="bback-head">${UW.ART.archArt(p.arch, 46)}<div><h3>${esc(p.name)}</h3><div class="small">Age ${p.age} · ${U.money(p.salary || 0)} a year · ${p.years} year${p.years === 1 ? '' : 's'} left</div></div></div>
        <div class="ratings">${(bat ? [['Contact', p.contact], ['Power', p.power], ['Speed', p.speed]] : [['Stuff', p.stuff], ['Control', p.control], ['Stamina', p.stamina * (p.stamina <= 40 ? 2.5 : 1), p.stamina]]).concat([['Mood', p.mood]]).map(([k, v, shown]) => `<span>${k}</span><i><u class="${k === 'Mood' ? 'md' : ''}" style="width:${U.clamp(v, 0, 100).toFixed(0)}%"></u></i><b>${Math.round(shown === undefined ? v : shown)}</b>`).join('')}</div>
        ${bat ? `<table class="box mt"><tr><th>G</th><th>PA</th><th>AVG</th><th>HR</th><th>BB</th><th>K</th><th>IRE</th></tr>
        <tr><td class="num">${st.g}</td><td class="num">${st.pa}</td><td class="num">${avg}</td><td class="num">${st.hr}</td><td class="num">${st.bb}</td><td class="num">${st.k}</td><td class="num">${Math.round(st.ire)}</td></tr></table>` : ''}
        <div class="bback-rules">${p.rules.length ? p.rules.map(r => `<figure>${UW.ART.ruleArt(r, R(r).kind)}<figcaption>${esc(R(r).name)}</figcaption></figure>`).join('') : '<span class="small">No rules assigned. Give this player one in the Game Plan.</span>'}</div>
        <div class="small">Career rule uses: <b>${p.careerTrig || 0}</b></div>
        <div class="pen mt">${esc(archText(p))}</div></div></div>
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
      <h3 class="mt">Team kits</h3><div class="sg-kits">${UW.TEAMS.map(t => `<div class="sg-kit" style="--tc:${esc(UW.cleanColor(t.color, '#555555'))}">${UW.ART.crest(t, 40)}${UW.ART.jersey(t, true, 64)}${UW.ART.jersey(t, false, 64)}<div class="sg-kit-name" style="font-family:${UW.ART.letterFont(t.id)}">${esc(t.name)}</div><div class="small muted">${esc((UW.KITS[t.id] || {}).motto || '')}</div><div class="sg-board" style="background:${((UW.KITS[t.id] || {}).board || {}).bg || '#0c140e'};color:${((UW.KITS[t.id] || {}).board || {}).ink || '#e3ae2a'}">▲ 7 · 2 OUT</div></div>`).join('')}</div>
      <h3 class="mt">The papers</h3><div class="sg-papers">${[['broadsheet', 'THE DAILY BOX SCORE', 'Wins, mostly clean'], ['tabloid', 'THE DAILY SCREAMER', 'Incidents, bans, big ire'], ['rival', 'THE GRANITE CITY COURIER', 'Losses to a team that hates you']].map(([k, n, w]) => `<div class="paper paper-${k} sg-paper"><div class="masthead"><span class="mh-name">${n}</span></div><div class="big-head">Headline sample</div><div class="small">${w}</div></div>`).join('')}</div>
      <div class="grid g3 mt">${['brawl', 'batflip', 'ejection', 'bunt', 'gavel', 'trophy'].map(k => `<div class="frontpage" style="display:block"><div class="photo">${UW.ART.newsPhoto(k)}</div><div class="small">${k}</div></div>`).join('')}</div>
      <div class="mt"><button data-act="closeModal">Close</button></div>`;
  }

  function settingsHTML() {
    const off = (S && S.settings && S.settings.off) || {};
    const A = (S && S.assistant) || {};
    return `<h2>⚙ Settings</h2>
      ${S ? `<div class="setgrid"><section class="setcard full"><h3>Systems <span class="muted small">turn off what you don't enjoy (this save)</span></h3>
        <div class="toggles">${Object.entries(UW.TOGGLES).map(([k, n]) => `<label><input type="checkbox" data-act="toggle" data-id="${k}" ${off[k] ? '' : 'checked'}> ${n}</label>`).join('')}</div>
        </section><section class="setcard full"><h3>Assistant GM</h3><div class="toggles">
        <label class="span"><input type="checkbox" data-act="assist" data-id="on" ${A.on ? 'checked' : ''}> Let the assistant spend office actions and answer routine events</label>
        <label><input type="checkbox" data-act="assist" data-id="scout" ${A.scout !== false ? 'checked' : ''}> Assistant scouts first</label>
        <label><input type="checkbox" data-act="assist" data-id="daily" ${A.daily !== false ? 'checked' : ''}> Uses the daily opportunity</label></div></section></div>` : ''}
      ${(() => {
        // grouped switches: each row says what it is, what it does, and whether it's on
        const sw = (act, on, label, desc, attrs) => `<div class="setrow"><div><div class="sr-label">${label}</div>${desc ? `<div class="small muted">${desc}</div>` : ''}</div>
          <button class="switch ${on ? 'on' : ''}" data-act="${act}" ${attrs || ''} role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${label}"><i></i></button></div>`;
        const pick = (act, val, label, desc, attrs) => `<div class="setrow"><div><div class="sr-label">${label}</div>${desc ? `<div class="small muted">${desc}</div>` : ''}</div><button class="ghost tiny" data-act="${act}" ${attrs || ''}>${val}</button></div>`;
        return `<div class="setgrid mt">
          <section class="setcard wide"><h3>Sound</h3>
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
      <div class="paperpick">${Object.entries(UW.COSMETICS).map(([id, c]) => { const open = UW.challengesDone() >= c.need, on = UW.cosmetic() === id; return `<button class="${on ? 'on' : ''}" data-act="paper" data-id="${id}" aria-pressed="${on}" ${open ? '' : 'disabled'}><i class="sheet sw-${id}">${open ? '' : UW.ART.ui('lock', 20)}</i><b>${c.name}</b><span class="small">${on ? 'In use' : open ? 'Unlocked' : `${c.need} challenge${c.need > 1 ? 's' : ''}`}</span></button>`; }).join('')}</div>
      <h3 class="mt">Saves</h3>
      <div class="small muted">Saves live in this browser. Clearing site data deletes them, so keep a backup.</div>
      <div class="flexrow mt">${S ? '<button class="ghost tiny" data-act="exportsave">Export save code</button>' : ''}<button class="ghost tiny" data-act="backup">Download a backup (everything)</button>
        <label class="ghost tiny filebtn">Restore a backup<input type="file" accept="application/json,.json" data-chg="restore" hidden></label></div>
      ${(() => { const bk = UW.autosaves(UW.slot); return bk.length ? `<div class="small mt">Earlier autosaves of slot ${UW.slot}: ${bk.map(b => `<button class="ghost tiny" data-act="autosave" data-i="${b.i}" title="${new Date(b.at).toLocaleString()}">${esc(b.label)}</button>`).join(' ')}</div>` : ''; })()}
      <div class="small muted mt">Keys: <kbd>P</kbd> play ball · <kbd>Space</kbd> pause · <kbd>S</kbd> step · <kbd>1</kbd>–<kbd>3</kbd> decide · <kbd>Esc</kbd> close</div>
      <div class="mt"><button data-act="closeModal">Done</button></div>`;
  }

  function exhibitionHTML() {
    const card = (team, name) => `<div class="exkit">${UW.ART.jersey(team, true, 104)}${UW.ART.crest(team, 46)}</div><b>${esc(name)}</b>`, foe = UW.BASE_TEAMS.find(t => t.id === exhib.opp) || UW.BASE_TEAMS[0];
    return `<h2>⚡ Exhibition</h2><p class="small muted">One game. No career, no consequences, nothing saved.</p>
      <div class="exposter"><div class="tn-sky" aria-hidden="true">${UW.ART.skyline(foe)}</div><div class="exmatch"><div>${card({ id: 'us', name: 'Dirtbags', city: 'Port Hollis', color: '#b8241b' }, 'Dirtbags')}</div><span class="exvs">vs</span><div class="ex-them">${card(foe, foe.name)}</div></div><p class="small">${esc(foe.blurb || '')}</p></div>
      <div class="exform"><label>Opponent <select data-chg="exhib" data-id="opp">${UW.BASE_TEAMS.map(t => `<option value="${esc(t.id)}" ${exhib.opp === t.id ? 'selected' : ''}>${esc(t.city)} ${esc(t.name)}</option>`).join('')}</select></label>
        <label>Loadout <select data-chg="exhib" data-id="kit"><option value="starter" ${exhib.kit === 'starter' ? 'selected' : ''}>Starter kit</option><option value="all" ${exhib.kit === 'all' ? 'selected' : ''}>The whole notebook</option></select></label>
        <label>Difficulty <select data-chg="exhib" data-id="diff">${Object.entries(UW.DIFF).map(([id, d]) => `<option value="${id}" ${exhib.diff === id ? 'selected' : ''}>${d.name}</option>`).join('')}</select></label></div>
      <p class="small muted exnote">${exhib.kit === 'all' ? 'A full set of tricks from the lab, already assigned.' : 'The rules every new career starts with.'} ${UW.DIFF[exhib.diff] ? UW.DIFF[exhib.diff].desc : ''}</p>
      <div class="mt"><button class="big red" data-act="startexhib">Play ball →</button><button class="ghost" data-act="closeModal">Cancel</button></div>`;
  }

  function saveCodeHTML() {
    const head = (title, text) => `<div class="winhead">${UW.ART.playArt('import', 60)}<div><h2>${title}</h2><p class="small muted">${text}</p></div></div>`;
    return `${modal.code ? `${head('Save code', 'Copy this somewhere safe. Paste it into “Import a save” on any machine.')}<textarea class="report" readonly>${esc(modal.code)}</textarea>
      <div class="mt flexrow"><button data-act="copycode">Copy</button><button class="ghost" data-act="closeModal">Close</button></div>`
      : `${head('Import a save', 'Paste a save code. It goes into the first empty slot.')}<textarea class="report" id="importcode" aria-label="Save code"></textarea>
      <div class="mt flexrow"><button data-act="doimport">Import</button><button class="ghost" data-act="closeModal">Cancel</button></div>`}`;
  }

  function introHTML() {
    // the first page anyone reads: a letter on team paper, with the coach's photo clipped to it
    const step = (art, html) => `<li>${UW.ART.actionArt(art, 42)}<div>${html}</div></li>`;
    return `<div class="folder-tab">PERSONNEL · CONFIDENTIAL</div><h2>MEMO — From the desk of your new Head Coach</h2>
      <div class="memo">
        <div class="memo-photo">${UW.ART.portrait('coach', 'smug', undefined, 92)}</div>
        <div class="memo-head">${UW.ART.crest({ id: 'us', name: String(S.teamName).split(' ').pop(), city: S.teamName, color: '#b8241b' }, 44)}<div><b>${esc(S.teamName)}</b><br><span>Office of the Head Coach</span></div></div>
        <p>GM —</p>
        <p>We are not a good baseball team. Our hitters are average. Our pitchers are worse. Everyone else in this league is trying to play baseball.</p>
        <p class="memo-key"><mark>That's their weakness.</mark></p>
        <p>Baseball runs on a code nobody wrote down. Break it and people get <i>upset</i>. Upset pitchers lose composure. Pitchers without composure walk people and hang sliders. I call the runs we get that way <b>malice runs</b>, and I want a lot of them.</p>
        <ol>
          ${step('scout', '<b>Scout</b> their starter. Every pitcher has triggers.')}
          ${step('assign', `<b>Assign</b> rules to the right guys. ${(p => (p ? `${esc(p.name.split(' ')[0])} is a Showboat; let him admire his home runs.` : 'Every trick needs somebody to do it.'))(UW.usable(S, 'admire') && S.roster.find(p => p.arch === 'showboat'))}`)}
          ${step('call', 'In games, <b>make the calls</b>: when to push a pitcher over the edge, when to hit back, when to back off.')}
          ${step('series', 'We play <b>three-game series</b>. What you do on Monday, they remember on Tuesday.')}
          ${step('banned', "They'll <b>adapt</b>. Use a trick too much and they stop reacting. Then the whole league copies it. Then the Commissioner bans it.")}
        </ol>
        <p>Let's go make some enemies.</p>
        <p class="memo-sign">Coach</p>
      </div>
      <div class="mt"><button class="big" data-act="closeModal">Let's get to work →</button></div>`;
  }



  // =========================================================================
  // End
  // =========================================================================


  // =========================================================================
  // Events
  // =========================================================================
  app.addEventListener('click', onClick);
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('beforeprint', () => { document.body.classList.toggle('print-modal', !!modal); if (!modal && S && !G && tab === 'notebook' && subtab.notebook === 'rules') { printing = true; renderNow(); } });
    window.addEventListener('afterprint', () => { document.body.classList.remove('print-modal'); if (printing) { printing = false; renderNow(); } });
  }
  modalRoot.addEventListener('click', onClick);
  // The same career open in two tabs: whichever saves last wins, so say so
  if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('storage', e => { if (S && !S.exhibition && e.key === UW.saveKey() && e.newValue) toast('This career was just saved from another tab. Reload this page to catch up, or what you do here will replace it.'); });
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
    if (e.target.id === 'au-a' || e.target.id === 'au-b') { document.getElementById('au-pic').innerHTML = UW.ART.hybrid(document.getElementById('au-a').value, document.getElementById('au-b').value); return; }
    const el = e.target.closest('[data-chg]');
    if (el && el.dataset.chg === 'slot') setSlot(el.dataset.pid, +el.dataset.slot, el.value);
    if (el && el.dataset.chg === 'voice') { UW.FX.setVoiceName(el.value); UW.FX.say('This is your announcer.'); }
    if (el && el.dataset.chg === 'exhib') {
      exhib[el.dataset.id] = el.value;
      renderModal(); // the poster, the blurb and the explanations all follow the choice
      const again = modalRoot.querySelector && modalRoot.querySelector(`[data-chg="exhib"][data-id="${el.dataset.id}"]`); if (again && again.focus) again.focus();
    }
    if (el && el.dataset.chg === 'restore' && el.files && el.files[0]) {
      const fr = new FileReader();
      fr.onload = () => {
        try {
          const b = JSON.parse(String(fr.result));
          if (!b || b.unwritten !== 1 || !b.data || typeof b.data !== 'object' || Array.isArray(b.data)) throw new Error('not a backup');
          if (typeof confirm === 'function' && !confirm(`Restore the backup from ${String(b.saved || '').slice(0, 10)}? It replaces the saves in this browser.`)) return;
          Object.entries(b.data).forEach(([k, v]) => {
            if (!/^(unwritten|uw-)/.test(k)) return;
            const cleaned = UW.cleanBackupEntry(k, v);
            if (cleaned !== null) localStorage.setItem(k, cleaned);
          });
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
  // League editor: the crest and the jersey follow what you type and pick
  modalRoot.addEventListener('input', e => {
    const box = e.target.closest('.edrow'), t = box && UW.TEAMS.find(x => x.id === box.dataset.team);
    if (t) box.querySelector('.ed-look').innerHTML = edLook(Object.assign({}, t, { city: document.getElementById('ed-c-' + t.id).value || t.city, name: document.getElementById('ed-n-' + t.id).value || t.name, color: UW.cleanColor(document.getElementById('ed-k-' + t.id).value, t.color) }));
  });
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute && e.target.getAttribute('role') === 'button' && e.target.dataset && e.target.dataset.act) { e.preventDefault(); if (e.target.click) e.target.click(); else onClick({ target: e.target, preventDefault() {} }); return; } // drawings in SVG have no click()
    if (e.key === 'Enter' && e.target.id === 'teamName') onClick({ target: app.querySelector('[data-act="new"]'), preventDefault() {} });
    if (e.ctrlKey || e.metaKey || e.altKey) return; // Ctrl+P prints, Ctrl+2 changes browser tab: neither plays
    if (G && !modal && G.pending && !G.isReplay && /^[1-3]$/.test(e.key)) {
      const o = G.pending.options[+e.key - 1];
      if (o) { logAct({ act: 'decide', id: o.id }); UW.Game.decide(G, o.id); updateGame(); }
    }
    if (G && e.key === ' ' && e.target === document.body) { e.preventDefault(); paused = !paused; updateGame(); }
    if (G && e.key === 'Escape' && UW.BCAST.photo.on) { UW.BCAST.photo.on = false; updateGame(); return; }
    const typing = e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '') && !/^(checkbox|radio|button|color)$/.test(e.target.type || '');
    if (!typing && e.key === 'Escape' && modal && !['briefing', 'event'].includes(modal.type)) { modal = null; if (S && S.exhibition && !G) S = null; render(); }
    if (!typing && (e.key === 'p' || e.key === 'P') && S && !G && !modal && S.phase !== 'over' && S.phase !== 'offseason') onClick({ target: { closest: () => ({ dataset: { act: 'play' }, disabled: false }) }, preventDefault() {} });
    if (!typing && (e.key === 's' || e.key === 'S') && G && !G.pending) onClick({ target: { closest: () => ({ dataset: { act: 'step' }, disabled: false }) }, preventDefault() {} });
  });

  // Read the save in this slot, brought up to date. True when an Ironman game had to be finished first.
  function openSave() {
    S = UW.load(UW.slot); tab = 'office';
    if (S) { UW.migrate(S); UW.ensureTeams(S); }
    const ir = S && UW.resumeIronman(S);
    if (ir) { persist(); modal = { type: 'post', rep: ir }; }
    return !!ir;
  }
  function pickFreeSlot() {
    const free = UW.listSaves().find(x => !x.S);
    if (free) { UW.slot = free.n; return true; }
    if (typeof confirm === 'function' && !confirm('All three save slots are full. Overwrite slot 3?')) return false;
    const old = UW.load(3); if (old) UW.addToHall(old, 'retired'); // the same goodbye as deleting it
    UW.clearSave(3); UW.slot = 3; return true;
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
    clearDesk();
    if (d.act === 'opt') { newCareerOpts[d.id] = el.checked; return; }
    if (d.act === 'toggle') { S.settings = S.settings || { off: {} }; S.settings.off[d.id] = !el.checked; persist(); return; }
    if (d.act === 'assist') { S.assistant = S.assistant || {}; S.assistant[d.id] = el.checked; persist(); if (d.id === 'on') { assistantLog = []; if (!el.checked) { render(); return; } } if (d.id === 'on' && el.checked) { assistantLog = UW.assistantRun(S); persist(); render(); } return; }
    if (d.act === 'auto') {
      autoDecide = el.checked;
      try { localStorage.setItem('uw-auto', autoDecide ? '1' : '0'); } catch (err) { /* ignore */ }
      if (G) { UW.Game.setAuto(G, autoDecide); if (autoDecide && G.pending) UW.Game.decide(G, G.pending.def); updateGame(); }
      return;
    }
    if (e.preventDefault) e.preventDefault();
    switch (d.act) {
      case 'phil': newPhil = d.id; break;
      case 'scenario': {
        const name = typedTeam();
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
        toast(notes.length ? notes.slice(0, 3).join('\n') : `Season ${S.season} begins.`);
        break;
      }
      case 'len': newLen = d.id; break;
      case 'new': {
        const name = typedTeam();
        if (d.n) UW.slot = +d.n;
        UW.newOpts = Object.assign({}, newCareerOpts);
        S = UW.newState(name, newPhil, newLen, newDiff);
        tab = 'office';
        modal = { type: 'intro' };
        persist();
        break;
      }
      case 'continue': {
        UW.slot = +d.n || 1;
        if (openSave()) break;
        if (S && S.day > 0 && (S.headlines || []).length) modal = { type: 'previously' };
        break;
      }
      case 'delslot': if (typeof confirm !== 'function' || confirm('Delete this save? This cannot be undone.')) { const sv = UW.load(+d.n); if (sv) UW.addToHall(sv, 'retired'); UW.clearSave(+d.n); } break;
      case 'diff': newDiff = d.id; break;
      case 'daily': {
        const name = typedTeam();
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
        const txt = S.daily && (S.season || 1) === 1 ? UW.dailyShare(S) : `UNWRITTEN — ${S.teamName}, Season ${S.season || 1}\n${st.w}-${st.l} · ${({ champion: '🏆 Champion', lost: UW.lostSemi(S) ? 'Semifinalist' : '🥈 Runner-up', missed: '❌ Missed playoffs' })[S.outcome] || ''}\n${S.malice.toFixed(1)} malice runs · villainy ${Math.round(S.villainy)} · ${S.written.length} rules written because of me`;
        try { navigator.clipboard.writeText(txt); toast('Copied to clipboard.'); } catch (err) { toast(txt); }
        return;
      }
      case 'quit': persist(); S = null; modal = null; stopTimer(); G = null; break;
      case 'reset':
        if (!(S && S.career && S.career.fired) && typeof confirm === 'function' && !confirm('End this career? It goes to the Hall of GMs, and the save in this slot is deleted.')) return;
        UW.addToHall(S, S && S.career && S.career.fired ? 'fired' : 'retired'); UW.clearSave(); S = null; modal = null; break;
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
      case 'move': {
        UW.moveLineup(S, +d.i, +d.d); persist(); render();
        const to = Math.max(0, Math.min(8, +d.i + +d.d)); focusOnSel(app, `[data-act="move"][data-i="${to}"][data-d="${d.d}"]`); // stay with the man you're moving
        return;
      }
      case 'sign': {
        const rel = document.getElementById('rel-' + d.id).value;
        const err = UW.sign(S, d.id, rel);
        toast(err || 'Signed. The scouts are confused. Good.');
        persist();
        break;
      }
      case 'project': {
        if (proj && proj.key === projKey()) { toast('Nothing has changed since the last run.'); return; }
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
        if (modal && ['briefing', 'event'].includes(modal.type)) return; // never start a game behind an unanswered briefing
        const pre = JSON.stringify(S);
        G = UW.Game.create(S, { auto: autoDecide });
        if (!S.cid) S.cid = Date.now().toString(36); // clips are filed by career as well as by game
        UW.BCAST.clipTag = `${S.season || 1}-${S.day + 1}-${S.cid}`;
        zoomToGame();
        lastReplay = { pre, seed: G.seed, auto: autoDecide, rec: null };
        if (S.ironman) { ironSnap = Object.assign(JSON.parse(pre), { gameInProgress: { seed: G.seed } }); persist(); }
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
      case 'closereplay': stopTimer(); G = null; if (lastReplay && lastReplay.rep) modal = { type: 'post', rep: lastReplay.rep }; render(); return;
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
      case 'clearpacks': UW.clearPacks(); toast('Rule packs removed. After a reload their rules leave existing careers too.'); break;
      case 'pause': paused = !paused; updateGame(); return;
      case 'speed': speed = d.s; try { localStorage.setItem('uw-speed', speed); } catch (err) { /* ignore */ } startTimer(); updateGame(); return;
      case 'step': paused = true; if (G.pending && !G.isReplay) return; stepOnce(); updateGame(); return;
      case 'simend': UW.Game.simToEnd(G); updateGame(); stopTimer(); return;
      case 'signal': UW.Game.signal(G, d.id); updateGame(); return;
      case 'decide': if (G.isReplay) return; UW.Game.decide(G, d.id); updateGame(); if (!timer && !G.done) startTimer(); return;
      case 'postgame': finishGame(); return;
      case 'closeModal':
        if (modal && modal.type === 'post' && !UW.FX.reducedMotion && !modal._folding) {
          const m = modalRoot.querySelector && modalRoot.querySelector('.modal');
          if (m && m.classList && typeof m.animate === 'function') { modal._folding = true; m.classList.add('folding'); setTimeout(() => { modal = null; newPin = true; if (S && S.exhibition && !G) S = null; render(); }, 520); return; }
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
          : { headline: S.outcome === 'champion' ? `${esc(S.teamName)} are champions. Nobody is happy about it.` : `${esc(S.teamName)} finish ${st.w}-${st.l}`, sub: `Season ${S.season || 1} · ${S.malice.toFixed(1)} malice runs · ${S.written.length} rule${S.written.length === 1 ? '' : 's'} written about them` };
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
        if (rulePick && !UW.usable(S, rulePick)) { rulePick = null; toast('The league has banned that one.'); render(); return; }
        if (rulePick && kinds.includes(R(rulePick).kind)) { setSlot(d.pid, +d.slot, rulePick); return; }
        if (rulePick) { toast(`${R(rulePick).name} doesn't go there.`); return; }
        if (cur) { setSlot(d.pid, +d.slot, ''); return; }
        toast('Pick a rule card first, then tap this slot.'); return;
      }
      case 'autosave': {
        if (typeof confirm === 'function' && !confirm('Go back to this autosave? Your current progress in this slot is replaced (it stays in the list).')) return;
        if (UW.restoreAutosave(UW.slot, +d.i)) { G = null; modal = null; openSave(); toast('Autosave restored.'); render(); }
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
        window.print(); return; // beforeprint and afterprint (below) lay the page out, so Ctrl+P prints the same thing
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
        const name = typedTeam();
        if (!pickFreeSlot()) return;
        S = UW.newStory(name); tab = 'office'; persist(); break;
      }
      case 'exhibition': modal = { type: 'exhibition' }; break;
      case 'startexhib': {
        const name = typedTeam();
        S = UW.newExhibition(name, exhib.opp, exhib.kit, exhib.diff); modal = null; tab = 'office';
        onClick({ target: { closest: () => ({ dataset: { act: 'play' }, disabled: false }) }, preventDefault() {} });
        return;
      }
      case 'playcode': {
        codeInput = (document.getElementById('codeIn').value || '').trim().toUpperCase();
        const name = typedTeam();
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
      case 'assistoff': toast((UW.assistantOffseason(S).slice(0, 4).join('\n')) || 'Nothing to do.'); persist(); break;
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
