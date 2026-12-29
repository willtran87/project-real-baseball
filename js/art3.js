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
    const raw = String(t.name).toUpperCase().slice(0, 14), word = esc(raw); // long names are squeezed to the chest, not cut off
    return `<svg viewBox="0 0 100 100" width="${size || 70}" height="${size || 70}" role="img" aria-label="${esc(t.name)} ${home ? 'home' : 'away'} jersey">
      <defs><clipPath id="jc-${tid}-${home ? 1 : 0}"><path d="M30 12 L42 8 Q50 14 58 8 L70 12 L92 28 L82 44 L74 38 L74 92 L26 92 L26 38 L18 44 L8 28 Z"/></clipPath></defs>
      <path d="M30 12 L42 8 Q50 14 58 8 L70 12 L92 28 L82 44 L74 38 L74 92 L26 92 L26 38 L18 44 L8 28 Z" fill="${body}" stroke="#1f1b16" stroke-width="2.5"/>
      ${home && K.stripes ? `<g clip-path="url(#jc-${tid}-1)" stroke="rgba(255,255,255,.35)" stroke-width="1.4">${Array.from({ length: 12 }, (_, i) => `<path d="M${10 + i * 7} 0 V100"/>`).join('')}</g>` : ''}
      <path d="M42 8 Q50 14 58 8" fill="none" stroke="${ink}" stroke-width="3"/>
      <text x="50" y="50" text-anchor="middle" font-family="${LETTER_FONT[K.letter || 'block'].replace(/'/g, '')}" font-weight="900" font-size="${raw.length > 7 ? 9.5 : 11}" ${raw.length > 6 ? 'textLength="42" lengthAdjust="spacingAndGlyphs"' : ''} fill="${ink}" ${K.letter === 'script' ? 'transform="rotate(-8 50 50)"' : ''}>${word}</text>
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
    return { kind: 'broadsheet', sev, name: 'THE DAILY BOX SCORE', tag: rep.playoff ? 'POSTSEASON EDITION' : `SEASON ${S.season || 1} · GAME ${S.day}`, kicker: rep.win ? 'Sports' : 'Sports · Late edition', color: '#1f1b16' };
  };
  ART.dateline = (S, paper) => {
    const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
    const vol = 80 + (S.season || 1), no = 100 + (S.day || 0) * 3 + (paper.kind === 'tabloid' ? 1 : 0);
    return `VOL. ${vol} · NO. ${no} · ${days[(S.day || 0) % 7]} · ${paper.kind === 'tabloid' ? '35¢' : '25¢'}`;
  };
  // The story itself: a few paragraphs written from what happened (deterministic per game)
  // Was it a quiet night? Not if somebody was thrown out, hurt, chased or shouted at for nine innings (v28).
  const LOUD = ['brawl', 'pitcherEjected', 'umpEject', 'chased', 'pitcherMeltdown', 'injury', 'retaliation', 'buntNoHit', 'signScandal'];
  const quiet = rep => rep.ire < 60 && !(rep.events || []).some(e => LOUD.includes(e.type));
  const an = n => (/^(8|11$|18$)/.test(String(n)) ? 'an' : 'a');
  ART.lede = (rep, S) => {
    const T = UW.teamById ? UW.teamById(rep.opp) : { city: 'Away', name: 'Them' };
    const us = S.teamName || 'the home side', key = `${S.season}/${S.day}`;
    const city = rep.home === false ? T.city : String(us).split(' ').slice(0, -1).join(' ') || T.city;
    const types = new Set((rep.events || []).map(e => e.type));
    const hi = Math.max(rep.score.us, rep.score.them), lo = Math.min(rep.score.us, rep.score.them);
    const p = [];
    p.push(`${String(city).toUpperCase()} — ` + (rep.win
      ? pickH([`The ${us} beat the ${T.name} ${hi}-${lo}, and almost nobody in the building wants to call it baseball.`, `The ${us} got past the ${T.name} ${hi}-${lo} on a night the sport would rather forget.`, `It finished ${hi}-${lo} to the ${us}. The ${T.name} will be filing paperwork.`], key)
      : pickH([`The ${T.name} beat the ${us} ${hi}-${lo}, and for once the ${us} had nothing to say about it.`, `The ${us} fell to the ${T.name} ${hi}-${lo}. Their critics took it well.`, `Karma, or something like it, arrived in the form of ${an(hi)} ${hi}-${lo} loss to the ${T.name}.`], key)));
    const m1 = rep.malice.toFixed(1);
    if (rep.malice >= 1.5) p.push(pickH([`By this newspaper's count, ${m1} of the ${us}' runs came not from hitting but from what one league official, speaking on condition of anonymity, called "a pattern of conduct." The opposing staff walked, balked and hung pitches at a rate not seen since records began.`,
      `The box score says ${hi}-${lo}. The box score does not have a column for what happened to the ${T.name} pitching staff's nerves, which accounted for ${m1} runs by this paper's count.`,
      `Scouts in attendance described the ${T.name} starter as "fine until about the third, and then not fine in a way I've never seen." The ${us} scored ${m1} runs in the wreckage.`,
      `${m1} runs, by our arithmetic, came from pitches thrown by a man who was no longer entirely present. The ${us} declined to comment, then commented at length.`], key + 'm'));
    else if (!quiet(rep)) p.push(pickH([`The ${us} did what they always do, at the usual volume. By this paper's count it was worth ${m1} runs. The rest was baseball.`,
      `The noise from the ${us} dugout was considerable. Its effect on the scoreboard was ${rep.malice > 0 ? `${m1} runs` : 'nothing at all'}.`,
      `The ${T.name} were provoked, by most accounts, from the first inning. ${rep.malice > 0 ? `It cost them ${m1} runs.` : 'It did not cost them a run.'}`,
      `The ${us} brought the notebook. ${rep.malice > 0 ? `It paid ${m1} runs, which is less than it has paid before.` : 'It paid nothing, which has happened before and will not stop them.'}`], key + 'm'));
    else if (rep.malice > 0) p.push(pickH([`The ${us} kept their tactics mostly in the dugout, though a few runs (${m1}, if you are counting, and the league office is) arrived in suspicious circumstances.`,
      `It was, by recent standards, a restrained night. Restrained is relative: ${m1} runs still came from rattled pitching.`,
      `The notebook stayed mostly closed. Mostly. ${m1} runs leaked out of it anyway.`,
      `A few pitches got away from the ${T.name} at the worst possible moments. The ${us} insist this was a coincidence. It was ${m1} runs of coincidence.`], key + 'm'));
    else p.push(pickH([`For long stretches the ${us} simply played the game, which longtime observers found more unsettling than anything else they have done this season.`,
      `There were no incidents. Reporters checked twice. One asked the ${us} manager if he was feeling all right.`,
      `The ${us} played a full night of ordinary baseball, a development the league office described as "noted, with suspicion."`,
      `Nothing happened, which for this team is its own kind of story.`], key + 'm'));
    const at = t => { const e = (rep.events || []).find(x => x.type === t); return e && e.inn ? ` in the ${UW.util.ordinal(e.inn)}` : ''; };
    if (types.has('brawl')) p.push(`Benches cleared${at('brawl')}. Witnesses describe a scrum near the mound, a cap thrown into the seats, and at least one coach being restrained by a bat boy.`);
    else if (types.has('pitcherEjected') || types.has('umpEject')) p.push('There was an ejection. There is always an ejection now.');
    else if (types.has('chased') || types.has('pitcherMeltdown')) p.push(`${(rep.events || []).some(e => (e.type === 'chased' || e.type === 'pitcherMeltdown') && e.starter) ? `The ${T.name} starter` : `A ${T.name} reliever`} did not finish the ${rep.events.some(e => e.starter) ? 'game' : 'inning'}, and by several accounts did not finish his sentences either.`);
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
  const shorten = (t, n) => { t = String(t); return t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n - 1)).replace(/[\s,;:.]+$/, '') + '…'; };
  ART.yearbook = S => {
    const season = S.season || 1;
    const shames = (S.shame || []).filter(x => x.season === season).slice(-6);
    const best = Object.entries(S.rules || {}).sort((a, b) => b[1].total - a[1].total)[0];
    const signers = [];
    (UW.TEAMS || []).slice().sort((a, b) => ((S.opps[b.id] || {}).rivalry || 0) - ((S.opps[a.id] || {}).rivalry || 0)).slice(0, 6).forEach(t => {
      const M = UW.mgrOf ? UW.mgrOf(S, t.id) : UW.MANAGERS && UW.MANAGERS[t.id];
      const nem = (S.opps[t.id] || { starters: [] }).starters.find(sp => sp.nemesis || (sp.hist && sp.hist.ejected));
      signers.push({ who: nem ? nem.name : M ? M.name : `The ${t.name}`, team: t, face: nem ? UW.FX.playerFace(nem, 60, t.color) : M ? ART.managerBust(M.name, t.color, 60) : ART.crest(t, 48) });
    });
    const LINES = ['Have a terrible summer.', 'Never change. Actually, please change.', 'See you at the hearing!', 'Stay classless.', 'You owe me a new cap.', 'I hope your notebook gets wet.', 'Rot in the standings.', 'Great season. For a felon.', 'Remember me? I remember you.', 'Thanks for nothing, pal.'];
    const sigs = signers.map((s, i) => `<div class="sig" style="--r:${(hash(s.who) % 5) - 2}deg;--tc:${UW.cleanColor(s.team.color, '#555555')}"><span class="yb-face" aria-hidden="true">${s.face}</span><span><q>${esc(LINES[(hash(S.teamName + season) + i * 3) % LINES.length])}</q><small>${esc(s.who)}, ${esc(s.team.name)}</small></span></div>`).join('');
    const supers = [
      ['Most Likely to Be Banned', best && best[1].total ? (UW.RULES[best[0]] || {}).name : 'TBD'],
      ['Best Supporting Villain', (S.written || []).length ? `${S.written.length} rule${S.written.length > 1 ? 's' : ''} written about you` : 'Nobody, yet'],
      ['Class Clown', `${(S.malice || 0).toFixed(1)} malice runs`]
    ];
    return `<div class="yearbook" role="region" aria-label="Season ${season} yearbook">
      <div class="yb-page yb-left"><div class="yb-head">${esc(S.teamName)} · Season ${season} yearbook</div>
        ${(S.roster || []).length ? `<figure class="yb-team">${ART.teamPhoto(S)}<figcaption>${esc(UW.curl(pickH(['Picture day. Nobody blinked. Nobody smiled either.', 'Taken moments before the brawl.', 'The photographer asked for "friendly." This was take nine.', 'Everyone pictured has apologized to someone.'], S.teamName + season)))}</figcaption></figure>` : ''}
        <div class="yb-photos">${shames.length ? shames.map((x, i) => `<figure class="yb-ph" style="--r:${(hash(x.head) % 8) - 4}deg"><div class="photo">${ART.shamePhoto(shames, i, S.teamName)}</div><figcaption>G${x.day}: ${esc(UW.curl(shorten(x.head, 70)))}</figcaption></figure>`).join('')
          : '<div class="yb-none pen">No front pages this year. The yearbook committee is disappointed.</div>'}</div></div>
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
  // The Manager view's ballpark, seen from the blimp (v21). The bases sit where FX.field runs its
  // runners (home 120,172 · first 175,120 · second 120,65 · third 65,120): move one, move both.
  // ---------------------------------------------------------------------------
  // a ballplayer from straight above, facing `deg` (0 = right): shoulders, hands, cap and brim
  ART.topman = (deg, o) => {
    const c = o || {}, k = c.color || 'var(--fieldc, #555)';
    return `<ellipse cx="1.2" cy="2" rx="6.6" ry="5.4" fill="#0b1d12" opacity=".35"/><g class="tm-body" transform="rotate(${deg})">
      ${c.glove ? '<ellipse cx="4.6" cy="-5.4" rx="2.5" ry="2.1" fill="#8a5426" stroke="#1f1b16" stroke-width=".8"/>' : '<circle cx="4" cy="-5" r="1.6" fill="#d9a778" stroke="#1f1b16" stroke-width=".7"/>'}
      <circle cx="4" cy="5" r="1.6" fill="#d9a778" stroke="#1f1b16" stroke-width=".7"/>
      <path d="M-2.6 -6.2Q.6 -8 3 -5.6L2.8 5.6Q.6 8 -2.6 6.2Q-4.4 0 -2.6 -6.2Z" fill="${c.shirt || '#efe6d2'}" stroke="#1f1b16" stroke-width="1"/>
      <path d="M-2.9 -5.4Q-4.2 0 -2.9 5.4L-.9 5.8Q-1.9 0 -.9 -5.8Z" fill="${k}"/>
      <path d="M2 -3.1Q7.4 -2.6 7.4 0Q7.4 2.6 2 3.1Z" fill="${k}" stroke="#1f1b16" stroke-width=".9"/>
      <circle r="3.9" fill="${k}" stroke="#1f1b16" stroke-width="1"/><path d="M-3.4 0H3.4M0 -3.4V3.4" stroke="#1f1b16" stroke-width=".5" opacity=".45"/><circle r=".8" fill="#fff" opacity=".85"/></g>`;
  };
  // [position, x, y] for the nine; everybody faces the plate
  ART.FIELDERS = [['P', 120, 121], ['C', 120, 188], ['1B', 166, 103], ['2B', 146, 84], ['3B', 74, 103], ['SS', 94, 84], ['LF', 46, 48], ['CF', 120, 20], ['RF', 194, 48]];
  ART.ballpark = homeName => {
    // the wall: outfield fence from pole to pole, then in along the stands and round behind the plate
    const fence = 'M-8 51A153.2 153.2 0 0 1 248 51', edge = `${fence}L252 59C238 78 214 104 202 122C190 150 168 196 120 206C72 196 50 150 38 122C26 104 2 78 -12 59Z`;
    // one row of fans: the wall's own outline, pushed outward and dotted
    const row = (s, gap, off, color) => `<path d="${edge}" transform="translate(120 100) scale(${s}) translate(-120 -100)" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-dasharray="0 ${gap}" stroke-dashoffset="${off}"/>`;
    const ring = (s, fill, extra) => `<path d="${edge}" transform="translate(120 100) scale(${s}) translate(-120 -100)" fill="${fill}" ${extra || ''}/>`;
    const fans = [1.065, 1.1, 1.135, 1.195, 1.23, 1.265].map((s, i) => row(s, 9.2, i * 3.1, 'var(--homec, #b8241b)') + row(s, 13.8, i * 4.7 + 4.2, '#e9dcc0') + row(s, 23, i * 7.3 + 9, i % 2 ? '#8a7aa0' : '#d9a441') + row(s, 31, i * 5.1 + 15, '#d9a778')).join('');
    const aisles = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * Math.PI * 2; return `M${(120 + Math.cos(a) * 90).toFixed(1)} ${(100 + Math.sin(a) * 90).toFixed(1)}L${(120 + Math.cos(a) * 290).toFixed(1)} ${(100 + Math.sin(a) * 290).toFixed(1)}`; }).join('');
    const dirt = '#b98a5c', light = (x, y) => `<circle cx="${x}" cy="${y}" r="26" fill="url(#bp-glow)"/><rect x="${x - 8}" y="${y - 3.4}" width="16" height="6.8" rx="1" fill="#22262b" stroke="#1f1b16"/>${[-5, 0, 5].map(d => `<circle cx="${x + d}" cy="${y}" r="1.9" fill="#fff3c4"/>`).join('')}`;
    const dugout = (x, y, a, color, side) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-25" y="-7" width="50" height="14" rx="1.5" fill="#23382c" stroke="#1f1b16" stroke-width="1.2"/><rect x="-25" y="${side > 0 ? -7 : 2.6}" width="50" height="4.4" fill="${color}"/>
      ${[-19, -12.5, -6, 1, 8, 14, 20].map((d, i) => `<circle cx="${d}" cy="${side * (2.6 + i % 2)}" r="2.1" fill="${color}" stroke="#1f1b16" stroke-width=".7"/>`).join('')}</g>`;
    const mark = (x, y, a, t) => `<g transform="translate(${x} ${y}) rotate(${a})"><text class="bp-dist" text-anchor="middle" y="2.4">${t}</text></g>`;
    // outside the gates: a parking lot by each lower corner, trees by the upper ones
    const lot = (x, dir) => `<g transform="translate(${x} 122) scale(${dir} 1)"><path d="M0 0H44L50 34L66 94H0Z" fill="#2c332f"/>${[8, 38, 68].map((y, r) => Array.from({ length: 5 + r }, (_, i) => `<path d="M${3 + i * 8.5} ${y - 6}v13" stroke="#e9dcc0" stroke-width=".6" opacity=".4"/>${(i * 7 + r * 3) % 5 ? `<rect x="${4.6 + i * 8.5}" y="${y - 5}" width="5.400" height="10.500" rx="1.800" fill="${['#8a7aa0', '#b8432f', '#d9c9a4', '#4f7f8f', '#5a6068', '#c99a3c'][(i * 5 + r * 2) % 6]}" stroke="#1f1b16" stroke-width=".8"/><rect x="${5.500 + i * 8.5}" y="${y - 2}" width="3.600" height="3" fill="#1f2a30"/>` : ''}`).join('')).join('')}</g>`;
    const trees = [[-44, -38, 8], [-30, -44, 7], [-46, -20, 6.5], [-18, -40, 6], [-47, 100, 7], [-40, 112, 5.5], [284, -38, 8], [270, -44, 7], [286, -20, 6.5], [258, -40, 6], [287, 100, 7], [280, 112, 5.5]].map(([x, y, r]) => `<circle cx="${x + 1.5}" cy="${y + 2}" r="${r}" fill="#0b1510" opacity=".5"/><circle cx="${x}" cy="${y}" r="${r}" fill="#2f5a3a" stroke="#1f1b16"/><circle cx="${x - r * .25}" cy="${y - r * .3}" r="${r * .55}" fill="#3f7349"/>`).join('');
    const name = String(homeName || '').toUpperCase().slice(0, 13);
    return `<svg class="field" viewBox="-52 -48 344 266" role="img" aria-label="The ballpark from above, with runners on base">
      <defs><pattern id="fd-dots" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".5" fill="#6b4a2e" opacity=".45"/></pattern>
        <radialGradient id="bp-glow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>
        <radialGradient id="bp-lit" gradientUnits="userSpaceOnUse" cx="120" cy="96" r="165"><stop offset="0" stop-color="#fff8d8" stop-opacity=".2"/><stop offset="1" stop-color="#0b1d12" stop-opacity=".3"/></radialGradient>
        <clipPath id="fd-out"><path d="${edge}"/></clipPath><clipPath id="bp-bowl"><path d="${edge}" transform="translate(120 100) scale(1.29) translate(-120 -100)"/></clipPath><clipPath id="bp-fair"><path d="M120 178L-40 26V-60H280V26Z"/></clipPath></defs>
      ${lot(-50, 1)}${lot(290, -1)}${trees}
      ${ring(1.325, '#4b4350', 'stroke="#1f1b16" stroke-width="2"')}${ring(1.295, '#2f2933')}<g>${fans}</g>
      ${ring(1.166, 'none', 'stroke="#6f6678" stroke-width="3.4"')}<path d="${aisles}" stroke="#2f2933" stroke-width="2.6" clip-path="url(#bp-bowl)"/>
      <path d="${edge}" fill="#2f6b3c" stroke="#1f1b16" stroke-width="7"/>
      <g clip-path="url(#fd-out)">
        <path d="${edge}" fill="none" stroke="${dirt}" stroke-width="19"/>
        <g opacity=".075" fill="#fff" clip-path="url(#bp-fair)">${Array.from({ length: 9 }, (_, i) => `<path d="M${-190 + i * 44} 200L${10 + i * 44} -60H${32 + i * 44}L${-168 + i * 44} 200Z"/><path d="M${430 - i * 44} 200L${230 - i * 44} -60H${208 - i * 44}L${408 - i * 44} 200Z"/>`).join('')}</g>
        <path d="M120 187L43.500 114A79 79 0 0 1 196.500 114Z" fill="${dirt}" stroke="#7d5a38" stroke-width="1"/><path d="M120 187L43.500 114A79 79 0 0 1 196.500 114Z" fill="url(#fd-dots)"/>
        <path d="M120 157L81.500 120L120 82L158.500 120Z" fill="#3b7c48" stroke="#2a5c36" stroke-width="1" stroke-linejoin="round"/>
        <path d="M120 157L81.500 120L100.700 101L139.300 138.500Z" fill="#fff" opacity=".07"/>
        <circle cx="120" cy="176" r="16.500" fill="${dirt}" stroke="#7d5a38"/><circle cx="120" cy="176" r="16.500" fill="url(#fd-dots)"/>
        <circle cx="120" cy="121" r="9.500" fill="${dirt}" stroke="#7d5a38"/><rect x="116.500" y="120" width="7" height="1.800" fill="#fff"/>
        ${[[158, 180], [82, 180]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.600" fill="${dirt}" stroke="#fff" stroke-width=".8" stroke-opacity=".7"/>`).join('')}
        <path d="M197 124l10 -9.500M43 124l-10 -9.500" stroke="#fff" stroke-width="1" opacity=".55"/>
      </g>
      <path d="M124 176L250 53M116 176L-10 53" stroke="#fff" stroke-width="1.500" opacity=".92"/>
      <path d="M103 166h9v14h-9zM128 166h9v14h-9z" fill="none" stroke="#fff" stroke-width="1" opacity=".85"/>
      <path d="${edge}" fill="url(#bp-lit)"/>
      <path d="${fence}" fill="none" stroke="#17402a" stroke-width="7"/><path d="${fence}" fill="none" stroke="#e3ae2a" stroke-width="1.100" transform="translate(0 3.200)"/>
      <path d="M-8 51V38M248 51V38" stroke="#ffd36b" stroke-width="2.400" stroke-linecap="round"/>
      ${mark(17, 19, -41, '330')}${mark(120, -18.500, 0, '400')}${mark(223, 19, 41, '330')}
      ${dugout(203, 152, -64, 'var(--d1, #b8241b)', -1)}${dugout(37, 152, 64, 'var(--d3, #555)', -1)}
      <g transform="translate(120 -35)"><rect x="-45" y="-9.500" width="90" height="17" rx="1.500" fill="#12291c" stroke="#1f1b16" stroke-width="1.400"/><rect x="-42.500" y="-7" width="85" height="12" fill="none" stroke="#e3ae2a" stroke-width=".7" opacity=".6"/><text class="bp-board" text-anchor="middle" y="2">${name.replace(/[<>&]/g, '')}</text></g>
      ${light(-26, -8)}${light(266, -8)}${light(-28, 176)}${light(268, 176)}
      <g class="fielders">${ART.FIELDERS.map(([p, x, y]) => `<g transform="translate(${x} ${y})"><g class="${p === 'P' ? 'pitcher' : 'fielder'}" data-at="${p}">${ART.topman(p === 'C' ? -90 : Math.round(Math.atan2(172 - y, 120 - x) * 180 / Math.PI), { glove: true })}${p === 'P' || p === 'C' ? '' : `<text class="bp-pos" text-anchor="middle" y="-9.500">${p}</text>`}</g></g>`).join('')}
        <g transform="translate(120 201)">${ART.topman(-90, { color: '#2b3038', shirt: '#4a5058' })}</g></g>
      <rect class="base b1" x="169.500" y="114.500" width="11" height="11" transform="rotate(45 175 120)"/>
      <rect class="base b2" x="114.500" y="59.500" width="11" height="11" transform="rotate(45 120 65)"/>
      <rect class="base b3" x="59.500" y="114.500" width="11" height="11" transform="rotate(45 65 120)"/>
      <path d="M115 170h10v4l-5 4l-5 -4z" fill="#fff" stroke="#1f1b16" stroke-width=".7"/>
      <g class="runners"></g>
      <g class="batter"><path class="bat" d="M108 172L98.500 157.500" stroke="#1f1b16" stroke-width="4" stroke-linecap="round"/><path class="bat" d="M108 172L98.500 157.500" stroke="#e2c08a" stroke-width="2.500" stroke-linecap="round"/><g transform="translate(107 173)">${ART.topman(0, { color: 'var(--batc, #c2281d)' })}</g></g>
      <circle class="ball" cx="120" cy="170" r="3.200"/>
    </svg>`;
  };

  // ---------------------------------------------------------------------------
  // The trophy case: one small gilt sculpture per achievement (v21). 100 × 116; the figure stands on
  // y 82 and the plinth is shared. Not earned yet: the same shape as an unlit silhouette.
  // ---------------------------------------------------------------------------
  ART.award = (id, got, size) => {
    const K = got ? '#3a2604' : '#8f7250', dull = '#4a3220', G = 'url(#aw-g)', R = '#b8241b', P = '#fbf3dc', W = 2.4;
    const f = c => got ? c : c === 'none' ? 'none' : dull;
    const o = (d, c, w) => `<path d="${d}" fill="${f(c || G)}" stroke="${K}" stroke-width="${w || W}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const c = (x, y, r, k, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f(k || G)}" stroke="${K}" stroke-width="${w || W}"/>`;
    const line = (d, k, w) => got ? `<path d="${d}" fill="none" stroke="${k || K}" stroke-width="${w || 1.6}" stroke-linecap="round" stroke-linejoin="round"/>` : ''; // engraving: only on the real thing
    const ball = (x, y, r) => c(x, y, r, P) + line(`M${x - r * .5} ${y - r * .8}q${r * .55} ${r * .8} 0 ${r * 1.6}M${x + r * .5} ${y - r * .8}q${-r * .55} ${r * .8} 0 ${r * 1.6}`, R, 1.5);
    const bat = (deg, x, y) => `<g transform="rotate(${deg} ${x} ${y})">${o(`M${x - 2} ${y + 34}L${x - 2.4} ${y + 6}Q${x - 6} ${y - 10} ${x - 5} ${y - 30}Q${x} ${y - 37} ${x + 5} ${y - 30}Q${x + 6} ${y - 10} ${x + 2.4} ${y + 6}L${x + 2} ${y + 34}Z`)}${o(`M${x - 4} ${y + 33}h8v4h-8z`)}</g>`;
    const cup = (x, y, s, k) => `<g transform="translate(${x} ${y}) scale(${s})">${o('M-19 -34Q-34 -36 -30 -22Q-27 -12 -15 -11M19 -34Q34 -36 30 -22Q27 -12 15 -11', 'none', 6)}${line('M-19 -34Q-34 -36 -30 -22Q-27 -12 -15 -11M19 -34Q34 -36 30 -22Q27 -12 15 -11', '#e0ad38', 3)}${o('M-20 -40H20V-26Q20 -8 4 -4V4H12V10H-12V4H-4V-4Q-20 -8 -20 -26Z', k)}</g>`;
    const D = {
      // the ejection thumb, cast in gold
      firstblood: () => o('M40 82V66H66V82Z', R) + o('M34 66Q28 56 31 44Q33 36 42 36H64Q72 37 72 46V58Q72 66 64 67H38Z') + o('M42 38Q36 30 39 20Q40 9 47 9Q54 10 52 20Q51 28 56 34L52 42Z') + line('M50 47H71M51 56H71M56 39V46', K, 1.8),
      brawl: () => o('M38 82V66H66V82Z', P) + o('M34 66Q22 52 26 32Q31 12 54 12Q78 14 76 36Q75 50 68 66Z', R) + o('M36 40Q28 44 30 54Q36 62 46 56Q52 50 47 42Q42 36 36 40Z', R) + line('M36 24Q44 17 55 18', '#ff9a8e', 3) + line('M38 74H66', K, 1.6),
      // a baseball that has gone over to the other side
      malice5: () => o('M29 34Q19 24 22 8Q29 20 40 21Z', R) + o('M71 34Q81 24 78 8Q71 20 60 21Z', R) + ball(50, 50, 29) + line('M34 41L45 46M66 41L55 46', K, 3.4) + (got ? '<circle cx="42" cy="51" r="2.6" fill="#1f1b16"/><circle cx="58" cy="51" r="2.6" fill="#1f1b16"/>' : '') + line('M39 62Q50 71 61 62', K, 2.6),
      banned: () => o('M10 82V68Q28 60 50 68Q72 60 90 68V82Q72 75 50 82Q28 75 10 82Z', P) + line('M50 68V81M19 72Q32 68 43 73M57 73Q68 68 81 72', K, 1.4) + `<g transform="rotate(-32 52 38)">${o('M49 36H55V72H49Z')}${o('M32 18H72V38H32Z')}${o('M27 15H35V41H27Z', R)}${o('M69 15H77V41H69Z', R)}</g>`,
      lawyered: () => o('M47 20H53V74H47Z') + o('M34 82Q36 73 50 73Q64 73 66 82Z') + c(50, 14, 6) + `<g transform="rotate(-13 50 24)">${o('M14 22H86V27H14Z')}</g>` + line('M20 34L11 54M20 34L29 54M82 20L73 40M82 20L91 40', K, 1.6) + o('M8 54H32Q30 66 20 66Q10 66 8 54Z') + o('M70 40H94Q92 52 82 52Q72 52 70 40Z') + (got ? `<text x="20" y="51" text-anchor="middle" font-family="Playfair Display, serif" font-weight="900" font-size="17" fill="${R}">§</text>` : ''),
      // the zero in the hit column, no longer in one piece
      desecration: () => o('M50 10Q76 10 76 46Q76 82 50 82Q24 82 24 46Q24 10 50 10ZM50 25Q40 25 40 46Q40 67 50 67Q60 67 60 46Q60 25 50 25Z').replace('<path', '<path fill-rule="evenodd"') + line('M66 14L58 27L68 33L60 45L72 52L61 62L66 74', K, 3) + ball(82, 30, 9.5) + line('M92 18l5 -5M95 27l5 -1', '#ffd36b', 2),
      nemesis: () => bat(38, 50, 46) + bat(-38, 50, 46) + o('M54 6L32 46H47L40 78L70 34H54L64 6Z', R),
      sweep: () => `<g transform="rotate(14 50 44)">${o('M47 5H53V44H47Z', '#a56b35')}${o('M36 44H64L72 80Q50 86 28 80Z')}${o('M35 41H65V50H35Z', R)}${line('M40 54L35 79M46 54L44 81M53 54L55 81M59 54L65 79', K, 1.5)}</g>`,
      combos5: () => `<g transform="rotate(-38 46 40)">${o('M42 62H50V92Q46 96 42 92Z', '#7a4a24')}${c(46, 38, 27)}${c(46, 38, 20, '#cfe3ea')}</g>` + (got ? ball(46, 40, 11) : '') + line('M34 30Q38 24 46 23', '#fff', 2.6),
      allcombos: () => o('M24 10H72Q78 10 78 16V76Q78 82 72 82H24Z', R) + o('M24 10H33V82H24Z', '#7c1610') + [20, 34, 48, 62, 74].map(y => o(`M18 ${y}h12`, 'none', 3)).join('') + o('M55 24L60.500 36L73 37.500L64 46L66 58.500L55 52.500L44 58.500L46 46L37 37.500L49.500 36Z') + line('M42 69H69', '#ffd36b', 2.4),
      confirmed: () => o('M42 10H58V34L78 74Q80 82 72 82H28Q20 82 22 74L42 34Z', '#e4eef0') + o('M33 54H67L77 74Q79 81 72 81H28Q21 81 23 74Z', '#4f9d6b') + o('M38 7H62V13H38Z') + line('M39 66L47 74L62 58', '#fff', 5) + (got ? '<circle cx="44" cy="46" r="2.500" fill="#4f9d6b"/><circle cx="54" cy="40" r="2" fill="#4f9d6b"/>' : ''),
      // a copycat, in somebody else's cap
      copycat: () => o('M70 78Q92 74 84 52Q81 45 76 50Q82 62 68 66Z') + o('M34 82Q26 58 40 48H60Q76 58 68 82Z') + o('M30 30L29 12L41 20H59L71 12L70 32Q70 50 50 50Q30 50 30 30Z') + o('M30 24Q32 8 50 8Q68 8 70 24Z', R) + o('M28 23H62Q58 29 28 28Z', R) + line('M41 34v3M59 34v3', K, 3.4) + line('M47 40H53L50 43ZM50 43Q46 48 42 45M50 43Q54 48 58 45M26 38L37 39M26 44L37 42M74 38L63 39M74 44L63 42M44 82V68M56 82V68', K, 1.6),
      villain100: () => o('M32 12H68L66 44H34Z', '#6d5a92') + o('M33 35H67V44H33Z', R) + o('M20 44H80Q82 51 74 51H26Q18 51 20 44Z', '#6d5a92') + o('M50 63Q42 54 32 60Q22 68 12 58Q16 76 34 74Q46 73 50 66Q54 73 66 74Q84 76 88 58Q78 68 68 60Q58 54 50 63Z') + line('M38 17L37 32', '#b9a8dc', 2.6),
      champion: () => cup(50, 72, 1.42) + (got ? `<path d="M50 24l4 8.600 9.400 1.100 -7 6.400 1.900 9.300 -8.300 -4.700 -8.300 4.700 1.900 -9.300 -7 -6.400 9.400 -1.100z" fill="${R}" stroke="${K}" stroke-width="1.400"/>` : ''),
      cleanchamp: () => o('M34 11Q34 4 50 4Q66 4 66 11Q66 18 50 18Q34 18 34 11ZM41 11Q41 14 50 14Q59 14 59 11Q59 8 50 8Q41 8 41 11Z').replace('<path', '<path fill-rule="evenodd"') + cup(50, 73, 1.2, '#f4f8f8') + [[20, 66, 8], [82, 60, 10], [76, 76, 5.500], [15, 50, 4.500], [88, 42, 5]].map(([x, y, r]) => c(x, y, r, '#cfe8f2', 1.700) + line(`M${x - r * .5} ${y - r * .2}q${r * .1} ${-r * .4} ${r * .5} ${-r * .4}`, '#fff', 1.700)).join(''),
      dynasty: () => o('M18 74L12 26L32 46L50 14L68 46L88 26L82 74Z') + o('M17 70H83V82H17Z', R) + c(12, 24, 5) + c(50, 12, 6, R) + c(88, 24, 5) + [30, 50, 70].map(x => c(x, 76, 3.200, '#ffe9a8', 1.400)).join('') + line('M28 60H72', K, 1.600),
      apology: () => [[34, 26, R], [50, 16, '#e8a13a'], [67, 26, R], [42, 38, '#d77aa4'], [59, 39, '#f4e6b0']].map(([x, y, k]) => o(`M${x} ${y}L50 66`, 'none', 2.600) + [0, 72, 144, 216, 288].map(a => c(x + Math.cos(a * Math.PI / 180) * 6.500, y + Math.sin(a * Math.PI / 180) * 6.500, 5, k, 1.500)).join('') + c(x, y, 4, '#ffe08a', 1.300)).join('') + o('M30 48L50 58L70 48L58 82H42Z', P) + o('M41 66H59V72H41Z', R),
      broke: () => o('M74 30L82 17L63 21Z') + o('M26 74H36V82H26ZM60 74H70V82H60Z') + o('M14 50Q16 26 46 26Q80 26 82 52Q82 76 48 76Q24 76 18 62H9V50Z') + o('M42 30H58V34H42Z', '#3a2604', 1.200) + line('M56 28L49 42L60 48L51 60L58 74', K, 3) + line('M28 43v3M12 53v4', K, 3.600) + line('M83 46Q92 44 88 37', K, 2.600) + (got ? '<g stroke="#3a2604" stroke-width="1.400"><circle cx="88" cy="77" r="5" fill="#ffd36b"/><circle cx="78" cy="79" r="3.600" fill="#ffd36b"/></g>' : ''),
      // there is a ball in that glove. nobody has asked
      archives: () => o('M26 82Q14 60 18 38Q20 28 27 30L31 44Q30 16 39 14Q46 14 46 40Q48 9 56 10Q64 11 60 41Q66 17 73 21Q79 25 71 52Q80 46 85 52Q88 58 74 70Q68 80 62 82Z', '#a5662f') + (got ? ball(47, 56, 13) : '') + line('M33 49L29 34M46 42V20M60 44L64 26', '#5c3413', 1.600) + o('M30 58Q46 76 68 62L66 74Q48 84 32 74Z', '#a5662f') + line('M36 68l4 4M46 71l2 5M57 69l0 5', P, 1.800),
      traded: () => `<g transform="rotate(-11 34 46)">${o('M16 22H50V70H16Z', P)}${o('M20 26H46V52H20Z', '#4f7f8f', 1.600)}${c(33, 37, 5.500, '#d9a778', 1.500)}${o('M23 52Q24 43 33 43Q42 43 43 52Z', R, 1.500)}${line('M21 59H45M21 64H38', K, 1.600)}</g><g transform="rotate(10 66 50)">${o('M50 28H84V76H50Z', P)}${o('M54 32H80V58H54Z', '#8a5a2e', 1.600)}${c(67, 43, 5.500, '#8a5a36', 1.500)}${o('M57 58Q58 49 67 49Q76 49 77 58Z', '#2f62a8', 1.500)}${line('M55 65H79M55 70H71', K, 1.600)}</g>${o('M36 14Q52 1 68 11L71 5L76 20L61 20L64 16Q52 8 41 18Z')}`
    };
    const w = size || 74;
    return `<svg class="award${got ? ' lit' : ''}" viewBox="0 0 100 116" width="${w}" height="${Math.round(w * 1.16)}" aria-hidden="true"><defs><linearGradient id="aw-g" x1="0" y1="0" x2="1" y2=".25"><stop offset="0" stop-color="#b07c14"/><stop offset=".3" stop-color="#f3cf6a"/><stop offset=".48" stop-color="#fff0b8"/><stop offset=".7" stop-color="#e0ad38"/><stop offset="1" stop-color="#94680c"/></linearGradient></defs>
      ${(D[id] || D.champion)()}${o('M20 82H80V90H20Z', '#7a4c28')}${o('M14 90H86V115H14Z', '#5a351a')}${got ? `<rect x="28" y="96" width="44" height="12" rx="1.500" fill="${G}" stroke="${K}" stroke-width="1.400"/><path d="M34 100.500H66M40 104.500H60" stroke="${K}" stroke-width="1.300" opacity=".7"/>` : `<path d="M30 102.500H70" stroke="${K}" stroke-width="1.600" stroke-dasharray="4 4"/>`}</svg>`;
  };

  // ---------------------------------------------------------------------------
  // Office actions: the thing you'd pick up to do it (v21). 48 × 48, ink outline, flat color.
  // Daily opportunities have their own. The opening memo borrows from the same drawer.
  // ---------------------------------------------------------------------------
  ART.actionArt = (id, size) => {
    const K = '#1f1b16', P = '#f8f1df', R = '#b8241b', B = '#2f62a8', T = '#d9b777', N = '#8a5a2e', S = '#8d96a0', D = '#3a3f45';
    const o = (d, f, w) => `<path d="${d}" fill="${f || 'none'}" stroke="${K}" stroke-width="${w || 2}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const c = (x, y, r, f, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f || 'none'}" stroke="${K}" stroke-width="${w || 2}"/>`;
    const l = (d, k, w) => `<path d="${d}" fill="none" stroke="${k || K}" stroke-width="${w || 1.4}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const ball = (x, y, r) => c(x, y, r, P, 1.8) + l(`M${x - r * .5} ${y - r * .75}q${r * .55} ${r * .75} 0 ${r * 1.5}M${x + r * .5} ${y - r * .75}q${-r * .55} ${r * .75} 0 ${r * 1.5}`, R, 1.1);
    const A = {
      film: () => c(16, 15, 9.5, D) + c(33, 13, 7.5, D) + [0, 120, 240].map(a => `<circle cx="${(16 + Math.cos(a * Math.PI / 180) * 4.8).toFixed(1)}" cy="${(15 + Math.sin(a * Math.PI / 180) * 4.8).toFixed(1)}" r="2" fill="${P}"/><circle cx="${(33 + Math.cos((a + 40) * Math.PI / 180) * 3.8).toFixed(1)}" cy="${(13 + Math.sin((a + 40) * Math.PI / 180) * 3.8).toFixed(1)}" r="1.500" fill="${P}"/>`).join('') + o('M8 24H34V40H8Z', S) + o('M34 28L43 24V40L34 36Z', D) + o('M13 29H22V35H13Z', R, 1.5) + l('M12 40L9 46M30 40L33 46', K, 2.4),
      scout: () => o('M8 15L13 8H20L21 15V36H4V29Z', D) + o('M40 15L35 8H28L27 15V36H44V29Z', D) + o('M21 17H27V27H21Z', S) + c(12.5, 37, 7.5, '#9fc4d8') + c(35.5, 37, 7.5, '#9fc4d8') + l('M9 35q2 -3 5 -3M32 35q2 -3 5 -3', '#fff', 1.8) + l('M9 18V26M39 18V26', S, 1.6),
      interview: () => o('M8 8H40V45H8Z', N) + o('M12 12H36V42H12Z', P, 1.5) + o('M18 5H30V11H18Z', S) + `<path d="M24 18q-4 -3 -6 1q-4 0 -3 5q-2 5 3 6q1 5 6 3q5 2 6 -3q5 -1 3 -6q1 -5 -3 -5q-2 -4 -6 -1Z" fill="${K}"/><circle cx="21" cy="24" r="1.300" fill="${P}"/><circle cx="27" cy="24" r="1.300" fill="${P}"/>` + l('M17 38H31', K, 1.5),
      meeting: () => o('M4 6H44V34H4Z', N) + o('M7 9H41V31H7Z', '#2c5140', 1.4) + l('M12 14l5 5M17 14l-5 5M31 22l5 5M36 22l-5 5', '#fff', 1.8) + `<circle cx="33" cy="15" r="3" fill="none" stroke="#fff" stroke-width="1.700"/>` + l('M19 20Q23 28 28 19', '#ffd36b', 1.7) + l('M29 16L28 19.5L25 18', '#ffd36b', 1.7) + l('M12 34L8 45M36 34L40 45M24 34V43', K, 2.4),
      media: () => `<g transform="rotate(28 24 24)">${o('M20 22H28L26.500 45H21.500Z', D)}${o('M16 20H32V24H16Z', R)}${c(24, 12, 9, S)}${l('M17 8Q24 13 31 8M16 14Q24 19 32 14M24 3V21', K, 1.1)}</g>` + l('M5 14L10 17M4 24H9M7 33L11 30', R, 2.2),
      lobby: () => o('M17 14V9Q17 6 20 6H28Q31 6 31 9V14', 'none', 3) + o('M4 14H44V41H4Z', N) + o('M12 18H36V26H12Z', '#7fb08a', 1.4) + o('M14 15H34V23H14Z', '#a5cfa9', 1.4) + c(24, 19, 2.600, P, 1.200) + o('M4 25H44V41H4Z', '#a56b35') + o('M20 22H28V29H20Z', '#e3ae2a', 1.6),
      archives: () => o('M5 35H40V44H5Z', '#4f7f8f') + o('M9 26H43V35H9Z', R) + l('M12 39.500H30M16 30.500H33', '#ffe9a8', 1.6) + `<g transform="rotate(-7 24 16)">${o('M5 8Q14 4 24 9Q34 4 43 8V24Q34 20 24 25Q14 20 5 24Z', T)}${l('M24 9V25M10 12Q15 10 20 13M10 16Q15 14 20 17M28 13Q33 10 38 12M28 17Q33 14 38 16', K, 1.2)}</g>`,
      flowers: () => [[14, 14, R], [25, 9, '#e8a13a'], [35, 15, '#d77aa4']].map(([x, y, k]) => l(`M${x} ${y}L24 36`, '#3f7a4a', 2.2) + [0, 72, 144, 216, 288].map(a => c(+(x + Math.cos(a * Math.PI / 180) * 4.500).toFixed(1), +(y + Math.sin(a * Math.PI / 180) * 4.500).toFixed(1), 3.300, k, 1.200)).join('') + c(x, y, 2.600, '#ffe08a', 1.100)).join('') + o('M10 25L24 32L38 25L29 46H19Z', P) + o('M18 36H30V40H18Z', R, 1.5),
      lobbyump: () => o('M6 17Q6 7 24 7Q42 7 42 17V21H33V16Q24 14 15 16V21H6Z', K) + o('M13 22H35L42 42H6Z', '#33383e') + c(24, 32, 7.5, P) + c(24, 32, 2.600, S, 1.300) + [0, 60, 120, 180, 240, 300].map(a => `<circle cx="${(24 + Math.cos(a * Math.PI / 180) * 5.100).toFixed(1)}" cy="${(32 + Math.sin(a * Math.PI / 180) * 5.100).toFixed(1)}" r=".9" fill="${K}"/>`).join('') + l('M10 12Q16 10 22 10', S, 1.8),
      lineupcard: () => `<g transform="rotate(-6 24 24)">${o('M9 5H39V44H9Z', P)}${o('M9 5H39V12H9Z', B)}${[17, 22, 27, 32, 37].map((y, i) => l(`M13 ${y}h2M18 ${y}h${[14, 11, 15, 10, 13][i]}`, K, 1.4)).join('')}</g>` + o('M27 34L40 21L45 26L32 39L25 41Z', '#e3ae2a', 1.7) + l('M37 24L42 29', K, 1.4),
      groundskeeper: () => o('M12 20H34V42H12Z', '#4f9d6b') + l('M12 26H34', K, 1.4) + o('M34 34L45 17L41 14L34 23', '#4f9d6b') + o('M38 11L48 18L45 21L36 14Z', S, 1.6) + l('M13 20Q14 8 24 8Q32 8 33 20', K, 2.8) + l('M12 24Q3 26 5 34Q7 39 12 38', K, 2.8) + l('M43 26v3M46 24v4M40 28v3', B, 1.8),
      bobblehead: () => o('M15 40H33V45H15Z', N) + o('M18 27H30L32 40H16Z', R) + l('M22 24l4 1.500l-4 1.500', K, 1.5) + c(24, 14, 10, '#e0ab7a') + o('M13.500 13Q14 3 24 3Q34 3 34.500 13Z', R) + o('M31 12.500H41Q39 16 31 15Z', R, 1.6) + l('M20.500 16v1.500M27.500 16v1.500', K, 2.2) + l('M20 21Q24 19 28 21', K, 1.6) + l('M7 8Q4 13 7 18M43 21Q46 24 44 28', S, 1.8),
      psychologist: () => o('M3 26Q3 20 10 20L14 28H42Q46 28 46 32V37H6Z', '#7a4a6e') + o('M5 27Q3 14 11 12Q17 12 17 20L19 28H9Z', '#94608a') + l('M9 37V43M41 37V43', K, 3) + l('M22 32.500H40', '#d9b0cf', 1.6) + o('M26 6H44V18H36L31 23V18H26Z', P, 1.7) + l('M30 10.500H40M30 14H37', K, 1.4),
      leak: () => o('M6 10H26Q36 10 36 20V25H26V22Q26 20 24 20H6Z', S) + o('M12 4H20V10H12Z', S) + o('M7 1.500H25V5H7Z', R, 1.6) + o('M3 8H8V22H3Z', D, 1.7) + o('M31 28Q26 35 31 38Q36 35 31 28Z', B, 1.6) + o('M20 41H42V46H20Z', P, 1.6) + l('M23 43.500H36', K, 1.2),
      donation: () => `<g transform="rotate(-5 24 24)">${o('M2 12H46V37H2Z', '#dcebd6')}${o('M5 15H43V34H5Z', 'none', 1)}${l('M8 20H26M8 25H22M28 30H40', K, 1.5)}<text x="35" y="25" text-anchor="middle" font-family="Playfair Display, serif" font-weight="900" font-size="11" fill="#2d6a3f">$$</text></g>` + o('M12 31Q5 26 8 22.500Q11 20 13 24Q16 20 18.500 23Q21 27 12 31Z', R, 1.4),
      // legacy perks
      oldfriends: () => o('M8 26H40V31H8Z', '#a56b35') + o('M12 31H36L32 44H16Z', N) + o('M13 8H21L20 26H14Z', '#c9e2ea', 1.7) + o('M27 8H35L34 26H28Z', '#c9e2ea', 1.7) + `<path d="M14.600 17H19.900L19.300 25H15Z M28.600 17H33.900L33.300 25H29Z" fill="#c98a2b"/>` + l('M22 5L24 2L26 5M24 2V7', '#e3ae2a', 1.8),
      network: () => o('M4 10L17 5L31 10L44 5V37L31 42L17 37L4 42Z', '#dcebd6') + l('M17 5V37M31 10V42', K, 1.2) + l('M10 31L18 20L28 29L38 15', R, 1.800) + [[10, 31], [18, 20], [28, 29]].map(([x, y]) => c(x, y, 2.800, '#e3ae2a', 1.400)).join('') + o('M38 17Q31 9 33 5Q38 0 43 5Q45 9 38 17Z', R, 1.700) + c(38, 7, 1.800, P, 1),
      merch: () => o('M16 6Q24 12 32 6L45 13L40 24L34 21V43H14V21L8 24L3 13Z', R) + o('M17 6Q24 15 31 6', 'none', 1.600) + `<text x="24" y="33" text-anchor="middle" font-family="Permanent Marker, cursive" font-size="9" fill="#fff">BAD</text>`,
      tenure: () => o('M14 4H34Q38 4 38 9V27H10V9Q10 4 14 4Z', '#7a3b2a') + `<g fill="#3a1a10"><circle cx="18" cy="11" r="1.200"/><circle cx="24" cy="11" r="1.200"/><circle cx="30" cy="11" r="1.200"/><circle cx="18" cy="18" r="1.200"/><circle cx="24" cy="18" r="1.200"/><circle cx="30" cy="18" r="1.200"/></g>` + o('M7 22H12V32H7ZM36 22H41V32H36Z', '#5a2a1c') + o('M9 27H39V34H9Z', '#94503a') + l('M24 34V40M12 45L24 40L36 45', K, 2.800) + c(12, 45, 1.800, D, 1) + c(36, 45, 1.800, D, 1),
      notebook2: () => `<g transform="rotate(9 28 24)">${o('M16 7H40V43H16Z', B)}${o('M20 13H36V20H20Z', P, 1.300)}</g><g transform="rotate(-6 20 26)">${o('M8 8H33V45H8Z', R)}${o('M13 14H29V22H13Z', P, 1.300)}${l('M16 18H26', K, 1.300)}${[14, 21, 28, 35, 41].map(y => l(`M5 ${y}H11`, K, 2)).join('')}</g>`,
      agents: () => o('M5 5H33V43H5Z', P) + l('M10 12H28M10 17H28M10 22H22M10 27H26', K, 1.300) + l('M10 37Q13 30 16 36T22 35T28 35', B, 2) + `<g transform="rotate(38 36 28)">${o('M33 8H39V33L36 39L33 33Z', D)}${o('M33 28H39', 'none', 1.600)}${o('M33 12H39V16H33Z', '#e3ae2a', 1.400)}</g>`,
      camp: () => o('M10 21H38V27H10Z', S) + o('M4 14H11V34H4ZM37 14H44V34H37Z', D) + o('M11 10H17V38H11ZM31 10H37V38H31Z', R),
      mentor: () => ball(14, 33, 9) + ball(33, 26, 14) + o('M20 17Q21 7 33 7Q45 7 46 17Z', N) + o('M16 17H49', 'none', 3) + o('M6 28Q7 21 14 21Q21 21 22 28Z', R, 1.700),
      // the memo's five lessons, the ones that aren't an office action already
      assign: () => o('M10 5H36V43H10Z', P) + o('M13 8H33V29H13Z', '#9fc4d8', 1.4) + c(23, 17, 4.600, '#d9a778', 1.4) + o('M17.500 16Q18 9.500 23 9.500Q28 9.500 28.500 16Z', R, 1.3) + o('M15 29Q16 22 23 22Q30 22 31 29Z', R, 1.4) + l('M14 34H32M14 38H26', K, 1.5) + c(37, 36, 8, '#e3ae2a') + l('M33.500 36l2.600 3l4.500 -5.500', K, 2.2),
      call: () => o('M7 18Q7 8 24 8Q41 8 41 18V22H32V18Q24 16 16 18V22H7Z', R) + o('M16 21H32L40 42H8Z', R) + c(24, 32, 6, P) + l('M24 32V28.500M24 32L27 33.500', K, 1.6) + l('M4 6L7 9M44 6L41 9M24 1V4', R, 2.2),
      series: () => o('M6 9H42V43H6Z', P) + o('M6 9H42V17H6Z', R) + l('M14 5V12M34 5V12', K, 3) + [12, 22, 32].map((x, i) => o(`M${x - 1} 23h7v13h-7z`, ['#dcebd6', '#dcebd6', '#fff'][i], 1.3)).join('') + l('M12.500 29.500l1.500 2l2.500 -4M22.500 29.500l1.500 2l2.500 -4', '#2d6a3f', 1.800),
      banned: () => ball(20, 28, 12) + `<g fill="none" stroke="${K}" stroke-width="7"><circle cx="24" cy="24" r="19"/><path d="M11 37L37 11"/></g><g fill="none" stroke="${R}" stroke-width="4"><circle cx="24" cy="24" r="19"/><path d="M11 37L37 11"/></g>`
    };
    return `<svg class="act-art" viewBox="0 0 48 48" width="${size || 44}" height="${size || 44}" aria-hidden="true">${(A[id] || A.scout)()}</svg>`;
  };

  // ---------------------------------------------------------------------------
  // Exhibits: the thing on the desk that goes with each briefing. 96 × 72, ink outline, flat color, table at y 62.
  // ---------------------------------------------------------------------------
  ART.exhibit = (type, ctx) => {
    const K = '#1f1b16', P = '#f8f1df', c = ctx || {}, R = '#b8241b', W = 2.2;
    const o = (d, f, w) => `<path d="${d}" fill="${f || 'none'}" stroke="${K}" stroke-width="${w || W}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const t = (x, y, s, size, f, font) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${font || 'IBM Plex Sans Condensed, IBM Plex Sans, sans-serif'}" font-weight="800" font-size="${size}" fill="${f || K}">${s}</text>`;
    const rows = (x, y, n, w, gap) => Array.from({ length: n }, (_, i) => `<path d="M${x} ${y + i * (gap || 6)} h${i % 3 === 2 ? w * .6 : w}" stroke="${K}" stroke-width="1.5" opacity=".45"/>`).join('');
    const baseball = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${P}" stroke="${K}" stroke-width="${W}"/><path d="M${x - r * .5} ${y - r * .75} q${r * .55} ${r * .75} 0 ${r * 1.5} M${x + r * .5} ${y - r * .75} q${-r * .55} ${r * .75} 0 ${r * 1.5}" fill="none" stroke="${R}" stroke-width="1.4"/>`;
    const D = {
      hearing: () => `${o('M14 20 h22 l4 5 h26 v37 h-52z', '#d9b777')}${o('M14 30 h52 v32 h-52z', '#e9cb90')}${t(40, 50, 'CASE', 11, R, 'Special Elite, monospace')}<g transform="rotate(-24 72 40)">${o('M71 42 h5 v24 h-5z', '#8a5a2e')}${o('M58 28 h31 v15 h-31z', '#a56b35')}<path d="M63 28 v15 M84 28 v15" stroke="${K}" stroke-width="1.6"/></g>`,
      hearing2: () => `${o('M20 62 V34 H76 V62z', '#8a5a2e')}${o('M14 34 h68 v-6 h-68z', '#a56b35')}<circle cx="48" cy="48" r="9" fill="#d7a62a" stroke="${K}" stroke-width="2"/>${o('M48 42 v10 M42 45 h12 M42 45 l-2 5 h4z M54 45 l-2 5 h4z', 'none', 1.3)}${o('M66 28 q2 -12 -8 -14', 'none', 2)}<circle cx="56" cy="14" r="3.6" fill="${K}"/>`,
      objector: () => `<g transform="rotate(-3 42 40)">${o('M14 12 h52 v48 h-52z', P)}${t(40, 26, 'PETITION', 9.5, K, 'Special Elite, monospace')}${rows(20, 33, 2, 40)}${o('M22 52 q4 -8 7 -1 t7 -2 t8 0 t9 -3', 'none', 1.8)}</g>${o('M60 56 l22 -26 5 4 -22 26 -7 3z', '#2f62a8', 2)}`,
      documentary: () => `${o('M20 62 L34 44 L48 62 M34 44 V60', 'none', 3)}${o('M16 26 h38 v20 h-38z', '#3a3f45')}${o('M54 32 l14 -7 v22 l-14 -7z', '#565d65')}<circle cx="25" cy="17" r="9" fill="#565d65" stroke="${K}" stroke-width="${W}"/><circle cx="44" cy="16" r="10" fill="#565d65" stroke="${K}" stroke-width="${W}"/><circle cx="25" cy="17" r="2.5" fill="${P}"/><circle cx="44" cy="16" r="2.5" fill="${P}"/><circle cx="22" cy="33" r="2.6" fill="${R}"/><path d="M76 26 l8 -5 M78 36 h10 M76 46 l8 5" stroke="${K}" stroke-width="2" stroke-linecap="round"/>`,
      raise: () => `${o('M12 14 h44 v48 h-44z', P)}${t(34, 26, 'CONTRACT', 7.4, K, 'Special Elite, monospace')}${rows(18, 34, 3, 32)}<path d="M18 56 h20" stroke="${K}" stroke-width="1.4"/>${[0, 1, 2, 3].map(i => `<ellipse cx="72" cy="${59 - i * 7}" rx="14" ry="5" fill="#d7a62a" stroke="${K}" stroke-width="2"/>`).join('')}${t(72, 42, '$', 9)}${o('M72 24 V10 M66 16 l6 -7 6 7', 'none', 2.6)}`,
      truce: () => `${o('M30 64 L42 8', 'none', 4)}<path d="M30 64 L42 8" stroke="#a56b35" stroke-width="1.6"/>${o('M41 10 q14 -7 24 0 t20 -1 l-5 27 q-10 6 -20 0 t-24 1z', '#fffdf6')}<path d="M52 13 q-2 12 -5 22 M70 13 q-2 11 -5 22" stroke="${K}" stroke-width="1.2" opacity=".35" fill="none"/><path d="M14 64 h34" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`,
      sponsor: () => `${o('M32 14 h30 l4 6 v36 l-4 6 h-30 l-4 -6 v-36z', '#2a2a2e')}${o('M33 13 q14 -5 28 0', 'none', 2)}<path d="M29 24 h36 v26 h-36z" fill="${R}"/>${t(47, 42, 'RAGE', 13.5, '#fff', 'Permanent Marker, cursive')}<path d="M34 20 v36" stroke="#fff" stroke-width="2" opacity=".35"/><path d="M76 24 l8 -6 M79 36 h9 M76 48 l8 6 M18 24 l-8 -6 M15 36 h-9 M18 48 l-8 6" stroke="${R}" stroke-width="2.4" stroke-linecap="round"/>`,
      cooler: () => `<ellipse cx="58" cy="63" rx="32" ry="4.5" fill="#8fbfe0" stroke="${K}" stroke-width="1.4"/><g transform="rotate(-16 44 40)">${o('M26 20 h36 l-3 40 h-30z', '#e2762b')}${o('M23 13 h42 v8 h-42z', P)}<path d="M28 34 h33" stroke="${P}" stroke-width="6"/>${o('M42 24 l6 8 -8 5 9 9 -5 9', 'none', 2.2)}${o('M41 60 v5 h6 v-5', P, 1.6)}</g><path d="M74 22 l9 -8 M78 34 l11 -2 M70 12 l4 -9" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/><path d="M66 50 q4 6 0 8 q-4 -2 0 -8z M80 48 q4 6 0 8 q-4 -2 0 -8z" fill="#8fbfe0" stroke="${K}" stroke-width="1.2"/>`,
      experiment: () => `${o('M14 30 l34 -16 v38 l-34 -13z', R)}${o('M8 29 h7 v11 h-7z', '#3a3f45')}${o('M20 42 l4 14 h8 l-4 -11', '#3a3f45')}<path d="M55 24 q5 9 0 18 M62 18 q9 15 0 30" fill="none" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/>${o('M74 36 v10 l-8 16 h24 l-8 -16 v-10z', '#d6ebe0')}<path d="M70 55 h16 l3 6 h-22z" fill="#4f9d6b"/><path d="M71 36 h14" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`,
      presser: () => `${o('M8 50 h80 v13 h-80z', '#8a5a2e')}${[[26, -14, '#2f62a8'], [48, 0, R], [70, 14, '#4f9d6b']].map(([x, r, f]) => `<g transform="rotate(${r} ${x} 52)"><path d="M${x} 50 V28" stroke="${K}" stroke-width="3.4"/>${o(`M${x - 8} 24 h16 v9 h-16z`, f, 1.8)}<rect x="${x - 5.5}" y="8" width="11" height="17" rx="5.5" fill="#565d65" stroke="${K}" stroke-width="2"/><path d="M${x - 5} 14 h10 M${x - 5} 19 h10" stroke="${K}" stroke-width="1"/></g>`).join('')}`,
      allstar: () => `${o('M48 6 l8.5 18 19.5 2.5 -14 13.5 3.5 19.5 -17.5 -9.5 -17.5 9.5 3.5 -19.5 -14 -13.5 19.5 -2.5z', '#e8bd45')}${baseball(48, 36, 9)}<path d="M36 63 h24" stroke="${K}" stroke-width="3" stroke-linecap="round"/>`,
      deadline: () => `${o('M8 62 q-2 -18 12 -20 h28 q14 2 12 20z', R)}<circle cx="34" cy="52" r="7" fill="${P}" stroke="${K}" stroke-width="1.8"/>${o('M4 30 q30 -18 60 0 l1 9 h-13 l-3 -6 q-15 -6 -30 0 l-3 6 h-13z', R)}<path d="M16 14 l-4 -7 M34 9 v-8 M52 14 l4 -7" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/><circle cx="78" cy="42" r="14" fill="${P}" stroke="${K}" stroke-width="${W}"/>${o('M78 42 V32 M78 42 l-4 -6', 'none', 2.2)}`,
      tradeDemand: () => `${o('M14 32 q0 -7 8 -7 h48 q9 0 10 9 l2 28 h-68z', '#2f4f6f')}${o('M30 26 q0 -13 16 -13 t16 13', 'none', 3.4)}<path d="M28 26 v36 M64 26 v36" stroke="${P}" stroke-width="3" opacity=".85"/><path d="M28 26 v36 M64 26 v36" stroke="${K}" stroke-width=".8"/>${o('M68 30 l14 -18 5 4 -13 18', '#c98a4b', 2)}${t(46, 50, 'BYE', 12, P, 'Permanent Marker, cursive')}`,
      bankOffer: () => `${o('M12 28 L48 8 L84 28z', '#dfe3e0')}${o('M14 28 h68 v6 h-68z', '#c5ccc8')}${[22, 38, 54, 70].map(x => o(`M${x - 4} 34 h9 v20 h-9z`, '#eef0ec', 1.8)).join('')}${o('M10 54 h76 v8 h-76z', '#c5ccc8')}<circle cx="48" cy="20" r="5" fill="#4f9d6b" stroke="${K}" stroke-width="1.6"/>`,
      cleatsOffer: () => `${o('M14 22 q9 7 20 3 l10 14 q8 8 30 9 q11 2 9 10 h-68 q-4 -18 -1 -36z', '#26262a')}<path d="M16 50 h66 v7 h-67z" fill="${P}" stroke="${K}" stroke-width="1.8"/>${[22, 32, 54, 64, 74].map(x => o(`M${x} 58 h6 l-1.5 6 h-3z`, '#8c939a', 1.4)).join('')}<path d="M35 30 l8 -4 M39 35 l8 -4 M43 40 l8 -4" stroke="${P}" stroke-width="2" stroke-linecap="round"/><path d="M22 32 q10 14 24 14" stroke="${R}" stroke-width="4" fill="none"/>`,
      unlock: () => `<circle cx="26" cy="30" r="14" fill="#e8bd45" stroke="${K}" stroke-width="${W}"/><circle cx="26" cy="30" r="5.5" fill="#efe6cf" stroke="${K}" stroke-width="1.8"/>${o('M40 26 h42 v7 h-5 v7 h-6 v-7 h-5 v5 h-6 v-5 h-20z', '#e8bd45')}${o('M26 38 q1 5 11 7', 'none', 1.6)}<g transform="rotate(9 54 52)">${o('M34 52 l7 -8 h33 v16 h-33z', P, 1.8)}<circle cx="41" cy="52" r="1.8" fill="${K}"/>${rows(48, 50, 2, 20, 5)}</g>`,
      identity: () => `${o('M34 12 L16 20 L9 38 L20 43 L25 36 V63 H71 V36 L76 43 L87 38 L80 20 L62 12 Q48 21 34 12z', P)}<path d="M34 12 Q48 21 62 12 M48 18 V63" fill="none" stroke="${K}" stroke-width="1.6"/><path d="M12 32 l10 5 M84 32 l-10 5" stroke="${R}" stroke-width="4"/>${t(60, 50, '?', 25, R, 'Playfair Display, Georgia, serif')}`,
      draft: () => `${[[-15, '#2f62a8', 30], [0, R, 48], [15, '#2c7c4a', 66]].map(([r, f, x]) => `<g transform="rotate(${r} 48 74)"><rect x="32" y="10" width="32" height="45" rx="3" fill="${P}" stroke="${K}" stroke-width="${W}"/><rect x="36" y="14" width="24" height="24" fill="${f}"/>${rows(37, 44, 2, 20, 5)}${baseball(48, 26, 7)}</g>`).join('')}`,
      story: () => `${o('M18 34 h60 l8 28 h-76z', '#3f5a52')}${o('M24 10 h48 v26 h-48z', P)}${rows(30, 17, 3, 36)}${o('M14 31 h68 v6 h-68z', '#2a2a2e')}${[0, 1, 2].map(r => Array.from({ length: 8 - r }, (_, i) => `<circle cx="${24 + r * 3 + i * 7}" cy="${43 + r * 6}" r="2.2" fill="${P}" stroke="${K}" stroke-width=".9"/>`).join('')).join('')}`,
      storyEnd: () => `${o('M16 10 h56 q6 0 6 6 v46 h-56 q-6 0 -6 -6z', '#7a2a20')}<path d="M18 58 h58" stroke="${P}" stroke-width="4"/><path d="M25 10 v46" stroke="${K}" stroke-width="1.6"/>${t(51, 47, 'THE END', 10.5, '#e8bd45', 'Playfair Display, Georgia, serif')}${o('M60 10 v20 l4.5 -5 4.5 5 v-20z', '#e8bd45', 1.6)}`,
      dynasty: () => `${o('M10 12 V64', 'none', 4)}${o('M12 14 L88 34 L12 54z', R)}${t(36, 39, 'CHAMPS', 11.5, '#fff')}${o('M66 8 l-5 14 8 5 -7 13 8 7 -5 15', 'none', 2.6)}`
    };
    const CR = {
      scandal: () => `<g transform="rotate(-5 48 36)">${o('M20 8 h54 v56 h-54z', P)}<path d="M30 8 v56" stroke="${R}" stroke-width="1.2"/>${t(52, 21, 'HOW TO MAKE', 5.8, K, 'Special Elite, monospace')}${rows(35, 27, 2, 32)}<circle cx="52" cy="43" r="8" fill="none" stroke="${K}" stroke-width="1.8"/><path d="M48 41 v1 M56 41 v1 M48 48 q4 -4 8 0" stroke="${K}" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M47 45 v6 M57 45 v6" stroke="#5a9bd0" stroke-width="1.8" stroke-linecap="round"/></g>`,
      injury: () => `${o('M18 28 h60 v34 h-60z', P)}${o('M36 28 v-9 h24 v9', 'none', 3)}<path d="M48 35 v20 M38 45 h20" stroke="${R}" stroke-width="8"/><path d="M8 20 l8 5 M6 34 h7 M88 20 l-8 5 M90 34 h-7" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/>`,
      surge: () => `${o('M12 10 V62 H86', 'none', 2.6)}${o('M18 54 L34 46 L46 50 L62 26 L78 12', 'none', 3.4)}<path d="M18 54 L34 46 L46 50 L62 26 L78 12" stroke="${R}" stroke-width="1.6" fill="none"/>${o('M68 11 l11 0 0 11', 'none', 2.8)}`
    };
    const draw = type === 'crisis' ? (CR[c.kind] || CR.scandal) : D[type]; if (!draw) return '';
    return `<svg class="exhibit" viewBox="0 0 96 72" aria-hidden="true" focusable="false"><path d="M4 64 H92" stroke="${K}" stroke-opacity=".25" stroke-width="3" stroke-linecap="round"/>${draw()}</svg>`;
  };

  // ---------------------------------------------------------------------------
  // The ballpark as an architect's cutaway: what you own is inked in color, what you don't is a dashed proposal.
  // The numbers match the rows under it.
  // ---------------------------------------------------------------------------
  ART.blueprint = built => {
    built = built || {};
    const LINE = '#dbe8f1', GHOST = '#a9c9df', keys = ['pa', 'clubhouse', 'video', 'legal', 'deck', 'scouting'];
    const part = (k, bx, by, draw) => {
      const on = !!built[k], f = col => (on ? col : 'none');
      return `<g fill="none" stroke="${on ? '#fff' : GHOST}" stroke-width="${on ? 1.5 : 1.1}" stroke-linejoin="round" stroke-linecap="round"${on ? '' : ' stroke-dasharray="3 2.4"'}>${draw(f, on)}</g>
        <circle cx="${bx}" cy="${by}" r="6.6" fill="${on ? '#e8bd45' : '#1d3f5e'}" stroke="${on ? '#1f1b16' : GHOST}" stroke-width="1.1"/><text x="${bx}" y="${by + 3.2}" text-anchor="middle" font-family="IBM Plex Sans Condensed, IBM Plex Sans, sans-serif" font-weight="700" font-size="9" fill="${on ? '#1f1b16' : '#e8f1f7'}">${keys.indexOf(k) + 1}</text>`;
    };
    const grid = `<path d="${Array.from({ length: 19 }, (_, i) => `M${i * 16 + 6} 0 V170`).join('')}${Array.from({ length: 11 }, (_, i) => `M0 ${i * 16 + 5} H300`).join('')}" stroke="#fff" stroke-opacity=".07" stroke-width="1"/>`;
    const seats = Array.from({ length: 8 }, (_, i) => `<path d="M${30 + i * 10} ${64 + i * 5.6} h10 v5.6"/>`).join('') + Array.from({ length: 8 }, (_, i) => `<circle cx="${34 + i * 10}" cy="${59.5 + i * 5.6}" r="2"/>`).join('');
    const n = keys.filter(k => built[k]).length;
    return `<svg class="blueprint" viewBox="0 0 300 170" role="img" aria-label="Cutaway of your ballpark. ${n} of 6 upgrades built."><rect width="300" height="170" fill="#24496a"/>${grid}
      <g fill="none" stroke="${LINE}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round">
        <path d="M6 112 H294" stroke-width="2"/><path d="M22 112 V58 H30 M110 109 V112"/>${seats}<path d="M18 44 L92 50 L92 54 L18 49Z" fill="#24496a"/><path d="M26 49 V60 M58 52 V79"/>
        <path d="M112 111 q34 -2 58 0 q10 -5 20 0 h40" stroke="#8fd0a0"/><path d="M118 112 v-5 h20 v5" /><path d="M150 64 V111 M194 64 V111"/><rect x="142" y="36" width="60" height="29" fill="#1b3b57"/><path d="M147 45 h50 M147 55 h50 M172 40 v21" stroke-width=".8" opacity=".7"/>
        <path d="M226 112 V92 h8 V112" /><path d="M14 154 H214 V112 M14 112 V154"/></g>
      ${part('pa', 206, 14, (f, on) => `<path d="M172 36 V8" stroke-width="2.4"/>${[[166, 25], [166, 11]].map(([x, y]) => `<path d="M${x} ${y - 3} l-20 -6 v18 l20 -6z" fill="${f('#c2281d')}"/><rect x="${x}" y="${y - 3.5}" width="9" height="7" fill="${f('#8c939a')}"/>`).join('')}<path d="M178 20 l16 -5 v14 l-16 -5z" fill="${f('#c2281d')}"/>${on ? '<path d="M139 6 q-7 12 0 24 M131 1 q-11 17 0 34" stroke="#ffd866"/>' : ''}`)}
      ${part('clubhouse', 24, 122, (f, on) => `<rect x="16" y="114" width="62" height="38" fill="${f('#7d8a5a')}"/><path d="M36 114 v9 h20 v6 M52 129 h8" stroke-width="2"/><path d="M22 145 h34 M26 145 v6 M52 145 v6"/><path d="M56 133 v3 M56 140 v3" stroke="${on ? '#9fdcff' : GHOST}"/><path d="M66 134 h8 v18 h-8z"/>${on ? '<path d="M48 151 q8 -3 16 0z" fill="#9fdcff"/>' : ''}`)}
      ${part('video', 90, 122, f => `<rect x="82" y="114" width="62" height="38" fill="${f('#23233a')}"/>${[[100, 118], [118, 118], [100, 131], [118, 131]].map(([x, y]) => `<rect x="${x}" y="${y}" width="15" height="10" fill="${f('#7fd3f2')}"/>`).join('')}<path d="M96 146 h42 M114 152 v-6"/>`)}
      ${part('legal', 156, 122, f => `<rect x="148" y="114" width="64" height="38" fill="${f('#6b4424')}"/><path d="M184 120 v18 M174 123 h20 M174 123 l-4 8 h8z M194 123 l-4 8 h8z" /><path d="M166 152 v-10 h38 v10" fill="${f('#a56b35')}"/><rect x="152" y="142" width="11" height="9" fill="${f('#4f9d6b')}"/>`)}
      ${part('deck', 288, 34, f => `<path d="M230 90 h62 v6 h-62z" fill="${f('#a56b35')}"/><path d="M246 96 v16 M284 96 v16"/><path d="M250 90 v-20 M276 90 v-20"/><path d="M238 72 q12 -14 24 0z" fill="${f('#e8bd45')}"/><path d="M264 72 q12 -14 24 0z" fill="${f('#c2281d')}"/><path d="M232 48 q30 12 58 -2"/>${[240, 252, 264, 276].map((x, i) => `<circle cx="${x}" cy="${[51.6, 53.6, 53, 50.4][i]}" r="1.8" fill="${f('#ffe9a0')}"/>`).join('')}`)}
      ${part('scouting', 74, 14, (f, on) => `<path d="M30 45 V24 h26 V48" fill="${f('#5b7f95')}"/><path d="M26 24 l17 -13 17 13z" fill="${f('#8e2a20')}"/><rect x="36" y="29" width="14" height="9" fill="${f('#ffe9a0')}"/><path d="M50 32 l17 -5 2 6 -18 3z" fill="${f('#8c939a')}"/>${on ? '<path d="M74 27 l40 -5 M75 32 l40 7" stroke="#ffe9a0" stroke-width=".9" stroke-dasharray="3 3"/>' : ''}`)}
      <path d="M222 128 h72 v28 h-72z M222 142 h72" fill="none" stroke="${LINE}" stroke-width="1"/><g font-family="Special Elite, monospace" fill="#e8f1f7"><text x="258" y="138.5" text-anchor="middle" font-size="8.5">IMPROVEMENTS</text><text x="258" y="152.5" text-anchor="middle" font-size="9.5">${n} of 6 built</text></g></svg>`;
  };

  // Tin signs for the companies willing to be seen with you
  ART.sponsorSign = k => {
    const K = '#1f1b16', T = (y, s, size, f, font) => `<text x="38" y="${y}" text-anchor="middle" font-family="${font}" font-weight="900" font-size="${size}" fill="${f}">${s}</text>`;
    const D = {
      bank: ['#2c5b45', `<path d="M38 6 L52 13 H24Z M27 14 v7 M34 14 v7 M42 14 v7 M49 14 v7 M24 22 H52" fill="none" stroke="#f1e6c4" stroke-width="1.8" stroke-linejoin="round"/>${T(34, 'HOLLIS S&amp;L', 9.5, '#f1e6c4', 'Playfair Display, Georgia, serif')}`],
      rage: ['#1f1b16', `<path d="M42 3 L30 18 h7 l-4 13 L48 14 h-8z" fill="#c2281d"/>${T(29, 'RAGE', 19, '#fff', 'Permanent Marker, cursive')}`],
      cleats: ['#c98a1c', `<path d="M20 8 q5 4 11 1 l6 7 q5 4 17 5 v5 h-34z" fill="${K}"/><path d="M24 26 v3 M31 26 v3 M43 26 v3 M50 26 v3" stroke="${K}" stroke-width="2.4"/>${T(37.5, 'BULLDOG', 8.5, K, 'IBM Plex Sans Condensed, IBM Plex Sans, sans-serif')}`]
    };
    const d = D[k]; if (!d) return '';
    return `<svg class="tin" viewBox="0 0 76 42" width="76" height="42" aria-hidden="true"><rect x="1" y="1" width="74" height="40" rx="4" fill="${d[0]}" stroke="${K}" stroke-width="2"/><rect x="3.5" y="3.5" width="69" height="35" rx="2.5" fill="none" stroke="#fff" stroke-opacity=".4"/>${d[1]}${[[6, 6], [70, 6], [6, 36], [70, 36]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#fff" opacity=".65"/>`).join('')}</svg>`;
  };

  // Baseball-card photo: the same face, now on a pair of shoulders in front of a ballpark. `o.jersey` and `o.cap` are
  // the club's colors; a free agent gets plain grey until somebody signs him.
  ART.cardPhoto = (p, o) => {
    o = o || {};
    const K = '#1f1b16', key = String(p.id || p.name), h = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), sky = [['#6fb0dc', '#d6ebf4'], ['#e39a62', '#f8e0b0'], ['#1c2c4c', '#46618c'], ['#8db6c9', '#e6ecdf']][h % 4], g = 'cp' + (h % 100000);
    const cap = o.cap || '#5d666f', jersey = o.jersey || '#c9ccc8', trim = o.jersey ? '#f4ead2' : '#5d666f', face = UW.FX.playerFace(p, 92, cap), skin = (face.match(/52 Q50 26 [^"]*" fill="(#\w+)"/) || [0, '#c68b5f'])[1];
    const crowd = Array.from({ length: 5 }, (_, r) => Array.from({ length: 21 }, (q, i) => { const v = (h >>> (r + i) % 13) + i * 7 + r * 5; return v % 6 === 0 ? '' : `<circle cx="${i * 10 + (r % 2) * 5}" cy="${43 + r * 7.5}" r="3.4" fill="${['#c65a4a', '#e8d9b8', '#5c7fa3', '#d9b45a', '#8b8f8a'][v % 5]}"/>`; }).join('')).join('');
    return `<svg class="cardphoto" viewBox="0 0 200 132" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${g}" x2="0" y2="1"><stop stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
      <rect width="200" height="80" fill="url(#${g})"/>${h % 4 === 2 ? `${[22, 178].map(x => `<path d="M${x} 40 V12" stroke="#2a3140" stroke-width="3"/><rect x="${x - 12}" y="5" width="24" height="11" fill="#fff6d0"/><circle cx="${x}" cy="10" r="20" fill="#fff6d0" opacity=".22"/>`).join('')}` : '<path d="M18 22 q6 -9 15 -4 q8 -6 14 3 q8 0 7 6 h-40 q-3 -4 4 -5z M150 15 q5 -7 12 -3 q8 -4 11 3 q7 0 6 5 h-34 q-2 -4 5 -5z" fill="#fff" opacity=".6"/>'}
      <path d="M0 38 L200 32 V84 H0Z" fill="#4a4d55"/><g opacity=".62">${crowd}</g><path d="M0 38 L200 32" stroke="#e8e2d0" stroke-width="3"/><rect y="76" width="200" height="21" fill="#23553a"/><path d="M0 76 H200" stroke="#e8c13f" stroke-width="2.6"/><rect y="97" width="200" height="35" fill="#4d8a4e"/><path d="M0 104 H200 M0 118 H200" stroke="#5f9d5c" stroke-width="7"/><path d="M178 76 V6" stroke="#f0cf3a" stroke-width="3"/>
      <path d="M86 88 h28 v18 q-14 10 -28 0z" fill="${skin}" stroke="${K}" stroke-width="2.4"/><path d="M86 95 q14 11 28 0 v-7 h-28z" fill="#3a1500" opacity=".2"/>
      <path d="M36 134 Q37 113 60 107 L84 100 Q100 116 116 100 L140 107 Q163 113 164 134Z" fill="${jersey}" stroke="${K}" stroke-width="2.6" stroke-linejoin="round"/><path d="M84 100 Q100 117 116 100" fill="none" stroke="${trim}" stroke-width="3.6"/><path d="M100 111 V134" stroke="${K}" stroke-opacity=".5" stroke-width="1.6"/><path d="M57 113 Q52 122 53 134 M143 113 Q148 122 147 134" stroke="${K}" stroke-opacity=".4" stroke-width="1.8" fill="none"/><path d="M164 134 Q163 113 140 107 L128 103.5 Q144 116 143 134Z" fill="#000" opacity=".12"/>
      ${face.replace('<svg ', '<svg x="54" y="11" ')}</svg>`;
  };

  // A little drawing at the head of each research branch
  ART.branchIcon = k => {
    const D = { psych: '<path d="M10 27 v-6 q-5 -4 -4 -10 q2 -8 11 -8 q9 0 10 9 l3 6 h-3 v5 h-6 v4z"/><path d="M13 13 q0 -4 4 -4 q4 1 3 4 q-1 3 -4 3 q-4 0 -5 -4"/>', games: '<path d="M8 4 h16 M8 28 h16 M10 4 q0 8 6 12 q-6 4 -6 12 M22 4 q0 8 -6 12 q6 4 6 12"/><path d="M12 26 q4 -5 8 0z M14 9 h4" fill="currentColor"/>',
      mach: '<path d="M16 5 L4 11 H28Z M6 27 H26 M8 24 V14 M13 24 V14 M19 24 V14 M24 24 V14"/>', anal: '<path d="M5 4 V27 H28"/><path d="M9 21 L15 14 L19 18 L27 7"/><circle cx="15" cy="14" r="1.6" fill="currentColor"/><circle cx="19" cy="18" r="1.6" fill="currentColor"/>' };
    return D[k] ? `<svg class="bicon" viewBox="0 0 32 32" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D[k]}</svg>` : '';
  };

  // ---------------------------------------------------------------------------
  // Chart helpers: an ire heatmap (series × game) and a form strip
  // ---------------------------------------------------------------------------
  const SEQ = ['#fbe6df', '#f3b6a6', '#e2806b', '#c4452f', '#8c1d12']; // one hue, light → dark
  ART.SEQ = SEQ;
  ART.ireHeatmap = (L, slate) => {
    if (!L.length) return '';
    const max = Math.max(40, ...L.map(x => x.ire)), bucket = v => Math.max(0, Math.min(4, Math.floor(v / max * 5 - 1e-9))), byDay = {};
    L.forEach(x => { byDay[x.day] = x; });
    const games = Math.max(...slate.map(s => s.n)), T = id => (UW.teamById ? UW.teamById(id) : null);
    const head = slate.map(s => `<span class="hd ${byDay[s.from] ? '' : 'later'}">${T(s.opp) ? ART.crest(T(s.opp), 22) : ''}<em>${T(s.opp) ? esc(T(s.opp).name) : ''}</em></span>`).join('');
    const row = g => `<span class="gl">G${g + 1}</span>${slate.map(s => {
      const x = g < s.n ? byDay[s.from + g] : null; if (!x) return `<i class="${g < s.n ? 'open' : ''}"></i>`;
      return `<i style="background:${SEQ[bucket(x.ire)]}" class="${bucket(x.ire) > 2 ? 'dk' : ''}" data-tip="Game ${x.day} vs ${T(x.opp) ? esc(T(x.opp).name) : esc(x.opp)}: ${x.ire} ire, ${x.win ? 'won' : 'lost'} ${x.runs}-${x.ra}">${x.ire}</i>`;
    }).join('')}`;
    return `<div class="ch-heat" style="--n:${slate.length}" role="img" aria-label="Ire per game, by series"><span></span>${head}${Array.from({ length: games }, (_, g) => row(g)).join('')}</div>
      <div class="ramp small"><span>0</span>${SEQ.map(c => `<i style="background:${c}"></i>`).join('')}<span>${Math.round(max)} ire</span></div>`;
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
    else if (rep && !rep.win && rep.ire >= 80 && !has('brawl')) r = ['boo', rep.home === false ? 'The home crowd enjoyed that very much.' : 'The home crowd made its feelings known.'];
    else r = prevPhotoFor(events, rep);
    // the everyday win and loss pictures rotate, so the paper doesn't print the same photo all season
    const k = `${rep && rep.opp}/${rep && rep.score ? rep.score.us + '-' + rep.score.them : ''}/${rep && rep.ire}/${rep && rep.heat}`;
    if (r[0] === 'celebrate') r = pickH([['celebrate', 'The dugout, celebrating (loudly).'], ...(rep.home !== false && rep.score && rep.score.us - rep.score.them <= 2 ? [['pile', 'A pile at home plate. Somebody lost a shoe.']] : []), ['handshake', 'The handshake line, mostly sincere.'], ['batflip', 'Admired. Thoroughly.']], k);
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
  ART.umpFace = (name, size, mood) => UW.FX.playerFace({ id: 'ump:' + name, name, arch: 'none', mood: mood === undefined ? 40 : mood, age: 50 }, size || 30, '#1f1b16');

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

  // Second place, seen from our own dugout: their dogpile, their confetti, our backs (v22).
  ART.runnersUp = S => {
    const T = (S && S.playoff && UW.teamById(S.playoff.opp)) || { name: 'league', color: '#23508e' }, C = UW.cleanColor(T.color, '#23508e'), K = '#1f1b16', RED = '#b8241b', DARK = '#8e1a13';
    const us = S ? String(S.teamName).split(' ').pop().toUpperCase() : 'US', w = S && S.playoff ? S.playoff.w : 0, l = S && S.playoff ? S.playoff.l : 0;
    const fans = Array.from({ length: 5 }, (_, r) => Array.from({ length: 101 }, (q, i) => { const v = h01(i, r + 40); return v < .1 ? '' : `<circle cx="${(i * 12 + (r % 2) * 6).toFixed(0)}" cy="${(52 + r * 11 - (v > .7 ? 3 : 0)).toFixed(0)}" r="4.2" fill="${v > .52 ? C : ['#d9cba8', '#7d8794', '#c98a6a', '#5a5f6b'][Math.floor(v * 40) % 4]}"/>`; }).join('')).join('');
    const conf = Array.from({ length: 150 }, (_, i) => { const x = h01(i, 91) * 1200, y = 14 + h01(91, i) * 150; return `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="6" height="3.4" fill="${[C, '#f4f2ec', '#e3ae2a', C][i % 4]}" transform="rotate(${Math.floor(h01(i, i + 9) * 180)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; }).join('');
    const them = (x, y, s, up, rot, i) => `<g transform="rotate(${rot} ${x} ${y})">${person(x, y, s, { shirt: C, sleeve: '#f4f2ec', cap: K, up, word: 1, skin: SKINS[i % 5] })}</g>`;
    const pile = [[548, 158, 1.1, 0, -28, 0], [578, 162, 1.15, 'l', -12, 1], [612, 163, 1.15, 2, 6, 2], [646, 160, 1.1, 0, 24, 3], [564, 142, 1.1, 2, -16, 4], [598, 144, 1.15, 0, 4, 0], [630, 142, 1.1, 'r', 18, 2], [598, 122, 1.2, 2, 2, 3], [500, 156, 1.1, 2, -5, 2], [470, 162, 1.1, 'r', 8, 1], [696, 156, 1.1, 2, 6, 4], [728, 162, 1.1, 'l', -8, 0]].map(q => them(...q)).join('');
    // our side: backs to us, arms folded on the rail
    const back = (x, i, o) => { const k = o || {}, sh = k.shirt || RED; return `<g transform="translate(${x} 214)"><path d="M-46 60 Q-48 14 -26 2 Q0 -8 26 2 Q48 14 46 60Z" fill="${sh}" stroke="${K}" stroke-width="3"/>${[-1, 1].map(d => `<path d="M${d * 34} 22 L${d * 52} 0 L${d * 27} -9" fill="none" stroke="${K}" stroke-width="19" stroke-linejoin="round" stroke-linecap="round"/><path d="M${d * 34} 22 L${d * 52} 0 L${d * 27} -9" fill="none" stroke="${sh}" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}<path d="M-30 12 Q0 -4 30 12 L30 30 H-30Z" fill="${sh}"/>${k.num ? `<text y="38" text-anchor="middle" font-family="IBM Plex Sans Condensed, sans-serif" font-weight="800" font-size="31" fill="#f4ead2" stroke="${DARK}" stroke-width="1">${k.num}</text>` : ''}<g transform="translate(${k.lean || 0} -13) rotate(${(k.lean || 0) * 1.6})"><path d="M-6 6 h12 v10 h-12z" fill="${SKINS[i % 5]}"/><ellipse cy="-6" rx="15" ry="16.500" fill="${SKINS[i % 5]}" stroke="${K}" stroke-width="2.6"/><path d="M-15 -4 Q-15 8 0 9 Q15 8 15 -4 Q0 2 -15 -4Z" fill="${k.hair || '#2b1d12'}"/>${k.cap === false ? `<path d="M-15.500 -3 Q-17 -24 0 -24 Q17 -24 15.500 -3 Q0 5 -15.500 -3Z" fill="${k.hair || '#2b1d12'}" stroke="${K}" stroke-width="2.4"/>` : `<path d="M-16 -4 Q-17 -25 0 -25 Q17 -25 16 -4 Q0 2 -16 -4Z" fill="${DARK}" stroke="${K}" stroke-width="2.6"/><path d="M-6 -5 Q0 -11 6 -5" fill="none" stroke="${K}" stroke-width="2"/><circle cy="-25" r="2.400" fill="${K}"/>`}</g></g>`; };
    const post = x => `<rect x="${x}" y="22" width="16" height="240" fill="#23322b" stroke="${K}" stroke-width="2.4"/><path d="M${x + 4} 24 V260" stroke="#3f5a4d" stroke-width="3"/>`;
    return `<svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="rus" x2="0" y2="1"><stop stop-color="#141b33"/><stop offset="1" stop-color="#3a3f63"/></linearGradient><linearGradient id="rug" x2="0" y2="1"><stop stop-color="#2f6b45"/><stop offset="1" stop-color="#4f9058"/></linearGradient><radialGradient id="rul"><stop stop-color="#fff6d0" stop-opacity=".6"/><stop offset="1" stop-color="#fff6d0" stop-opacity="0"/></radialGradient></defs>
      <rect width="1200" height="120" fill="url(#rus)"/><rect y="42" width="1200" height="66" fill="#2a2d38"/><g opacity=".8">${fans}</g><rect y="104" width="1200" height="20" fill="#1e4a35"/><path d="M0 104.500 H1200" stroke="#e8c13f" stroke-width="3"/><rect y="124" width="1200" height="140" fill="url(#rug)"/>${[0, 2, 4, 6].map(i => `<path d="M${i * 170 - 40} 260 L${300 + i * 95} 124 H${395 + i * 95} L${i * 170 + 130} 260Z" fill="#fff" opacity=".05"/>`).join('')}
      <ellipse cx="600" cy="190" rx="210" ry="22" fill="#b98a5c"/><ellipse cx="600" cy="190" rx="150" ry="14" fill="#000" opacity=".2"/><ellipse cx="600" cy="110" rx="330" ry="110" fill="url(#rul)"/>
      <g transform="translate(150 36)"><rect width="190" height="76" fill="#0f2419" stroke="${K}" stroke-width="3"/><rect x="5" y="5" width="180" height="66" fill="none" stroke="#e8c13f" stroke-width="1.6"/><g font-family="IBM Plex Sans Condensed, sans-serif" font-weight="800" font-size="16" fill="#f7f2df"><text x="95" y="21" text-anchor="middle" font-size="11" letter-spacing="2" fill="#e8c13f">SERIES FINAL</text><text x="16" y="42">${esc(String(T.name).toUpperCase())}</text><text x="174" y="42" text-anchor="end" fill="#ffd36b">${l}</text><text x="16" y="62">${esc(us)}</text><text x="174" y="62" text-anchor="end">${w}</text></g></g>
      ${pile}${S && UW.lostSemi(S) ? '' : `<g transform="translate(598 88)"><path d="M-11 -20 H11 V-10 Q9 1 3 4 V10 H8 V15 H-8 V10 H-3 V4 Q-9 1 -11 -10Z" fill="#f0c04a" stroke="${K}" stroke-width="2.200" stroke-linejoin="round"/><path d="M-11 -17 H-17 Q-18 -5 -8 -3 M11 -17 H17 Q18 -5 8 -3" fill="none" stroke="${K}" stroke-width="2"/></g>`}${conf}
      <path d="M0 0 H1200 V24 H0Z" fill="#1b2621"/><path d="M0 24 H1200" stroke="${K}" stroke-width="3"/><path d="M0 20 H1200" stroke="#3f5a4d" stroke-width="2"/>${[90, 400, 784, 1094].map(post).join('')}
      <rect y="196" width="1200" height="11" fill="#2f6b52" stroke="${K}" stroke-width="2.400"/><path d="M0 199 H1200" stroke="#7fb99c" stroke-width="2"/><path d="M0 236 H1200" stroke="#23322b" stroke-width="7"/><path d="${Array.from({ length: 41 }, (_, i) => `M${i * 30} 207 V260`).join('')}" stroke="#23322b" stroke-width="3"/>
      ${back(32, 1, { num: 27 })}${back(170, 0, { num: 4, lean: -4 })}${back(272, 3, { num: 31, cap: false })}${back(356, 2, { num: 8, lean: 5 })}${back(470, 4, { num: 12, lean: -3 })}${back(720, 1, { num: 19, lean: 4, hair: '#a0662e' })}${back(862, 3, { num: 45 })}${back(966, 0, { num: 7, lean: -6, cap: false, hair: '#5a3a1e' })}${back(1052, 2, { num: 22 })}${back(1164, 4, { num: 3, lean: 3 })}
      ${back(596, 1, { shirt: '#2c3445', cap: false, hair: '#3a2a1c' })}<g transform="translate(640 184) rotate(-14)"><rect width="34" height="26" fill="#f7f3e6" stroke="${K}" stroke-width="2.400"/><rect width="7" height="26" fill="#23508e" stroke="${K}" stroke-width="2"/><path d="M12 8 H30 M12 13 H28 M12 18 H24" stroke="${RED}" stroke-width="1.800"/><path d="M30 20 L44 4" stroke="#e3ae2a" stroke-width="4" stroke-linecap="round"/></g></svg>`;
  };

  // October without you: the gate is chained, and the playoffs are on in the shop next door (v22).
  ART.missedOut = S => {
    const K = '#1f1b16', RED = '#b8241b', BR = '#9a5342', name = S ? String(S.teamName).split(' ').pop().toUpperCase() : 'BASEBALL';
    const bricks = (x0, x1, y0, y1, n, seed) => Array.from({ length: n }, (_, i) => `<rect x="${(x0 + h01(i, seed) * (x1 - x0 - 16)).toFixed(0)}" y="${(y0 + Math.floor(h01(seed, i) * ((y1 - y0) / 8)) * 8).toFixed(0)}" width="15" height="6" fill="${i % 2 ? '#7f4133' : '#b56a55'}" opacity=".7"/>`).join('');
    const tree = (x, y, s, k) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 0 Q-3 -40 -5 -66 L-26 -92 M-5 -62 L16 -98 M-4 -40 L20 -62 M-5 -50 L-28 -64" fill="none" stroke="${K}" stroke-width="10" stroke-linecap="round"/><path d="M-6 0 Q-3 -40 -5 -66 L-26 -92 M-5 -62 L16 -98 M-4 -40 L20 -62 M-5 -50 L-28 -64" fill="none" stroke="#5b3d27" stroke-width="6" stroke-linecap="round"/>${Array.from({ length: 34 }, (_, i) => { const a = h01(i, k) * 6.283, r = 16 + h01(k, i) * 38; return `<ellipse cx="${(-4 + Math.cos(a) * r * 1.15).toFixed(0)}" cy="${(-88 + Math.sin(a) * r * .8).toFixed(0)}" rx="8" ry="6" fill="${['#d9822b', '#c4452f', '#e3ae2a', '#a8531f'][i % 4]}" stroke="${K}" stroke-width="1"/>`; }).join('')}</g>`;
    const leaf = Array.from({ length: 70 }, (_, i) => { const x = h01(i, 23) * 1200, y = i < 46 ? 214 + h01(23, i) * 40 : 30 + h01(23, i) * 170; return `<path d="M0 0 q5 -6 11 0 q-6 5 -11 0z" fill="${['#d9822b', '#c4452f', '#e3ae2a'][i % 3]}" stroke="${K}" stroke-width=".8" transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${Math.floor(h01(i, i) * 360)})"/>`; }).join('');
    const tv = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#26262a" stroke="${K}" stroke-width="2.400"/><rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 11}" fill="#4f9058"/><path d="M${x + w / 2} ${y + h - 11} L${x + w / 2 - 15} ${y + h / 2} L${x + w / 2} ${y + 11} L${x + w / 2 + 15} ${y + h / 2}Z" fill="#c89a63"/><rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="7" fill="#23508e"/><circle cx="${x + w / 2}" cy="${y + h / 2}" r="2.600" fill="#fff"/>`;
    const bars = Array.from({ length: 15 }, (_, i) => `<path d="M${488 + i * 13} 122 V214" stroke="${K}" stroke-width="5.500"/><path d="M${488 + i * 13} 122 V214" stroke="#4e5c57" stroke-width="2.600"/>`).join('');
    const lamp = x => `<path d="M${x} 214 V92" stroke="${K}" stroke-width="7"/><path d="M${x} 214 V92" stroke="#3b4844" stroke-width="3.500"/><circle cx="${x}" cy="84" r="30" fill="#ffe9b0" opacity=".28"/><circle cx="${x}" cy="84" r="10" fill="#ffeebd" stroke="${K}" stroke-width="2.400"/>`;
    return `<svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="mos" x2="0" y2="1"><stop stop-color="#4d5b80"/><stop offset=".7" stop-color="#d59a78"/><stop offset="1" stop-color="#eec08d"/></linearGradient><linearGradient id="mow" x2="0" y2="1"><stop stop-color="#fff1c4"/><stop offset="1" stop-color="#f2cf86"/></linearGradient></defs>
      <rect width="1200" height="220" fill="url(#mos)"/><path d="M0 60 q60 -16 130 0 t150 -6 t160 8 V70 H0Z" fill="#fff" opacity=".12"/>${[[250, 6], [920, 0]].map(([x, y]) => `<path d="M${x} 214 V${y + 34}" stroke="${K}" stroke-width="9"/><path d="M${x} 214 V${y + 34}" stroke="#56606b" stroke-width="5"/><rect x="${x - 40}" y="${y + 6}" width="80" height="36" fill="#39424c" stroke="${K}" stroke-width="2.400"/>${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${x - 26 + (i % 3) * 26}" cy="${y + 16 + (i > 2 ? 16 : 0)}" r="6" fill="#6b757e" stroke="${K}" stroke-width="1.500"/>`).join('')}`).join('')}
      <path d="M140 214 V92 H690 V214Z" fill="${BR}" stroke="${K}" stroke-width="3"/>${bricks(146, 476, 100, 210, 60, 5)}<path d="M132 82 H698 V95 H132Z" fill="#d8c6a0" stroke="${K}" stroke-width="2.600"/>${[190, 270, 350, 410].map((x, i) => i === 3 ? '' : `<path d="M${x} 196 V146 Q${x + 22} 122 ${x + 44} 146 V196Z" fill="#3a2f2c" stroke="${K}" stroke-width="2.600"/><path d="M${x} 162 H${x + 44} M${x + 22} 134 V196" stroke="${K}" stroke-width="2"/>`).join('')}
      <g transform="translate(414 138)"><rect width="50" height="76" fill="#6f7f77" stroke="${K}" stroke-width="2.600"/><rect x="6" y="18" width="38" height="28" fill="#2a2622" stroke="${K}" stroke-width="2"/><path d="M6 25 H44 M6 32 H44 M6 39 H44" stroke="#8d9a94" stroke-width="3"/><text x="25" y="13" text-anchor="middle" font-family="IBM Plex Sans Condensed, sans-serif" font-weight="800" font-size="10" fill="#f7f2df">TICKETS</text><text x="25" y="62" text-anchor="middle" font-family="Permanent Marker" font-size="10" fill="#ffd36b">closed</text></g>
      <path d="M476 214 V120 Q580 82 684 120 V214Z" fill="#2b211e" stroke="${K}" stroke-width="3"/><path d="M482 214 V150 Q580 120 678 150 V214Z" fill="#4f7a50" opacity=".55"/>${bars}<path d="M480 146 H680 M480 190 H680" stroke="${K}" stroke-width="7"/><path d="M480 146 H680 M480 190 H680" stroke="#4e5c57" stroke-width="3.500"/>
      <path d="M528 152 L632 188 M632 152 L528 188" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M528 152 L632 188 M632 152 L528 188" stroke="#aeb6b8" stroke-width="4.500" stroke-dasharray="7 4" stroke-linecap="round"/><path d="M570 166 v-8 q0 -11 10 -11 q10 0 10 11 v8" fill="none" stroke="${K}" stroke-width="6"/><path d="M570 166 v-8 q0 -11 10 -11 q10 0 10 11 v8" fill="none" stroke="#c9ced0" stroke-width="2.800"/><rect x="563" y="164" width="34" height="27" rx="3" fill="#e3ae2a" stroke="${K}" stroke-width="2.600"/><circle cx="580" cy="175" r="3.400" fill="${K}"/><path d="M580 176 V184" stroke="${K}" stroke-width="2.800"/>
      <g transform="translate(466 26)"><rect width="228" height="64" fill="${RED}" stroke="${K}" stroke-width="3.200"/><rect x="9" y="22" width="210" height="35" fill="#fffaf0" stroke="${K}" stroke-width="2"/><text x="114" y="17" text-anchor="middle" font-family="IBM Plex Sans Condensed, sans-serif" font-weight="800" font-size="14" letter-spacing="2.500" fill="#ffe9b0">${esc(name)} PARK</text><g font-family="IBM Plex Sans Condensed, sans-serif" font-weight="800" fill="${K}"><text x="114" y="38" text-anchor="middle" font-size="14" letter-spacing="1.500">THANKS FOR TRYING</text><text x="98" y="53" text-anchor="middle" font-size="13" letter-spacing="1.500">SEE YOU IN SPRI</text><text x="163" y="55" font-size="13" transform="rotate(24 163 55)">N</text><text x="180" y="53" font-size="13">G</text></g></g>
      <path d="M716 214 V70 H1040 V214Z" fill="#6f7a86" stroke="${K}" stroke-width="3"/><rect x="732" y="112" width="206" height="92" fill="url(#mow)" stroke="${K}" stroke-width="3"/><path d="M724 78 H1032 V104 H724Z" fill="#23508e" stroke="${K}" stroke-width="2.600"/><text x="878" y="97" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="18" fill="#fffaf0">Kowalski TV &amp; Radio</text>${tv(742, 122, 62, 44)}${tv(812, 118, 70, 50)}${tv(890, 126, 42, 36)}<path d="M734 172 H936" stroke="${K}" stroke-width="3"/><g transform="translate(794 178)"><rect width="138" height="20" fill="#fffaf0" stroke="${K}" stroke-width="1.800"/><text x="69" y="14.500" text-anchor="middle" font-family="IBM Plex Sans Condensed, sans-serif" font-weight="800" font-size="12" fill="${RED}">THE PLAYOFFS! LIVE!</text></g><rect x="956" y="124" width="62" height="90" fill="#54402f" stroke="${K}" stroke-width="2.600"/><rect x="964" y="132" width="46" height="42" fill="url(#mow)" stroke="${K}" stroke-width="2"/><circle cx="1009" cy="184" r="3" fill="#e3ae2a"/>
      <rect y="212" width="1200" height="50" fill="#a9a08f"/><path d="M0 213 H1200" stroke="${K}" stroke-width="2.600"/><path d="M0 243 H1200" stroke="${K}" stroke-opacity=".45" stroke-width="2"/><path d="${Array.from({ length: 11 }, (_, i) => `M${i * 120 + 30} 214 L${i * 120} 243`).join('')}" stroke="${K}" stroke-opacity=".28" stroke-width="2"/><path d="M740 214 H934 L972 243 H716Z" fill="#ffe9a8" opacity=".5"/>
      ${lamp(704)}${lamp(1100)}${tree(66, 216, 1.250, 7)}${tree(1168, 216, 1.150, 13)}${leaf}
      ${person(762, 190, 1.900, { shirt: RED, back: true, cap: '#8e1a13', skin: SKINS[1] })}<path d="M746 232 h13 v20 h-13z M765 232 h13 v20 h-13z" fill="#3b4a66" stroke="${K}" stroke-width="2"/><g transform="translate(788 226) rotate(14)"><path d="M0 0 h30 v4 l-13 22 h-4 l-13 -22z" fill="${RED}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/><path d="M5 5 H25" stroke="#fffaf0" stroke-width="2"/></g>
      ${person(352, 188, 1.900, { shirt: '#5d7355', cap: '#3f4f3a', skin: SKINS[3] })}<path d="M337 230 h13 v22 h-13z M355 230 h13 v22 h-13z" fill="#4a4438" stroke="${K}" stroke-width="2"/><path d="M388 176 L416 240" stroke="${K}" stroke-width="6" stroke-linecap="round"/><path d="M388 176 L416 240" stroke="#b98a5c" stroke-width="3"/><path d="M406 236 L426 230 L438 252 L410 254Z" fill="#d9b777" stroke="${K}" stroke-width="2.200" stroke-linejoin="round"/><path d="M414 238 l5 14 M421 236 l8 15" stroke="${K}" stroke-width="1.300"/><path d="M366 206 Q382 208 396 197" stroke="${K}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M366 206 Q382 208 396 197" stroke="#5d7355" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`;
  };

  // The team photo: everybody on the risers, nobody told to smile (v22). Back row pitchers, coach at the end.
  ART.teamPhoto = S => {
    const K = '#1f1b16', RED = '#b8241b', bats = (S.roster || []).slice(0, 9), arms = (S.pitchers || []).slice(0, 3);
    const man = (p, x, y, s) => { const f = UW.FX.playerFace(p, 100), skin = (f.match(/52 Q50 26 [^"]*" fill="(#\w+)"/) || [0, '#c68b5f'])[1]; return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 -14 h28 v18 q-14 9 -28 0z" fill="${skin}" stroke="${K}" stroke-width="3"/><path d="M-66 78 Q-68 20 -40 8 L-15 0 Q0 16 15 0 L40 8 Q68 20 66 78Z" fill="#f4ead2" stroke="${K}" stroke-width="3.400" stroke-linejoin="round"/><path d="M-66 78 Q-68 20 -40 8 L-34 6 Q-46 30 -46 78Z M66 78 Q68 20 40 8 L34 6 Q46 30 46 78Z" fill="${RED}" stroke="${K}" stroke-width="2"/><path d="M-15 0 Q0 17 15 0" fill="none" stroke="${RED}" stroke-width="5"/><path d="M0 12 V78" stroke="${K}" stroke-opacity=".45" stroke-width="2"/><svg x="-50" y="-88" width="100" height="100" viewBox="0 0 100 100">${f.replace(/<svg[^>]*>/, '').replace('</svg>', '')}</svg></g>`; };
    const row = (list, y, s, gap) => list.map((p, i) => man(p, +(240 + (i - (list.length - 1) / 2) * gap).toFixed(0), y, s)).join('');
    const back = arms, mid = bats.slice(0, 4), front = bats.slice(4, 9); // 3, 4, 5: nobody stands straight behind anybody
    return `<svg class="teamphoto" viewBox="0 0 480 268" role="img" aria-label="Team photo"><rect width="480" height="268" fill="#a9c3cf"/><path d="M0 0 H480 V96 H0Z" fill="#cfdfe4"/><rect y="58" width="480" height="92" fill="#2b5a40"/><path d="M0 58 H480" stroke="#e8c13f" stroke-width="4"/><text x="240" y="40" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="24" fill="#2b3a44">${esc(S.teamName)}</text>${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 44} 62 V150" stroke="#1f4531" stroke-width="2"/>`).join('')}<rect y="150" width="480" height="118" fill="#6fa061"/>
      <path d="M36 128 H444 V170 H36Z" fill="#a87a4c" stroke="${K}" stroke-width="2.400"/>${row(back, 104, .62, 104)}<path d="M20 168 H460 V214 H20Z" fill="#8a5a2e" stroke="${K}" stroke-width="2.400"/>${row(mid, 154, .66, 104)}${row(front, 212, .66, 90)}
      <g transform="translate(202 244)"><rect width="76" height="24" fill="${K}"/><text x="38" y="17" text-anchor="middle" font-family="IBM Plex Sans Condensed, sans-serif" font-weight="800" font-size="13" letter-spacing="1" fill="#fffaf0">SEASON ${S.season || 1}</text></g></svg>`;
  };

  // Thirteen kinds of ballplayer, each as the one thing in his locker (v22). 48 × 48, same hand as actionArt.
  ART.archArt = (id, size) => {
    const K = '#1f1b16', P = '#f8f1df', R = '#b8241b', B = '#2f62a8', G = '#e3ae2a', N = '#8a5a2e', S = '#a3abb3', D = '#3a3f45', V = '#3f7a4a';
    const o = (d, f, w) => `<path d="${d}" fill="${f || 'none'}" stroke="${K}" stroke-width="${w || 2}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const c = (x, y, r, f, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f || 'none'}" stroke="${K}" stroke-width="${w || 2}"/>`;
    const l = (d, k, w) => `<path d="${d}" fill="none" stroke="${k || K}" stroke-width="${w || 1.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const A = {
      showboat: () => o('M5 18H21L20 28Q13 33 7 28Z', D) + o('M27 18H43L41 28Q35 33 28 28Z', D) + l('M21 20Q24 17 27 20', K, 3) + l('M9 21L14 21M31 21L36 21', '#fff', 2) + o('M36 4l2 5 5 2-5 2-2 5-2-5-5-2 5-2z', G, 1.4) + l('M12 40H36M16 44H32', G, 3),
      pest: () => o('M23 21Q12 4 6 11Q3 18 22 25Z', '#cfe3ea', 1.6) + o('M25 21Q36 4 42 11Q45 18 26 25Z', '#cfe3ea', 1.6) + l('M17 29L8 26M17 34L7 35M19 39L10 44M31 29L40 26M31 34L41 35M29 39L38 44', K, 2) + o('M24 20Q32 22 32 32Q32 43 24 45Q16 43 16 32Q16 22 24 20Z', D) + l('M17 32H31M18 38H30', S, 1.6) + c(20, 19, 4, R, 1.6) + c(28, 19, 4, R, 1.6),
      instigator: () => l('M36 30Q42 36 36 42', K, 2) + o('M9 36L36 9L40 13L13 40Z', '#dcb67c') + o('M34 6Q43 4 43 13Q43 17 38 17Q31 15 34 6Z', R) + `<path d="M37 1Q31 8 35 14Q38 17 42 14Q47 9 42 6Q42 9 40 9Q41 5 37 1Z" fill="#f28c28" stroke="${K}" stroke-width="1.700" stroke-linejoin="round"/><path d="M39 9Q36 13 39 14.500Q42 13 39 9Z" fill="#ffe08a"/>` + l('M20 9L24 13M28 3L29 8M12 17L17 18', R, 2),
      iceman: () => o('M9 17L24 8L39 17V35L24 44L9 35Z', '#a9d6e8') + o('M9 17L24 26L39 17L24 8Z', '#dff2f8', 1.6) + l('M24 26V44', K, 1.6) + l('M14 24V32M29 30L35 26', '#fff', 2.4) + l('M4 8L8 12M44 8L40 12M24 1V4', B, 2),
      hothead: () => `<path d="M24 2Q14 14 11 20Q6 32 13 39Q18 45 24 45Q32 45 36 38Q41 30 36 20Q35 25 32 26Q33 14 24 2Z" fill="${R}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/><path d="M24 18Q17 27 18 34Q19 41 25 41Q31 40 31 33Q30 28 28 30Q28 23 24 18Z" fill="#f28c28" stroke="${K}" stroke-width="1.400"/><path d="M24 30Q21 34 22 37Q24 40 27 37Q28 34 24 30Z" fill="#ffe08a"/>`,
      villain: () => o('M7 34H41V39H7Z', K) + o('M14 34L16 11H32L34 34Z', D) + o('M14.500 28H33.500L34 34H14Z', R, 1.4) + l('M19 15L18 25', S, 1.8) + `<path d="M24 42Q18 38 13 42Q9 45 6 41Q9 47 15 46.500Q21 46 24 43Q27 46 33 46.500Q39 47 42 41Q39 45 35 42Q30 38 24 42Z" fill="${K}"/>`,
      squeaky: () => c(20, 28, 15, D) + c(20, 28, 9.5, P, 1.8) + l('M20 19V37M11 28H29M13.500 21.500L26.500 34.500M26.500 21.500L13.500 34.500', K, 1.5) + c(20, 28, 3, R, 1.6) + l('M34 8L31 14M41 12L36 17M44 20L38 21', R, 2.4),
      opportunist: () => o('M6 43V8Q6 5 9 5H27V43Z', '#c9b489') + o('M27 5L40 10V46L27 43Z', N) + c(31, 26, 1.8, G, 1.2) + o('M12 12Q16 8 20 12V20H12Z', '#8fbfd6', 1.5) + `<circle cx="16" cy="32" r="5.500" fill="${G}" stroke="${K}" stroke-width="1.800"/>` + l('M16 29V35M14 30.500H17.500M14.500 33.500H18', K, 1.3),
      veteran: () => o('M12 4H36L31 21H17Z', B) + l('M20 4L22 21M28 4L26 21', '#fff', 3) + c(24, 32, 12, G) + c(24, 32, 8.5, '#f3cf6a', 1.3) + o('M24 25l2 5 5 .3-4 3.300 1.400 5-4.400-2.800-4.400 2.800 1.400-5-4-3.300 5-.3z', R, 1.2),
      none: () => `<g transform="rotate(42 24 24)">${o('M22 45H26L26.500 30Q29 22 28.500 8Q28 3 24 3Q20 3 19.500 8Q19 22 21.500 30Z', '#dcb67c')}${o('M20.500 44H27.500V47H20.500Z', N, 1.6)}</g>` + c(14, 15, 8, P) + l('M10.500 9.500Q15 15 10.500 20.500M17.500 9.500Q13 15 17.500 20.500', R, 1.4),
      enforcer: () => o('M8 24Q6 13 14 10Q18 5 24 8Q30 4 35 9Q43 12 41 24Q40 31 34 33V44H15V33Q9 31 8 24Z', R) + o('M8 23Q4 17 9 14Q15 13 16 20Q16 25 12 26', '#cf3a2f', 1.8) + l('M20 9Q19 15 22 18M29 8Q27 14 30 17', K, 1.5) + o('M14 34H35V41H14Z', P, 1.8) + l('M18 37.500H31', R, 1.6),
      mole: () => o('M4 40Q10 30 17 34Q24 26 32 34Q39 30 44 40Q36 46 24 46Q11 46 4 40Z', N) + o('M13 35Q12 13 24 12Q36 13 35 35Q24 40 13 35Z', D) + c(19, 22, 4, P, 1.5) + c(29, 22, 4, P, 1.5) + `<circle cx="19.500" cy="22.500" r="1.500" fill="${K}"/><circle cx="28.500" cy="22.500" r="1.500" fill="${K}"/>` + l('M23 22H25', K, 1.6) + o('M21 28Q24 25 27 28Q26 32 24 32Q22 32 21 28Z', '#e79aa4', 1.4) + l('M11 29L17 29.500M11 33L17 31.500M37 29L31 29.500M37 33L31 31.500', S, 1.2),
      diva: () => o('M24 3l5.500 12.500 13.500 1.300-10.200 9 3 13.200L24 32l-11.800 7 3-13.200L5 16.800l13.500-1.300z', G) + l('M24 9L20.500 18', '#fff6d0', 2) + l('M8 45H40M14 41L10 45M34 41L38 45', V === K ? K : R, 2.4) + `<circle cx="38" cy="8" r="2" fill="#fff6d0" stroke="${K}" stroke-width="1.200"/><circle cx="9" cy="8" r="1.600" fill="#fff6d0" stroke="${K}" stroke-width="1.200"/>`
    };
    return A[id] ? `<svg class="act-art arch-art" viewBox="0 0 48 48" width="${size || 44}" height="${size || 44}" aria-hidden="true">${A[id]()}</svg>` : '';
  };

  // The title screen's drawer (v23): team styles, ways to play, the ladder's rungs, scenarios and coaches.
  // 48 × 48, same hand as actionArt: one object, ink outline, flat color.
  ART.playArt = (id, size) => {
    const K = '#1f1b16', P = '#f8f1df', R = '#b8241b', B = '#2f62a8', G = '#e3ae2a', N = '#8a5a2e', S = '#a3abb3', D = '#3a3f45', V = '#3f7a4a', T = '#dcb67c';
    const o = (d, f, w) => `<path d="${d}" fill="${f || 'none'}" stroke="${K}" stroke-width="${w || 2}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const c = (x, y, r, f, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f || 'none'}" stroke="${K}" stroke-width="${w || 2}"/>`;
    const l = (d, k, w) => `<path d="${d}" fill="none" stroke="${k || K}" stroke-width="${w || 1.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const t = (x, y, s, f, w) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="IBM Plex Sans Condensed, sans-serif" font-weight="800" font-size="${s}" fill="${f || K}">${w}</text>`;
    const ball = (x, y, r) => c(x, y, r, P, 1.8) + l(`M${x - r * .5} ${y - r * .75}q${r * .55} ${r * .75} 0 ${r * 1.5}M${x + r * .5} ${y - r * .75}q${-r * .55} ${r * .75} 0 ${r * 1.5}`, R, 1.2);
    const bat = (x, y, a) => `<g transform="rotate(${a} ${x} ${y})">${o(`M${x - 2} ${y + 21}H${x + 2}L${x + 2.4} ${y + 6}Q${x + 5} ${y - 2} ${x + 4.5} ${y - 16}Q${x + 4} ${y - 21} ${x} ${y - 21}Q${x - 4} ${y - 21} ${x - 4.5} ${y - 16}Q${x - 5} ${y - 2} ${x - 2.4} ${y + 6}Z`, T, 1.8)}${o(`M${x - 3.5} ${y + 20}H${x + 3.5}V${y + 23}H${x - 3.5}Z`, N, 1.5)}</g>`;
    // coaches: shoulders, a head, and the one thing you'd recognize them by
    const bust = (skin, shirt, extra) => o('M5 47Q6 35 17 33L24 36L31 33Q42 35 43 47Z', shirt) + o('M20 28H28V34Q24 37.500 20 34Z', skin, 1.6) + o('M14 16Q13 31 24 32Q35 31 34 16Q34 7 24 7Q14 7 14 16Z', skin) + extra;
    const eyes = l('M19.500 19V20.500M28.500 19V20.500', K, 2.4);
    const A = {
      analyst: () => o('M9 4H35V44H9Z', D) + o('M13 8H31V17H13Z', '#bcd8b6', 1.5) + l('M15 15L20 12L24 14L29 10', V, 1.8) + [0, 1, 2].map(r => [0, 1, 2].map(q => o(`M${13 + q * 6.5} ${21 + r * 7}h5v5h-5z`, r === 2 && q === 2 ? R : P, 1.2)).join('')).join('') + `<g transform="rotate(38 38 32)">${o('M36 16H40V38L38 43L36 38Z', G, 1.6)}${l('M36 20H40', K, 1.2)}</g>`,
      mach: () => o('M15 41H33L30 24H18Z', D) + o('M11 41H37V46H11Z', D) + o('M15 24H33L36 13L29 17L24 10L19 17L12 13Z', D) + c(24, 7, 2.6, G, 1.5) + c(12, 12, 2, G, 1.3) + c(36, 12, 2, G, 1.3) + l('M17 28H31M16.500 36H31.500', G, 2),
      story: () => o('M3 11Q13 6 24 12Q35 6 45 11V40Q35 35 24 41Q13 35 3 40Z', R) + o('M6 9Q15 5 24 11Q33 5 42 9V36Q33 32 24 38Q15 32 6 36Z', P) + l('M24 11V38', K, 1.6) + ball(15, 19, 6) + l('M28 17Q33 14 38 16M28 22Q33 19 38 21M28 27Q33 24 38 26M10 30Q15 28 20 30', K, 1.4),
      exhibition: () => bat(24, 24, 45) + bat(24, 24, -45) + ball(24, 21, 9),
      daily: () => o('M7 9H41V44H7Z', P) + o('M7 9H41V19H7Z', R) + l('M15 5V12M33 5V12', K, 3) + o('M24 22l2.900 6 6.600.7-4.900 4.500 1.400 6.500-6-3.300-6 3.300 1.400-6.500-4.900-4.500 6.600-.7z', G, 1.6),
      import: () => o('M6 6H36L43 13V43H6Z', B) + o('M14 6H33V18H14Z', S, 1.6) + o('M25 8H30V16H25Z', D, 1.2) + o('M12 25H37V43H12Z', P, 1.6) + l('M24.500 28V38M20 34L24.500 38.500L29 34', R, 2.6),
      // the ladder
      l1: () => o('M20 47V30Q12 30 12 23Q12 19 16 19Q13 17 15 13Q17 10 21 12L22 4Q23 1 26 2Q29 3 28 8L27 13L34 15Q38 17 36 21Q39 23 36 27Q37 31 33 32V47Z', '#e0ac82') + o('M17 37H36V47H17Z', D) + l('M8 8L12 12M40 7L36 11M5 18H9M43 18H39', R, 2.4),
      l2: () => o('M13 14Q8 9 10 3Q14 8 20 10ZM35 14Q40 9 38 3Q34 8 28 10Z', R) + ball(24, 25, 15) + l('M17 21L22 23.500M31 21L26 23.500', K, 2.4) + l('M18 31Q24 36 30 31', K, 2),
      l3: () => o('M24 5Q38 5 38 24Q38 43 24 43Q10 43 10 24Q10 5 24 5ZM24 14Q18 14 18 24Q18 34 24 34Q30 34 30 24Q30 14 24 14Z', '#cfd4d6') + o('M25 2L20 14L27 20L21 28L27 36L22 47L31 47L33 36L27 28L33 20L26 13L31 2Z', P, 1.6) + `<g transform="translate(8 9) scale(.68)">${bat(24, 24, 78)}</g>`,
      l4: () => o('M9 38H39V45H9Z', N) + `<g transform="rotate(-32 24 20)">${o('M14 10H34V24H14Z', N)}${o('M11 8H16V26H11ZM32 8H37V26H32Z', G)}${o('M22 24H26V46H22Z', T)}</g>`,
      l5: () => o('M6 14L24 19L42 14V39L24 44L6 39Z', P) + l('M24 19V44', K, 1.8) + l('M11 24L19 26M11 29L19 31M29 26L37 24M29 31L37 29', S, 1.6) + l('M20 13V4L30 2V11', K, 2.2) + c(17.500, 13, 3, K, 1) + c(27.500, 11, 3, K, 1),
      l6: () => c(24, 25, 19, P) + c(24, 25, 13.500, R, 1.8) + c(24, 25, 8, P, 1.8) + c(24, 25, 3.200, R, 1.5) + [[13, 9, 23, 23, B], [40, 12, 27, 23, V], [41, 38, 27, 28, G], [9, 39, 21, 28, '#d77aa4']].map(q => l(`M${q[0]} ${q[1]}L${q[2]} ${q[3]}`, K, 2.4) + o(`M${q[0] - 3.5} ${q[1] - 3.5}h7v7h-7z`, q[4], 1.5)).join(''),
      l7: () => `<path d="M34 3A17 17 0 1 0 45 28A14 14 0 0 1 34 3Z" fill="#f3e3a8" stroke="${K}" stroke-width="2" stroke-linejoin="round"/>` + o('M11 14H31V22Q30 32 23 34V39H28V44H14V39H19V34Q12 32 11 22Z', G) + l('M11 17H6Q5 26 13 28M31 17H36Q37 26 29 28', K, 2.2) + l('M17 21L20 23M25 21L22 23M17 28Q21 25 25 28', K, 1.8),
      l8: () => o('M2 44L17 17L23 26L31 9L46 44Z', '#7f8b98') + o('M17 17L12.500 25L17 23L20 27L22.500 25.500ZM31 9L25.500 21L30 19L33 23L36.500 21Z', '#fff', 1.6) + l('M31 9V1', K, 2) + o('M31 1L41 3.500L31 6.500Z', R, 1.5) + l('M8 40Q15 35 19 38T29 33T31 25', G, 1.8),
      // scenarios
      cleanhands: () => o('M6 30H42V40Q42 44 38 44H10Q6 44 6 40Z', '#8fc3d6') + o('M9 26Q9 17 24 17Q39 17 39 26V32H9Z', '#f0c6d2') + t(24, 29, 9, '#9c5168', 'SOAP') + [[11, 11, 4.500], [21, 7, 3], [30, 11, 5.500], [40, 8, 3]].map(q => c(q[0], q[1], q[2], '#e6f4f8', 1.5)).join(''),
      rulemaker: () => o('M9 7Q9 3 13 3H38V37H13V43Q9 43 9 39Z', P) + o('M13 37H42Q42 44 37 44H13Q9 44 9 40Q9 37 13 37Z', T) + l('M16 11H32M16 17H32M16 23H26', K, 1.6) + `<g transform="rotate(24 34 24)">${o('M31 5Q39 9 36 25L34 34L32 25Q28 12 31 5Z', '#fff', 1.6)}${l('M33.500 11L34 34', K, 1.3)}</g>` + l('M17 30H25', R, 2.4),
      worst: () => o('M3 44V37H13V29H23V21H33V13H45V44Z', S) + l('M7 28L30 7', R, 4) + o('M23 5L35 2L32 14Z', R, 1.6) + t(8, 43, 8, K, '6') + t(39, 24, 10, K, '1'),
      enemy: () => o('M8 4H40V45H8Z', '#e3cc98') + t(24, 13, 7, R, 'WANTED') + o('M14 16H34V35H14Z', P, 1.6) + o('M17 35Q17 29 24 29Q31 29 31 35Z', D, 1.5) + c(24, 24, 4.800, '#e0ac82', 1.6) + o('M18 20H30L27.500 14.500H20.500Z', K, 1) + l('M13 40H35', K, 2.4) + c(24, 5, 1.800, R, 1.2),
      longcon: () => `<g transform="rotate(-12 20 18)">${o('M10 3H29V30H10Z', P)}${t(14.500, 12, 9, R, 'A')}${`<path d="M19.500 23Q13 18 15.500 14Q18 12.500 19.500 15.500Q21 12.500 23.500 14Q26 18 19.500 23Z" fill="${R}"/>`}</g>` + o('M4 47Q4 27 16 24L38 21L44 47Z', D) + o('M14 24.500L39 20.500L40.500 28L15.500 31Z', P, 1.8) + c(35, 25, 1.800, G, 1.2),
      choirboys: () => `<ellipse cx="24" cy="7" rx="13" ry="4" fill="none" stroke="${K}" stroke-width="5.500"/><ellipse cx="24" cy="7" rx="13" ry="4" fill="none" stroke="${G}" stroke-width="2.600"/>` + ball(24, 29, 15) + l('M18 27Q20 25 22 27M26 27Q28 25 30 27', K, 2) + l('M20 34Q24 37 28 34', K, 1.8),
      vendetta: () => o('M4 12H18L21 16H44V43H4Z', T) + o('M9 8H34V36H9Z', P, 1.6) + l('M13 13H29M13 18H25', K, 1.5) + o('M4 21H44V43H4Z', '#cfa25c') + `<g transform="rotate(-9 24 32)">${o('M10 27H38V38H10Z', 'none', 2)}<path d="M10 27H38V38H10Z" fill="${P}" stroke="${R}" stroke-width="2"/>${t(24, 35.500, 7.500, R, 'GRUDGE')}</g>` + c(39, 9, 4, R, 1.6) + l('M39 13V19', K, 1.6),
      // answers to a decision, and the postgame page (v26)
      opt_stay: () => o('M10 45Q4 32 7 22Q8 17 12 17.5Q15 18 16 23V12Q16 8 19.5 8Q23 8 23 12V20V10Q23 6 26.5 6Q30 6 30 10V21V13Q30 9.5 33.2 9.5Q36.5 9.5 36.5 13V26Q40 21 44 24Q46 27 43 31L36 45Z', N) + ball(23, 31, 8),
      opt_visit: () => o('M3 4H33V21H17L11 28V21H3Z', P) + l('M9 10H27M9 15H21', K, 1.8) + o('M15 40Q15 27 28 27Q40 27 40.5 38L47 41Q45 45.5 38 44.5Q26 42 15 44Z', R) + c(29, 34, 2.6, P, 1.4),
      opt_tip: () => o('M12 47Q10 31 23 31Q36 31 34 47Z', '#e0ac82') + l('M19 40V41.5M27 40V41.5', K, 2.4) + `<g transform="rotate(-20 24 18)">${o('M9 23Q9 9 23 9Q36 9 36 21L46 24Q44 29 37 28Q22 24 9 27Z', R)}</g>` + l('M5 30L2 26M40 36L45 34', K, 2.2),
      opt_fist: () => o('M9 23Q9 17 14.5 17H36Q42 17 42 23V33Q42 40 35 41V46H17V41Q9 38 9 31Z', '#e0ac82') + l('M18 17V26M26 17V26M34 17V26', K, 1.8) + o('M9 28Q18 24 28 27Q32 30 27 33.5Q20 35 15 33', '#e0ac82', 1.8) + l('M13 11L10 5M25.5 11V3M38 11L41 5', R, 2.6),
      opt_plunk: () => o('M30 3L33 12L43 8L38 17L47 22L38 26L41 36L32 31L27 40L24 30L15 32L20 24L12 18L22 17L21 7L28 13Z', G) + ball(30, 22, 7.5) + l('M3 45L13 36M3 36L9 31M13 46L20 40', K, 2.2),
      opt_base: () => o('M4 36L24 26L44 36L24 46Z', P) + l('M12 36L24 30L36 36', S, 1.6) + o('M20 3H28V12H33.5L24 22L14.5 12H20Z', V),
      opt_gas: () => l('M31 15L43 5', K, 6) + l('M31 15L43 5', D, 2.6) + o('M7 14H31L39 21V45H7Z', R) + o('M11 7H25V14H11Z', D) + l('M14 23L30 39M30 23L14 39', '#7d1710', 3) + o('M43 12Q47 17 43 19Q39 17 43 12Z', G, 1.4),
      opt_tarp: () => l('M12 3L9 12M23 3L20 12M34 3L31 12M43 8L41 14', B, 2.6) + o('M12 20H44V38H12Z', B) + c(12.5, 29, 9, P) + l('M12.5 29Q12.5 26 15 27Q17.5 30 13 32.5Q7.5 32 8.5 27Q11 22.5 16 24', K, 1.6) + l('M4 43H45', K, 2.2),
      opt_sorry: () => `<g transform="rotate(-6 24 25)">${o('M5 11H43V40H5Z', P)}${o('M5 11H43V15H5Z', B, 1.6)}${t(24, 27, 10.5, R, 'SORRY')}${l('M12 32.5H36M12 36H27', K, 1.4)}</g>`,
      opt_bat: () => bat(18, 26, 38) + ball(35, 14, 8.5) + l('M41 26L45 28M36 28L37 33', K, 2),
      stm_back: () => o('M24 3L42 9V24Q42 38 24 46Q6 38 6 24V9Z', R) + l('M15 24L22 31.5L34 16.5', '#fff', 4.4),
      stm_none: () => c(24, 24, 20, '#e0ac82') + eyes + l('M13 33H35', K, 2.6) + l('M16 30.5V35.5M20 30.5V35.5M24 30.5V35.5M28 30.5V35.5', K, 1.6) + o('M33 30.5H39V35.5H33Z', G, 1.5),
      pg_ire: () => l('M12 11Q8 7 12 3M24 9Q20 6 24 2M36 11Q40 7 36 3', R, 2.4) + c(24, 29, 16.5, '#df6a52') + l('M13 21L21 25M35 21L27 25', K, 3) + `<circle cx="19" cy="29" r="2" fill="${K}"/><circle cx="29" cy="29" r="2" fill="${K}"/>` + l('M17 39Q24 33 31 39', K, 2.6),
      pg_heat: () => o('M17 8Q17 2.5 22 2.5Q27 2.5 27 8V28Q32.5 31 32.5 36.5Q32.5 46 22 46Q11.5 46 11.5 36.5Q11.5 31 17 28Z', P) + c(22, 36.5, 6.5, R, 1.6) + l('M22 33V13', R, 4.4) + l('M32 8H39M32 15H37M32 22H39', K, 2),
      pg_incident: () => o('M24 2L29 12.5L40 7.5L37 19.5L47 24.5L37 29.5L40 41.5L29 36.5L24 46.5L19 36.5L8 41.5L11 29.5L1 24.5L11 19.5L8 7.5L19 12.5Z', G) + l('M24 16V26', K, 4.6) + `<circle cx="24" cy="33" r="2.6" fill="${K}"/>`,
      pg_rp: () => o('M19 5H29V17L40 38Q43 45 35 45H13Q5 45 8 38L19 17Z', P) + o('M14 28H34L40 38Q43 45 35 45H13Q5 45 8 38Z', '#7fb2de', 1.6) + l('M16 5H32', K, 3) + c(20, 37, 2.6, '#fff', 1.2) + c(28, 33, 1.8, '#fff', 1.2),
      pg_money: () => o('M9 18H45V40H9Z', '#7fae7d') + o('M4 11H40V33H4Z', '#a9cfa2') + c(22, 22, 7.5, P, 1.6) + t(22, 26.5, 12.5, '#2f6b3f', '$') + l('M8.5 15.5V28.5M35.5 15.5V28.5', '#4f8a56', 1.6),
      gavel: () => o('M22 40H46V46H22Z', N) + `<g transform="translate(2.5 4) rotate(38 24 18) translate(3 2.2) scale(.87)">${o('M21.5 24H27.5V50H21.5Z', T, 1.8)}${o('M9 9H40V25H9Z', N)}${o('M6 7H12V27H6Z', T, 1.8)}${o('M37 7H43V27H37Z', T, 1.8)}</g>` + l('M31 36L36 34M40 33V28', K, 2.2),
      inherited: () => o('M5 23H43V45H5Z', '#c79a5b') + o('M5 23L11 16H37L43 23Z', '#a97d44') + o('M13 21L16 6L25 8L22 21Z', P, 1.6) + bat(31, 25, 16) + o('M5 23H43V45H5Z', '#c79a5b') + o('M12 28H36V40H12Z', '#1f3a2b', 1.6) + t(24, 38, 11, '#f7f2df', '4-11'),
      // in-game: your calls, the coach's signals and the manager's moves (v24)
      grind: () => o('M4 8H44V38H4Z', '#1f3a2b') + o('M10 38V45M38 38V45', 'none', 3) + t(24, 30, 20, '#ffd36b', '3-2') + [11, 18, 25].map(x => `<circle cx="${x}" cy="34" r="1.900" fill="#8fd19e"/>`).join('') + [33, 38].map(x => `<circle cx="${x}" cy="34" r="1.900" fill="#ff8a7e"/>`).join(''),
      ambush: () => bat(35, 15, 24) + o('M3 45Q0 36 7 33Q4 24 13 23Q16 15 24 19Q33 14 36 23Q45 24 42 33Q48 37 45 45Z', V) + `<circle cx="18" cy="33" r="4.200" fill="#fff" stroke="${K}" stroke-width="1.600"/><circle cx="30" cy="33" r="4.200" fill="#fff" stroke="${K}" stroke-width="1.600"/><circle cx="19.500" cy="33.500" r="1.700" fill="${K}"/><circle cx="31.500" cy="33.500" r="1.700" fill="${K}"/>` + l('M13 27L20 28.500M35 27L28 28.500', K, 2.2),
      assault: () => o('M5 20H13L33 8V40L13 29H5Z', R) + o('M33 6Q38 24 33 42Z', '#d9574b') + o('M10 29H17L20 43H13Z', D) + l('M40 15L45 11M41 24H46M40 33L45 37', K, 2.4),
      fuse: () => ball(21, 29, 15) + o('M27 12L34 16L31 21L24 17Z', D, 1.8) + l('M31 14Q35 5 41 9', N, 2.6) + o('M41 2L42.500 6.500L47 6L43.500 9.500L46 14L41 11.500L37 15L38 10L34 7L39 6.500Z', G, 1.5),
      jockey: () => o('M4 6H44V33H24L14 44L15 33H4Z', P) + t(24, 27, 17, R, '#@!'),
      cool: () => o('M18 4H30V11H18Z', D) + o('M19 11H29Q43 17 42 31Q41 45 24 45Q7 45 6 31Q5 17 19 11Z', '#7fb2de') + l('M24 20V40M15.500 25L32.500 35M32.500 25L15.500 35', '#fff', 3) + l('M21 22L24 25L27 22M21 38L24 35L27 38', '#fff', 2),
      pinch: () => o('M9 27Q8 9 24 9Q39 9 39 24L46 27Q45 31 38 30L37 34H26Q25 27 19 28V37Q10 37 9 27Z', R) + c(29, 22, 2.500, '#8f1b13', 1.500) + l('M7 43H34M30 39.500L34 43L30 46.500', K, 2.4) + l('M15 15Q19 12 25 12.500', '#ec8278', 2),
      hitrun: () => o('M13 14L25 12L28 20Q34 26 43 27Q47 29 45 35H11Q9 24 13 14Z', B) + o('M11 35H45V39H11Z', P, 1.8) + [16, 24, 32, 40].map(x => o(`M${x - 2} 39H${x + 2}L${x} 44Z`, D, 1.300)).join('') + l('M23 19L28 16.500M25.500 23L31 20.500', '#fff', 2.200) + l('M2 18H8M1 25H7M2 32H7', K, 2.200),
      ibb: () => o('M14 46V34Q8 28 7 22Q7 18 11 20L15 25V8Q15 5 18 5Q21 5 21 8V20V5Q21 2 24 2Q27 2 27 5V20V7Q27 4 30 4Q33 4 33 7V22V12Q33 9 36 9Q39 9 39 12V30Q39 35 35 38V46Z', '#e0ac82') + o('M12 41H37V47H12Z', D) + l('M21 20V25M27 20V25M33 22V26', K, 1.600),
      pull: () => o('M8 26H40L44 44H4Z', R) + o('M4 20Q3 8 24 8Q45 8 44 20V24H34V18H14V24H4Z', R) + c(24, 34, 6.500, P) + c(24, 34, 2, K, 1) + l('M17 26V21M31 26V21', K, 2.200),
      // research topics, keyed lab_<id> (v25)
      lab_provocation: () => o('M8 36H40V46H8Z', D) + o('M12 36Q12 28 24 28Q36 28 36 36Z', R) + o('M13 7H38V15Q38 20 33 20H25V26Q25 30 21.500 30Q18 30 18 26V19Q13 18 13 12Z', '#e0ac82') + l('M25 20V13.500M29.500 20V14M34 19.500V14', K, 1.6) + o('M11 2H40V8H11Z', B, 1.8),
      lab_humiliation: () => o('M9 34Q5 18 3 15Q13 11 18 21Q19 9 24 5Q29 9 30 21Q35 11 45 15Q43 18 39 34Z', R) + o('M18 21Q19 9 24 5Q29 9 30 21L28 34H20Z', G) + o('M8 34H40V42H8Z', P) + c(3.500, 15, 2.700, G, 1.5) + c(24, 4.500, 2.700, G, 1.5) + c(44.500, 15, 2.700, G, 1.5) + l('M14 38H34', R, 2),
      lab_rivalry: () => l('M13 46L32 6', K, 5) + l('M13 46L32 6', N, 2.4) + l('M35 46L16 6', K, 5) + l('M35 46L16 6', N, 2.4) + o('M31 6L46 15L26 20Z', R) + o('M17 6L2 15L22 20Z', B),
      lab_advpsych: () => o('M24 9Q18 3 12 8Q4 9 6 18Q1 25 8 31Q11 40 20 37Q24 40 28 37Q37 40 40 31Q47 25 42 18Q44 9 36 8Q30 3 24 9Z', '#e9a9a0') + l('M24 10V36M13 14Q18 15 17 20M9 24Q15 23 16 28M35 14Q30 15 31 20M39 24Q33 23 32 28', K, 1.6) + o('M28 13L16 28H23L19 46L34 25H26L31 13Z', G),
      lab_method: () => o('M24 17Q34 21 45 17Q46 38 34 44Q23 39 24 17Z', S) + l('M29 27Q31 24.500 33 26M37 26Q39 24.500 41 27M30 37Q35 31 40 36', K, 2) + o('M3 7Q14 11 27 7Q28 28 15 34Q2 28 3 7Z', G) + l('M8 17Q10 14 13 16.500M17 16.500Q20 14 22 17', K, 2) + o('M9 22Q15 25 21 22Q20 29 15 29Q10 29 9 22Z', '#8e1a13', 1.6),
      lab_pace: () => o('M15 9H33Q33 19 26 24Q33 29 33 39H15Q15 29 22 24Q15 19 15 9Z', '#dff2f8') + o('M18 15H30Q28 20 24 23Q20 20 18 15Z', G, 1) + o('M17 39Q19 32 24 31Q29 32 31 39Z', G, 1) + l('M24 23V31', G, 1.6) + o('M11 3H37V9H11Z', N) + o('M11 39H37V45H11Z', N),
      lab_basepaths: () => o('M18 3Q31 0 33 12Q33 20 30 26Q32 33 31 39Q29 46 22 46Q14 45 14 37Q14 31 17 26Q12 19 13 11Q14 4 18 3Z', D) + l('M19 7Q27 5 29 12', '#7c858d', 2) + [[18, 13], [27, 14], [18.500, 21], [27, 22], [20, 33], [27, 34], [23.500, 41]].map(q => o(`M${q[0] - 2.8} ${q[1] + 2}L${q[0]} ${q[1] - 4}L${q[0] + 2.8} ${q[1] + 2}Z`, '#e6ebef', 1.2)).join('') + l('M7 12L3 9M6 22H1M7 32L3 35M39 12L43 9M40 22H45M39 32L43 35', R, 2.6),
      lab_umpsych: () => o('M9 14Q24 1 39 14V33Q33 46 24 46Q15 46 9 33Z', D) + o('M14 17H34V32Q30 41 24 41Q18 41 14 32Z', '#e0ac82', 1.6) + l('M19 22L22 23.500M29 22L26 23.500', K, 2.4) + l('M20 36Q24 33 28 36', K, 2) + l('M14 27H34M15.500 33H32.500M24 17V41', K, 3.6) + l('M14 27H34M15.500 33H32.500M24 17V41', S, 1.6),
      lab_sacred: () => l('M14 7a10 3.500 0 1 0 20 0a10 3.500 0 1 0 -20 0Z', K, 5) + l('M14 7a10 3.500 0 1 0 20 0a10 3.500 0 1 0 -20 0Z', G, 2.4) + o('M15 20L3 16Q4 27 15 26Z', N) + o('M33 20L45 16Q44 27 33 26Z', N) + o('M14 17Q24 12 34 17L32 33H16Z', P) + o('M27 14.500Q33 15 34 17L33 26Q26 25 27 14.500Z', N, 1.4) + c(19, 24, 1.500, K, 1) + c(29.500, 24, 1.500, K, 1) + o('M14 36Q14 30 24 30Q34 30 34 36Q34 45 24 45Q14 45 14 36Z', '#e9a9a0') + l('M20 36V38M28 36V38', K, 2.4),
      lab_media: () => o('M20 33H28V46H20Z', D) + o('M17 8Q17 2 24 2Q31 2 31 8V21H17Z', S) + l('M17 8H31M17 13H31M22 3V19M27 3V19', K, 1.2) + o('M9 19H39V34H9Z', R) + t(24, 31, 11.5, '#fff', 'NEWS'),
      lab_office: () => o('M4 17H40L22 4Z', P) + o('M8 17H13V36H8ZM20 17H25V36H20ZM31 17H36V36H31Z', P, 1.8) + o('M3 36H41V42H3Z', P) + o('M36 46Q24 38 26 31Q29 26 36 31Q43 26 46 31Q48 38 36 46Z', R),
      lab_espionage: () => o('M9 17H33L30 45H12Z', S) + l('M16 22L17.500 40M21 22V40M26 22L24.500 40', K, 1.8) + o('M6 11H36V17H6Z', S) + o('M17 6H25V11H17Z', S) + l('M38 23L44 19M39 29H46M38 35L44 39', R, 2.8),
      lab_loophole: () => o('M8 3H32L40 11V45H8Z', P) + o('M32 3V11H40Z', '#d9cba8', 1.6) + l('M13 11H25M13 16H20M13 41H35', '#8b7f6a', 1.8) + o('M14 28Q12 20 20 20Q24 17 29 20Q37 21 35 29Q36 37 28 36Q22 39 18 36Q12 35 14 28Z', '#2b2622') + l('M4 28H25M20 23L25.500 28L20 33', K, 5.4) + l('M4 28H25M20 23L25.500 28L20 33', G, 2.6),
      lab_spray: () => o('M24 45L3 21Q24 -4 45 21Z', V) + o('M24 45L13 32.500Q24 21 35 32.500Z', T) + l('M24 45L3 21M24 45L45 21', '#fff', 1.4) + [[12, 18], [17, 13], [15, 24], [21, 18]].map(q => c(q[0], q[1], 2.300, R, 1.2)).join('') + [[33, 14], [29, 24]].map(q => c(q[0], q[1], 2.300, G, 1.2)).join(''),
      lab_tunnel: () => o('M29 5H45V43H29Z', '#e8eef0') + l('M29 17.700H45M29 30.300H45', S, 1.4) + l('M10 24H17Q27 24 34 13', R, 3) + l('M10 24H17Q27 24 34 35', B, 3) + ball(8, 24, 6.5) + ball(37, 11.5, 5.5) + ball(37, 36.5, 5.5),
      lab_composure: () => o('M3 6H45V36H3Z', D) + o('M7 10H41V32H7Z', '#12261c', 1.6) + l('M9 22H15L18 14L23 29L27 18L30 22H39', '#7ee08f', 2.4) + o('M19 36H29V42H19Z', S) + l('M13 43.500H35', K, 3.4),
      lab_market: () => `<g transform="rotate(-8 24 24)">${o('M4 24L23 5H43V25L24 44Z', G)}${c(36.500, 11.500, 3, P, 1.8)}${t(23.500, 31, 17, K, '%')}</g>` + l('M37 11Q43 2 47 7', N, 2.2),
      // what you know about tonight's opponent, keyed intel_<kind> (v25)
      intel_counter: () => o('M24 3L42 9V24Q41 38 24 46Q7 38 6 24V9Z', B) + o('M11 23Q24 10 37 23Q24 35 11 23Z', P, 1.8) + c(24, 23, 5.200, D, 1.6) + c(25.500, 21.500, 1.300, '#fff', .1),
      intel_carry: () => o('M28 24L17 36H24L20 47L34 32H27L32 24Z', G) + o('M10 28Q2 27 4 19Q6 12 13 13Q17 3 27 6Q35 7 36 15Q45 15 44 23Q43 29 36 28Z', S) + l('M12 19Q14 16 17 17', '#fff', 2),
      intel_warned: () => o('M24 4L45 42H3Z', G, 2.4) + l('M24 16V29', K, 5) + c(24, 35.500, 2.400, K, 1),
      intel_marked: () => c(24, 24, 18, P) + c(24, 24, 11.500, R) + c(24, 24, 5, P) + l('M24 1V11M24 37V47M1 24H11M37 24H47', K, 3.2),
      intel_copycat: () => o('M15 3H44V33H15Z', S) + o('M4 11H34V45H4Z', P) + o('M9 29L10 17L16 21H22L28 17L29 29Q29 39 19 39Q9 39 9 29Z', D) + c(15, 28, 2.300, G, 1) + c(23, 28, 2.300, G, 1) + l('M17.500 33L19 34.500L20.500 33', '#fff', 1.6),
      intel_numb: () => l('M8 25Q8 5 24 5Q40 5 40 25', K, 6) + l('M8 25Q8 5 24 5Q40 5 40 25', S, 2.8) + o('M12 22Q12 10 24 10Q36 10 36 22V30Q36 44 24 44Q12 44 12 30Z', '#e0ac82') + l('M17 24H21.500M26.500 24H31M19.500 36H28.500', K, 2.4) + o('M4 21H13V35H4Z', R) + o('M35 21H44V35H35Z', R),
      intel_file: () => o('M5 11H19L23 16H43V42H5Z', '#c79f58') + o('M11 7H37V32H11Z', P) + l('M15 12H29M15 17H33', '#8b7f6a', 1.8) + o('M2 23H46L42 44H6Z', '#e9cb90') + t(24, 38, 12.5, R, 'YOU'),
      intel_book: () => o('M9 4H41V45H9Z', '#23508e') + o('M9 4H15V45H9Z', '#16325c') + o('M20 11H36V22H20Z', P, 1.6) + l('M23 15H33M23 18.500H30', K, 1.6) + l('M6 11H12M6 19H12M6 27H12M6 35H12', K, 4) + l('M6 11H12M6 19H12M6 27H12M6 35H12', S, 1.8),
      // coaches
      ray: () => bust('#e0ac82', R, eyes + o('M12 15Q12 4 24 4Q36 4 36 15L40 17Q30 13 12 15Z', R) + o('M16 26Q20 22 24 25Q28 22 32 26Q28 28 24 27Q20 28 16 26Z', '#d8d2c4', 1.4) + l('M18 34L24 42L30 34', K, 1.5) + c(24, 43, 2.600, S, 1.4)),
      exump: () => bust('#c68b5f', '#26314a', eyes + o('M12 14Q12 3 24 3Q36 3 36 14Q24 10 12 14Z', D) + l('M14 9Q24 5 34 9M17 4V12M24 3V11M31 4V12', S, 1.8) + l('M20 26H28', K, 2) + o('M9 40H17V45H9Z', P, 1.3)),
      nerd: () => bust('#9c6b43', '#e8eef0', o('M13 18Q11 4 24 4Q37 4 35 18Q32 10 24 11Q16 10 13 18Z', '#231a14') + c(24, 3.500, 3.600, '#231a14', 1.4) + c(19, 20, 4.200, '#dff0f6', 1.7) + c(29, 20, 4.200, '#dff0f6', 1.7) + l('M23.200 20H24.800', K, 1.6) + `<circle cx="19" cy="20" r="1.300" fill="${K}"/><circle cx="29" cy="20" r="1.300" fill="${K}"/>` + l('M21 27.500Q24 29 27 27.500', K, 1.6) + l('M34 39V45', B, 2.4)),
      mascot: () => o('M5 47Q4 36 14 33H34Q44 36 43 47Z', '#6b4527') + c(12, 10, 5, '#6b4527') + c(36, 10, 5, '#6b4527') + o('M8 22Q8 7 24 7Q40 7 40 22Q40 36 24 36Q8 36 8 22Z', '#7d5230') + o('M11 15Q12 3 24 3Q36 3 37 15Q24 11 11 15Z', R) + t(24, 12, 8, P, 'D') + c(18, 21, 3.800, '#fff', 1.6) + c(30, 21, 3.800, '#fff', 1.6) + `<circle cx="18.800" cy="21.500" r="1.600" fill="${K}"/><circle cx="29.200" cy="21.500" r="1.600" fill="${K}"/>` + o('M15 28Q24 35 33 28Q24 30 15 28Z', '#fff', 1.5),
      knuckles: () => bust('#f1c9a5', '#5b6470', eyes + o('M14 15Q13 6 24 6Q35 6 34 15Q30 10 24 11Q18 10 14 15Z', '#8a5a2b') + l('M17 17L22 18M31 17L26 18', K, 2) + o('M22.500 20L27 22L25 25.500H21.500Z', '#e5a67f', 1.4) + l('M19 29H29', K, 2) + `<g transform="rotate(-24 31 25)">${o('M27.500 23.500H34.500V26.500H27.500Z', '#f3dfb8', 1.2)}</g>` + o('M4 37Q4 32 9 32Q14 32 14 37V44H4Z', R, 1.8))
    };
    return A[id] ? `<svg class="act-art play-art" viewBox="0 0 48 48" width="${size || 44}" height="${size || 44}" aria-hidden="true">${A[id]()}</svg>` : id === 'villain' ? ART.archArt('villain', size) : '';
  };

  // An invented rule is half of one trick and half of another, and so is its picture (v26). ART.hybrid draws the pair;
  // ruleArt uses it for any rule whose description names its two parents.
  // A combination does the same with two or three rules (v28), and one you haven't proved is the same shape with nothing in it.
  // Each strip is cut around whoever matters in that plate: FOCUS is where they stand.
  const FOCUS = { admire: 134, sweet: 130, bunt: 146, umpire: 166, mound: 134, inside: 46, stare: 126, rosin: 78, chorus: 86, earnDP: 92, runup: 70, chirp: 58, signs: 56, story: 92, mispronounce: 60, hiddenball: 96, trot: 120, fakeinjury: 80, catcherchat: 116 };
  const strip = (p, x, w) => p.svg.replace(/^<svg [^>]*>/, `<svg x="${x}" y="0" width="${w}" height="104" viewBox="${Math.max(0, Math.min(240 - w, (p.at || 120) - w / 2))} 0 ${w} 104" preserveAspectRatio="xMidYMid slice">`);
  const tear = x => { const d = `M${x} 0 L${x - 8} 18 L${x + 7} 34 L${x - 7} 52 L${x + 7} 70 L${x - 7} 88 L${x} 104`; return `<path d="${d}" fill="none" stroke="#f1ecdc" stroke-width="7"/><path d="${d}" fill="none" stroke="#1f1b16" stroke-width="2"/>`; };
  const torn = (parts, full) => { const W = full || 240, w = W / parts.length; return `<svg class="plate" viewBox="0 0 ${W} 104" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${parts.map((p, i) => strip(p, i * w, w)).join('')}${parts.slice(1).map((p, i) => tear((i + 1) * w)).join('')}</svg>`; };
  const plate0 = ART.ruleArt;
  const cut = ids => ids.map(r => ({ svg: plate0(r, (UW.RULES[r] || {}).kind), at: FOCUS[r] }));
  ART.hybrid = (a, b) => torn(cut([a, b]));
  ART.hybridSealed = n => torn(Array.from({ length: n || 2 }, (_, i) => ({ svg: `<svg viewBox="0 0 240 104"><rect width="240" height="104" fill="${i % 2 ? '#c9a66c' : '#d6b67e'}"/><path d="M0 0 L120 40 L240 0" fill="none" stroke="#8a6a3a" stroke-width="1.6"/><g transform="translate(120 62)"><circle r="21" fill="#9c1f16"/><circle r="15.500" fill="none" stroke="#f4d9c8" stroke-width="1.300" opacity=".7"/><text y="8.500" text-anchor="middle" font-family="Special Elite, monospace" font-size="24" fill="#fbeee2">?</text></g></svg>` })), n * 50 + 34);
  ART.comboCard = c => `<div class="combo found"><div class="cb-pic">${torn(cut(c.rules), c.rules.length * 50 + 34)}</div><div class="cb-t"><b class="nm">${esc(c.name)}</b><span class="small">${esc(c.desc)}</span><span class="cb-rules">${c.rules.map(r => esc((UW.RULES[r] || {}).name || '')).join(' + ')}</span></div></div>`;
  ART.envelopes = n => `<svg viewBox="0 0 ${26 + Math.min(8, n) * 15} 34" height="38" aria-hidden="true">${Array.from({ length: Math.min(8, n) }, (_, i) => `<g transform="translate(${2 + i * 15} ${5 + (i % 3)}) rotate(${(i * 7) % 5 - 2} 18 12)"><rect width="36" height="23" fill="#d6b67e" stroke="#6f5226" stroke-width="1.3"/><path d="M0 0 L18 13 L36 0" fill="none" stroke="#6f5226" stroke-width="1.3"/><circle cx="18" cy="13" r="3.400" fill="#9c1f16"/></g>`).join('')}</svg>`;
  ART.parents = id => {
    const m = /equal parts (.+)\.$/.exec((UW.RULES[id] || {}).desc || ''), ids = m ? Object.keys(UW.RULES).filter(k => k !== id) : [];
    for (const a of ids) { const b = m[1].startsWith(UW.RULES[a].name + ' and ') && ids.find(k => m[1] === `${UW.RULES[a].name} and ${UW.RULES[k].name}`); if (b) return [a, b]; }
    return null;
  };
  ART.ruleArt = (id, kind) => { const p = UW.RULES[id] && UW.RULES[id].custom && ART.parents(id); return p ? ART.hybrid(p[0], p[1]) : plate0(id, kind); };

  // The front page of the newspaper window: a photo that fits the headline (v25)
  const HEADLINE = [[/brawl|benches|charges the mound/i, 'brawl'], [/champion|clinch|playoffs as/i, 'trophy'], [/\bban|rulebook|new rule|fines?\b|investigat|hearing|commissioner|probation|league office/i, 'gavel'], [/ejected|tossed|thrown out|shown the door/i, 'ejection'], [/chased|pulled in|meltdown|melts down|lasts until/i, 'mound'], [/did know|plunked|hit by/i, 'dirtkick'], [/slide/i, 'slide'], [/umpire/i, 'argue'], [/sweep|take series from/i, 'celebrate'], [/bunt/i, 'bunt'], [/sign(s|al)|camera/i, 'scandal']];
  ART.photoKind = (text, us) => {
    const s = String(text || ''), team = String(us || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (team && new RegExp(`((from|handle|beat|top|past|sweep the) ${team})|(^${team} (drop|fall|lose))`, 'i').test(s)) return 'slump';
    const hit = HEADLINE.find(h => h[0].test(s));
    return hit ? hit[1] : team && new RegExp(`^${team} (beat|top|handle|squeak|take)`, 'i').test(s) ? 'handshake' : 'batflip';
  };

  // A front page kept for the Hall of Shame or the yearbook: the picture follows the headline under it (v28)
  ART.shamePhoto = (list, i, us) => { const k = list.map(x => ART.photoKind(x.head, us)); return ART.photoCrop(k[i], k.slice(0, i).filter(y => y === k[i]).length); };

  // The league's seal, at the foot of the official rulebook (v24)
  ART.leagueSeal = size => {
    const pts = Array.from({ length: 48 }, (_, i) => { const a = i * Math.PI / 24, r = i % 2 ? 54 : 58; return `${(60 + Math.cos(a) * r).toFixed(1)} ${(60 + Math.sin(a) * r).toFixed(1)}`; }).join('L');
    return `<svg viewBox="0 0 120 120" width="${size || 92}" height="${size || 92}" aria-hidden="true"><path d="M${pts}Z" fill="#8e1a13"/><circle cx="60" cy="60" r="47" fill="none" stroke="#f4e6cf" stroke-width="1.600"/><circle cx="60" cy="60" r="33" fill="none" stroke="#f4e6cf" stroke-width="1.600"/>
      ${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<circle cx="${(60 + Math.cos(a) * 40).toFixed(1)}" cy="${(60 + Math.sin(a) * 40).toFixed(1)}" r="2.200" fill="#f4e6cf"/>`; }).join('')}
      <path d="M40 56H80L60 42Z" fill="#f4e6cf"/><path d="M42 74H78V78H42ZM45 58H50V72H45ZM57.500 58H62.500V72H57.500ZM70 58H75V72H70Z" fill="#f4e6cf"/></svg>`;
  };

  // How it works, in three panels: write the rule, he loses it, you score (v23)
  ART.howPanel = n => {
    const K = '#1f1b16', R = '#b8241b', G = '#e3ae2a';
    const body = [
      () => `<rect width="150" height="100" fill="#e9dcc0"/><path d="M0 74H150V100H0Z" fill="#a9794a"/><path d="M0 74H150" stroke="${K}" stroke-width="2"/><g transform="translate(34 14) rotate(-5 40 34)"><rect x="4" y="5" width="82" height="68" fill="#000" opacity=".2"/><rect width="82" height="68" fill="#fffaf0" stroke="${K}" stroke-width="2.600"/><rect width="13" height="68" fill="#2f62a8" stroke="${K}" stroke-width="2.200"/>${[12, 26, 40, 54].map(y => `<circle cx="6.500" cy="${y}" r="1.800" fill="#fffaf0"/>`).join('')}<path d="M21 17H70M21 30H66" stroke="${K}" stroke-width="2.400"/><path d="M21 43H52" stroke="${R}" stroke-width="3"/><path d="M21 54H40" stroke="#bcae90" stroke-width="2"/></g><g transform="translate(88 54) rotate(38)"><path d="M-3 0 L0 9 L3 0 V-46 H-3Z" fill="${G}" stroke="${K}" stroke-width="2" stroke-linejoin="round"/><path d="M-3 0 L0 9 L3 0Z" fill="#f3dfb8" stroke="${K}" stroke-width="1.600"/><rect x="-3" y="-52" width="6" height="7" fill="#e79aa4" stroke="${K}" stroke-width="1.600"/></g>`,
      () => `<rect width="150" height="100" fill="#c93a2d"/>${Array.from({ length: 14 }, (_, i) => { const a = i * Math.PI / 7; return `<path d="M75 56 L${(75 + Math.cos(a) * 130).toFixed(0)} ${(56 + Math.sin(a) * 130).toFixed(0)} L${(75 + Math.cos(a + .22) * 130).toFixed(0)} ${(56 + Math.sin(a + .22) * 130).toFixed(0)}Z" fill="#e2664f"/>`; }).join('')}<path d="M28 104 Q30 78 56 74 H94 Q120 78 122 104Z" fill="#7f8b98" stroke="${K}" stroke-width="2.800"/>${UW.FX.playerFace({ id: 'howto7', name: 'x', arch: 'hothead', mood: 5, age: 27 }, 74, '#23508e').replace('<svg ', '<svg x="38" y="10" ')}${[-1, 1].map(d => `<path d="M${75 + d * 40} 44 q${d * 12} -10 ${d * 8} -20 q${d * 16} -2 ${d * 14} 12 q${d * 12} 4 ${d * 2} 14 q${-d * 6} 8 ${-d * 24} -6Z" fill="#fff" stroke="${K}" stroke-width="2.200" stroke-linejoin="round"/>`).join('')}`,
      () => `<rect width="150" height="100" fill="#8fc0da"/><path d="M0 60H150V100H0Z" fill="#5f9d5c"/><path d="M0 60H150" stroke="${K}" stroke-width="2"/><g transform="translate(14 10)"><rect width="76" height="42" fill="#0f2419" stroke="${K}" stroke-width="2.800"/><g font-family="IBM Plex Sans Condensed, sans-serif" font-weight="800" font-size="14" fill="#f7f2df"><text x="8" y="18">THEM</text><text x="66" y="18" text-anchor="end">0</text><text x="8" y="35" fill="#ffd36b">YOU</text><text x="66" y="35" text-anchor="end" fill="#ffd36b">1</text></g><path d="M14 42V52M62 42V52" stroke="${K}" stroke-width="4"/></g><path d="M56 100 L75 74 H112 L131 100Z" fill="#c1946a"/><path d="M84 78H104V85L94 92L84 85Z" fill="#fff" stroke="${K}" stroke-width="2.200" stroke-linejoin="round"/><path d="M92 72 Q104 44 126 30" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="5 5" stroke-linecap="round"/><circle cx="130" cy="25" r="9" fill="#fff" stroke="${K}" stroke-width="2.200"/><path d="M125.500 19 q4.500 6 0 12 M134.500 19 q-4.500 6 0 12" fill="none" stroke="${R}" stroke-width="1.500"/>`
    ][n];
    return `<svg class="howpanel" viewBox="0 0 150 100" aria-hidden="true">${body()}</svg>`;
  };

  // The same kind of front page never prints the same picture twice in a row: the nth one is cropped its own way (v23)
  const CROP = ['0 0 240 150', '46 28 176 110', '10 34 158 99', '84 20 150 94'];
  // What a scorer would write beside a line of the play log (v27): [letters, class], or null when it isn't a plate appearance.
  // Balls in play use the broadcast's own reading of the line, so the mark, the camera and the words always agree.
  const POS = { P: '1', C: '2', '1B': '3', '2B': '4', '3B': '5', SS: '6', LF: '7', LFs: '7', LW: '7', CF: '8', CFs: '8', CW: '8', RF: '9', RFs: '9', RW: '9' };
  ART.scoreMark = e => {
    if (e.t === 'hr') return ['HR', 'hr'];
    if (e.t === 'hrthem') return ['HR', 'hr them'];
    if (e.t !== 'pbp') return null;
    const s = String(e.text || '').replace(/<[^>]+>/g, ''), has = r => r.test(s);
    if (has(/\b(Ball|Called strike)\.|fouled (off|straight back)|swung on and missed/)) return null; // the pitch-by-pitch before the result
    if (has(/on an error/)) return ['E', 'on'];
    if (has(/hit by a pitch|takes one for the team/)) return ['HBP', 'on'];
    if (has(/\bwalks?\b|ball four|four straight balls/)) return ['BB', 'on'];
    if (has(/called strike three|goes down looking|strikes out looking|caught looking|borderline strike three|freezes on|frozen by|called third strike|punched out/)) return ['K', 'k looking'];
    if (has(/strikes out|strike three|goes down|whiffs|\bfans\b|waves at|swings through|swing and a miss/)) return ['K', 'k'];
    const p = UW.BCAST && UW.BCAST.classify ? UW.BCAST.classify(s) : null;
    if (!p) return null;
    if (/^[123]B$/.test(p.kind)) return [p.kind, 'hit b' + p.kind[0]];
    if (p.kind === 'DP') return p.fc ? ['FC', 'out'] : ['DP', 'out'];
    const n = POS[p.at];
    if (p.kind === 'GB') return [n ? (n === '3' ? '3U' : n + '-3') : 'GO', 'out'];
    return [(p.kind === 'LO' ? 'L' : n && +n < 7 ? 'P' : 'F') + (n || ''), 'out'];
  };

  // The people who post about your games (v27), keyed by handle: a colored disc and the one thing they never shut up about
  ART.fan = (handle, size) => {
    const K = '#1f1b16', P = '#f8f1df', R = '#b8241b', G = '#e3ae2a', N = '#8a5a2e';
    const o = (d, f, w) => `<path d="${d}" fill="${f || 'none'}" stroke="${K}" stroke-width="${w || 1.8}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const l = (d, k, w) => `<path d="${d}" fill="none" stroke="${k || K}" stroke-width="${w || 1.6}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const F = {
      DugoutDiaries: ['#c9b489', o('M12 9H29V31H12Z', '#23508e') + o('M12 9H16V31H12Z', '#16325c') + l('M20 15H26M20 19H26', P, 1.6)],
      BleacherCreature: ['#5f9d5c', o('M9 33Q8 12 20 11Q32 12 31 33Z', '#7b4fa0') + o('M12 13L10 6L17 11M28 13L30 6L23 11', '#7b4fa0') + `<circle cx="20" cy="19" r="4.500" fill="#fff" stroke="${K}" stroke-width="1.600"/><circle cx="20" cy="19.500" r="1.800" fill="${K}"/>` + o('M14 27H26L24 30L22 27L20 30L18 27L16 30Z', '#fff', 1.2)],
      StatsNerd88: ['#8fbfd6', `<circle cx="13.500" cy="20" r="5.500" fill="#fff" stroke="${K}" stroke-width="2.400"/><circle cx="26.500" cy="20" r="5.500" fill="#fff" stroke="${K}" stroke-width="2.400"/>` + l('M19 20H21M8 19L4 17M32 19L36 17', K, 2.2) + l('M11 22L13 19L15 20.500M24 21.500L26 19.500L28.500 18', R, 1.4)],
      OldSchoolOscar: ['#d9cba8', o('M9 20Q9 9 20 9Q31 9 31 20Z', '#6d6a62') + o('M7 20Q20 15 35 21Q34 25 28 23.500Q18 21 7 23Z', '#57544d') + l('M14 28Q20 31 26 28', K, 2)],
      DirtbagFaithful: [G, o('M14 33V20Q9 19 10 15Q12 12 16 15V6Q18 3 20.500 6V14H26Q30 15 29 20V33Z', R) + `<text x="22" y="28" text-anchor="middle" font-family="IBM Plex Sans Condensed, sans-serif" font-weight="800" font-size="10" fill="#fff">1</text>`],
      UmpWatch: ['#a3abb3', o('M5 20Q20 6 35 20Q20 34 5 20Z', '#fff') + `<circle cx="20" cy="20" r="6" fill="#26314a" stroke="${K}" stroke-width="1.600"/><circle cx="22" cy="18" r="1.800" fill="#fff"/>`],
      TradPurist: ['#e8d9c0', o('M20 20L7 12V28Z', '#26314a') + o('M20 20L33 12V28Z', '#26314a') + o('M16.500 16H23.500V24H16.500Z', '#3b4a6b')],
      HotDogHank: ['#e59a8c', `<g transform="rotate(-24 20 20)">${o('M5 17Q5 12 10 12H30Q35 12 35 17V23Q35 28 30 28H10Q5 28 5 23Z', '#dcb67c')}${o('M3 20Q3 16 7 16H33Q37 16 37 20Q37 24 33 24H7Q3 24 3 20Z', '#a8432f')}${l('M8 20Q11 16.500 14 20T20 20T26 20T32 20', G, 2.2)}</g>`]
    }[String(handle).replace('@', '')] || ['#d9cba8', l('M14 16V18M26 16V18M14 25Q20 29 26 25', K, 2.4)];
    return `<svg class="fan-art" viewBox="0 0 40 40" width="${size || 34}" height="${size || 34}" aria-hidden="true"><circle cx="20" cy="20" r="18.500" fill="${F[0]}" stroke="${N}" stroke-width="1.500"/>${F[1]}</svg>`;
  };

  ART.photoCrop = (kind, n) => ART.newsPhoto(kind).replace('viewBox="0 0 240 150"', `viewBox="${CROP[(n || 0) % 4]}"`);

  // The nine where they actually stand: faces on a diamond, for the side of the Game Plan (v22).
  ART.alignment = S => {
    const K = '#1f1b16', AT = { P: [130, 122], C: [130, 196], '1B': [196, 112], '2B': [166, 84], '3B': [64, 112], SS: [94, 84], LF: [44, 48], CF: [130, 28], RF: [216, 48] };
    const arm = (S.pitchers || [])[(S.rotation || 0) % 3], dh = S.roster.find(p => p.pos === 'DH');
    const spot = (p, pos) => { const [x, y] = AT[pos], n = String(p.name).split(' ').pop(); return `<g><ellipse cx="${x}" cy="${y + 13}" rx="13" ry="3.500" fill="#000" opacity=".25"/>${UW.FX.playerFace(p, 28).replace('<svg ', `<svg x="${x - 14}" y="${y - 15}" `)}<text x="${x}" y="${y + 24}" text-anchor="middle" font-family="IBM Plex Sans Condensed, sans-serif" font-weight="700" font-size="11" fill="#fff" stroke="${K}" stroke-width="2.800" paint-order="stroke" stroke-linejoin="round">${esc(n)}</text></g>`; };
    return `<svg class="alignment" viewBox="0 0 260 228" role="img" aria-label="Fielding positions"><rect width="260" height="228" fill="#1f3a2b"/><path d="M130 208 L-26 76 Q130 -72 286 76Z" fill="#4d8a57" stroke="#c89a63" stroke-width="7"/><path d="M130 208 L-26 76 Q130 -72 286 76Z" fill="none" stroke="#e8c13f" stroke-width="1.600"/><path d="M130 206 L46 134 Q44 62 130 58 Q216 62 214 134Z" fill="#c1946a"/><path d="M130 186 L78 138 L130 92 L182 138Z" fill="#5f9d5c"/><path d="M130 206 L-20 78 M130 206 L280 78" stroke="#f4f2ec" stroke-width="1.800"/><circle cx="130" cy="136" r="10" fill="#c1946a"/><circle cx="130" cy="200" r="15" fill="#c1946a"/>${[[182, 138], [130, 92], [78, 138]].map(([x, y]) => `<path d="M${x} ${y - 5}l5 5-5 5-5-5z" fill="#fffaf0" stroke="${K}" stroke-width="1"/>`).join('')}
      ${S.roster.filter(p => AT[p.pos]).sort((a, b) => AT[a.pos][1] - AT[b.pos][1]).map(p => spot(p, p.pos)).join('')}${arm ? spot(arm, 'P') : ''}${dh ? `<g transform="translate(6 194)">${UW.FX.playerFace(dh, 24).replace('<svg ', '<svg x="0" y="-2" ')}<text x="27" y="10" font-family="IBM Plex Sans Condensed, sans-serif" font-weight="700" font-size="11" fill="#fffaf0">${esc(String(dh.name).split(' ').pop())}</text><text x="27" y="22" font-family="IBM Plex Sans Condensed, sans-serif" font-size="11" fill="#cfe0d2">DH, seated</text></g>` : ''}</svg>`;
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
      : !quiet(rep) ? (rep.win ? pickH([`They won. They also yelled the whole time. I heard all of it.`, `${hi}-${lo2}, and I still need to lie down.`, `Fine. They won. I'm still watching them.`, `They didn't even need the nonsense. They did it anyway.`], key)
        : pickH([`All that noise, and they lost. Beautiful.`, `Karma. That's all I'll say.`, `The ${T.name} got yelled at for nine innings and won. That's baseball.`, `Nobody in that clubhouse will learn a thing. But it was nice.`], key))
      : rep.win ? pickH([`Fine. They won. I'm still watching them.`, `A quiet night for the ${us}. Suspiciously quiet.`, `${hi}-${lo2}. I checked the replay twice for something. Nothing.`, `Even a broken clock. That's all.`, `They played it straight. I don't trust it.`, `Credit where it's due, and it's due for once.`], key)
      : pickH([`Karma. That's all I'll say.`, `Good. Maybe they'll learn.`, `${hi}-${lo2}. Baseball fixed itself tonight.`, `The ${T.name} just played baseball at them. Wild idea.`, `I'd say humbled, but they'd need humility.`, `Nobody in that clubhouse will learn a thing. But it was nice.`, `That's what happens when the notebook runs out of pages.`], key);
    const dee = rep.malice >= 1.5 ? pickH([`It's ${m} runs, Marty. Runs count.`, `Show me where in the rulebook it says they can't. Page number.`, `The ${T.name} lost their heads. That's on them.`, `Psychology is part of the sport. Always has been.`, `If your pitcher can't handle a long stare, that's a scouting problem.`, `They're not cheating. They're reading the room. Loudly.`, `Every team does this. These guys just write it down.`], key + 'd')
      : !quiet(rep) && rep.win ? pickH([`A win's a win. Write it down.`, `Put it in the standings. It counts the same.`, `The noise didn't score. The hitters did. I'll take it.`, `You'd call that a bad night? They won.`], key + 'd')
      : rep.win ? pickH([`A win's a win. Write it down.`, `They beat the ${T.name} straight up. Relax.`, `See? They can play. That's the scary part.`, `The quiet ones are the setup, Marty.`, `Put it in the standings. It counts the same.`, `Clean win. Somebody tell the commissioner, he'll faint.`], key + 'd')
      : pickH([`They'll be back. And they'll be worse.`, `Down ${rep.score.them}-${rep.score.us}. Expect retaliation.`, `One loss. They have a notebook full of answers.`, `The ${T.name} poked the bear. Bad idea.`, S.phase === 'over' ? `Write this down: next year gets ugly.` : `Write this down: next series gets ugly.`, `They lose like they win. Annoyingly.`], key + 'd');
    const bust = (name, color, line, cls) => `<div class="pundit ${cls}">${ART.managerBust(name, color, 54)}<div><div class="pn">${esc(name)}</div><div class="pl">“${esc(UW.curl(line))}”</div></div></div>`;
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
