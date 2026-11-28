// Unwritten — illustration library. Everything is procedural SVG (no image files).
// Two-tone halftone for "photos", flat ink for icons and props. See docs/ART_DIRECTION.md.
var UW = globalThis.UW = globalThis.UW || {};

(function () {
  const ART = UW.ART = {};
  let uid = 0;
  const id = p => `${p}${++uid}`;
  const INK = '#1f1b16', PAPER = '#f4f2ec';

  // Halftone dot pattern defs (dark and light screens)
  const halftone = (k, dark) => `<pattern id="${k}" width="${dark ? 4 : 5}" height="${dark ? 4 : 5}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <circle cx="2" cy="2" r="${dark ? 1.55 : 1}" fill="${INK}"/></pattern>`;

  // ---------------------------------------------------------------------------
  // Rule icons (flat, single color — drawn on the colored card header)
  // ---------------------------------------------------------------------------
  const ICONS = {
    admire: '<path d="M6 26 L22 10" stroke-width="4"/><path d="M24 4 l1.6 3.4 3.7.4-2.8 2.5.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.8-2.5 3.7-.4z" fill="currentColor" stroke="none"/>',
    sweet: '<circle cx="16" cy="17" r="11"/><path d="M16 10 V17 L21 20"/><path d="M12 3 h8"/>',
    bunt: '<path d="M4 18 H28" stroke-width="4"/><circle cx="24" cy="11" r="4"/>',
    umpire: '<rect x="7" y="6" width="18" height="20" rx="6"/><path d="M7 13 H25 M7 19 H25 M13 6 V26 M19 6 V26"/>',
    mound: '<path d="M2 26 Q16 12 30 26 Z" fill="currentColor" stroke="none"/><path d="M12 10 l4 -5 l4 5" />',
    inside: '<circle cx="9" cy="18" r="6"/><path d="M15 18 H28 M24 14 L28 18 L24 22"/>',
    stare: '<path d="M3 16 Q16 4 29 16 Q16 28 3 16 Z"/><circle cx="16" cy="16" r="4" fill="currentColor"/>',
    rosin: '<path d="M8 12 Q16 6 24 12 L22 26 H10 Z"/><path d="M11 9 q5 -6 10 0"/>',
    chorus: '<path d="M5 13 L19 7 V25 L5 19 Z"/><path d="M23 11 q3 5 0 10 M26 8 q6 8 0 16"/>',
    earnDP: '<path d="M4 24 L14 14"/><circle cx="17" cy="11" r="3"/><path d="M8 27 q6 -2 12 0 q4 1 8 -1" stroke-dasharray="2 3"/>',
    runup: '<rect x="4" y="5" width="24" height="16" rx="1"/><path d="M10 17 V12 M16 17 V9 M22 17 V7"/><path d="M13 28 H19"/>',
    chirp: '<path d="M4 6 H28 V20 H14 L8 26 V20 H4 Z"/><path d="M9 13 h2 M15 13 h2 M21 13 h2"/>',
    signs: '<path d="M10 28 V12 a2 2 0 0 1 4 0 V16 a2 2 0 0 1 4 0 V18 a2 2 0 0 1 4 0 V24 Q22 28 18 28 Z"/><path d="M24 4 l3 3 M6 6 l3 3"/>',
    story: '<rect x="4" y="5" width="24" height="22"/><path d="M8 10 H24 M8 15 H16 M8 19 H16 M8 23 H24"/><rect x="18" y="14" width="6" height="6" fill="currentColor" stroke="none"/>',
    mispronounce: '<rect x="11" y="3" width="10" height="15" rx="5"/><path d="M7 14 q9 12 18 0 M16 20 V28 M11 28 H21"/>',
    hiddenball: '<path d="M5 20 Q5 8 16 8 Q27 8 27 18 L24 26 H9 Z"/><circle cx="16" cy="17" r="4" fill="currentColor"/>',
    trot: '<path d="M6 24 q2 -5 7 -4 l4 2 h5 q4 0 4 3 v1 H6 Z" fill="currentColor" stroke="none"/><path d="M5 10 h6 M3 15 h7"/>',
    fakeinjury: '<rect x="6" y="11" width="20" height="10" rx="5" transform="rotate(-30 16 16)"/><path d="M13 13 l6 6 M19 13 l-6 6"/>',
    catcherchat: '<path d="M3 5 H18 V14 H9 L5 18 V14 H3 Z"/><path d="M14 17 H29 V26 H27 V30 L23 26 H14 Z"/>',
    note: '<rect x="7" y="4" width="18" height="24" rx="1"/><path d="M11 10 H21 M11 15 H21 M11 20 H17"/>'
  };
  ART.icon = (ruleId, color) => {
    const body = ICONS[ruleId] || ICONS.note;
    return `<svg viewBox="0 0 32 32" fill="none" stroke="${color || 'currentColor'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="color:${color || 'currentColor'}" aria-hidden="true">${body}</svg>`;
  };

  // ---------------------------------------------------------------------------
  // Halftone newspaper "photos"
  // ---------------------------------------------------------------------------
  const figure = (x, y, s, opts) => {
    // a simple ballplayer silhouette; opts.arm: 'up' | 'swing' | 'point' | 'down'; opts.cap
    s = s || 1;
    const arm = { up: `M${x} ${y - 30 * s} L${x + 14 * s} ${y - 52 * s}`, swing: `M${x} ${y - 30 * s} L${x + 22 * s} ${y - 34 * s}`, point: `M${x} ${y - 30 * s} L${x + 24 * s} ${y - 40 * s}`, down: `M${x} ${y - 30 * s} L${x + 8 * s} ${y - 10 * s}`, fist: `M${x} ${y - 30 * s} L${x + 18 * s} ${y - 44 * s}` }[opts.arm || 'down'];
    return `<g>
      <path d="M${x - 10 * s} ${y} L${x - 4 * s} ${y - 22 * s} L${x + 4 * s} ${y - 22 * s} L${x + 10 * s} ${y}" stroke="${INK}" stroke-width="${6 * s}" fill="none" stroke-linecap="round"/>
      <path d="M${x - 9 * s} ${y - 22 * s} L${x - 8 * s} ${y - 44 * s} Q${x} ${y - 50 * s} ${x + 8 * s} ${y - 44 * s} L${x + 9 * s} ${y - 22 * s} Z" fill="url(#${opts.fill})" stroke="${INK}" stroke-width="2"/>
      <path d="${arm}" stroke="${INK}" stroke-width="${5 * s}" stroke-linecap="round"/>
      <path d="M${x} ${y - 30 * s} L${x - 14 * s} ${y - 16 * s}" stroke="${INK}" stroke-width="${5 * s}" stroke-linecap="round"/>
      <circle cx="${x}" cy="${y - 56 * s}" r="${8 * s}" fill="url(#${opts.fill})" stroke="${INK}" stroke-width="2"/>
      <path d="M${x - 9 * s} ${y - 58 * s} Q${x} ${y - 70 * s} ${x + 9 * s} ${y - 58 * s} L${x + 15 * s} ${y - 57 * s}" fill="${INK}" stroke="${INK}" stroke-width="2"/>
    </g>`;
  };
  // (newspaper photos: see art2.js)
  ART.photoFor = (events, rep) => {
    const has = t => (events || []).some(e => e.type === t);
    if (has('brawl')) return ['brawl', 'Benches clear in the 7th.'];
    if (has('buntNoHit')) return ['bunt', 'The bunt heard round the league.'];
    if (has('hiddenBall')) return ['hiddenball', 'Where is the ball? He knows.'];
    if (rep && rep.ban) return ['gavel', 'The Commissioner, ruling.'];
    if (has('pitcherMeltdown') || has('pitcherEjected') || has('umpEject')) return ['ejection', 'Shown the door.'];
    if (has('signScandal')) return ['scandal', 'Caught on camera.'];
    if (has('rainCalled')) return ['rain', 'The tarp that never came.'];
    if (rep && rep.malice >= 2) return ['devil', 'Malice, quantified.'];
    if ((events || []).some(e => e.type === 'chased')) return ['batflip', 'Admired. Thoroughly.'];
    if (rep && rep.win) return ['celebrate', 'The dugout, celebrating (loudly).'];
    return ['slump', 'A long bus ride home.'];
  };

  // ---------------------------------------------------------------------------
  // Character portraits (expressions: neutral | smug | angry | worried)
  // ---------------------------------------------------------------------------
  ART.character = (who, expr, size) => {
    size = size || 64;
    expr = expr || 'neutral';
    const mouth = { neutral: 'M40 70 H60', smug: 'M40 69 Q52 76 62 66', angry: 'M40 73 Q50 66 60 73', worried: 'M40 72 Q50 68 60 72' }[expr];
    const brows = { neutral: 'M34 44 H46 M54 44 H66', smug: 'M34 45 L46 42 M54 41 L66 44', angry: 'M34 41 L46 47 M54 47 L66 41', worried: 'M34 46 L46 41 M54 41 L66 46' }[expr];
    const base = (skin, extra, bg) => `<svg class="char" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="${bg}"/><path d="M14 100 Q16 78 50 76 Q84 78 86 100 Z" fill="${INK}" opacity=".85"/>
      <ellipse cx="50" cy="52" rx="22" ry="26" fill="${skin}" stroke="${INK}" stroke-width="2.5"/>
      <circle cx="42" cy="53" r="2.6" fill="${INK}"/><circle cx="58" cy="53" r="2.6" fill="${INK}"/>
      <path d="${brows}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="${mouth}" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>${extra}</svg>`;
    switch (who) {
      case 'commissioner': return base('#f0c9a8', '<path d="M28 40 Q50 18 72 40" fill="none" stroke="#999" stroke-width="3"/><circle cx="42" cy="53" r="7" fill="none" stroke="#333" stroke-width="2"/><circle cx="58" cy="53" r="7" fill="none" stroke="#333" stroke-width="2"/><path d="M49 53 h2" stroke="#333" stroke-width="2"/><path d="M38 64 Q50 60 62 64 Q56 67 50 64 Q44 67 38 64" fill="#9a9a9a"/><path d="M40 96 L50 80 L60 96" fill="#7a1f1a"/>', '#d9d2c2');
      case 'coach': return base('#d9a37a', '<path d="M26 40 Q50 14 74 40 L80 42 H26 Z" fill="#b8241b" stroke="#1f1b16" stroke-width="2"/><path d="M30 60 Q50 92 70 60" fill="none" stroke="#777" stroke-width="5" stroke-dasharray="1 3"/>', '#e8dcc0');
      case 'rival': return base('#f2cfae', '<path d="M27 42 Q30 20 52 22 Q74 24 73 42 Q64 30 44 33 Z" fill="#2a2a2a"/><rect x="34" y="49" width="13" height="8" rx="2" fill="#111"/><rect x="53" y="49" width="13" height="8" rx="2" fill="#111"/><path d="M47 52 h6" stroke="#111" stroke-width="2"/><path d="M42 96 L50 80 L58 96" fill="#23508e"/>', '#cfd8e6');
      case 'kessler': return base('#e7b892', '<path d="M22 40 H78 L70 34 Q50 16 30 34 Z" fill="#4a3a2a" stroke="#1f1b16" stroke-width="2"/><rect x="62" y="34" width="10" height="6" fill="#f4f2ec" stroke="#1f1b16"/><path d="M34 64 h4" stroke="#1f1b16" stroke-width="2"/>', '#e9e6dd');
      case 'ump': return base('#e0ac82', '<rect x="30" y="42" width="40" height="34" rx="9" fill="none" stroke="#222" stroke-width="3"/><path d="M30 54 H70 M30 64 H70 M44 42 V76 M56 42 V76" stroke="#222" stroke-width="2"/><path d="M26 40 Q50 18 74 40 Z" fill="#1f1b16"/>', '#d5d9de');
      case 'owner': return base('#f1c9a5', '<path d="M24 34 H76 V28 H64 V12 H36 V28 H24 Z" fill="#1f1b16"/><path d="M40 96 L50 80 L60 96" fill="#e3ae2a"/><circle cx="66" cy="66" r="3" fill="#e3ae2a"/>', '#efe1c0');
      default: return base('#e0ac82', '<path d="M26 40 Q50 16 74 40 Z" fill="#1f1b16"/>', '#e8dcc0');
    }
  };
  ART.speakerFor = type => ({ hearing: ['commissioner', 'angry'], hearing2: ['commissioner', 'smug'], story: ['coach', 'neutral'], storyEnd: ['coach', 'smug'],
    draft: ['coach', 'smug'], presser: ['kessler', 'neutral'], unlock: ['coach', 'neutral'], identity: ['coach', 'smug'], crisis: ['owner', 'worried'],
    dynasty: ['owner', 'angry'], deadline: ['rival', 'smug'], allstar: ['kessler', 'smug'], tradeDemand: ['coach', 'worried'] })[type] || ['coach', 'neutral'];

  // ---------------------------------------------------------------------------
  // Team crests and skylines
  // ---------------------------------------------------------------------------
  const SECOND = { pilgrims: '#f4f2ec', lumberjacks: '#1f1b16', senators: '#f4f2ec', crabs: '#1f1b16', mirage: '#f4f2ec', gators: '#f2c34e', monks: '#f2c34e' };
  const PATTERN = { pilgrims: 'stripe', lumberjacks: 'plaid', senators: 'pin', crabs: 'wave', mirage: 'sun', gators: 'scale', monks: 'plain' };
  ART.crest = (t, size) => {
    size = size || 40;
    const p = id('cr'), sec = SECOND[t.id] || '#f3ecd9', pat = PATTERN[t.id] || 'pin';
    const patDef = {
      stripe: `<pattern id="${p}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${t.color}"/><rect width="4" height="10" fill="${sec}" opacity=".35"/></pattern>`,
      plaid: `<pattern id="${p}" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${t.color}"/><path d="M0 6 H12 M6 0 V12" stroke="${sec}" stroke-width="2" opacity=".5"/></pattern>`,
      pin: `<pattern id="${p}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${t.color}"/><path d="M4 0 V8" stroke="${sec}" stroke-width=".8" opacity=".6"/></pattern>`,
      wave: `<pattern id="${p}" width="14" height="8" patternUnits="userSpaceOnUse"><rect width="14" height="8" fill="${t.color}"/><path d="M0 4 Q3.5 0 7 4 T14 4" stroke="${sec}" fill="none" stroke-width="1.4" opacity=".55"/></pattern>`,
      sun: `<pattern id="${p}" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="${t.color}"/><circle cx="10" cy="10" r="3" fill="${sec}" opacity=".5"/></pattern>`,
      scale: `<pattern id="${p}" width="10" height="8" patternUnits="userSpaceOnUse"><rect width="10" height="8" fill="${t.color}"/><path d="M0 8 Q5 0 10 8" stroke="${sec}" fill="none" opacity=".5"/></pattern>`,
      plain: `<pattern id="${p}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${t.color}"/></pattern>`
    }[pat];
    const init = (t.name || '?').slice(0, 1).toUpperCase() + (t.city || '?').slice(0, 1).toUpperCase();
    return `<svg class="crest" viewBox="0 0 100 112" width="${size}" height="${size * 1.12}" aria-label="${t.city} ${t.name} crest"><defs>${patDef}</defs>
      <path d="M50 4 L92 16 V58 Q92 92 50 108 Q8 92 8 58 V16 Z" fill="url(#${p})" stroke="#1f1b16" stroke-width="5"/>
      <path d="M50 14 L82 23 V57 Q82 84 50 97 Q18 84 18 57 V23 Z" fill="none" stroke="${sec}" stroke-width="3"/>
      <text x="50" y="70" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="36" fill="#f8f1df" stroke="#1f1b16" stroke-width="1.5" paint-order="stroke">${init}</text></svg>`;
  };
  ART.skyline = t => {
    const seed = [...(t.id || 'x')].reduce((a, c) => a + c.charCodeAt(0), 0);
    let x = 0, out = '';
    while (x < 600) {
      const w = 18 + ((seed * (x + 7)) % 40), h = 20 + ((seed * (x + 13)) % 70);
      out += `<rect x="${x}" y="${100 - h}" width="${w}" height="${h}" fill="#1f1b16" opacity="${.55 + ((x * seed) % 40) / 100}"/>`;
      if (t.id === 'senators' && x % 120 < 20) out += `<path d="M${x} ${100 - h} l${w / 2} -18 l${w / 2} 18 Z" fill="#1f1b16"/>`;
      if (t.id === 'lumberjacks' && x % 90 < 18) out += `<path d="M${x + w / 2} ${100 - h - 26} l12 26 h-24 Z" fill="#163a25"/>`;
      x += w + 2;
    }
    return `<svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true"><rect width="600" height="100" fill="${t.color}" opacity=".18"/>${out}</svg>`;
  };

  // ---------------------------------------------------------------------------
  // Title hero: a ballpark at dusk
  // ---------------------------------------------------------------------------
  ART.titleHero = () => {
    const sky = id('sky'), glow = id('gl');
    const crowd = Array.from({ length: 220 }, (_, i) => `<rect x="${(i * 53) % 1200}" y="${188 + ((i * 17) % 28)}" width="3" height="3" fill="${['#f4e4c0', '#b8241b', '#e3ae2a', '#6b5a7c'][i % 4]}" opacity=".7"/>`).join('');
    const tower = x => `<g><rect x="${x}" y="40" width="6" height="160" fill="#1b1424"/><rect x="${x - 26}" y="30" width="58" height="22" fill="#1b1424"/>
      ${Array.from({ length: 10 }, (_, i) => `<circle cx="${x - 20 + (i % 5) * 11.5}" cy="${36 + Math.floor(i / 5) * 9}" r="3.4" fill="#fff6d0"/>`).join('')}
      <path d="M${x + 3} 52 L${x - 140} 300 L${x + 146} 300 Z" fill="url(#${glow})" opacity=".18"/></g>`;
    return `<svg viewBox="0 0 1200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="${sky}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241c3a"/><stop offset=".55" stop-color="#7d3b4f"/><stop offset="1" stop-color="#e88a4a"/></linearGradient>
      <linearGradient id="${glow}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d0"/><stop offset="1" stop-color="#fff6d0" stop-opacity="0"/></linearGradient></defs>
      <rect width="1200" height="300" fill="url(#${sky})"/>
      <circle cx="960" cy="168" r="44" fill="#f7c66b" opacity=".85"/>
      ${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97) % 1200}" cy="${(i * 31) % 90}" r="${i % 3 ? .8 : 1.4}" fill="#fff" opacity=".7"/>`).join('')}
      <path d="M0 180 Q600 140 1200 180 V230 H0 Z" fill="#2a1f30"/>${crowd}
      <path d="M0 225 Q600 200 1200 225 V300 H0 Z" fill="#1d4a2c"/>
      <path d="M440 300 L600 236 L760 300 Z" fill="#a8764a" opacity=".9"/>
      ${tower(150)}${tower(1050)}
    </svg>`;
  };

  // ---------------------------------------------------------------------------
  // End screens
  // ---------------------------------------------------------------------------
  // (the parade and the fired desk: see art3.js)

  // ---------------------------------------------------------------------------
  // The desk diorama (front office). Objects are clickable (data-act).
  // ---------------------------------------------------------------------------
  ART.desk = st => {
    st = st || {};
    const hot = (act, extra, label, body) => `<g class="hot" data-act="${act}" ${extra || ''} tabindex="0" role="button" aria-label="${label}">${body}<title>${label}</title></g>`;
    return `<svg viewBox="0 0 1000 150" preserveAspectRatio="xMidYMid slice" aria-label="Your desk">
      <defs><linearGradient id="dk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5636"/><stop offset="1" stop-color="#4e3420"/></linearGradient></defs>
      <rect width="1000" height="150" fill="url(#dk)"/>${Array.from({ length: 9 }, (_, i) => `<path d="M0 ${10 + i * 16} Q500 ${4 + i * 16} 1000 ${12 + i * 16}" stroke="#3e2816" stroke-width="1" opacity=".35" fill="none"/>`).join('')}
      ${hot('tab', 'data-tab="notebook"', 'Open the notebook', `<g transform="translate(40 26) rotate(-4)"><rect width="150" height="104" rx="3" fill="#2a1d15"/><rect x="8" y="6" width="134" height="92" fill="#f2ead7"/><rect x="74" y="6" width="2" height="92" fill="#c9b48c"/>
        ${Array.from({ length: 7 }, (_, i) => `<path d="M14 ${20 + i * 11} H68 M82 ${20 + i * 11} H136" stroke="#bcd0e4"/>`).join('')}<path d="M18 30 q14 -8 26 0 t24 0" stroke="#b8241b" stroke-width="2" fill="none"/><text x="86" y="40" font-family="Permanent Marker" font-size="11" fill="#b8241b">RULES</text></g>`)}
      ${hot('briefing', '', st.events ? `The phone is ringing: ${st.events} item${st.events > 1 ? 's' : ''} waiting` : 'The phone (no messages)', `<g transform="translate(240 50)" class="${st.events ? 'ring' : ''}"><rect x="0" y="34" width="96" height="44" rx="10" fill="#1f1b16"/><path d="M4 30 Q48 -6 92 30 L84 42 Q48 22 12 42 Z" fill="#b8241b" stroke="#1f1b16" stroke-width="3"/>
        <circle cx="48" cy="56" r="13" fill="#e9e1cf"/>${Array.from({ length: 8 }, (_, i) => `<circle cx="${48 + 9 * Math.cos(i * .78)}" cy="${56 + 9 * Math.sin(i * .78)}" r="2" fill="#1f1b16"/>`).join('')}${st.events ? `<circle cx="92" cy="22" r="11" fill="#e3ae2a" stroke="#1f1b16" stroke-width="2"/><text x="92" y="27" text-anchor="middle" font-family="IBM Plex Sans" font-weight="700" font-size="13" fill="#1f1b16">${st.events}</text>` : ''}</g>`)}
      ${hot('papers', '', 'Read the newspaper', `<g transform="translate(380 36) rotate(3)"><rect width="150" height="96" fill="#f4f2ec" stroke="#8a8578"/><rect x="8" y="8" width="134" height="14" fill="#1f1b16"/><text x="75" y="19" text-anchor="middle" font-family="Georgia" font-weight="900" font-size="10" fill="#f4f2ec">THE DAILY BOX SCORE</text>
        <rect x="8" y="28" width="60" height="44" fill="#c9c4b8"/><path d="M76 32 H142 M76 40 H142 M76 48 H130 M76 56 H142 M76 64 H120 M8 80 H142 M8 88 H110" stroke="#8a8578" stroke-width="2"/></g>`)}
      ${hot('tab', 'data-tab="league"', 'The corkboard: standings and rivals', `<g transform="translate(570 18)"><rect width="170" height="116" fill="#b98b5a" stroke="#6b4a2e" stroke-width="7"/><rect x="18" y="18" width="50" height="38" fill="#f4f2ec" transform="rotate(-4 43 37)"/><rect x="88" y="28" width="56" height="42" fill="#fff7a8" transform="rotate(5 116 49)"/><rect x="34" y="70" width="60" height="32" fill="#f4f2ec" transform="rotate(3 64 86)"/>
        <path d="M43 22 L116 34 L64 74" stroke="#c0281e" stroke-width="2" fill="none"/><circle cx="43" cy="22" r="4" fill="#c0281e"/><circle cx="116" cy="34" r="4" fill="#234e9c"/><circle cx="64" cy="74" r="4" fill="#c0281e"/></g>`)}
      ${hot('fax', '', st.notices ? `The fax machine: ${st.notices} league notice${st.notices > 1 ? 's' : ''}` : 'The fax machine (quiet)', `<g transform="translate(780 52)"><rect width="110" height="70" rx="6" fill="#d8d2c4" stroke="#1f1b16" stroke-width="3"/><rect x="14" y="-16" width="82" height="${st.notices ? 34 : 18}" fill="#fff" stroke="#8a8578"/>${st.notices ? '<path d="M24 -6 H86 M24 2 H74 M24 10 H80" stroke="#1f1b16" stroke-width="2"/>' : ''}<rect x="14" y="40" width="40" height="16" fill="#1f1b16"/><circle cx="80" cy="48" r="7" fill="${st.notices ? '#b8241b' : '#6a6a6a'}"/></g>`)}
      ${hot('settings', '', 'Settings (coffee mug)', `<g transform="translate(910 70)"><rect width="46" height="56" rx="6" fill="#f4f2ec" stroke="#1f1b16" stroke-width="3"/><path d="M46 14 q20 0 18 18 q-2 14 -18 12" fill="none" stroke="#1f1b16" stroke-width="5"/><ellipse cx="23" cy="6" rx="20" ry="5" fill="#4a2e1a"/><text x="23" y="38" text-anchor="middle" font-family="Permanent Marker" font-size="9" fill="#b8241b">#1 GM</text></g>`)}
    </svg>`;
  };

  // ---------------------------------------------------------------------------
  // Gauges, thermometer, sparklines, splatter, mode icons
  // ---------------------------------------------------------------------------
  ART.gauge = (ire, comp, size) => {
    size = size || 180;
    const a = -120 + Math.min(100, Math.max(0, ire)) * 2.4;
    const rad = deg => (deg - 90) * Math.PI / 180;
    const pt = (r, deg) => `${100 + r * Math.cos(rad(deg))} ${100 + r * Math.sin(rad(deg))}`;
    const ticks = Array.from({ length: 11 }, (_, i) => { const d = -120 + i * 24; return `<path d="M${pt(70, d)} L${pt(80, d)}" stroke="#1f1b16" stroke-width="${i % 5 ? 2 : 3.5}"/>`; }).join('');
    const cracks = comp < 50 ? `<path d="M70 50 l14 18 l-6 12 l16 10" stroke="#1f1b16" stroke-width="1.4" fill="none" opacity="${(50 - comp) / 50}"/><path d="M140 60 l-12 14 l8 10" stroke="#1f1b16" stroke-width="1.2" fill="none" opacity="${Math.max(0, (35 - comp) / 35)}"/>` : '';
    const steam = ire > 80 ? '<g class="steam-g"><path d="M80 18 q-8 -10 0 -18" stroke="#9a9a9a" stroke-width="4" fill="none"/><path d="M120 18 q8 -10 0 -18" stroke="#9a9a9a" stroke-width="4" fill="none"/></g>' : '';
    return `<svg class="gauge" viewBox="0 4 200 196" width="${size}" height="${size * .98}" role="img" aria-label="Ire gauge at ${Math.round(ire)}">
      ${steam}<circle cx="100" cy="100" r="90" fill="#e9e1cf" stroke="#1f1b16" stroke-width="6"/><circle cx="100" cy="100" r="82" fill="#fffaf0"/>
      <path d="M${pt(76, 60)} A76 76 0 0 1 ${pt(76, 120)}" stroke="#b8241b" stroke-width="10" fill="none"/>
      <path d="M${pt(76, 12)} A76 76 0 0 1 ${pt(76, 60)}" stroke="#e3ae2a" stroke-width="10" fill="none"/>
      ${ticks}<text x="100" y="78" text-anchor="middle" font-family="Special Elite" font-size="13" fill="#5b5246">IRE</text>
      <text x="100" y="134" text-anchor="middle" font-family="Playfair Display, Georgia" font-weight="900" font-size="22" fill="#1f1b16">${Math.round(ire)}</text>
      <g style="transform:rotate(${a}deg);transform-origin:100px 100px;transition:transform .6s cubic-bezier(.3,1.6,.5,1)"><path d="M97 100 L100 30 L103 100 Z" fill="#b8241b"/></g><circle cx="100" cy="100" r="8" fill="#1f1b16"/>
      ${cracks}<path d="M28 58 Q100 0 172 58" stroke="#fff" stroke-width="6" fill="none" opacity=".35"/></svg>`;
  };
  ART.thermo = heat => {
    const h = Math.min(100, Math.max(0, heat));
    const y = 112 - h;
    return `<svg viewBox="0 0 44 140" width="34" height="108" role="img" aria-label="League heat ${Math.round(heat)}">
      <rect x="15" y="8" width="14" height="108" rx="7" fill="#fffaf0" stroke="#1f1b16" stroke-width="2.5"/>
      <rect x="19" y="${y + 4}" width="6" height="${112 - y}" fill="${heat >= 100 ? '#b8241b' : heat >= 60 ? '#d6451f' : '#e3ae2a'}"/>
      <circle cx="22" cy="124" r="12" fill="${heat >= 60 ? '#b8241b' : '#e3ae2a'}" stroke="#1f1b16" stroke-width="2.5"/>
      <path d="M29 52 h6 M29 72 h6 M29 12 h6" stroke="#1f1b16" stroke-width="2"/><text x="36" y="55" font-size="8" font-family="IBM Plex Sans" fill="#5b5246">60</text></svg>`;
  };
  ART.spark = (vals, w, h, color) => {
    w = w || 70; h = h || 18;
    if (!vals || vals.length < 2) return '';
    const max = Math.max(...vals, 1), min = Math.min(...vals, 0);
    const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * (w - 4) + 2},${h - 2 - ((v - min) / (max - min || 1)) * (h - 4)}`).join(' ');
    const last = pts.split(' ').pop().split(',');
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color || '#b8241b'}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${last[0]}" cy="${last[1]}" r="2.5" fill="${color || '#b8241b'}"/></svg>`;
  };
  ART.splat = () => `<svg class="splat" viewBox="0 0 360 200" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => { const a = i * .39, r = 70 + (i * 37) % 60; return `<circle cx="${180 + Math.cos(a) * r * 1.4}" cy="${100 + Math.sin(a) * r * .55}" r="${2 + (i * 7) % 7}" fill="#b8241b" opacity=".7"/>`; }).join('')}</svg>`;
  ART.modeIcon = kind => {
    const p = { career: '<rect x="6" y="5" width="20" height="24" rx="2"/><path d="M10 11 H22 M10 16 H22 M10 21 H17"/>', story: '<path d="M4 7 Q10 4 16 8 Q22 4 28 7 V26 Q22 23 16 27 Q10 23 4 26 Z"/><path d="M16 8 V27"/>',
      exhibition: '<path d="M18 3 L8 18 H16 L14 29 L24 13 H16 Z" fill="currentColor"/>', daily: '<rect x="5" y="7" width="22" height="20" rx="2"/><path d="M5 13 H27 M11 4 V9 M21 4 V9"/><circle cx="16" cy="20" r="2.5" fill="currentColor"/>',
      code: '<path d="M11 9 L5 16 L11 23 M21 9 L27 16 L21 23 M18 6 L14 26"/>', import: '<path d="M16 4 V20 M10 14 L16 20 L22 14 M6 24 V28 H26 V24"/>', settings: '<circle cx="16" cy="16" r="4"/><path d="M16 3 V8 M16 24 V29 M3 16 H8 M24 16 H29 M7 7 L10.5 10.5 M21.5 21.5 L25 25 M25 7 L21.5 10.5 M10.5 21.5 L7 25"/>' }[kind] || '';
    return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  };

  // ---------------------------------------------------------------------------
  // Celebration effects (DOM): ticker tape, pink slip, count-up numbers
  // ---------------------------------------------------------------------------
  ART.confetti = () => {
    if (typeof document === 'undefined' || !document.body || (UW.FX && UW.FX.reducedMotion)) return;
    const c = document.createElement('div');
    c.className = 'confetti';
    c.innerHTML = Array.from({ length: 120 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${['#b8241b', '#e3ae2a', '#23508e', '#f4f2ec', '#1f6a3c'][i % 5]};animation-duration:${2.4 + (i % 7) * .35}s;animation-delay:${(i % 13) * .12}s;transform:rotate(${i * 29}deg)"></i>`).join('');
    document.body.appendChild(c);
    setTimeout(() => c.remove && c.remove(), 6000);
  };
  ART.pinkSlip = team => {
    if (typeof document === 'undefined' || !document.body) return;
    const s = document.createElement('div');
    s.className = 'pinkslip';
    s.innerHTML = `<b>NOTICE OF TERMINATION</b><br><br>To: General Manager, ${String(team || '').replace(/[<>&"]/g, '')}<br>Effective: immediately.<br>Reason: "the notebook."<br><br>— The Owner`;
    document.body.appendChild(s);
    setTimeout(() => s.remove && s.remove(), 7000);
  };
  ART.countUp = root => {
    if (!root || !root.querySelectorAll || (UW.FX && UW.FX.reducedMotion)) return;
    root.querySelectorAll('[data-count]').forEach(el => {
      const to = parseFloat(el.dataset.count), from = parseFloat(el.dataset.from || '0') || 0, money = el.dataset.fmt === 'money';
      const shown = el.textContent, dec = money ? 2 : Math.max((el.dataset.count.split('.')[1] || '').length, (shown.split('.')[1] || '').replace(/\D/g, '').length);
      if (!isFinite(to) || to === from || (to === 0 && !el.dataset.from)) return;
      const fmt = v => money ? (v < 0 ? '−' : '') + '$' + Math.abs(v).toFixed(2) + 'M' : v.toFixed(dec);
      const t0 = performance.now(), dur = 700;
      const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = k < 1 ? fmt(from + (to - from) * e) : shown; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  };
})();
