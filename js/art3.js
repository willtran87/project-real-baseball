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
  // Faces v3: hair under the cap, more facial hair, age lines, chew, freckles, ears
  // ---------------------------------------------------------------------------
  const prevFace = UW.FX && UW.FX.playerFace;
  const HAIR = ['#2b1d12', '#5a3a1e', '#a0662e', '#d8b26a', '#1a1a1a', '#7a7a7a'];
  if (prevFace) UW.FX.playerFace = (p, size, cap) => {
    const svg = prevFace(p, size, cap);
    const key = String(p.id || p.name || 'x'), h = hash(key + '/v3'), h0 = hash(key);
    const hair = HAIR[(h0 >>> 3) % HAIR.length];
    const old = (p.age || 0) >= 32 || p.arch === 'veteran';
    const style = h % 5, beard = (h >>> 4) % 7, chew = (h >>> 8) % 6 === 0, freckles = (h >>> 11) % 7 === 0;
    const back = '<ellipse cx="20" cy="58" rx="5" ry="8" fill="#d9a37a" stroke="#23201b" stroke-width="2"/><ellipse cx="80" cy="58" rx="5" ry="8" fill="#d9a37a" stroke="#23201b" stroke-width="2"/>' +
      (style === 1 ? `<path d="M24 50 Q16 80 28 92 L36 84 Q28 70 30 52Z M76 50 Q84 80 72 92 L64 84 Q72 70 70 52Z" fill="${hair}"/>` : '') +    // mullet
      (style === 2 ? `<path d="M22 46 Q12 70 22 96 L32 92 Q24 72 28 50Z M78 46 Q88 70 78 96 L68 92 Q76 72 72 50Z" fill="${hair}"/>` : ''); // long hair
    const front =
      (beard === 1 ? `<path d="M44 78 Q50 90 56 78 Q50 84 44 78Z" fill="${hair}"/>` : '') +                                          // goatee
      (beard === 2 ? `<path d="M36 70 Q50 62 64 70 L66 80 Q62 72 50 69 Q38 72 34 80Z" fill="${hair}"/>` : '') +                     // handlebar
      (beard === 3 ? `<path d="M26 60 Q28 92 50 94 Q72 92 74 60 Q70 78 50 80 Q30 78 26 60Z" fill="${hair}" opacity=".95"/>` : '') + // full beard
      (beard === 4 ? Array.from({ length: 22 }, (_, i) => `<circle cx="${32 + (i * 37) % 36}" cy="${70 + (i * 13) % 14}" r=".9" fill="${hair}"/>`).join('') : '') + // stubble
      (beard === 5 ? `<rect x="47" y="79" width="6" height="5" rx="2" fill="${hair}"/>` : '') +                                       // soul patch
      (old ? '<path d="M28 52 l-5 -2 M28 56 l-5 1 M72 52 l5 -2 M72 56 l5 1 M40 36 q10 -3 20 0" stroke="#23201b" stroke-width="1.3" fill="none" opacity=".7"/><path d="M22 46 q2 10 6 14 M78 46 q-2 10 -6 14" stroke="#cfcfcf" stroke-width="4" fill="none" opacity=".8"/>' : '') +
      (chew ? '<path d="M64 62 q12 4 4 14" stroke="#23201b" stroke-width="2" fill="none"/><ellipse cx="66" cy="69" rx="6" ry="5" fill="rgba(0,0,0,.06)"/>' : '') +
      (freckles ? '<g fill="#9c5a32" opacity=".7"><circle cx="36" cy="62" r="1.1"/><circle cx="40" cy="64" r="1.1"/><circle cx="34" cy="65" r="1"/><circle cx="64" cy="62" r="1.1"/><circle cx="60" cy="64" r="1.1"/><circle cx="66" cy="65" r="1"/></g>' : '');
    return svg.replace(/(<svg[^>]*>)/, `$1${back}`).replace('</svg>', `${front}</svg>`);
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
      <ellipse cx="50" cy="52" rx="22" ry="26" fill="#e7b892" stroke="${INK}" stroke-width="2.5"/>
      <path d="M27 44 Q30 22 52 24 Q74 26 73 44 Q66 32 48 34 Q34 34 27 44Z" fill="#3a2a1c"/>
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
          : '<div class="small muted">No front pages this year. The yearbook committee is disappointed.</div>'}</div></div>
      <div class="yb-page yb-right"><div class="yb-head">Superlatives</div>
        ${supers.map(([k, v]) => `<div class="yb-super"><span>${k}</span><b>${esc(v)}</b></div>`).join('')}
        <div class="yb-sigs">${sigs}</div></div>
    </div>`;
  };

  // ---------------------------------------------------------------------------
  // The league map: rivalry lines glow hotter as feuds grow
  // ---------------------------------------------------------------------------
  const MAP_AT = { pilgrims: [470, 62], lumberjacks: [96, 58], senators: [508, 160], crabs: [452, 246], mirage: [118, 226], gators: [320, 270], monks: [206, 150] };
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
        <text x="${at[0]}" y="${at[1] + 44}" text-anchor="middle" class="maprv">${Math.round(rv)}</text></g>`;
    }).join('');
    return `<svg class="leaguemap" viewBox="0 0 600 300" role="img" aria-label="League map: rivalry lines from your city to each team">
      <defs><filter id="mapglow"><feGaussianBlur stdDeviation="4"/></filter>
        <pattern id="mapwater" width="16" height="8" patternUnits="userSpaceOnUse"><path d="M0 4 q4 -4 8 0 t8 0" stroke="#9fb7c9" fill="none" stroke-width="1"/></pattern></defs>
      <rect width="600" height="300" fill="url(#mapwater)" opacity=".7"/>
      <path class="land" d="M40 40 Q120 10 220 30 Q330 8 420 26 Q520 30 556 80 Q590 140 560 200 Q520 268 430 280 Q320 296 220 286 Q110 280 60 230 Q20 170 34 110 Z" fill="#efe6cf" stroke="#8a7f6d" stroke-width="2"/>
      <path d="M150 90 Q200 120 190 170 M380 70 Q420 110 400 160" stroke="#c9b48c" stroke-width="1.4" fill="none" stroke-dasharray="2 4"/>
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
  const BODY = {
    commissioner: { bg: '#d9d2c2', body: '<path d="M22 140 Q24 96 60 90 Q96 96 98 140Z" fill="#2a2522"/><path d="M52 92 L60 112 L68 92" fill="#f4f2ec"/><path d="M55 96 h10 l-5 6z" fill="#7a1f1a"/><path d="M38 100 L46 138 M82 100 L74 138" stroke="#1a1614" stroke-width="2"/>',
      poses: { neutral: '', gavel: '<path d="M86 118 L106 96" stroke="#5a3a20" stroke-width="5" stroke-linecap="round"/><rect x="98" y="84" width="20" height="12" rx="2" transform="rotate(-40 108 90)" fill="#6a4122" stroke="#1f1b16" stroke-width="2"/><ellipse cx="86" cy="120" rx="7" ry="6" fill="#f0c9a8"/>', point: '<path d="M90 110 L112 90" stroke="#2a2522" stroke-width="10" stroke-linecap="round"/><path d="M112 90 l8 -6" stroke="#f0c9a8" stroke-width="4" stroke-linecap="round"/>' } },
    owner: { bg: '#efe1c0', body: '<path d="M10 140 Q12 92 60 88 Q108 92 110 140Z" fill="#3b3226"/><path d="M48 92 L60 120 L72 92" fill="#f4f2ec"/><path d="M57 96 h6 l2 30 h-10z" fill="#e3ae2a"/><path d="M76 116 q10 6 20 0" stroke="#e3ae2a" stroke-width="1.6" fill="none"/><circle cx="96" cy="116" r="2.5" fill="#e3ae2a"/>',
      poses: { neutral: '', cigar: '<path d="M70 76 l20 -4" stroke="#6a4122" stroke-width="4" stroke-linecap="round"/><circle cx="91" cy="72" r="2" fill="#e85a2a"/><path d="M92 66 q4 -8 0 -16" stroke="#bbb" stroke-width="2" fill="none" opacity=".7"/>', point: '<path d="M20 112 L2 92" stroke="#3b3226" stroke-width="12" stroke-linecap="round"/><path d="M2 92 l-6 -6" stroke="#f1c9a5" stroke-width="5" stroke-linecap="round"/>' } },
    coach: { bg: '#e8dcc0', body: '<path d="M20 140 Q22 98 60 92 Q98 98 100 140Z" fill="#b8241b"/><path d="M60 92 V140" stroke="#1f1b16" stroke-width="2"/><path d="M30 104 L44 112 M90 104 L76 112" stroke="#f4f2ec" stroke-width="3"/>',
      poses: { neutral: '', clipboard: '<rect x="70" y="104" width="34" height="40" rx="2" fill="#c9a066" stroke="#1f1b16" stroke-width="2"/><rect x="74" y="110" width="26" height="30" fill="#f4f2ec"/><path d="M78 118 h18 M78 124 h14 M78 130 h18" stroke="#8a8578"/><rect x="80" y="100" width="14" height="6" fill="#999"/>', clap: '<ellipse cx="60" cy="112" rx="9" ry="7" fill="#d9a37a" stroke="#1f1b16" stroke-width="2"/>' } },
    rival: { bg: '#cfd8e6', body: '<path d="M24 140 Q26 98 60 92 Q94 98 96 140Z" fill="#1d2838"/><path d="M48 92 Q60 102 72 92 L70 86 Q60 92 50 86Z" fill="#1d2838"/>',
      poses: { neutral: '', crossed: '<path d="M30 118 Q60 128 90 112" stroke="#26344a" stroke-width="14" stroke-linecap="round" fill="none"/><path d="M32 112 Q60 104 88 120" stroke="#2f3f58" stroke-width="12" stroke-linecap="round" fill="none"/>', smirk: '' } },
    kessler: { bg: '#e9e6dd', body: '<path d="M22 140 Q24 98 60 92 Q96 98 98 140Z" fill="#6b5a44"/><path d="M50 92 L60 108 L70 92" fill="#f4f2ec"/><path d="M58 98 h4 l1 20 h-6z" fill="#23508e"/>',
      poses: { neutral: '', notepad: '<rect x="76" y="100" width="28" height="34" rx="1" fill="#fbf8ef" stroke="#1f1b16" stroke-width="2"/><path d="M80 108 h18 M80 114 h14 M80 120 h18" stroke="#8a8578"/><path d="M96 96 l14 -16" stroke="#1f1b16" stroke-width="3"/>' } },
    ump: { bg: '#d5d9de', body: '<path d="M22 140 Q24 98 60 92 Q96 98 98 140Z" fill="#22262b"/><rect x="40" y="98" width="40" height="40" rx="10" fill="#3a3f46" stroke="#111" stroke-width="2"/><path d="M40 112 H80 M40 124 H80" stroke="#111" stroke-width="1.5"/>',
      poses: { neutral: '', thumb: '<path d="M90 110 L110 72" stroke="#22262b" stroke-width="10" stroke-linecap="round"/><path d="M110 72 l-4 -10" stroke="#e0ac82" stroke-width="5" stroke-linecap="round"/>' } }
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
      spring: '<g transform="translate(700 74)"><rect x="0" y="22" width="26" height="22" fill="#b8693a" stroke="#1f1b16" stroke-width="2"/><path d="M13 22 V4 M13 12 q-10 -6 -12 -14 M13 10 q10 -6 14 -12" stroke="#2c6b3e" stroke-width="2.5" fill="none"/><circle cx="1" cy="-2" r="4" fill="#f2a6c0"/><circle cx="27" cy="-2" r="4" fill="#f2a6c0"/><circle cx="13" cy="2" r="4" fill="#f6e08a"/></g>',
      deadline: '<g transform="translate(690 18)"><rect width="64" height="70" fill="#fbf8ef" stroke="#1f1b16" stroke-width="2"/><rect width="64" height="14" fill="#b8241b"/><text x="32" y="11" text-anchor="middle" font-family="IBM Plex Sans" font-weight="700" font-size="9" fill="#fff">JULY</text>' + Array.from({ length: 20 }, (_, i) => `<rect x="${5 + (i % 5) * 11}" y="${20 + Math.floor(i / 5) * 12}" width="9" height="9" fill="none" stroke="#c9bfa8"/>`).join('') + '<circle cx="42" cy="48" r="8" fill="none" stroke="#b8241b" stroke-width="2.5"/><text x="32" y="86" text-anchor="middle" font-family="Permanent Marker" font-size="9" fill="#b8241b">DEADLINE</text></g>',
      september: '<g transform="translate(690 22)"><rect width="70" height="56" fill="#fbf8ef" stroke="#1f1b16" stroke-width="2"/><path d="M6 46 L20 38 L32 42 L44 26 L58 18 L64 10" stroke="#b8241b" stroke-width="2.5" fill="none"/><path d="M6 50 H64" stroke="#8a8578"/><text x="35" y="70" text-anchor="middle" font-family="Permanent Marker" font-size="9" fill="#1f1b16">the race</text></g>',
      playoffs: '<g>' + Array.from({ length: 10 }, (_, i) => `<path d="M${i * 100} 0 q50 30 100 0" fill="${['#b8241b', '#f4f2ec', '#25508f'][i % 3]}" stroke="#1f1b16" stroke-width="1"/>`).join('') + '</g>',
      offseason: '<g transform="translate(700 70)"><rect width="40" height="34" rx="4" fill="#8a8578" stroke="#1f1b16" stroke-width="2"/><path d="M6 8 H34 M6 14 H34 M6 20 H34" stroke="#e85a2a" stroke-width="2"/></g>',
      summer: ''
    }[ph];
    const hr = new Date().getHours();
    const clockNight = hr < 6 || hr >= 20, clockDusk = hr >= 17 && hr < 20, clockDawn = hr >= 6 && hr < 8;
    if (ph !== 'playoffs' && ph !== 'offseason') { if (clockNight) sky[0] = '#0d1220', sky[1] = '#2a2340'; else if (clockDusk) sky[0] = '#4f6fa8', sky[1] = '#f6a46a'; else if (clockDawn) sky[0] = '#8fa8d0', sky[1] = '#f6d6b0'; }
    const night = ph === 'playoffs' || (clockNight && ph !== 'offseason');
    const rainy = S._lastWeather === 'rain';
    return `<svg class="officewall" viewBox="0 0 1000 110" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Your office wall: ${ART.PHASE_NAMES[ph]}">
      <defs><linearGradient id="ow-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient>
        <pattern id="ow-paper" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="${['#d9ccb0', '#d3c3a3', '#cbb897', '#c2ad89', '#b9a27c'][Math.min(4, (S.season || 1) - 1)]}"/><path d="M0 9 H18" stroke="#cdbf9e" stroke-width="1"/></pattern></defs>
      <rect width="1000" height="110" fill="url(#ow-paper)"/>
      <g transform="translate(300 10)">
        <rect width="380" height="96" fill="url(#ow-sky)"/>
        ${night ? Array.from({ length: 18 }, (_, i) => `<circle cx="${(i * 53) % 380}" cy="${(i * 29) % 40}" r="1" fill="#fff" opacity=".7"/>`).join('') : '<circle cx="320" cy="22" r="12" fill="#fff6d0" opacity=".8"/>'}
        <path d="M0 70 Q190 40 380 70 V96 H0Z" fill="${night ? '#2b2433' : '#6b5a50'}"/>
        <path d="M60 96 Q190 58 320 96Z" fill="${ph === 'september' ? '#4f6b37' : ph === 'offseason' ? '#dfe4ea' : '#2c6b3e'}"/>
        ${[40, 340].map(x => `<rect x="${x - 2}" y="18" width="4" height="56" fill="#141019"/><rect x="${x - 16}" y="12" width="32" height="9" fill="#141019"/>${night ? `<circle cx="${x}" cy="16" r="26" fill="#fff6d0" opacity=".25"/>` : ''}`).join('')}
        ${ph === 'offseason' ? Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 37) % 380}" cy="${(i * 23) % 96}" r="1.6" fill="#fff"/>`).join('') + '<path d="M0 92 Q40 84 80 92 T160 92 T240 92 T320 92 T380 92 V96 H0Z" fill="#fff"/>' : ''}
        ${rainy ? Array.from({ length: 34 }, (_, i) => `<path d="M${(i * 41) % 380} ${(i * 23) % 80} q-1 6 0 ${6 + i % 9}" stroke="#dbe7f2" stroke-width="1.4" opacity=".75" fill="none"/><circle cx="${(i * 41) % 380}" cy="${(i * 23) % 80 + 6 + i % 9}" r="1.6" fill="#e8f0f8" opacity=".8"/>`).join('') : ''}
        <rect width="380" height="96" fill="none" stroke="#5a3a20" stroke-width="8"/><path d="M190 0 V96 M0 48 H380" stroke="#5a3a20" stroke-width="5"/>
      </g>
      <g transform="translate(60 14)"><rect width="150" height="34" fill="#b8241b" stroke="#1f1b16" stroke-width="2"/><path d="M150 0 L190 17 L150 34Z" fill="#b8241b" stroke="#1f1b16" stroke-width="2"/><text x="75" y="23" text-anchor="middle" font-family="Permanent Marker" font-size="15" fill="#f4f2ec">${esc(String(S.teamName || '').split(' ').pop().toUpperCase())}</text></g>
      ${Array.from({ length: Math.min(3, titles) }, (_, i) => `<g transform="translate(${60 + i * 52} 58)"><rect width="44" height="40" fill="#fbf8ef" stroke="#6a4122" stroke-width="4"/><path d="M14 10 H30 V18 Q30 28 22 28 Q14 28 14 18Z" fill="#e3ae2a"/><rect x="18" y="28" width="8" height="6" fill="#1f1b16"/></g>`).join('')}
      ${decor}
      ${Array.from({ length: Math.min(4, (S.season || 1) - 1) }, (_, i) => `<g transform="translate(${215 + i * 18} ${70 - (i % 2) * 8}) rotate(${(i % 2 ? 3 : -4)})"><rect width="16" height="20" fill="#fbf8ef" stroke="#5a3a20" stroke-width="2"/><rect x="3" y="3" width="10" height="9" fill="#8a8578"/><text x="8" y="18" text-anchor="middle" font-size="4" font-family="IBM Plex Sans" fill="#1f1b16">S${i + 1}</text></g>`).join('')}
      ${(S.season || 1) >= 3 ? '<path d="M980 0 Q960 30 985 60" stroke="#8a7158" stroke-width="2" fill="none" opacity=".5"/><path d="M0 92 h1000" stroke="#8a7158" stroke-width="1" opacity=".35"/>' : ''}
      <text x="980" y="100" text-anchor="end" font-family="IBM Plex Sans" font-weight="700" font-size="11" letter-spacing="2" fill="#5b5246">${ART.PHASE_NAMES[ph].toUpperCase()}${clockNight ? ' · AFTER HOURS' : ''}</text>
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
      ${opts.sub ? `<text x="300" y="170" text-anchor="middle" font-family="Permanent Marker" font-size="22" fill="#1f1b16">${esc(opts.sub)}</text>` : ''}
    </svg>`;
  };

  // ---------------------------------------------------------------------------
  // Big-moment scenes: the press conference, the parade, the boxes
  // ---------------------------------------------------------------------------
  ART.presser = rule => `<svg class="presser sketchy" viewBox="0 0 480 200" role="img" aria-label="The Commissioner's press conference">
    <rect width="480" height="200" fill="#2c3445"/><rect y="0" width="480" height="140" fill="#3a4458"/>
    ${Array.from({ length: 8 }, (_, i) => `<g transform="translate(${30 + i * 60} 20)"><circle r="14" fill="#4a5570"/><text y="4" text-anchor="middle" font-family="IBM Plex Sans" font-weight="700" font-size="9" fill="#9aa7c4">LEAGUE</text></g>`).join('')}
    <rect x="300" y="40" width="120" height="70" fill="#4a5570" opacity=".6"/>
    <g transform="translate(180 40)">${ART.portrait('commissioner', 'rage', 'point', 110).replace('<svg ', '<svg x="0" y="0" ').replace(/<rect width="120" height="140" rx="6"[^>]*\/><path d="M0 120 H120 V140 H0Z"[^>]*\/>/, '')}</g>
    <path d="M150 140 H330 L320 200 H160Z" fill="#5a3a20" stroke="#1f1b16" stroke-width="3"/><circle cx="240" cy="168" r="16" fill="#e3ae2a" stroke="#1f1b16" stroke-width="2"/>
    ${[200, 222, 252, 276].map((x, i) => `<path d="M${x} 140 L${238 + i * 3} 112" stroke="#111" stroke-width="3"/><rect x="${234 + i * 3}" y="104" width="9" height="12" rx="3" fill="${['#b8241b', '#23508e', '#1f1b16', '#e3ae2a'][i]}"/>`).join('')}
    ${[[40, 60], [420, 40], [80, 150], [440, 160]].map(([x, y]) => `<path d="M${x} ${y - 14} l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z" fill="#fff6d0" opacity=".85"/>`).join('')}
    <rect x="0" y="176" width="480" height="24" fill="#b8241b"/><text x="240" y="193" text-anchor="middle" font-family="IBM Plex Sans" font-weight="700" font-size="12" fill="#fff">LIVE · LEAGUE OFFICE · ${esc(String(rule || 'A NEW RULE').toUpperCase().slice(0, 40))}</text>
  </svg>`;
  ART.parade = S => {
    const name = S ? String(S.teamName).toUpperCase() : 'CHAMPIONS';
    const conf = Array.from({ length: 110 }, (_, i) => `<rect x="${(i * 71) % 1200}" y="${(i * 37) % 170}" width="6" height="10" fill="${['#b8241b', '#e3ae2a', '#23508e', '#f4f2ec'][i % 4]}" transform="rotate(${(i * 47) % 180} ${(i * 71) % 1200} ${(i * 37) % 170})"/>`).join('');
    return `<svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="1200" height="260" fill="#8cc0e4"/>
      ${[80, 300, 900, 1100].map((x, i) => `<rect x="${x}" y="40" width="14" height="120" fill="#53657a"/><g transform="translate(${x + 7} 44) rotate(${-34 - i * 6})"><rect width="150" height="10" fill="#53657a"/></g>`).join('')}
      <path d="M0 160 h120 v-50 h70 v30 h90 v-70 h60 v90 h110 v-40 h90 v60 h80 v-100 h60 v100 h110 v-30 h80 v40 h100 v-60 h70 v60 h60 v-20 h100 v120 H0 Z" fill="#46586c"/>
      ${Array.from({ length: 30 }, (_, i) => `<rect x="${(i * 41) % 1200}" y="${120 + (i * 13) % 30}" width="6" height="8" fill="#fff6d0" opacity=".6"/>`).join('')}
      <rect y="200" width="1200" height="60" fill="#8a8578"/><path d="M0 200 H1200" stroke="#f4f2ec" stroke-width="4" stroke-dasharray="30 20"/>
      ${Array.from({ length: 40 }, (_, i) => `<circle cx="${15 + i * 30}" cy="${196 - (i % 3) * 4}" r="7" fill="${['#b8241b', '#e3ae2a', '#f1c9a5', '#23508e'][i % 4]}"/>`).join('')}
      <g transform="translate(380 112)"><rect width="440" height="86" rx="10" fill="#b8241b" stroke="#1f1b16" stroke-width="4"/><rect x="18" y="12" width="404" height="30" fill="#f4f2ec"/>
      <text x="220" y="34" text-anchor="middle" font-family="Georgia" font-weight="900" font-size="${name.length > 26 ? 15 : 19}" fill="#1f1b16">${esc(name)}: CHAMPIONS</text>
      <path d="M40 0 V-30 M400 0 V-30" stroke="#1f1b16" stroke-width="3"/><rect x="20" y="-56" width="60" height="28" fill="#e3ae2a" stroke="#1f1b16" stroke-width="2"/><rect x="360" y="-56" width="60" height="28" fill="#e3ae2a" stroke="#1f1b16" stroke-width="2"/>
      <circle cx="80" cy="92" r="18" fill="#1f1b16"/><circle cx="360" cy="92" r="18" fill="#1f1b16"/></g>${conf}</svg>`;
  };
  ART.firedDesk = S => {
    const titles = S && S.career ? S.career.titles : 0;
    const box = (x, y, w, h, label, r) => `<g transform="translate(${x} ${y}) rotate(${r || 0})"><rect width="${w}" height="${h}" fill="#c9a066" stroke="#1f1b16" stroke-width="3"/><path d="M0 ${h * .28} H${w}" stroke="#8a6a3a" stroke-width="2"/><rect x="${w / 2 - 6}" y="0" width="12" height="${h}" fill="#d9c08a" opacity=".6"/><text x="${w / 2}" y="${h * .7}" text-anchor="middle" font-family="Permanent Marker" font-size="${Math.min(15, w / (label.length * .62))}" fill="#1f1b16">${label}</text></g>`;
    return `<svg viewBox="0 0 1200 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="1200" height="260" fill="#3a3129"/><rect y="160" width="1200" height="100" fill="#6b4a2e"/>
      <rect x="520" y="50" width="160" height="90" fill="#8a8578" stroke="#1f1b16" stroke-width="3"/><rect x="530" y="60" width="140" height="70" fill="#2b3b3f"/>
      <rect x="560" y="70" width="80" height="40" fill="none" stroke="#f4f2ec" stroke-dasharray="4 4" opacity=".5"/>
      ${box(220, 96, 150, 70, 'NOTEBOOK (CONFISCATED)', -3)}${box(250, 40, 110, 58, 'MUG #1 GM', 4)}${box(390, 118, 120, 50, `TROPHIES (${titles})`, 2)}
      ${box(760, 106, 140, 60, 'CLIPPINGS', -2)}${box(780, 56, 100, 52, 'CEASE &amp; DESISTS', 5)}
      <path d="M940 160 v-70 l30 -20" stroke="#1f1b16" stroke-width="6" fill="none"/><path d="M950 62 l40 -8 l12 26 l-40 12 Z" fill="#b8241b" stroke="#1f1b16" stroke-width="3"/><path d="M970 84 L900 160 H1050 Z" fill="#fff6d0" opacity=".14"/>
      <rect x="600" y="170" width="90" height="34" fill="#ffc9d6" stroke="#1f1b16" stroke-width="2" transform="rotate(-8 645 187)"/><text x="645" y="192" text-anchor="middle" font-family="IBM Plex Sans" font-weight="700" font-size="11" fill="#1f1b16" transform="rotate(-8 645 187)">PINK SLIP</text></svg>`;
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
