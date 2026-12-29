// Unwritten — art v10: motion tokens, team kits, more face variety, idle portraits,
// the manager's avatar, an office that shows your choices, the newspapers, the
// yearbook, the league map, and small chart helpers. Loads after art2.js and before
// broadcast.js. Pure string builders (no DOM), deterministic per save (hash, never
// Math.random), so the same save always looks the same.
var UW = globalThis.UW = globalThis.UW || {};

(function () {
  const ART = UW.ART = UW.ART || {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const hash = str => { let h = 2166136261; str = String(str); for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const pickH = (arr, key) => arr[hash(key) % arr.length];
  ART.hash = hash;

  // ---------------------------------------------------------------------------
  // Motion tokens: one rhythm for CSS and canvas (CSS mirrors these as --dur-*)
  // ---------------------------------------------------------------------------
  UW.MOTION = { snap: 120, settle: 320, slam: 450, drift: 900 };

  // ---------------------------------------------------------------------------
  // Team kits: home/away uniforms, lettering style, and the scoreboard at their park
  // ---------------------------------------------------------------------------
  UW.KITS = {
    pilgrims:    { cap: '#1f1b16', trim: '#f4f2ec', stripes: true,  letter: 'serif', motto: 'Since before you were born', board: { bg: 'rgba(24,20,16,.94)', ink: '#f2c34e' } },
    lumberjacks: { cap: '#1f1b16', trim: '#1f1b16', stripes: false, letter: 'slab',  motto: 'Timber!',                    board: { bg: 'rgba(62,40,22,.94)', ink: '#f4c27a' } },
    senators:    { cap: '#1d3557', trim: '#f4f2ec', stripes: true,  letter: 'serif', motto: 'Order. Decorum. Bunts.',      board: { bg: 'rgba(16,30,52,.94)', ink: '#e9e1c8' } },
    crabs:       { cap: '#f2a600', trim: '#1f1b16', stripes: false, letter: 'script', motto: 'Pinch hitters',              board: { bg: 'rgba(10,42,48,.94)', ink: '#f2a600' } },
    mirage:      { cap: '#2a1838', trim: '#f4f2ec', stripes: false, letter: 'block', motto: 'Now you see us',              board: { bg: 'rgba(58,24,52,.94)', ink: '#ffc46b' } },
    gators:      { cap: '#0d3b18', trim: '#f2c34e', stripes: false, letter: 'block', motto: 'Bite first',                  board: { bg: 'rgba(12,40,22,.94)', ink: '#f2c34e' } },
    monks:       { cap: '#2a1f5c', trim: '#f2c34e', stripes: false, letter: 'serif', motto: 'Silence is a strategy',       board: { bg: 'rgba(30,22,58,.94)', ink: '#f2c34e' } }
  };
  const LETTER_FONT = { serif: "'Playfair Display', Georgia, serif", slab: "'Special Elite', 'Courier New', monospace", script: "'Permanent Marker', cursive", block: "'IBM Plex Sans', sans-serif" };
  ART.letterFont = id => LETTER_FONT[(UW.KITS[id] || {}).letter || 'block'];

  // A jersey drawing for style tiles and the tale of the tape
  ART.jersey = (t, home, size) => {
    const col = UW.cleanColor(t.color, '#555555'), tid = esc(t.id);
    const K = UW.KITS[t.id] || {}, body = home ? col : '#c9c5bb', ink = home ? (K.trim || '#f4f2ec') : col;
    const word = esc(String(t.name).toUpperCase().slice(0, 10));
    return `<svg viewBox="0 0 100 100" width="${size || 70}" height="${size || 70}" role="img" aria-label="${esc(t.name)} ${home ? 'home' : 'away'} jersey">
      <defs><clipPath id="jc-${tid}-${home ? 1 : 0}"><path d="M30 12 L42 8 Q50 14 58 8 L70 12 L92 28 L82 44 L74 38 L74 92 L26 92 L26 38 L18 44 L8 28 Z"/></clipPath></defs>
      <path d="M30 12 L42 8 Q50 14 58 8 L70 12 L92 28 L82 44 L74 38 L74 92 L26 92 L26 38 L18 44 L8 28 Z" fill="${body}" stroke="#1f1b16" stroke-width="2.5"/>
      ${home && K.stripes ? `<g clip-path="url(#jc-${tid}-1)" stroke="rgba(255,255,255,.35)" stroke-width="1.4">${Array.from({ length: 12 }, (_, i) => `<path d="M${10 + i * 7} 0 V100"/>`).join('')}</g>` : ''}
      <path d="M42 8 Q50 14 58 8" fill="none" stroke="${ink}" stroke-width="3"/>
      <text x="50" y="50" text-anchor="middle" font-family="${LETTER_FONT[K.letter || 'block'].replace(/'/g, '')}" font-weight="900" font-size="${word.length > 7 ? 9 : 11}" fill="${ink}" ${K.letter === 'script' ? 'transform="rotate(-8 50 50)"' : ''}>${word}</text>
      <text x="50" y="74" text-anchor="middle" font-family="IBM Plex Sans" font-weight="700" font-size="16" fill="${ink}">${hash(t.id) % 60 + 2}</text></svg>`;
  };

  // ---------------------------------------------------------------------------
  // Idle portraits: eyes in their own group so CSS can blink and glance
  // ---------------------------------------------------------------------------
  const prevChar = ART.character;
  ART.character = (who, expr, size) => {
    const s = prevChar(who, expr, size);
    return s.replace(/(<circle cx="42" cy="53" r="2.6"[^>]*\/>\s*<circle cx="58" cy="53" r="2.6"[^>]*\/>)/, '<g class="eyes">$1</g>');
  };

  // ---------------------------------------------------------------------------
  // You: the manager, souring as the malice grows (0 clean … 4 full villain)
  // ---------------------------------------------------------------------------
  ART.managerLevel = S => !S ? 0 : Math.max(0, Math.min(4, Math.floor((S.malice || 0) / 8 + (S.written || []).length * .7 + (S.villainy || 0) / 45)));
  ART.manager = (level, size) => {
    level = level || 0; size = size || 64;
    const INK = '#1f1b16';
    const tieX = level >= 1 ? 4 : 0, tieY = level >= 1 ? 6 : 0;
    const mouth = level === 0 ? 'M42 70 Q50 75 58 70' : level === 1 ? 'M42 70 Q54 74 60 67' : level >= 3 ? 'M40 69 Q54 76 62 65' : 'M42 71 Q54 73 60 68';
    const brows = level >= 3 ? 'M34 45 L46 48 M54 48 L66 43' : level >= 1 ? 'M34 45 L46 44 M54 43 L66 45' : 'M34 44 H46 M54 44 H66';
    return `<svg class="char mgr" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="You, the GM${['', ', a little loose', ', loosening', ', in sunglasses', ', fully villainous'][level]}">
      <circle cx="50" cy="50" r="48" fill="${['#e8dcc0', '#e6d4b4', '#e2c9a4', '#d9b98e', '#cfa77a'][level]}"/>
      <path d="M12 100 Q14 76 50 74 Q86 76 88 100Z" fill="#2c3445"/>
      <path d="M38 76 L50 90 L62 76" fill="#f4f2ec"/>${level >= 3 ? '<path d="M40 76 L50 84 L60 76" fill="#d9a37a"/>' : ''}
      <path d="M${47 + tieX} ${78 + tieY} L${53 + tieX} ${78 + tieY} L${55 + tieX} ${98} L${50 + tieX} ${100} L${45 + tieX} ${98}Z" fill="#b8241b" transform="rotate(${level * 4} ${50 + tieX} ${80 + tieY})"/>
      <path d="M41 68 V84 Q50 93 59 84 V68Z" fill="#e7b892" stroke="${INK}" stroke-width="2"/><path d="M42 76 Q50 85 58 76 V71 H42Z" fill="#3a1500" opacity=".26"/>
      ${[-1, 1].map(s => `<ellipse cx="${50 + s * 22.5}" cy="54" rx="4.2" ry="6.4" fill="#e7b892" stroke="${INK}" stroke-width="2"/><path d="M${50 + s * 23} 51 q${s * 1.8} 3 0 6" stroke="#a8704a" stroke-width="1.3" fill="none"/>`).join('')}
      <path d="M28 48 C28 32 37 25 50 25 C63 25 72 32 72 48 C72 58 69.5 66 63 73 Q57 79 50 79 Q43 79 37 73 C30.5 66 28 58 28 48Z" fill="#e7b892" stroke="${INK}" stroke-width="2.5"/><path d="M70.8 48 C70.8 58 68.5 65.5 62.5 72 Q57 77.8 50 77.8 Q61 71 63 60 Q64.5 52 63.5 44Z" fill="#3a1500" opacity=".14"/>
      <path d="M50.5 53 q-5 8.5 1 9.5" stroke="#a8704a" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M26.5 49 C23 27 35 18 52 19 C69 19.5 77 30 73.5 49 C71.5 42 69 38 64 35.5 Q50 41 38 34 Q30 39 26.5 49Z" fill="#3a2a1c" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M36 28 Q47 21.5 60 25" stroke="#7a5c3e" stroke-width="2" fill="none" stroke-linecap="round"/>${level >= 1 ? '<path d="M44 35 q2 7 7 8" stroke="#3a2a1c" stroke-width="2.6" fill="none" stroke-linecap="round"/>' : ''}
      ${level >= 3 ? '<rect x="33" y="48" width="15" height="9" rx="3" fill="#111"/><rect x="52" y="48" width="15" height="9" rx="3" fill="#111"/><path d="M48 51 h4" stroke="#111" stroke-width="2"/><path d="M36 50 l4 0" stroke="#fff" stroke-width="1.4" opacity=".6"/>'
        : '<g class="eyes"><circle cx="42" cy="53" r="2.6" fill="#1f1b16"/><circle cx="58" cy="53" r="2.6" fill="#1f1b16"/></g>'}
      <path d="${brows}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <path d="${mouth}" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${level >= 2 ? Array.from({ length: 26 }, (_, i) => `<circle cx="${34 + (i * 41) % 32}" cy="${66 + (i * 17) % 12}" r=".9" fill="#3a2a1c" opacity=".7"/>`).join('') : ''}
      ${level >= 2 ? '<path d="M60 70 L76 66" stroke="#d8b26a" stroke-width="2.2" stroke-linecap="round"/>' : ''}
      ${level >= 4 ? '<path d="M70 30 q6 -8 2 -16 M76 34 q8 -6 6 -14" stroke="#c9c9c9" stroke-width="2.5" fill="none" opacity=".7"/>' : ''}
    </svg>`;
  };

  // ---------------------------------------------------------------------------
  // The desk, with what you've done to it
  // ---------------------------------------------------------------------------
  const prevDesk = ART.desk;
  ART.desk = st => {
    st = st || {};
    const svg = prevDesk(st);
    const add = [];
    // trophies on the shelf above the notebook
    for (let i = 0; i < Math.min(4, st.trophies || 0); i++) add.push(`<g transform="translate(${198 + i * 10} ${18 - i * 2}) scale(.55)" aria-hidden="true"><path d="M0 0 H24 V8 Q24 22 12 24 Q0 22 0 8Z" fill="#e3ae2a" stroke="#1f1b16" stroke-width="2"/><rect x="8" y="24" width="8" height="8" fill="#c9a51c"/><rect x="3" y="32" width="18" height="5" fill="#1f1b16"/></g>`);
    // clippings pinned to the corkboard (one per Hall of Shame front page)
    const nClip = Math.min(9, st.clippings || 0);
    for (let i = 0; i < nClip; i++) {
      const x = 582 + (hash('clip' + i) % 128), y = 24 + (hash('cy' + i) % 82), r = (hash('cr' + i) % 14) - 7;
      add.push(`<g class="clipping${i === nClip - 1 ? ' last' : ''}" transform="translate(${x} ${y}) rotate(${r})"><rect width="28" height="20" fill="#f4f2ec" stroke="#8a8578" stroke-width=".8"/><rect x="3" y="3" width="22" height="4" fill="#1f1b16"/><path d="M3 11 H25 M3 15 H19" stroke="#8a8578"/><circle cx="14" cy="1" r="2.2" fill="#c0281e"/></g>`);
    }
    // cease-and-desist letters piling up by the fax
    const n = Math.min(10, st.letters || 0);
    for (let i = 0; i < n; i++) add.push(`<g transform="translate(${742 + (i % 2) * 3} ${128 - i * 3}) rotate(${(hash('cd' + i) % 10) - 5})"><rect width="44" height="16" fill="#fbf8ef" stroke="#8a8578" stroke-width=".8"/>${i === n - 1 ? '<text x="22" y="11" text-anchor="middle" font-family="IBM Plex Sans" font-weight="700" font-size="6" fill="#b8241b">CEASE &amp; DESIST</text>' : ''}</g>`);
    // the coffee: steaming when things are clean, cold and multiplying as malice climbs
    const lvl = st.level || 0;
    if (lvl === 0) add.push('<path class="steamy" d="M922 60 q-5 -8 0 -16 q5 -8 0 -16 M938 60 q-5 -8 0 -16 q5 -8 0 -16" stroke="#f4f2ec" stroke-width="2.5" fill="none" opacity=".7"/>');
    else add.push('<ellipse cx="933" cy="76" rx="18" ry="4" fill="#7a5a40" opacity=".9"/><text x="933" y="66" text-anchor="middle" font-family="Permanent Marker" font-size="8" fill="#e9e1cf" opacity=".8">cold</text>');
    for (let i = 0; i < Math.min(4, (st.season || 1) - 1); i++) add.push(`<ellipse cx="${120 + i * 210}" cy="${140 - (i % 2) * 8}" rx="15" ry="4.5" fill="none" stroke="#3e2816" stroke-width="2" opacity=".35"/>`); // the rings of seasons past
    for (let i = 0; i < Math.min(3, lvl); i++) add.push(`<ellipse cx="${850 - i * 30}" cy="${134 - (i % 2) * 6}" rx="16" ry="5" fill="none" stroke="#3e2816" stroke-width="2.5" opacity=".45"/>`);
    if (lvl >= 2) add.push('<g transform="translate(470 104) rotate(-12)"><rect width="22" height="30" rx="3" fill="#f4f2ec" stroke="#1f1b16" stroke-width="2"/><ellipse cx="11" cy="3" rx="9" ry="2.5" fill="#4a2e1a"/></g>');
    return svg.replace(/<\/svg>\s*$/, add.join('') + '</svg>');
  };

  // ---------------------------------------------------------------------------
  // The newspapers: which paper covers you, what it says, and how worn it is
  // ---------------------------------------------------------------------------
  ART.paperFor = (rep, S) => {
    const T = UW.teamById ? UW.teamById(rep.opp) : { city: 'Away', name: 'Them' };
    const O = S.opps && S.opps[rep.opp];
    const incidents = (rep.events || []).filter(e => ['brawl', 'retaliation', 'pitcherEjected', 'umpEject', 'chased', 'pitcherMeltdown', 'hitBack'].includes(e.type)).length;
    const sev = Math.min(3, 1 + (incidents ? 1 : 0) + (rep.ban ? 1 : 0) + (rep.ire >= 100 ? 1 : 0));
    if (!rep.win && O && O.rivalry >= 40) return { kind: 'rival', sev, name: `THE ${String(T.city).toUpperCase()} COURIER`, tag: `PROUDLY BIASED · HOME OF THE ${String(T.name).toUpperCase()}`, kicker: `${T.name} humble the league's villains`, color: T.color };
    if (incidents || rep.ban || rep.ire >= 120) return { kind: 'tabloid', sev, name: 'THE DAILY SCREAMER', tag: 'ALL THE NEWS THAT\'S FIT TO SCREAM', kicker: incidents >= 2 ? 'Exclusive! Pictures inside!' : 'Shocking scenes at the ballpark', color: '#b8241b' };
    return { kind: 'broadsheet', sev, name: 'THE DAILY BOX SCORE', tag: rep.playoff ? 'CHAMPIONSHIP SERIES EDITION' : `SEASON ${S.season || 1} · GAME ${S.day}`, kicker: rep.win ? 'Sports' : 'Sports · Late edition', color: '#1f1b16' };
  };
  ART.dateline = (S, paper) => {
    const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
    const vol = 80 + (S.season || 1), no = 100 + (S.day || 0) * 3 + (paper.kind === 'tabloid' ? 1 : 0);
    return `VOL. ${vol} · NO. ${no} · ${days[(S.day || 0) % 7]} · ${paper.kind === 'tabloid' ? '35¢' : '25¢'}`;
  };
  // The story itself: a few paragraphs written from what happened (deterministic per game)
  ART.lede = (rep, S) => {
    const T = UW.teamById ? UW.teamById(rep.opp) : { city: 'Away', name: 'Them' };
    const us = S.teamName || 'the home side', key = `${S.season}/${S.day}`;
    const city = rep.home === false ? T.city : String(us).split(' ').slice(0, -1).join(' ') || T.city;
    const types = new Set((rep.events || []).map(e => e.type));
    const hi = Math.max(rep.score.us, rep.score.them), lo = Math.min(rep.score.us, rep.score.them);
    const p = [];
    p.push(`${String(city).toUpperCase()} — ` + (rep.win
      ? pickH([`The ${us} beat the ${T.name} ${hi}-${lo}, and almost nobody in the building wants to call it baseball.`, `The ${us} got past the ${T.name} ${hi}-${lo} on a night the sport would rather forget.`, `It finished ${hi}-${lo} to the ${us}. The ${T.name} will be filing paperwork.`], key)
      : pickH([`The ${T.name} beat the ${us} ${hi}-${lo}, and for once the ${us} had nothing to say about it.`, `The ${us} fell to the ${T.name} ${hi}-${lo}. Their critics took it well.`, `Karma, or something like it, arrived in the form of a ${hi}-${lo} loss to the ${T.name}.`], key)));
    const m1 = rep.malice.toFixed(1);
    if (rep.malice >= 1.5) p.push(pickH([`By this newspaper's count, ${m1} of the ${us}' runs came not from hitting but from what one league official, speaking on condition of anonymity, called "a pattern of conduct." The opposing staff walked, balked and hung pitches at a rate not seen since records began.`,
      `The box score says ${hi}-${lo}. The box score does not have a column for what happened to the ${T.name} pitching staff's nerves, which accounted for ${m1} runs by this paper's count.`,
      `Scouts in attendance described the ${T.name} starter as "fine until about the third, and then not fine in a way I've never seen." The ${us} scored ${m1} runs in the wreckage.`,
      `${m1} runs, by our arithmetic, came from pitches thrown by a man who was no longer entirely present. The ${us} declined to comment, then commented at length.`], key + 'm'));
    else if (rep.malice > 0) p.push(pickH([`The ${us} kept their tactics mostly in the dugout, though a few runs (${m1}, if you are counting, and the league office is) arrived in suspicious circumstances.`,
      `It was, by recent standards, a restrained night. Restrained is relative: ${m1} runs still came from rattled pitching.`,
      `The notebook stayed mostly closed. Mostly. ${m1} runs leaked out of it anyway.`,
      `A few pitches got away from the ${T.name} at the worst possible moments. The ${us} insist this was a coincidence. It was ${m1} runs of coincidence.`], key + 'm'));
    else p.push(pickH([`For long stretches the ${us} simply played the game, which longtime observers found more unsettling than anything else they have done this season.`,
      `There were no incidents. Reporters checked twice. One asked the ${us} manager if he was feeling all right.`,
      `The ${us} played nine innings of ordinary baseball, a development the league office described as "noted, with suspicion."`,
      `Nothing happened, which for this team is its own kind of story.`], key + 'm'));
    if (types.has('brawl')) p.push('Benches cleared in the middle innings. Witnesses describe a scrum near the mound, a cap thrown into the seats, and at least one coach being restrained by a bat boy.');
    else if (types.has('pitcherEjected') || types.has('umpEject')) p.push('There was an ejection. There is always an ejection now.');
    else if (types.has('chased') || types.has('pitcherMeltdown')) p.push(`The ${T.name} starter did not finish the game, and by several accounts did not finish his sentences either.`);
    if (rep.ban) p.push('Before the final out had been recorded, the commissioner\'s office had already drafted an amendment to the rulebook. It runs to several pages.');
    return p;
  };
  ART.pullQuote = rep => {
    const q = rep.oppQuote || (rep.quotes || [])[0];
    return q ? { text: String(q.text).trim().replace(/^["“”']+|["“”']+$/g, ''), who: q.who } : null;
  };
  // Wear builds through the season and stays with the save
  ART.wear = S => {
    const total = (UW.totalGames && UW.totalGames(S)) || 30;
    const w = Math.max(0, Math.min(1, (S.day || 0) / total));
    const h = hash((S.teamName || '') + (S.season || 1));
    return `--wear:${w.toFixed(2)};--ring-x:${20 + h % 60}%;--ring-y:${10 + (h >>> 7) % 50}%`;
  };

  // ---------------------------------------------------------------------------
  // The rulebook, marked up in red pen
  // ---------------------------------------------------------------------------
  ART.tally = n => {
    n = Math.min(30, n || 0); if (!n) return '';
    const groups = [];
    for (let g = 0; g * 5 < n; g++) {
      const k = Math.min(5, n - g * 5), x0 = g * 22;
      let s = '';
      for (let i = 0; i < Math.min(4, k); i++) s += `<path d="M${x0 + 3 + i * 4} 2 L${x0 + 2 + i * 4} 16"/>`;
      if (k === 5) s += `<path d="M${x0} 12 L${x0 + 19} 5"/>`;
      groups.push(s);
    }
    return `<svg class="tally" viewBox="0 0 ${Math.ceil(n / 5) * 22} 18" height="16" aria-label="used ${n} times" role="img"><g stroke="#b8241b" stroke-width="1.8" stroke-linecap="round" fill="none">${groups.join('')}</g></svg>`;
  };
  ART.stickyFor = (S, id) => {
    const st = S.rules[id]; if (!st || st.status === 'locked') return '';
    const key = id + (S.season || 1);
    let note = null, col = 'y';
    if (S.investigation && S.investigation.rule === id) { note = 'careful — they\'re watching this one'; col = 'p'; }
    else if (st.status === 'banned') note = pickH(['find a loophole', 'RIP', 'they\'ll regret this', 'there\'s always a way'], key);
    else if (st.confirmed === false) note = '??? test it more';
    else if ((S.ruleStats || {})[id] && S.ruleStats[id].games >= 3 && S.ruleStats[id].malice / S.ruleStats[id].games >= .6) { note = pickH(['THIS WORKS', 'money', 'our bread & butter'], key); col = 'g'; }
    else if (st.total >= 8) note = pickH(['getting old?', 'they know this one', 'mix it up'], key);
    return note ? `<div class="sticky s-${col}" style="--r:${(hash(key) % 9) - 4}deg">${esc(note)}</div>` : '';
  };

  // ---------------------------------------------------------------------------
  // The yearbook: a scrapbook of the season, signed by people who hate you
  // ---------------------------------------------------------------------------
  ART.yearbook = S => {
    const season = S.season || 1;
    const shames = (S.shame || []).filter(x => x.season === season).slice(-6);
    const best = Object.entries(S.rules || {}).sort((a, b) => b[1].total - a[1].total)[0];
    const signers = [];
    (UW.TEAMS || []).slice().sort((a, b) => ((S.opps[b.id] || {}).rivalry || 0) - ((S.opps[a.id] || {}).rivalry || 0)).slice(0, 4).forEach(t => {
      const M = UW.MANAGERS && UW.MANAGERS[t.id];
      const nem = (S.opps[t.id] || { starters: [] }).starters.find(sp => sp.nemesis || (sp.hist && sp.hist.ejected));
      signers.push({ who: nem ? nem.name : M ? M.name : `The ${t.name}`, team: t });
    });
    const LINES = ['Have a terrible summer.', 'Never change. Actually, please change.', 'See you at the hearing!', 'Stay classless.', 'You owe me a new cap.', 'I hope your notebook gets wet.', 'Rot in the standings.', 'Great season. For a felon.', 'Remember me? I remember you.', 'Thanks for nothing, pal.'];
    const sigs = signers.map((s, i) => `<div class="sig" style="--r:${(hash(s.who) % 14) - 7}deg;--x:${8 + (i % 2) * 46}%;--y:${10 + Math.floor(i / 2) * 44}%;--tc:${UW.cleanColor(s.team.color, '#555555')}">${esc(pickH(LINES, s.who + season))}<br>— ${esc(s.who)}</div>`).join('');
    const supers = [
      ['Most Likely to Be Banned', best && best[1].total ? (UW.RULES[best[0]] || {}).name : 'TBD'],
      ['Best Supporting Villain', (S.written || []).length ? `${S.written.length} rule${S.written.length > 1 ? 's' : ''} written about you` : 'Nobody, yet'],
      ['Class Clown', `${(S.malice || 0).toFixed(1)} malice runs`]
    ];
    return `<div class="yearbook" role="region" aria-label="Season ${season} yearbook">
      <div class="yb-page yb-left"><div class="yb-head">${esc(S.teamName)} · Season ${season} yearbook</div>
        <div class="yb-photos">${shames.length ? shames.map((x, i) => `<figure class="yb-ph" style="--r:${(hash(x.head) % 8) - 4}deg"><div class="photo">${ART.newsPhoto(/^[a-z]+$/.test(x.photo) ? x.photo : 'celebrate')}</div><figcaption>G${x.day}: ${esc(String(x.head).slice(0, 70))}</figcaption></figure>`).join('')
          : `<div class="yb-none">${ART.empty('feed', 'No front pages this year. The yearbook committee is disappointed.')}</div>`}</div></div>
      <div class="yb-page yb-right"><div class="yb-head">Superlatives</div>
        ${supers.map(([k, v]) => `<div class="yb-super"><span>${k}</span><b>${esc(v)}</b></div>`).join('')}
        <div class="yb-sigs">${sigs}</div></div>
    </div>`;
  };

  // ---------------------------------------------------------------------------
  // The league map: rivalry lines glow hotter as feuds grow
  // ---------------------------------------------------------------------------
  const MAP_AT = { pilgrims: [470, 62], lumberjacks: [96, 58], senators: [508, 160], crabs: [446, 228], mirage: [126, 212], gators: [320, 270], monks: [206, 150] };
  ART.leagueMap = S => {
    const us = [318, 150];
    const teams = UW.TEAMS || [];
    const lines = teams.map((t, i) => {
      const at = MAP_AT[t.id] || [80 + (i * 97) % 440, 60 + (i * 53) % 200];
      const rv = Math.max(0, Math.min(100, (S.opps[t.id] || {}).rivalry || 0));
      const hot = rv >= 40;
      const col = rv >= 70 ? '#b8241b' : rv >= 40 ? '#d4612a' : rv >= 15 ? '#a3814a' : '#9c978a';
      const mx = (us[0] + at[0]) / 2, my = (us[1] + at[1]) / 2 - 24;
      return `<g class="mapline ${hot ? 'hot' : ''}" data-tip="${esc(t.city + ' ' + t.name)}: rivalry ${Math.round(rv)}${hot ? ' (they hate you)' : ''}">
        ${hot ? `<path d="M${us[0]} ${us[1]} Q${mx} ${my} ${at[0]} ${at[1]}" stroke="${col}" stroke-width="${4 + rv / 12}" fill="none" opacity=".25" filter="url(#mapglow)"/>` : ''}
        <path class="ml" d="M${us[0]} ${us[1]} Q${mx} ${my} ${at[0]} ${at[1]}" stroke="${col}" stroke-width="${1 + rv / 22}" fill="none" ${rv < 15 ? 'stroke-dasharray="3 5"' : ''}/>
        <circle cx="${at[0]}" cy="${at[1]}" r="18" fill="#f4f2ec" stroke="${UW.cleanColor(t.color, '#555555')}" stroke-width="3"/>
        ${ART.crest ? ART.crest(t, 26).replace('<svg ', `<svg x="${at[0] - 13}" y="${at[1] - 14}" `) : ''}
        <text x="${at[0]}" y="${at[1] + 32}" text-anchor="middle" class="mapcity">${esc(t.city)}</text>
        <text x="${at[0]}" y="${at[1] + 44}" text-anchor="middle" class="maprv">${rv >= 1 ? 'rivalry ' + Math.round(rv) : ''}</text></g>`;
    }).join('');
    return `<svg class="leaguemap" viewBox="0 0 600 300" role="img" aria-label="League map: rivalry lines from your city to each team">
      <defs><filter id="mapglow"><feGaussianBlur stdDeviation="4"/></filter>
        <pattern id="mapwater" width="16" height="8" patternUnits="userSpaceOnUse"><path d="M0 4 q4 -4 8 0 t8 0" stroke="#9fb7c9" fill="none" stroke-width="1"/></pattern></defs>
      <rect width="600" height="300" fill="url(#mapwater)" opacity=".7"/>
      ${(() => { // the coast, with the shallows drawn as fading lines around it
        const land = 'M38 62 C42 38 70 44 88 30 C112 14 138 34 166 24 C196 12 214 32 246 26 C280 18 300 8 334 16 C362 24 380 12 410 20 C438 28 452 18 482 28 C512 34 516 54 540 64 C566 78 556 98 570 118 C584 142 566 156 568 178 C572 204 548 208 540 230 C530 254 506 248 488 264 C466 284 442 270 414 280 C386 292 366 276 334 284 C300 294 284 278 252 284 C222 290 206 274 176 278 C146 282 134 264 108 262 C80 258 82 238 62 224 C40 208 54 190 40 168 C26 148 42 132 34 110 C28 92 36 80 38 62Z';
        return `<path d="${land}" fill="none" stroke="#7fa3bd" stroke-width="22" opacity=".16"/><path d="${land}" fill="none" stroke="#7fa3bd" stroke-width="12" opacity=".22"/><path class="land" d="${land}" fill="#f1e8d1" stroke="#7d705a" stroke-width="2" stroke-linejoin="round"/>`;
      })()}
      <path d="M176 26 C190 60 168 84 186 112 C202 140 182 160 196 186 M404 22 C392 52 412 70 398 96" stroke="#9fb7c9" stroke-width="1.600" fill="none"/>
      <g fill="none" stroke="#b3a27c" stroke-width="1.500" stroke-linejoin="round">${[[232, 88], [248, 80], [262, 92], [236, 218], [252, 226], [372, 196], [388, 204], [146, 128], [160, 136]].map(([x, y]) => `<path d="M${x - 9} ${y + 7} L${x} ${y - 7} L${x + 9} ${y + 7} M${x} ${y - 7} L${x + 3} ${y + 1}"/>`).join('')}</g>
      ${lines}
      <circle cx="${us[0]}" cy="${us[1]}" r="11" fill="#b8241b" stroke="#1f1b16" stroke-width="2.5"/><text x="${us[0]}" y="${us[1] - 18}" text-anchor="middle" class="mapus">YOU</text>
      <g transform="translate(560 30)" class="compass"><path d="M0 -14 L5 0 L0 14 L-5 0Z" fill="#1f1b16"/><text y="-18" text-anchor="middle">N</text></g>
    </svg>`;
  };

  // ---------------------------------------------------------------------------
  // Chart helpers: an ire heatmap (series × game) and a form strip
  // ---------------------------------------------------------------------------
  const SEQ = ['#fbe6df', '#f3b6a6', '#e2806b', '#c4452f', '#8c1d12']; // one hue, light → dark
  ART.SEQ = SEQ;
  ART.ireHeatmap = (L, teamName) => {
    if (!L.length) return '';
    const maxDay = Math.max(...L.map(x => x.day));
    const rows = Math.ceil(maxDay / 3), cell = 26, gap = 2, left = 120;
    const max = Math.max(40, ...L.map(x => x.ire));
    const bucket = v => Math.max(0, Math.min(4, Math.floor(v / max * 5 - 1e-9)));
    const byDay = {}; L.forEach(x => { byDay[x.day] = x; });
    let cells = '';
    for (let r = 0; r < rows; r++) {
      const first = byDay[r * 3 + 1] || byDay[r * 3 + 2] || byDay[r * 3 + 3];
      const T = first && UW.teamById ? UW.teamById(first.opp) : null;
      cells += `<text x="${left - 8}" y="${r * (cell + gap) + 17}" text-anchor="end" class="lbl">${T ? esc(T.name) : 'Series ' + (r + 1)}</text>`;
      for (let c = 0; c < 3; c++) {
        const x = byDay[r * 3 + c + 1];
        cells += x ? `<g data-tip="Game ${x.day} vs ${T ? esc(T.name) : ''}: ${x.ire} ire, ${x.win ? 'W' : 'L'} ${x.runs}-${x.ra}"><rect x="${left + c * (cell + gap)}" y="${r * (cell + gap)}" width="${cell}" height="${cell}" rx="3" fill="${SEQ[bucket(x.ire)]}"/></g>`
          : `<rect x="${left + c * (cell + gap)}" y="${r * (cell + gap)}" width="${cell}" height="${cell}" rx="3" fill="none" stroke="#d8ccb0" stroke-dasharray="2 2"/>`;
      }
    }
    const legend = SEQ.map((c, i) => `<rect x="${left + 110 + i * 30}" y="0" width="28" height="12" rx="2" fill="${c}"/><text x="${left + 110 + i * 30 + 14}" y="26" text-anchor="middle" class="axis">${Math.round(max * i / 5)}+</text>`).join('');
    return `<svg viewBox="0 0 ${left + 300} ${rows * (cell + gap) + 62}" class="chart heat" role="img" aria-label="Ire per game, by series">
      ${['G1', 'G2', 'G3'].map((g, i) => `<text x="${left + i * (cell + gap) + cell / 2}" y="${rows * (cell + gap) + 12}" text-anchor="middle" class="axis">${g}</text>`).join('')}
      ${cells}<g transform="translate(-110 ${rows * (cell + gap) + 24})">${legend}<text x="${left + 104}" y="10" text-anchor="end" class="axis">ire per game</text></g></svg>`;
  };
  ART.form = results => `<span class="form" aria-label="${results.map(r => r.win ? 'W' : 'L').join(' ')}">${results.map(r => `<i class="${r.win ? 'w' : 'l'}" title="${r.win ? 'W' : 'L'} ${r.us}-${r.them}"></i>`).join('')}</span>`;

  // ---------------------------------------------------------------------------
  // Performance: news photos are pure functions of their kind — build each once
  // ---------------------------------------------------------------------------
  // (cached in the v11 block below, keyed by kind and spot color)

  // ===========================================================================
  // v11
  // ===========================================================================
  // The season's look: spring is fresh, the deadline is busy, September is amber
  ART.seasonPhase = S => {
    if (!S) return 'summer';
    if (S.phase === 'offseason' || S.phase === 'over') return 'offseason';
    if (S.phase === 'playoffs') return 'playoffs';
    const f = (S.day || 0) / Math.max(1, (S.series && UW.totalGames && UW.totalGames(S)) || 30);
    return f < .25 ? 'spring' : f >= .75 ? 'september' : f >= .45 && !S.deadlinePassed ? 'deadline' : 'summer';
  };
  ART.PHASE_NAMES = { spring: 'The Early Weeks', summer: 'The Long Summer', deadline: 'The Trade Deadline', september: 'September', playoffs: 'The Postseason', offseason: 'The Offseason' };

  // Short codes for tight spaces: Granite City Pilgrims → GCP, Port Hollis Dirtbags → PHD
  ART.code = name => {
    const w = String(name || '').replace(/[^A-Za-z ]/g, '').split(/\s+/).filter(Boolean);
    return (w.length >= 3 ? w.slice(0, 3).map(x => x[0]) : w.length === 2 ? [w[0][0], w[1][0], w[1][1]] : [...(w[0] || 'TBD').slice(0, 3)]).join('').toUpperCase();
  };

  // Photos v3: the picture follows the event, printed with the opponent's spot color
  const prevPhotoFor = ART.photoFor;
  ART.photoFor = (events, rep) => {
    const has = t => (events || []).some(e => e.type === t);
    const T = rep && UW.teamById ? UW.teamById(rep.opp) : null, spot = T ? T.color : null;
    let r;
    if (has('umpEject')) r = ['argue', 'Words were exchanged. Most of them were his.'];
    else if (has('pitcherMeltdown') || has('chased')) r = ['mound', 'A long walk from the mound.'];
    else if ((events || []).some(e => /slide|takeout/i.test(e.type))) r = ['slide', 'In hard. In late.'];
    else if (rep && !rep.win && rep.ire >= 80 && !has('brawl')) r = ['boo', 'The home crowd made its feelings known.'];
    else r = prevPhotoFor(events, rep);
    // the everyday win and loss pictures rotate, so the paper doesn't print the same photo all season
    const k = `${rep && rep.opp}/${rep && rep.score ? rep.score.us + '-' + rep.score.them : ''}/${rep && rep.ire}/${rep && rep.heat}`;
    if (r[0] === 'celebrate') r = pickH([['celebrate', 'The dugout, celebrating (loudly).'], ['pile', 'A pile at home plate. Somebody lost a shoe.'], ['handshake', 'The handshake line, mostly sincere.'], ['batflip', 'Admired. Thoroughly.']], k);
    else if (r[0] === 'slump') r = pickH([['slump', 'A long bus ride home.'], ['dugout', 'The bench, studying the floor.'], ['dirtkick', 'Some frustration was expressed.'], ['boo', 'The crowd had notes.']], k);
    return [r[0], r[1], spot];
  };
  const memoPhoto = ART.newsPhoto, PHOTOS3 = {};
  ART.newsPhoto = (kind, spot) => { const k = kind + '|' + (spot || ''); return PHOTOS3[k] || (PHOTOS3[k] = memoPhoto(kind, spot)); };

  // ---------------------------------------------------------------------------
  // Portraits v3: full busts with their own silhouettes and poses
  // ---------------------------------------------------------------------------
  // Clothes with a cut to them: shoulders, collar, lapels, a tie. w is half the width at the bottom edge.
  const BI = '#1f1b16';
  const torso3 = (w, f) => `<path d="M${60 - w} 141 Q${60 - w} 104 47 91 H73 Q${60 + w} 104 ${60 + w} 141Z" fill="${f}" stroke="${BI}" stroke-width="2.5"/><path d="M${60 + w - 1.5} 140 Q${60 + w - 2} 108 76 95 Q88 112 86 140Z" fill="#000" opacity=".18"/>`;
  const suit = (w, f, lapel, tie) => `${torso3(w, f)}<path d="M48 90 L60 128 L72 90Z" fill="${tie === 'knit' ? '#2f3f58' : '#f4f2ec'}" stroke="${BI}" stroke-width="1.5"/>${tie === 'knit' || tie === 'bow' ? '' : `<path d="M56 97 H64 L62.5 103 L66 124 L60 133 L54 124 L57.5 103Z" fill="${tie}" stroke="${BI}" stroke-width="1.4" stroke-linejoin="round"/>`}${tie === 'knit' ? '' : `<path d="M50 87 L47 91 L55 103 L60 96 L65 103 L73 91 L70 87 Q60 97 50 87Z" fill="#fff" stroke="${BI}" stroke-width="1.5" stroke-linejoin="round"/>`}${tie === 'bow' ? `<circle cx="60" cy="108" r="1.5" fill="${BI}"/><circle cx="60" cy="117" r="1.5" fill="${BI}"/>` : ''}
    <path d="M46.5 91 L37 104 L44 108 L40 112 L58.5 141 L60 128Z M73.5 91 L83 104 L76 108 L80 112 L61.5 141 L60 128Z" fill="${lapel}" stroke="${BI}" stroke-width="1.8" stroke-linejoin="round"/>`;
  const arm3 = (pts, f, cuff) => { const [a, b, h] = pts, p = `M${a} L${b} L${h}`; return `<path d="${p}" fill="none" stroke="${BI}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="${f}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>${cuff ? `<circle cx="${h.split(' ')[0]}" cy="${h.split(' ')[1]}" r="6.6" fill="${cuff}" stroke="${BI}" stroke-width="1.5"/>` : ''}`; };
  const fist = (x, y, skin, finger) => `${finger ? `<path d="M${x} ${y} L${finger}" stroke="${BI}" stroke-width="7.4" stroke-linecap="round"/><path d="M${x} ${y} L${finger}" stroke="${skin}" stroke-width="4.4" stroke-linecap="round"/>` : ''}<circle cx="${x}" cy="${y}" r="7" fill="${skin}" stroke="${BI}" stroke-width="2"/><path d="M${x - 3.5} ${y - 1} q3.5 -2 7 0 M${x - 3} ${y + 2.5} q3 -1.6 6 0" stroke="${BI}" stroke-opacity=".45" stroke-width="1.2" fill="none"/>`;
  const BODY = {
    commissioner: { bg: '#d9d2c2', body: suit(35, '#302a27', '#201b19', 'bow'),
      poses: { neutral: '', gavel: `<g transform="rotate(20 90 112)"><rect x="89.5" y="82" width="5" height="34" rx="2" fill="#7a4e2a" stroke="${BI}" stroke-width="1.6"/><rect x="77" y="66" width="30" height="18" rx="3" fill="#8a5a30" stroke="${BI}" stroke-width="2.2"/><path d="M83 66 V84 M101 66 V84" stroke="${BI}" stroke-width="1.5"/><path d="M80 70 H104" stroke="#fff" stroke-opacity=".35" stroke-width="2"/></g>${arm3(['103 141', '104 128', '93 118'], '#302a27', '#f4f2ec')}${fist(89, 112, '#f0c9a8')}`, point: `${arm3(['93 136', '106 116', '104 102'], '#302a27', '#f4f2ec')}${fist(103, 94, '#f0c9a8', '112 78')}` } },
    owner: { bg: '#efe1c0', body: `${suit(49, '#43382a', '#33291d', '#e3ae2a')}<path d="M33 118 Q45 128 56 122" stroke="#e3ae2a" stroke-width="1.8" fill="none"/><circle cx="33" cy="117" r="2.5" fill="#e3ae2a" stroke="${BI}" stroke-width=".8"/><path d="M84 112 l8 -3 l1 5 l-8 2z" fill="#b8241b" stroke="${BI}" stroke-width="1"/>`,
      poses: { neutral: '', cigar: `<path d="M70 75 L88 71" stroke="${BI}" stroke-width="7" stroke-linecap="round"/><path d="M70 75 L88 71" stroke="#7a4e2a" stroke-width="4.4" stroke-linecap="round"/><path d="M77 71.5 l1 4.5" stroke="#e3ae2a" stroke-width="2.2"/><circle cx="90" cy="70.5" r="2.8" fill="#e85a2a" stroke="${BI}" stroke-width="1"/><path d="M93 64 q6 -7 1 -14 t2 -14" stroke="#8a8578" stroke-width="2.4" fill="none" opacity=".6" stroke-linecap="round"/>`, point: `${arm3(['20 140', '10 120', '17 106'], '#43382a', '#f4f2ec')}${fist(18, 98, '#f1c9a5', '9 82')}` } },
    coach: { bg: '#e8dcc0', body: `${torso3(41, '#b8241b')}<path d="M49 90 L60 104 L71 90 L74 94 L60 112 L46 94Z" fill="#8e1a13" stroke="${BI}" stroke-width="1.7" stroke-linejoin="round"/><path d="M60 111 V141" stroke="${BI}" stroke-width="2.2"/><path d="M61.5 112 V141" stroke="#d8d2c4" stroke-width="1.2"/><path d="M27 108 Q33 100 44 96 M93 108 Q87 100 76 96" stroke="#f4f2ec" stroke-width="3.2" fill="none"/><circle cx="41" cy="118" r="7" fill="#f4ead2" stroke="${BI}" stroke-width="1.4"/><text x="41" y="122.5" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="12" fill="#b8241b">D</text>`,
      poses: { neutral: '', clipboard: `${arm3(['101 141', '104 130', '96 122'], '#b8241b', '#f4f2ec')}<g transform="rotate(5 86 122)"><rect x="67" y="102" width="36" height="42" rx="2" fill="#b98a52" stroke="${BI}" stroke-width="2.2"/><rect x="71" y="108" width="28" height="34" fill="#f7f3e6"/><path d="M75 134 L83 116 L95 134Z M83 116 V108" stroke="#23508e" stroke-width="1.6" fill="none"/><path d="M74 113 l5 5 M79 113 l-5 5" stroke="#b8241b" stroke-width="1.8"/><circle cx="93" cy="118" r="3" fill="none" stroke="#b8241b" stroke-width="1.7"/><rect x="77" y="98.5" width="16" height="7" rx="1.5" fill="#a9afb4" stroke="${BI}" stroke-width="1.5"/></g>${fist(103, 122, '#d9a37a')}`, clap: `${arm3(['20 141', '30 128', '49 122'], '#b8241b', '#f4f2ec')}${arm3(['100 141', '90 128', '71 122'], '#b8241b', '#f4f2ec')}${fist(56, 118, '#d9a37a')}${fist(64, 117, '#d9a37a')}<path d="M60 104 v-7 M50 107 l-5 -5 M70 107 l5 -5" stroke="${BI}" stroke-width="2.2" stroke-linecap="round"/>` } },
    rival: { bg: '#cfd8e6', body: `${suit(38, '#22304a', '#18223a', 'knit')}<path d="M85 110 l7 -3 l1.5 5 l-7.5 2.5z" fill="#f4f2ec" stroke="${BI}" stroke-width="1"/>`,
      poses: { neutral: '', crossed: `${arm3(['24 128', '40 134', '78 122'], '#2b3c5c', '')}${arm3(['96 128', '82 136', '44 122'], '#22304a', '#f4f2ec')}${fist(39, 119, '#f2cfae')}<path d="M84 119 q6 1 7 5" stroke="${BI}" stroke-width="1.5" fill="none"/>`, smirk: '' } },
    kessler: { bg: '#e9e6dd', body: `${suit(39, '#7a684f', '#665640', '#23508e')}<path d="M28 124 l10 4 M27 131 l10 4" stroke="#000" stroke-opacity=".2" stroke-width="1.5"/>`,
      poses: { neutral: '', notepad: `${arm3(['101 141', '104 132', '98 126'], '#7a684f', '#f4f2ec')}<g transform="rotate(-6 86 118)"><rect x="70" y="102" width="30" height="38" fill="#fbf8ef" stroke="${BI}" stroke-width="2"/><rect x="70" y="102" width="30" height="6" fill="#b8241b" stroke="${BI}" stroke-width="1.5"/><path d="M75 114 h19 M75 119.5 h15 M75 125 h19 M75 130.5 h10" stroke="#6b675d" stroke-width="1.7"/></g>${fist(100, 122, '#e7b892')}<path d="M95 124 L111 99" stroke="${BI}" stroke-width="4.6" stroke-linecap="round"/><path d="M96 122.5 L110 100.5" stroke="#e3ae2a" stroke-width="2.6" stroke-linecap="round"/>` } },
    ump: { bg: '#d5d9de', body: `${torso3(40, '#262b31')}<path d="M50 90 L60 100 L70 90 L74 94 L60 108 L46 94Z" fill="#14171a" stroke="${BI}" stroke-width="1.6"/><path d="M40 104 Q60 114 80 104 L83 128 Q80 138 60 140 Q40 138 37 128Z" fill="#434a52" stroke="${BI}" stroke-width="2.2"/><path d="M38 116 Q60 125 82 116 M38 127 Q60 136 82 127 M60 109 V140" stroke="${BI}" stroke-width="1.7" fill="none"/><path d="M42 107 Q50 111 58 112" stroke="#fff" stroke-opacity=".3" stroke-width="2" fill="none"/>`,
      poses: { neutral: '', thumb: `${arm3(['94 134', '108 112', '103 96'], '#262b31', '')}${fist(103, 88, '#e0ac82', '104 74')}` } }
  };
  const DEFAULT_POSE = { hearing: ['commissioner', 'gavel'], hearing2: ['commissioner', 'point'], crisis: ['owner', 'point'], dynasty: ['owner', 'cigar'], story: ['coach', 'clipboard'], storyEnd: ['coach', 'clap'], draft: ['coach', 'clipboard'], presser: ['kessler', 'notepad'], allstar: ['kessler', 'notepad'], deadline: ['rival', 'crossed'], unlock: ['coach', 'clipboard'], identity: ['coach', 'clap'], tradeDemand: ['coach', 'neutral'] };
  ART.poseFor = type => (DEFAULT_POSE[type] || [null, 'neutral'])[1];
  ART.portrait = (who, expr, pose, size) => {
    const B = BODY[who] || BODY.coach;
    const head = ART.character(who, expr, 100)
      .replace(/<svg[^>]*>/, '').replace('</svg>', '')
      .replace(/<circle cx="50" cy="50" r="48"[^>]*\/>/, '')
      .replace(/<path d="M14 100 Q16 78 50 76 Q84 78 86 100 Z"[^>]*\/>/, '');
    size = size || 84;
    return `<svg class="char portrait p-${who}" viewBox="0 0 120 140" width="${size}" height="${Math.round(size * 140 / 120)}" aria-hidden="true">
      <rect width="120" height="140" rx="6" fill="${B.bg}"/><path d="M0 120 H120 V140 H0Z" fill="rgba(0,0,0,.06)"/>
      ${B.body}<g transform="translate(10 4)">${head}</g>${(B.poses[pose] || '')}</svg>`;
  };

  // ---------------------------------------------------------------------------
  // The office wall: a window onto the stadium that follows the calendar
  // ---------------------------------------------------------------------------
  ART.officeWall = S => {
    const ph = ART.seasonPhase(S), titles = (S.career || {}).titles || 0;
    const sky = { spring: ['#9cc9ea', '#e8f3f8'], summer: ['#6fb2e6', '#cde7f6'], deadline: ['#5f8fc4', '#f6d39a'], september: ['#4f6fa8', '#f6b47a'], playoffs: ['#141a2c', '#3a2a48'], offseason: ['#9aa7b4', '#dfe4ea'] }[ph];
    const decor = {
      spring: '<g transform="translate(716 66)"><rect x="0" y="22" width="26" height="22" fill="#b8693a" stroke="#1f1b16" stroke-width="2"/><path d="M13 22 V4 M13 12 q-10 -6 -12 -14 M13 10 q10 -6 14 -12" stroke="#2c6b3e" stroke-width="2.5" fill="none"/><circle cx="1" cy="-2" r="4" fill="#f2a6c0"/><circle cx="27" cy="-2" r="4" fill="#f2a6c0"/><circle cx="13" cy="2" r="4" fill="#f6e08a"/></g>',
      deadline: '<g transform="translate(690 18)"><rect width="64" height="70" fill="#fbf8ef" stroke="#1f1b16" stroke-width="2"/><rect width="64" height="14" fill="#b8241b"/><text x="32" y="11" text-anchor="middle" font-family="IBM Plex Sans" font-weight="700" font-size="9" fill="#fff">JULY</text>' + Array.from({ length: 20 }, (_, i) => `<rect x="${5 + (i % 5) * 11}" y="${20 + Math.floor(i / 5) * 12}" width="9" height="9" fill="none" stroke="#c9bfa8"/>`).join('') + '<circle cx="42" cy="48" r="8" fill="none" stroke="#b8241b" stroke-width="2.5"/><text x="32" y="86" text-anchor="middle" font-family="Permanent Marker" font-size="9" fill="#b8241b">DEADLINE</text></g>',
      september: '<g transform="translate(690 22)"><rect width="70" height="56" fill="#fbf8ef" stroke="#1f1b16" stroke-width="2"/><path d="M6 46 L20 38 L32 42 L44 26 L58 18 L64 10" stroke="#b8241b" stroke-width="2.5" fill="none"/><path d="M6 50 H64" stroke="#8a8578"/><text x="35" y="70" text-anchor="middle" font-family="Permanent Marker" font-size="9" fill="#1f1b16">the race</text></g>',
      playoffs: '<g>' + Array.from({ length: 10 }, (_, i) => `<path d="M${i * 100} 0 q50 30 100 0" fill="${['#b8241b', '#f4f2ec', '#25508f'][i % 3]}" stroke="#1f1b16" stroke-width="1"/>`).join('') + '</g>',
      offseason: '<g transform="translate(716 74)"><rect width="40" height="34" rx="4" fill="#8a8578" stroke="#1f1b16" stroke-width="2"/><path d="M6 8 H34 M6 14 H34 M6 20 H34" stroke="#e85a2a" stroke-width="2"/></g>',
      summer: ''
    }[ph];
    const hr = new Date().getHours();
    const clockNight = hr < 6 || hr >= 20, clockDusk = hr >= 17 && hr < 20, clockDawn = hr >= 6 && hr < 8;
    if (ph !== 'playoffs' && ph !== 'offseason') { if (clockNight) sky[0] = '#0d1220', sky[1] = '#2a2340'; else if (clockDusk) sky[0] = '#4f6fa8', sky[1] = '#f6a46a'; else if (clockDawn) sky[0] = '#8fa8d0', sky[1] = '#f6d6b0'; }
    const night = ph === 'playoffs' || (clockNight && ph !== 'offseason');
    const rainy = S._lastWeather === 'rain';
    const lamp = (x, y, k) => `${night ? `<circle cx="${x}" cy="${y}" r="${34 * k}" fill="url(#ow-glow)"/>` : ''}<path d="M${x - 1.5 * k} ${y} h${3 * k} V76 h${-3 * k}Z M${x - 15 * k} ${y - 6 * k} h${30 * k} v${12 * k} h${-30 * k}Z" fill="#141019"/>${Array.from({ length: 10 }, (_, i) => `<circle cx="${x + ((i % 5) - 2) * 5.6 * k}" cy="${y + (i < 5 ? -2.6 : 2.6) * k}" r="${1.8 * k}" fill="${night ? '#fff8dc' : '#cfc9bb'}"/>`).join('')}`;
    const now = new Date(), hand = (deg, len, w) => `<path d="M0 0 V${-len}" transform="rotate(${deg})" stroke="#1f1b16" stroke-width="${w}" stroke-linecap="round"/>`;
    return `<svg class="officewall" viewBox="0 0 1000 110" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Your office wall: ${ART.PHASE_NAMES[ph]}">
      <defs><linearGradient id="ow-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
        <radialGradient id="ow-glow"><stop offset="0" stop-color="#fff3c4" stop-opacity=".75"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient>
        <linearGradient id="ow-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1a0c" stop-opacity=".22"/><stop offset=".35" stop-color="#2a1a0c" stop-opacity="0"/><stop offset="1" stop-color="#2a1a0c" stop-opacity=".12"/></linearGradient>
        <pattern id="ow-paper" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="${['#d9ccb0', '#d3c3a3', '#cbb897', '#c2ad89', '#b9a27c'][Math.min(4, (S.season || 1) - 1)]}"/><path d="M0 0 H12 V24 H0Z" fill="#fff" opacity=".09"/><path d="M12 0 V24" stroke="#7a6234" stroke-width=".8" opacity=".2"/></pattern>
        <clipPath id="ow-win"><rect width="380" height="96"/></clipPath></defs>
      <rect width="1000" height="110" fill="url(#ow-paper)"/><rect width="1000" height="110" fill="url(#ow-shade)"/>
      <g transform="translate(300 8)">
        <rect x="-3" y="4" width="396" height="106" fill="#000" opacity=".2"/>
        <g clip-path="url(#ow-win)"><rect width="380" height="96" fill="url(#ow-sky)"/>
        ${night ? Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 53) % 380}" cy="${(i * 29) % 40}" r="${i % 4 ? .7 : 1.1}" fill="#fff" opacity=".75"/>`).join('') : '<circle cx="322" cy="22" r="11" fill="#fff6d0" opacity=".9"/><g fill="#fff" opacity=".55"><ellipse cx="96" cy="22" rx="26" ry="5"/><ellipse cx="112" cy="17" rx="16" ry="5"/><ellipse cx="238" cy="30" rx="22" ry="4"/></g>'}
        <path d="M0 80 V52 h20 v-10 h16 v14 h14 v-20 h14 v16 h22 V40 h12 v10 h18 V46 h20 v8 h24 V34 h12 v18 h20 V44 h16 v10 h22 V38 h14 v14 h18 V46 h20 v8 h16 V36 h12 v16 h20 V48 h30 V80Z" fill="${night ? '#1b1930' : '#7c8894'}" opacity="${night ? .9 : .6}"/>
        ${lamp(120, 26, .7)}${lamp(260, 26, .7)}
        <path d="M0 48 Q190 72 380 48 V96 H0Z" fill="${night ? '#2b2338' : '#6b5a50'}"/><path d="M0 48 Q190 72 380 48" fill="none" stroke="${night ? '#54466a' : '#8d7a6d'}" stroke-width="2.500"/>
        ${Array.from({ length: 150 }, (_, i) => { const x = (i * 47) % 380, q = Math.pow((x - 190) / 190, 2), top = 63 - q * 12, r = i % 4; return `<rect x="${x}" y="${(top + r * (4.4 + q * 1.4)).toFixed(1)}" width="2" height="2" fill="${ph === 'offseason' ? '#8f98a2' : ['#e9dcc0', '#b8241b', '#e3ae2a', '#8b7fa0'][(i * 7) % 4]}" opacity=".75"/>`; }).join('')}
        <path d="M0 78 Q190 80 380 78 V96 H0Z" fill="${ph === 'september' ? '#4f6b37' : ph === 'offseason' ? '#dfe4ea' : '#2c6b3e'}"/><path d="M0 76.500 Q190 79 380 76.500" fill="none" stroke="#143a25" stroke-width="4.500"/>
        <path d="M112 96 Q190 78 268 96Z" fill="#b5814f" opacity="${ph === 'offseason' ? 0 : 1}"/>
        ${lamp(42, 20, 1)}${lamp(338, 20, 1)}
        ${ph === 'offseason' ? Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 37) % 380}" cy="${(i * 23) % 96}" r="1.6" fill="#fff"/>`).join('') + '<path d="M0 92 Q40 84 80 92 T160 92 T240 92 T320 92 T380 92 V96 H0Z" fill="#fff"/>' : ''}
        ${rainy ? Array.from({ length: 34 }, (_, i) => `<path d="M${(i * 41) % 380} ${(i * 23) % 80} q-1 6 0 ${6 + i % 9}" stroke="#dbe7f2" stroke-width="1.4" opacity=".75" fill="none"/><circle cx="${(i * 41) % 380}" cy="${(i * 23) % 80 + 6 + i % 9}" r="1.6" fill="#e8f0f8" opacity=".8"/>`).join('') : ''}
        <path d="M60 -4 L20 100 H52 L92 -4Z M250 -4 L210 100 H222 L262 -4Z" fill="#fff" opacity=".07"/></g>
        <path d="M-6 -6 H386 V102 H-6Z M4 4 V92 H187 V4Z M193 4 V92 H376 V4Z" fill="#6a452a" fill-rule="evenodd"/><path d="M-6 -6 H386 L376 4 H4Z" fill="#8d6240"/><path d="M4 4 V92 M193 4 V92" stroke="#3f2715" stroke-width="2"/><path d="M4 48 H187 M193 48 H376" stroke="#6a452a" stroke-width="4"/><path d="M4 50.500 H187 M193 50.500 H376" stroke="#3f2715" stroke-width="1" opacity=".6"/>
        <rect x="-14" y="94" width="408" height="9" rx="1" fill="#8d6240"/><rect x="-14" y="101" width="408" height="3" fill="#3f2715"/>
      </g>
      <g transform="translate(52 16) rotate(-1.500)"><path d="M3 5 L203 25 L3 45Z" fill="#000" opacity=".2"/><path d="M0 0 L200 20 L0 40Z" fill="#b8241b"/><path d="M0 0 H13 V38.700 L0 40Z" fill="#f4ead2"/><path d="M17 5 L176 20 L17 35" fill="none" stroke="#f4ead2" stroke-width="1" stroke-dasharray="4 3" opacity=".55"/><circle cx="6" cy="6" r="2.500" fill="#e3ae2a"/><circle cx="6" cy="34" r="2.500" fill="#e3ae2a"/><text x="25" y="26" font-family="Permanent Marker" font-size="16" textLength="${Math.min(108, String(S.teamName || '').split(' ').pop().length * 13)}" lengthAdjust="spacingAndGlyphs" fill="#f4ead2">${esc(String(S.teamName || '').split(' ').pop().toUpperCase())}</text></g>
      ${Array.from({ length: Math.min(3, titles) }, (_, i) => `<g transform="translate(${60 + i * 52} 64)"><rect width="44" height="40" fill="#fbf8ef" stroke="#6a4122" stroke-width="4"/><path d="M14 10 H30 V18 Q30 28 22 28 Q14 28 14 18Z" fill="#e3ae2a"/><rect x="18" y="28" width="8" height="6" fill="#1f1b16"/></g>`).join('')}
      ${decor}
      <g transform="translate(890 40)"><circle cx="2" cy="4" r="26" fill="#000" opacity=".2"/><circle r="26" fill="#5d3c22"/><circle r="22" fill="#fbf8ef"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0 -20 V${i % 3 ? -18 : -15.5}" transform="rotate(${i * 30})" stroke="#1f1b16" stroke-width="${i % 3 ? 1 : 2}"/>`).join('')}${hand((now.getHours() % 12) * 30 + now.getMinutes() / 2, 10.5, 3)}${hand(now.getMinutes() * 6, 16, 2)}<circle r="2.200" fill="#b8241b"/></g>
      ${Array.from({ length: Math.min(4, (S.season || 1) - 1) }, (_, i) => `<g transform="translate(${215 + i * 18} ${76 - (i % 2) * 8}) rotate(${(i % 2 ? 3 : -4)})"><rect width="16" height="20" fill="#fbf8ef" stroke="#5a3a20" stroke-width="2"/><rect x="3" y="3" width="10" height="9" fill="#8a8578"/><text x="8" y="18" text-anchor="middle" font-size="4" font-family="IBM Plex Sans" fill="#1f1b16">S${i + 1}</text></g>`).join('')}
      ${(S.season || 1) >= 3 ? '<path d="M980 0 Q960 30 985 60" stroke="#8a7158" stroke-width="2" fill="none" opacity=".5"/><path d="M0 92 h1000" stroke="#8a7158" stroke-width="1" opacity=".35"/>' : ''}
      <text x="890" y="92" text-anchor="middle" font-family="Special Elite" font-size="13" fill="#4a4136">${ART.PHASE_NAMES[ph]}${clockNight ? ', after hours' : ''}</text>
    </svg>`;
  };
  // Umpires get faces: the player-face system, in umpire black, the same everywhere they appear
  ART.umpFace = (name, size) => UW.FX.playerFace({ id: 'ump:' + name, name, arch: 'none', mood: 40, age: 50 }, size || 30, '#1f1b16');

  // ---------------------------------------------------------------------------
  // Hand lettering for the biggest moments
  // ---------------------------------------------------------------------------
  ART.lettered = (text, opts) => {
    opts = opts || {};
    const col = UW.cleanColor(opts.color, '#b8241b'), id = 'lt' + (hash(text + (opts.sub || '')) % 1e6);
    const fs = Math.max(34, Math.min(76, 760 / Math.max(6, text.length)));
    return `<svg class="lettered" viewBox="0 0 600 ${opts.sub ? 190 : 150}" role="img" aria-label="${esc(text)}">
      <defs><path id="${id}" d="M40 118 Q300 ${opts.flat ? 118 : 40} 560 118"/></defs>
      <text font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="${fs}" letter-spacing="2" text-anchor="middle" fill="#1f1b16" transform="translate(5 5)"><textPath href="#${id}" startOffset="50%">${esc(text)}</textPath></text>
      <text font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="${fs}" letter-spacing="2" text-anchor="middle" fill="${col}" stroke="#1f1b16" stroke-width="2.5" paint-order="stroke"><textPath href="#${id}" startOffset="50%">${esc(text)}</textPath></text>
      <text font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="${fs}" letter-spacing="2" text-anchor="middle" fill="none" stroke="#fff6d0" stroke-width="1" opacity=".55" transform="translate(-1.5 -1.5)"><textPath href="#${id}" startOffset="50%">${esc(text)}</textPath></text>
      ${[[30, 70], [570, 70], [300, 18]].map(([x, y]) => `<path d="M${x} ${y - 10} l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z" fill="${col}" stroke="#1f1b16" stroke-width="1.2"/>`).join('')}
      ${opts.sub ? `<text x="300" y="170" text-anchor="middle" font-family="Permanent Marker" font-size="22" fill="currentColor">${esc(opts.sub)}</text>` : ''}
    </svg>`;
  };

  // ---------------------------------------------------------------------------
  // Big-moment scenes: the press conference, the parade, the boxes
  // ---------------------------------------------------------------------------
  ART.presser = rule => {
    const ink = '#1f1b16', seal = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#46546f" stroke="#5e6d8c" stroke-width="1.5"/><circle r="${r * .72}" fill="none" stroke="#8391b0" stroke-width="1"/><path d="M${-r * .36} ${-r * .3} q${r * .3} ${r * .3} 0 ${r * .6} M${r * .36} ${-r * .3} q${-r * .3} ${r * .3} 0 ${r * .6}" stroke="#aab6d0" stroke-width="1.4" fill="none"/></g>`;
    const mic = (x, y, f, tx) => `<path d="M${x} ${y + 10} Q${(x + tx) / 2} ${y + 26} ${tx} 152" stroke="#111" stroke-width="3" fill="none"/><g transform="translate(${x} ${y}) rotate(${(x - 240) * .5})"><rect x="-5" y="6" width="10" height="9" fill="${f}" stroke="${ink}" stroke-width="1.3"/><rect x="-6" y="-7" width="12" height="14" rx="5.5" fill="#2a2a2e" stroke="${ink}" stroke-width="1.5"/><path d="M-4 -2 H4 M-4 2 H4" stroke="#6b6f7a"/></g>`;
    const hack = (x, hair, coat, prop) => `<g transform="translate(${x} 176)"><path d="M-25 10 Q-24 -14 0 -16 Q24 -14 25 10Z" fill="${coat}" stroke="${ink}" stroke-width="2"/><ellipse cx="0" cy="-25" rx="11.5" ry="13" fill="${hair}" stroke="${ink}" stroke-width="2"/>${prop || ''}</g>`;
    const cam = '<path d="M14 -6 L20 -34" stroke="#1f1b16" stroke-width="8" stroke-linecap="round"/><rect x="5" y="-52" width="31" height="20" rx="2" fill="#26262a" stroke="#1f1b16" stroke-width="2"/><rect x="10" y="-60" width="14" height="9" fill="#d8d2c4" stroke="#1f1b16" stroke-width="1.6"/>', rec = '<path d="M-14 -6 L-19 -36" stroke="#1f1b16" stroke-width="8" stroke-linecap="round"/><rect x="-24" y="-56" width="10" height="20" rx="2" fill="#3a3f46" stroke="#1f1b16" stroke-width="1.8"/><circle cx="-19" cy="-51" r="1.8" fill="#e0483a"/>';
    return `<svg class="presser sketchy" viewBox="0 0 480 200" role="img" aria-label="The Commissioner's press conference">
    <rect width="480" height="200" fill="#33405a"/>${Array.from({ length: 16 }, (_, i) => seal(28 + (i % 8) * 61 + (i > 7 ? 30 : 0), i > 7 ? 74 : 26, 14)).join('')}
    <path d="M0 0 H58 Q46 90 62 200 H0Z M480 0 H422 Q434 90 418 200 H480Z" fill="#6e1a15" stroke="${ink}" stroke-width="2"/><path d="M18 0 Q12 100 20 200 M38 0 Q30 100 42 200 M462 0 Q468 100 460 200 M442 0 Q450 100 438 200" stroke="#3a0d0a" stroke-width="3" fill="none" opacity=".7"/>
    <ellipse cx="240" cy="78" rx="118" ry="84" fill="#fff6d0" opacity=".12"/>
    <g transform="translate(173 10)">${ART.portrait('commissioner', 'rage', 'point', 122).replace('<svg ', '<svg x="0" y="0" ').replace(/<rect width="120" height="140" rx="6"[^>]*\/><path d="M0 120 H120 V140 H0Z"[^>]*\/>/, '')}</g>
    <path d="M154 146 H326 L316 200 H164Z" fill="#6b4425" stroke="${ink}" stroke-width="3"/><path d="M148 138 H332 L328 149 H152Z" fill="#8a5a30" stroke="${ink}" stroke-width="2.5"/><path d="M154 141 H326" stroke="#c98f5a" stroke-width="2"/>
    ${[[212, 127, '#b8241b', 222], [230, 131, '#23508e', 234], [250, 131, '#e3ae2a', 246], [268, 127, '#2f7a45', 258]].map(q => mic(...q)).join('')}
    <circle cx="240" cy="165" r="12" fill="#e3ae2a" stroke="${ink}" stroke-width="2"/><path d="M236 158 q4 7 0 14 M244 158 q-4 7 0 14" stroke="#8e1a13" stroke-width="1.5" fill="none"/>
    ${hack(84, '#3a2a1c', '#4a4f5c', cam)}${hack(136, '#8a5a2b', '#6b5a44', '')}${hack(352, '#1f1b16', '#3b4a5c', rec)}${hack(404, '#9a958c', '#5b4c44', cam)}
    ${[[116, 114], [430, 108], [330, 96]].map(([x, y]) => `<path d="M${x} ${y - 17} l4 12 12 5 -12 5 -4 12 -4 -12 -12 -5 12 -5Z" fill="#fffbe6"/><circle cx="${x}" cy="${y}" r="22" fill="#fff6d0" opacity=".2"/>`).join('')}
    <rect x="0" y="176" width="480" height="24" fill="#b8241b" stroke="${ink}" stroke-width="1.5"/><rect x="0" y="176" width="46" height="24" fill="${ink}"/><circle cx="11" cy="188" r="3.5" fill="#e0483a"/><text x="30" y="192" text-anchor="middle" font-family="IBM Plex Sans" font-weight="800" font-size="11" fill="#fff">LIVE</text><text x="263" y="193" text-anchor="middle" font-family="IBM Plex Sans" font-weight="700" font-size="12" fill="#fff">LEAGUE OFFICE: ${esc(String(rule || 'A NEW RULE').toUpperCase().slice(0, 40))}</text>
  </svg>`;
  };
  // Everyone in a street scene: head, shoulders, a cap or hair, arms up if they mean it
  const h01 = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); };
  const SKINS = ['#f1c9a5', '#e0ac82', '#c68b5f', '#9c6b43', '#6e4a2f'];
  const person = (x, y, s, o) => {
    const skin = o.skin || SKINS[Math.floor(h01(x, y) * 5)], ink = '#1f1b16', arm = d => `<path d="M${d * 7} 5 L${d * 13} -5 L${d * 11} -17" fill="none" stroke="${ink}" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M${d * 7} 5 L${d * 13} -5 L${d * 11} -17" fill="none" stroke="${o.sleeve || o.shirt}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${d * 11}" cy="-18" r="2.8" fill="${skin}" stroke="${ink}"/>`;
    return `<g transform="translate(${x} ${y}) scale(${s})">${o.up === 2 || o.up === 'l' ? arm(-1) : ''}${o.up === 2 || o.up === 'r' ? arm(1) : ''}<path d="M-10.5 24 V9 Q-10 1.5 0 1.5 Q10 1.5 10.5 9 V24Z" fill="${o.shirt}" stroke="${ink}" stroke-width="1.4"/>${o.word ? '<path d="M-6 12 q2.5 -4 4.5 0 t4.5 0 t3.5 -1.5" fill="none" stroke="#f4f2ec" stroke-width="1.6" stroke-linecap="round"/>' : ''}
      <path d="M-2.4 -1 h4.8 v4 q-2.4 2 -4.8 0z" fill="${skin}"/><ellipse cx="0" cy="-6" rx="5.8" ry="6.8" fill="${skin}" stroke="${ink}" stroke-width="1.3"/>${o.back ? `<path d="M-5.8 -5 Q-6 -13 0 -13 Q6 -13 5.8 -5 Q0 0 -5.8 -5Z" fill="${o.hair || '#3a2a1c'}"/>`
      : `<circle cx="-2.1" cy="-6" r=".9" fill="${ink}"/><circle cx="2.1" cy="-6" r=".9" fill="${ink}"/><path d="M-2.7 -3.3 Q0 .6 2.7 -3.3Z" fill="#7a1f1a" stroke="${ink}" stroke-width=".7"/>`}${o.cap ? `<path d="M-6.2 -7.6 Q-6 -14 0 -14 Q6 -14 6.2 -7.6 ${o.back ? 'Q0 -5.8 -6.2 -7.6Z' : 'L8 -6.6 Q0 -9.4 -6.2 -7.6Z'}" fill="${o.cap}" stroke="${ink}" stroke-width="1.1"/>` : o.back ? '' : `<path d="M-5.9 -7 Q-6.5 -13.4 0 -13.4 Q6.5 -13.4 5.9 -7 Q3 -10.5 -5.9 -7Z" fill="${o.hair || '#3a2a1c'}"/>`}</g>`;
  };
  // The parade: ticker tape in a brick canyon, the open-top bus, and more people than bought tickets
  ART.parade = S => {
    const name = S ? String(S.teamName).toUpperCase() : 'CHAMPIONS', gid = 'par' + (S ? (S.season || 1) : 0), RED = '#b8241b', DARK = '#8e1a13', GOLD = '#e3ae2a';
    const B = [[-10, 128, -6, '#a9604a'], [118, 96, 22, '#c9b48c'], [214, 132, -12, '#7f8b98'], [346, 88, 36, '#b87a56'], [434, 78, 8, '#d3c4a4'], [688, 82, 14, '#9b6a58'], [770, 104, -10, '#c4b28e'], [874, 92, 32, '#6f7f90'], [966, 122, -4, '#b06a4e'], [1088, 122, 18, '#d0bf9c']];
    const facade = ([x, w, top, f], bi) => {
      const cols = Math.floor((w - 12) / 19), gap = (w - 12) / cols, rows = Math.floor((146 - top) / 27); let win = '';
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const wx = x + 6 + c * gap + gap / 2 - 5.5, wy = top + 14 + r * 27, q = h01(bi * 17 + c, r + 3), open = q > .68;
        win += `<rect x="${wx.toFixed(1)}" y="${wy}" width="11" height="16" fill="${open ? '#2b2622' : q > .4 ? '#5f7f9a' : '#7d9db6'}" stroke="#1f1b16" stroke-opacity=".55"/>${open ? `<circle cx="${(wx + 5.5).toFixed(1)}" cy="${wy + 9}" r="3" fill="${SKINS[Math.floor(q * 50) % 5]}"/><path d="M${(wx + 2).toFixed(1)} ${wy + 16} q3.5 -7 7 0z" fill="${[RED, GOLD, '#23508e', '#f4f2ec'][Math.floor(q * 90) % 4]}"/>` : `<path d="M${(wx + 5.5).toFixed(1)} ${wy} v16 M${wx.toFixed(1)} ${wy + 7} h11" stroke="#1f1b16" stroke-opacity=".35"/><path d="M${(wx + 1.5).toFixed(1)} ${wy + 6} l5 -5" stroke="#fff" stroke-opacity=".5"/>`}<rect x="${(wx - 1.5).toFixed(1)}" y="${wy + 16}" width="14" height="2.6" fill="#000" opacity=".22"/>`;
      }
      return `<rect x="${x}" y="${top}" width="${w}" height="190" fill="${f}"/><rect x="${x + w - 9}" y="${top}" width="9" height="190" fill="#000" opacity=".14"/><rect x="${x - 2}" y="${top}" width="${w + 4}" height="7" fill="#efe3c8"/><rect x="${x - 2}" y="${top + 7}" width="${w + 4}" height="3" fill="#000" opacity=".25"/>${win}
        <rect x="${x + 3}" y="162" width="${w - 6}" height="30" fill="#2a2420"/><path d="M${x + 2} 158 h${w - 4} l4 11 h-${w + 4}z" fill="${bi % 2 ? RED : '#2f5a3a'}"/>${Array.from({ length: Math.floor(w / 18) }, (_, i) => `<path d="M${x + 4 + i * 18} 158 h9 l.6 11 h-9.6z" fill="#f4f2ec"/>`).join('')}`;
    };
    const bunting = (x0, x1, y, sag) => { const n = 12, at = q => [x0 + (x1 - x0) * q, y + Math.sin(q * Math.PI) * sag]; return `<path d="M${x0} ${y} Q${(x0 + x1) / 2} ${y + sag * 2} ${x1} ${y}" fill="none" stroke="#1f1b16" stroke-width="1.2"/>${Array.from({ length: n }, (_, i) => { const a = at((i + .1) / n), b = at((i + .9) / n); return `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)} L${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2 + 13).toFixed(1)}Z" fill="${[RED, '#f4f2ec', GOLD][i % 3]}" stroke="#1f1b16" stroke-width=".7"/>`; }).join('')}`; };
    const conf = (n, seed, skip) => Array.from({ length: n }, (_, i) => { const x = h01(i, seed) * 1200, y = h01(seed, i) * 236; if (skip && x > 372 && x < 838 && y > 74 && y < 204) return ''; const f = [RED, GOLD, '#23508e', '#f4f2ec', '#f4f2ec'][i % 5], a = Math.floor(h01(i, i + seed) * 180); return i % 9 ? `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${i % 2 ? 4 : 6}" height="${i % 3 ? 8 : 5}" fill="${f}" transform="rotate(${a} ${x.toFixed(0)} ${y.toFixed(0)})"/>` : `<path d="M${x.toFixed(0)} ${y.toFixed(0)} q7 5 2 11 t3 11" fill="none" stroke="${f}" stroke-width="2.2" stroke-linecap="round"/>`; }).join('');
    const SHIRT = [RED, '#e9dcc0', GOLD, '#4a5a72', RED, '#7c6c8f', '#f4f2ec'], pickS = q => SHIRT[Math.floor(q * SHIRT.length)];
    const row = (y, s, step, seed) => Array.from({ length: Math.ceil(1220 / step) }, (_, i) => { const q = h01(i, seed), x = i * step - 6 + q * step * .4; if (seed === 5 && x > 356 && x < 850) return ''; return person(+x.toFixed(1), +(y + q * 4).toFixed(1), s, { shirt: pickS(h01(seed, i)), cap: q > .42 ? [RED, '#1f1b16', RED][i % 3] : '', hair: ['#3a2a1c', '#8a5a2b', '#1f1b16', '#c9a066'][i % 4], up: q > .72 ? 2 : q > .55 ? 'r' : 0 }); }).join('');
    const near = Array.from({ length: 34 }, (_, i) => { const q = h01(i, 77), x = i * 37 - 8 + q * 12; return person(+x.toFixed(1), +(238 + q * 9).toFixed(1), 1.55, { shirt: ['#3a2a26', '#2c3445', '#4a2320', '#3b3226'][i % 4], cap: q > .35 ? ['#5a1a15', '#22262b'][i % 2] : '', hair: ['#231a13', '#4a3320', '#17120e'][i % 3], skin: ['#b98a68', '#8f6546', '#6e4a2f'][i % 3], back: 1, up: q > .8 ? 2 : q > .62 ? 'l' : 0 }); }).join('');
    const placard = (x, y, w, t, r, f) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 10 V62" stroke="#8a6a45" stroke-width="4"/><rect x="${-w / 2}" y="-13" width="${w}" height="26" fill="${f || '#f7f3e6'}" stroke="#1f1b16" stroke-width="2"/><text y="6" text-anchor="middle" font-family="Permanent Marker, cursive" font-size="15" fill="#1f1b16">${t}</text></g>`;
    const riders = [[414, 1], [452, 2], [494, 'r'], [536, 2], [664, 2], [706, 'l'], [748, 2], [788, 'l']].map(([x, up], i) => person(x, 88 + (i % 2) * 3, 1.45, { shirt: RED, sleeve: '#f4f2ec', cap: DARK, up, word: 1, skin: SKINS[(i * 2 + 1) % 5] })).join('');
    const wheel = x => `<circle cx="${x}" cy="205" r="18" fill="#1a1714"/><circle cx="${x}" cy="205" r="10" fill="#8f8a80" stroke="#1f1b16" stroke-width="2"/><circle cx="${x}" cy="205" r="3.5" fill="#1f1b16"/>`;
    return `<svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${gid}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb8df"/><stop offset="1" stop-color="#f3dfb8"/></linearGradient><linearGradient id="${gid}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".34"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></linearGradient></defs>
      <rect width="1200" height="260" fill="url(#${gid}s)"/><path d="M500 190 V92 h30 V70 h26 V104 h22 V58 l14 -20 14 20 V96 h24 V78 h34 V190Z" fill="#a9b4bd"/>${B.map(facade).join('')}
      <path d="M0 0 H1200 V190 H0Z" fill="url(#${gid}l)"/>${bunting(214, 520, 26, 22)}${bunting(680, 966, 24, 22)}${bunting(-10, 214, 44, 16)}${bunting(966, 1210, 42, 16)}
      <rect y="188" width="1200" height="8" fill="#cfc6b4"/><rect y="196" width="1200" height="64" fill="#5f5c57"/><path d="M0 196 H1200" stroke="#1f1b16" stroke-opacity=".4" stroke-width="2"/><path d="M0 222 H1200" stroke="#e9d98a" stroke-width="3" stroke-dasharray="34 24" opacity=".7"/>
      ${row(172, .95, 19, 5)}${row(182, 1.08, 22, 5)}${conf(170, 11)}
      <ellipse cx="604" cy="222" rx="250" ry="8" fill="#000" opacity=".32"/>
      ${riders}${person(600, 89, 1.75, { shirt: '#2c3445', up: 2, hair: '#3a2a1c', skin: '#e7b892' })}<path d="M596 93 h8 l1.5 22 h-11z" fill="${RED}"/><path d="M590.5 76.5 h8 v4.5 h-8z M601.5 76.5 h8 v4.5 h-8z" fill="#111"/>
      <g transform="translate(600 41)"><path d="M-15 -26 H15 V-14 Q13 0 4 4 V11 H11 V17 H-11 V11 H-4 V4 Q-13 0 -15 -14Z" fill="#f0c04a" stroke="#1f1b16" stroke-width="2.2" stroke-linejoin="round"/><path d="M-15 -22 H-23 Q-25 -6 -10 -3 M15 -22 H23 Q25 -6 10 -3" fill="none" stroke="#1f1b16" stroke-width="5"/><path d="M-15 -22 H-23 Q-25 -6 -10 -3 M15 -22 H23 Q25 -6 10 -3" fill="none" stroke="#f0c04a" stroke-width="2.2"/><path d="M-9 -22 V-12" stroke="#fff6d0" stroke-width="3" stroke-linecap="round"/></g>
      <path d="M372 116 H838 V196 Q838 204 830 204 H380 Q372 204 372 196Z" fill="${RED}" stroke="#1f1b16" stroke-width="3"/><path d="M374 180 H836 V202 H374Z" fill="${DARK}"/><path d="M372 118 H838" stroke="#1f1b16" stroke-width="3"/><path d="M374 121.5 H836" stroke="#ff7a6a" stroke-width="2"/>
      <path d="M376 104 H834" stroke="${GOLD}" stroke-width="3.6"/><path d="${Array.from({ length: 17 }, (_, i) => `M${380 + i * 28} 104 V117`).join('')}" stroke="${GOLD}" stroke-width="2.6"/>
      <rect x="392" y="127" width="426" height="38" fill="#f7f3e6" stroke="#1f1b16" stroke-width="2.2"/><rect x="396" y="131" width="418" height="30" fill="none" stroke="${GOLD}" stroke-width="1.6"/><text x="605" y="152.5" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="${name.length > 26 ? 15 : name.length > 20 ? 18 : 20}" fill="#1f1b16">${esc(name)}: CHAMPIONS</text>
      ${Array.from({ length: 11 }, (_, i) => `<rect x="${394 + i * 34}" y="170" width="28" height="15" rx="2" fill="#24313c" stroke="#1f1b16" stroke-width="1.5"/><path d="M${397 + i * 34} 182 l8 -9" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>`).join('')}<path d="M774 169 H832 V188 H774Z" fill="#8fb4cc" stroke="#1f1b16" stroke-width="2"/><path d="M780 185 l12 -13 M790 186 l12 -13" stroke="#fff" stroke-opacity=".6" stroke-width="2.5"/><circle cx="830" cy="195" r="5" fill="#fff6d0" stroke="#1f1b16" stroke-width="1.5"/><rect x="372" y="192" width="6" height="7" fill="#ffb02e"/>
      ${wheel(456)}${wheel(752)}${conf(90, 31, true)}${near}${placard(258, 188, 96, 'WORTH IT', -5)}${placard(942, 190, 150, 'SORRY, TRADITION', 4, '#ffe9b0')}${placard(1100, 196, 70, 'BOO!', -7)}${placard(90, 196, 116, 'PAGE 1 RULES', 5)}</svg>`;
  };
  // Fired: the office after they have been through it
  ART.firedDesk = S => {
    const titles = S && S.career ? S.career.titles : 0, INK = '#1f1b16';
    const box = (x, y, w, h, label, stuff) => { const d = 16, fs = Math.min(16, (w - 14) / (label.length * .64)); return `<g transform="translate(${x} ${y})"><ellipse cx="${w / 2 + 6}" cy="${h + 1}" rx="${w / 2 + 14}" ry="6" fill="#000" opacity=".32"/><path d="M0 0 L${d} ${-d * .8} H${w + d} L${w} 0Z" fill="#6f5230" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>${stuff || ''}<path d="M${w} 0 l${d} ${-d * .8} v${h - 4} l${-d} ${d * .8 + 4}z" fill="#9b7845" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M0 0 H${w} V${h} H0Z" fill="#cda56c" stroke="${INK}" stroke-width="2.4"/><path d="M0 0 H${w} l6 9 H-7z" fill="#dcb981" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M0 ${h - 5} H${w}" stroke="#000" stroke-opacity=".14" stroke-width="8"/><text x="${w / 2}" y="${h * .5 + 11}" text-anchor="middle" font-family="Permanent Marker, cursive" font-size="${fs.toFixed(1)}" fill="${INK}">${label}</text></g>`; };
    const ghost = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#7a6a55"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#4a3f33" stroke-width="1.5"/><circle cx="${x + w / 2}" cy="${y - 7}" r="2.2" fill="#cfc6b4"/><path d="M${x + w / 2 + 1} ${y - 5} l3 4" stroke="#2a241e"/>`;
    return `<svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="fdw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b4034"/><stop offset="1" stop-color="#66574a"/></linearGradient><linearGradient id="fdd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7d5633"/><stop offset="1" stop-color="#4d331e"/></linearGradient><radialGradient id="fdl" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#fff0c0" stop-opacity=".55"/><stop offset="1" stop-color="#fff0c0" stop-opacity="0"/></radialGradient></defs>
      <rect width="1200" height="260" fill="url(#fdw)"/><rect y="118" width="1200" height="60" fill="#3f3329"/>${Array.from({ length: 25 }, (_, i) => `<path d="M${i * 50} 118 V178" stroke="#2a211a" stroke-width="2"/>`).join('')}<rect y="113" width="1200" height="7" fill="#7a5c3b"/><path d="M0 113.5 H1200" stroke="#a88556"/>
      <rect x="66" y="8" width="212" height="112" fill="#2a211a"/><rect x="72" y="12" width="200" height="102" fill="#26324a"/><path d="M72 114 V70 h22 v-16 h24 v30 h18 V44 h26 v40 h20 V60 h30 v26 h18 V50 h20 v30 h22 V114Z" fill="#161d2e"/>${Array.from({ length: 22 }, (_, i) => `<rect x="${78 + (i * 37) % 188}" y="${66 + (i * 13) % 44}" width="3" height="4" fill="#f0c96a" opacity="${.3 + (i % 4) * .2}"/>`).join('')}${Array.from({ length: 26 }, (_, i) => `<path d="M${76 + (i * 31) % 194} ${14 + (i * 23) % 84} l-4 12" stroke="#a9bcd6" stroke-opacity=".5" stroke-width="1.3"/>`).join('')}<path d="M172 12 V114" stroke="#2a211a" stroke-width="6"/>
      ${Array.from({ length: 8 }, (_, i) => `<path d="M68 ${12 + i * 6.5} H276" stroke="#b8a98e" stroke-width="4"/><path d="M68 ${14 + i * 6.5} H276" stroke="#000" stroke-opacity=".35"/>`).join('')}<path d="M264 60 V96" stroke="#cfc6b4" stroke-width="1.5"/><circle cx="264" cy="98" r="3" fill="#cfc6b4"/>
      ${ghost(322, 26, 74, 54)}${ghost(414, 18, 52, 68)}${ghost(484, 34, 60, 42)}<g transform="rotate(-9 590 26)"><rect x="566" y="30" width="62" height="44" fill="#2a211a" stroke="${INK}" stroke-width="3"/><rect x="571" y="35" width="52" height="34" fill="#efe3c8"/><path d="M577 44 H617 M577 51 H611 M577 58 H617" stroke="#8a8578" stroke-width="2"/></g>
      <rect x="884" y="-4" width="150" height="182" fill="#2a211a"/><rect x="892" y="2" width="134" height="176" fill="#6b4a2e"/><rect x="904" y="10" width="110" height="88" fill="#c9d3cf"/><path d="M904 98 L960 10 H990 L934 98Z" fill="#fff" opacity=".28"/><rect x="904" y="10" width="110" height="88" fill="none" stroke="${INK}" stroke-width="2.5"/><g font-family="Playfair Display, Georgia, serif" font-weight="900" text-anchor="middle" fill="${INK}"><text x="959" y="48" font-size="17">GEN<tspan fill-opacity=".18">ER</tspan>AL</text><text x="959" y="70" font-size="17"><tspan fill-opacity=".18">M</tspan>ANA<tspan fill-opacity=".18">G</tspan>ER</text></g><path d="M922 80 l9 5 M986 40 l10 6 M932 36 l-9 5" stroke="#8d9a96" stroke-width="2"/><rect x="908" y="112" width="102" height="52" fill="none" stroke="#4d331e" stroke-width="3"/><circle cx="1012" cy="120" r="6" fill="#d8b04a" stroke="${INK}" stroke-width="2"/>
      <path d="M1100 178 V44" stroke="#2a1d12" stroke-width="7"/><path d="M1100 54 q-20 -2 -20 -16 M1100 54 q20 -2 20 -16 M1100 78 q16 -2 16 -13" fill="none" stroke="#2a1d12" stroke-width="5" stroke-linecap="round"/><path d="M1082 40 q-7 28 -6 46 l6 -2 l4 4 q4 -22 4 -46z" fill="${'#b8241b'}" stroke="${INK}" stroke-width="2"/>
      <rect y="174" width="1200" height="86" fill="url(#fdd)"/><rect y="172" width="1200" height="7" fill="#a87a4c"/><path d="M0 172.5 H1200" stroke="#d0a573" stroke-width="1.5"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${(i * 173) % 1100} ${190 + (i * 17) % 62} q90 ${i % 2 ? 5 : -5} 200 1" stroke="#3b2614" stroke-opacity=".5" stroke-width="1.5" fill="none"/>`).join('')}
      <ellipse cx="764" cy="214" rx="150" ry="34" fill="#ffe9b0" opacity=".2"/><path d="M738 98 L640 214 H888 L782 98Z" fill="url(#fdl)"/><ellipse cx="826" cy="198" rx="30" ry="7" fill="#1d3a2a" stroke="${INK}" stroke-width="2"/><path d="M826 196 V104 L792 80" stroke="#1f1b16" stroke-width="8" fill="none" stroke-linejoin="round"/><path d="M826 196 V104 L792 80" stroke="#c9a24a" stroke-width="4" fill="none" stroke-linejoin="round"/><path d="M728 100 Q734 70 762 66 Q790 68 796 100Z" fill="#1f6b46" stroke="${INK}" stroke-width="2.6"/><path d="M740 92 Q744 78 756 73" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="762" cy="101" rx="26" ry="4.5" fill="#fff6d0"/>
      ${box(108, 116, 156, 76, `TROPHIES (${titles})`, titles ? '<path d="M40 -4 v-22 h22 v22z" fill="#e3ae2a" stroke="#1f1b16" stroke-width="2"/>' : '<path d="M52 -4 q-3 -16 8 -18 q12 2 9 18z" fill="#c9c3b4" stroke="#1f1b16" stroke-width="2" opacity=".9"/>')}${box(296, 128, 124, 66, 'CLIPPINGS', '<path d="M20 -2 l4 -24 h34 l2 24z M60 -2 l10 -20 h30 l-6 20z" fill="#efe9da" stroke="#1f1b16" stroke-width="1.8"/><path d="M29 -18 h24 M28 -11 h26 M74 -15 h20" stroke="#8a8578" stroke-width="2"/>')}
      ${box(446, 118, 168, 84, 'DESK STUFF', '<path d="M34 -2 q-26 -28 -30 -46 q22 4 32 32 q-8 -36 2 -52 q14 20 8 50 q8 -28 28 -34 q-2 28 -26 50z" fill="#3f7a45" stroke="#1f1b16" stroke-width="2" stroke-linejoin="round"/><path d="M36 -6 q0 -26 2 -46" stroke="#2c5a33" stroke-width="2" fill="none"/><path d="M96 -2 V-28 H128 V-2z" fill="#f4f2ec" stroke="#1f1b16" stroke-width="2.2"/><path d="M128 -23 q14 0 12 10 q-2 8 -12 7" fill="none" stroke="#1f1b16" stroke-width="3.4"/><text x="112" y="-9" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-weight="800" font-size="9.5" fill="#b8241b">#1 GM</text>')}
      <g transform="translate(668 190) rotate(-6)"><rect x="3" y="4" width="112" height="56" fill="#000" opacity=".3"/><rect width="112" height="56" fill="#ffc9d6" stroke="${INK}" stroke-width="1.8"/><text x="56" y="19" text-anchor="middle" font-family="Special Elite, monospace" font-size="13" fill="#3a1d24">PINK SLIP</text><path d="M10 28 H100 M10 36 H92 M10 44 H70" stroke="#a8697a" stroke-width="2"/><path d="M76 48 q8 -12 13 -3 t14 -4" stroke="#23508e" stroke-width="2" fill="none"/></g>
      <g transform="translate(1046 190) rotate(4)"><path d="M-52 -40 H56 V54 H-52Z" fill="#dfe7ea" fill-opacity=".34" stroke="#e9eef0" stroke-width="2.5"/><rect x="-36" y="-14" width="76" height="58" fill="#23508e" stroke="${INK}" stroke-width="2.4"/><path d="M-26 -14 V44" stroke="#16345e" stroke-width="4"/><rect x="-14" y="-2" width="44" height="18" fill="#f7f3e6"/><text x="8" y="11" text-anchor="middle" font-family="Permanent Marker, cursive" font-size="8" fill="${INK}">NOTEBOOK</text><rect x="-52" y="-40" width="108" height="19" fill="#b8241b"/><text x="2" y="-26.5" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-weight="800" font-size="13" letter-spacing="2" fill="#fff">EVIDENCE</text><path d="M-40 -10 L-28 40" stroke="#fff" stroke-opacity=".55" stroke-width="4"/></g>
      <ellipse cx="868" cy="232" rx="19" ry="6.5" fill="none" stroke="#2e1c0e" stroke-width="3" opacity=".6"/><path d="M0 0 H1200 V260 H0Z" fill="#1a120a" opacity=".1"/></svg>`;
  };

  // ---------------------------------------------------------------------------
  // Managers get faces: a bust in a team jacket under the player-face head
  // ---------------------------------------------------------------------------
  ART.managerBust = (name, color, size) => {
    size = size || 60;
    const head = UW.FX.playerFace({ id: 'mgr:' + name, name, arch: 'none', mood: 45, age: 55 }, 100, color || '#1f1b16').replace(/<svg[^>]*>/, '').replace('</svg>', '');
    return `<svg class="char portrait p-mgr" viewBox="0 0 120 140" width="${size}" height="${Math.round(size * 140 / 120)}" aria-hidden="true">
      <rect width="120" height="140" rx="6" fill="#e9e1cf"/><path d="M14 140 Q16 100 60 94 Q104 100 106 140Z" fill="${color || '#2c3445'}" stroke="#1f1b16" stroke-width="2.5"/>
      <path d="M48 96 L60 116 L72 96" fill="#f4f2ec"/><path d="M60 100 V140" stroke="#1f1b16" stroke-width="1.5" opacity=".5"/>
      <g transform="translate(10 6)">${head}</g></svg>`;
  };

  // ---------------------------------------------------------------------------
  // The postgame show: two pundits who disagree about you
  // ---------------------------------------------------------------------------
  ART.analysts = (rep, S) => {
    const key = `${S.season}/${S.day}`, T = UW.teamById ? UW.teamById(rep.opp) : { name: 'them' };
    const us = String(S.teamName || 'they').split(' ').pop();
    const m = rep.malice.toFixed(1);
    const hi = Math.max(rep.score.us, rep.score.them), lo2 = Math.min(rep.score.us, rep.score.them);
    const marty = rep.malice >= 1.5 ? pickH([`That's not baseball. That's ${m} runs of something else.`, `I've covered this game forty years. I want to shower.`, `The ${us} should be embarrassed. They won't be.`, `My father loved this game. Tonight I'm glad he can't see it.`, `${m} malice runs. They're keeping score of the wrong thing.`, `The ${T.name} pitcher needs a hug and a lawyer.`, `Someone should write a rule. Oh wait. Someone keeps having to.`], key)
      : rep.win ? pickH([`Fine. They won. I'm still watching them.`, `A quiet night for the ${us}. Suspiciously quiet.`, `${hi}-${lo2}. I checked the replay twice for something. Nothing.`, `Even a broken clock. That's all.`, `They played it straight. I don't trust it.`, `Credit where it's due, and it's due for once.`], key)
      : pickH([`Karma. That's all I'll say.`, `Good. Maybe they'll learn.`, `${hi}-${lo2}. Baseball fixed itself tonight.`, `The ${T.name} just played baseball at them. Wild idea.`, `I'd say humbled, but they'd need humility.`, `Nobody in that clubhouse will learn a thing. But it was nice.`, `That's what happens when the notebook runs out of pages.`], key);
    const dee = rep.malice >= 1.5 ? pickH([`It's ${m} runs, Marty. Runs count.`, `Show me where in the rulebook it says they can't. Page number.`, `The ${T.name} lost their heads. That's on them.`, `Psychology is part of the sport. Always has been.`, `If your pitcher can't handle a long stare, that's a scouting problem.`, `They're not cheating. They're reading the room. Loudly.`, `Every team does this. These guys just write it down.`], key + 'd')
      : rep.win ? pickH([`A win's a win. Write it down.`, `They beat the ${T.name} straight up. Relax.`, `See? They can play. That's the scary part.`, `The quiet ones are the setup, Marty.`, `Put it in the standings. It counts the same.`, `Clean win. Somebody tell the commissioner, he'll faint.`], key + 'd')
      : pickH([`They'll be back. And they'll be worse.`, `Down ${rep.score.them}-${rep.score.us}. Expect retaliation.`, `One loss. They have a notebook full of answers.`, `The ${T.name} poked the bear. Bad idea.`, `Write this down: next series gets ugly.`, `They lose like they win. Annoyingly.`], key + 'd');
    const bust = (name, color, line, cls) => `<div class="pundit ${cls}">${ART.managerBust(name, color, 54)}<div><div class="pn">${esc(name)}</div><div class="pl">“${esc(line)}”</div></div></div>`;
    return `<div class="postshow"><div class="ps-head"><span>THE POSTGAME SHOW</span><span class="live">LIVE</span></div>
      ${bust('Marty Kessler', '#6b5a44', marty, 'a')}${bust('Dee Fontaine', '#23508e', dee, 'b')}</div>`;
  };

  // ---------------------------------------------------------------------------
  // Art packs: drop your own images into art/ and list them in art/pack.json.
  // Anything listed replaces the generated art; anything missing stays generated.
  // ---------------------------------------------------------------------------
  UW.ARTPACK = { portraits: {}, photos: {}, crests: {}, players: {} };
  // Broadcast player sprites (v17): "players": { pose: { front|back|side: file, mask: file } }.
  // Drawn feet-down, facing right for side views; an optional mask (white where the jersey is)
  // lets one set of drawings take every team's colours.
  const spriteCache = new Map();
  UW.ARTPACK.sprite = (pose, view, jersey) => {
    const P = UW.ARTPACK.players[pose] || (pose === 'jog' ? UW.ARTPACK.players.run : null);
    const im = P && (P[view] || P.front);
    if (!im || !im.complete || !im.naturalWidth) return null;
    const mask = P.masks && P.masks[view];
    if (!mask || !mask.complete || !mask.naturalWidth || !jersey || typeof document === 'undefined') return im;
    const key = pose + view + jersey;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
    const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
    const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; const tx = t.getContext('2d');
    tx.drawImage(mask, 0, 0, cv.width, cv.height); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = jersey; tx.fillRect(0, 0, cv.width, cv.height);
    x.globalCompositeOperation = 'multiply'; x.drawImage(t, 0, 0);
    spriteCache.set(key, cv); return cv;
  };
  const imgTag = (src, w, h, cls, alt) => `<img class="packart ${cls || ''}" src="${esc(src)}" width="${w}" height="${h}" alt="${esc(alt || '')}" loading="lazy">`;
  const svgImage = (src, w, h, alt) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(alt || '')}"><image href="${esc(src)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/></svg>`;
  ART.loadArtPack = async () => {
    if (typeof fetch !== 'function' || typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) return false;
    try {
      const r = await fetch('art/pack.json', { cache: 'no-cache' });
      if (!r.ok) return false;
      const pk = await r.json(), base = 'art/';
      ['portraits', 'photos', 'crests'].forEach(k => Object.entries(pk[k] || {}).forEach(([id, f]) => { if (f) UW.ARTPACK[k][id] = base + f; }));
      const loadImg = f => { const im = new Image(); im.src = base + f; return im; };
      Object.entries(pk.players || {}).forEach(([pose, views]) => {
        const e = UW.ARTPACK.players[pose] = { masks: {} };
        Object.entries(views || {}).forEach(([v, f]) => { if (typeof f !== 'string') return; if (v === 'mask') e.masks.front = e.masks.back = e.masks.side = loadImg(f); else if (/^mask-/.test(v)) e.masks[v.slice(5)] = loadImg(f); else e[v] = loadImg(f); });
      });
      const n = ['portraits', 'photos', 'crests', 'players'].reduce((a, k) => a + Object.keys(UW.ARTPACK[k]).length, 0);
      if (!n) return false;
      const P = UW.ARTPACK;
      const pPortrait = ART.portrait, pChar = ART.character, pPhoto = ART.newsPhoto, pCrest = ART.crest;
      ART.portrait = (who, expr, pose, size) => P.portraits[who] ? imgTag(P.portraits[who], size || 84, Math.round((size || 84) * 140 / 120), 'char portrait', who) : pPortrait(who, expr, pose, size);
      ART.character = (who, expr, size) => P.portraits[who] ? imgTag(P.portraits[who], size || 64, size || 64, 'char', who) : pChar(who, expr, size);
      ART.newsPhoto = (kind, spot) => P.photos[kind] ? svgImage(P.photos[kind], 240, 150, 'Newspaper photo: ' + kind) : pPhoto(kind, spot);
      ART.crest = (t, size) => t && P.crests[t.id] ? svgImage(P.crests[t.id], size || 40, Math.round((size || 40) * 1.15), t.name) : pCrest(t, size);
      return n;
    } catch (e) { return false; }
  };
})();
