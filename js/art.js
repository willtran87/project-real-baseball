// Unwritten — illustration library. Everything is procedural SVG (no image files).
// Two-tone halftone for "photos", flat ink for icons and props. See docs/ART_DIRECTION.md.
var UW = globalThis.UW = globalThis.UW || {};

(function () {
  const ART = UW.ART = {};
  let uid = 0;
  const id = p => `${p}${++uid}`;
  const INK = '#1f1b16';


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

  // (newspaper photos: see art2.js)
  ART.photoFor = (events, rep) => {
    const has = t => (events || []).some(e => e.type === t);
    if (has('brawl')) { const b = events.find(e => e.type === 'brawl'); return ['brawl', b.inn ? `Benches clear in the ${UW.util.ordinal(b.inn)}.` : 'Benches clear.']; }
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
    const mouth = { neutral: 'M40 70 H60', smug: 'M40 69 Q52 76 62 66', angry: 'M40 73 Q50 66 60 73', worried: 'M40 72 Q50 68 60 72' }[expr = ['neutral', 'smug', 'angry', 'worried'].includes(expr) ? expr : expr === 'rage' ? 'angry' : 'neutral']; // never a face with no mouth
    const brows = { neutral: 'M34 44 H46 M54 44 H66', smug: 'M34 45 L46 42 M54 41 L66 44', angry: 'M34 41 L46 47 M54 47 L66 41', worried: 'M34 46 L46 41 M54 41 L66 46' }[expr];
    const HEAD = 'M28 48 C28 32 37 25 50 25 C63 25 72 32 72 48 C72 58 69.5 66 63 73 Q57 79 50 79 Q43 79 37 73 C30.5 66 28 58 28 48Z';
    // under: hair behind the head; over: hair, hat, glasses; low: a mustache or stubble, under the mouth line
    const base = (skin, line, o, bg) => `<svg class="char" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="${bg}"/><path d="M14 100 Q16 78 50 76 Q84 78 86 100 Z" fill="${INK}" opacity=".85"/>
      <path d="M41 68 V84 Q50 93 59 84 V68Z" fill="${skin}" stroke="${INK}" stroke-width="2"/><path d="M42 76 Q50 85 58 76 V71 H42Z" fill="#3a1500" opacity=".26"/>${o.under || ''}
      ${[-1, 1].map(s => `<ellipse cx="${50 + s * 22.5}" cy="54" rx="4.2" ry="6.4" fill="${skin}" stroke="${INK}" stroke-width="2"/><path d="M${50 + s * 23} 51 q${s * 1.8} 3 0 6" stroke="${line}" stroke-width="1.3" fill="none"/>`).join('')}
      <path d="${HEAD}" fill="${skin}" stroke="${INK}" stroke-width="2.5"/><path d="M70.8 48 C70.8 58 68.5 65.5 62.5 72 Q57 77.8 50 77.8 Q61 71 63 60 Q64.5 52 63.5 44Z" fill="#3a1500" opacity=".14"/>${o.low || ''}
      <circle cx="42" cy="53" r="2.7" fill="${INK}"/><circle cx="58" cy="53" r="2.7" fill="${INK}"/><path d="${o.nose || 'M50.5 53 q-5 8.5 1 9.5'}" stroke="${line}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="${brows}" stroke="${o.brow || INK}" stroke-width="3.2" stroke-linecap="round"/><path d="${mouth}" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>${o.over || ''}</svg>`;
    const cap = (f, d, badge) => `<path d="M26 42 C25 21 36 14 50 14 C64 14 75 21 74 42 Q50 31 26 42Z" fill="${f}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 15 V34 M38 17 Q33 27 34 37 M62 17 Q67 27 66 37" stroke="#000" stroke-opacity=".28" stroke-width="1.2" fill="none"/><path d="M23.5 42.5 Q50 27 76.5 42.5 Q79 47.5 73 47 Q50 36.5 27 47 Q21 47.5 23.5 42.5Z" fill="${d}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>${badge || ''}<ellipse cx="50" cy="14" rx="3" ry="1.8" fill="${d}" stroke="${INK}" stroke-width="1.3"/>`;
    const stache = (f, w, y) => `<path d="M50 ${y} Q${50 - w * .5} ${y - 4} ${50 - w} ${y + 5} Q${50 - w * .5} ${y + 5.5} 50 ${y + 3} Q${50 + w * .5} ${y + 5.5} ${50 + w} ${y + 5} Q${50 + w * .5} ${y - 4} 50 ${y}Z" fill="${f}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>`;
    const jaw = (f, op) => `<path d="M29 57 C31 66 34 70.5 37 73 Q43 78 50 78 Q57 78 63 73 C66 70.5 69 66 71 57 Q66 63 60 64 Q50 61 40 64 Q34 63 29 57Z" fill="${f}" opacity="${op}"/>`;
    switch (who) {
      case 'commissioner': return base('#f0c9a8', '#b98560', { brow: '#77736b', nose: 'M50.5 52 q-6 9 1 9.5',
        under: '<path d="M27 50 Q21 36 31 31 L36 44Z M73 50 Q79 36 69 31 L64 44Z" fill="#c9c6bd" stroke="#1f1b16" stroke-width="2" stroke-linejoin="round"/>',
        low: '<path d="M41 34 h18 M43 38 h14" stroke="#b98560" stroke-width="1.3" stroke-linecap="round"/><path d="M36 62 q-3 5 0 9 M64 62 q3 5 0 9" stroke="#b98560" stroke-width="1.5" fill="none"/>',
        over: `<path d="M29 45 Q28 36 34 31 Q31 40 33 46Z M71 45 Q72 36 66 31 Q69 40 67 46Z" fill="#dcd9d0" stroke="${INK}" stroke-width="1.3"/><g fill="#fff" fill-opacity=".28" stroke="#2f2a24" stroke-width="2"><circle cx="42" cy="53" r="7.2"/><circle cx="58" cy="53" r="7.2"/></g><path d="M49 52 q1 -1.5 2 0 M35 52 L28.5 50 M65 52 L71.5 50" stroke="#2f2a24" stroke-width="1.8" fill="none"/>${stache('#dcd9d0', 11, 62.5)}<path d="M50 90 L38 84.5 Q36 90 38 96 Z M50 90 L62 84.5 Q64 90 62 96 Z" fill="#7a1f1a" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><rect x="47" y="87" width="6" height="6.4" rx="1.6" fill="#5c1512" stroke="${INK}" stroke-width="1.4"/>` }, '#d9d2c2');
      case 'coach': return base('#d9a37a', '#9c6440', { nose: 'M46 60 q4.5 4 9 0', low: jaw('#6d6258', .42) + '<path d="M33 60 q4 2 8 .5 M67 60 q-4 2 -8 .5" stroke="#9c6440" stroke-width="1.4" fill="none"/>',
        over: cap('#b8241b', '#8e1a13', '<circle cx="50" cy="26" r="6" fill="#f4ead2"/><text x="50" y="30" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-weight="900" font-size="10.5" fill="#b8241b">D</text>') }, '#e8dcc0');
      case 'rival': return base('#f2cfae', '#c08a62', { nose: 'M50.5 52 q-4 9 1 10',
        over: `<path d="M27 47 C24 26 36 16 52 17 C68 17.5 77 28 73 47 C70 40 67 36 61 34 Q46 37 34 33 Q29 38 27 47Z" fill="#201d1c" stroke="${INK}" stroke-width="2"/><path d="M35 25 Q46 19 60 22 M33 29.5 Q46 24 64 27" stroke="#6b6f7a" stroke-width="1.7" fill="none" stroke-linecap="round"/><path d="M32 48 H48.5 V53 Q47 59.5 40.5 59.5 Q33.5 59.5 32 53Z M51.5 48 H68 V53 Q66.5 59.5 59.5 59.5 Q53 59.5 51.5 53Z M48 49 h4 M32 49 L28 48 M68 49 L72 48" fill="#111" stroke="#111" stroke-width="1.6"/><path d="M35.5 51 l5 -.5 M55 51 l5 -.5" stroke="#fff" stroke-opacity=".65" stroke-width="1.8" stroke-linecap="round"/><path d="M38 82 Q50 91 62 82 L64.5 97 Q50 104 35.5 97Z" fill="#2f3f58" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M37.5 89 Q50 97 63 89" stroke="#54688a" stroke-width="1.6" fill="none"/>` }, '#cfd8e6');
      case 'kessler': return base('#e7b892', '#a8704a', { nose: 'M50.5 52 q-6.5 9.5 1.5 10', brow: '#4a3a2a', low: jaw('#7a6a5c', .3) + '<path d="M34 59 q4 2.5 8 1 M66 59 q-4 2.5 -8 1" stroke="#a8704a" stroke-width="1.5" fill="none"/>',
        under: '<path d="M28 52 Q24 42 30 36 H70 Q76 42 72 52Z" fill="#4a3a2a" stroke="#1f1b16" stroke-width="2"/>',
        over: `<path d="M69 34 L82 21" stroke="#1f1b16" stroke-width="4.2"/><path d="M69 34 L82 21" stroke="#e3ae2a" stroke-width="2.4"/><path d="M31 36 Q29 17 40 13.5 Q50 18 60 13.5 Q71 17 69 36Z" fill="#5d4a35" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/><path d="M30.5 29 Q50 36 69.5 29 L69.5 36 Q50 42 30.5 36Z" fill="#221a12"/><path d="M19 37 Q50 27 81 37 Q83 43 75 42.5 Q50 36 25 42.5 Q17 43 19 37Z" fill="#4c3b29" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><g transform="rotate(9 63 27)"><rect x="54" y="20" width="19" height="12" fill="#f7f3e6" stroke="${INK}" stroke-width="1.3"/><text x="63.5" y="28.8" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-weight="800" font-size="6.2" fill="${INK}">PRESS</text></g>` }, '#e9e6dd');
      case 'ump': return base('#e0ac82', '#a56f48', { over: `${cap('#22262b', '#14171a')}<g fill="none" stroke-linecap="round"><path d="M31 47 Q29 70 41 80 H59 Q71 70 69 47" stroke="#111" stroke-width="5.5"/><path d="M31 47 Q29 70 41 80 H59 Q71 70 69 47" stroke="#767d86" stroke-width="2.6"/><path d="M31 60 H69 M33 69 H67 M50 47 V80" stroke="#111" stroke-width="4.2"/><path d="M31 60 H69 M33 69 H67 M50 47 V80" stroke="#8d959e" stroke-width="1.8"/></g>` }, '#d5d9de');
      case 'owner': return base('#f1c9a5', '#bd8458', { brow: '#8a857b', nose: 'M50.5 52 q-7 10 1.5 10.5', low: '<ellipse cx="36" cy="62" rx="5" ry="3.6" fill="#c2281d" opacity=".2"/><ellipse cx="64" cy="62" rx="5" ry="3.6" fill="#c2281d" opacity=".2"/><path d="M41 76.5 Q50 82 59 76.5" stroke="#bd8458" stroke-width="1.5" fill="none"/>',
        under: '<path d="M28 52 Q23 42 29 34 H71 Q77 42 72 52Z" fill="#cfcac0" stroke="#1f1b16" stroke-width="2"/>',
        over: `<path d="M33 33 L30.5 5 Q50 0 69.5 5 L67 33Z" fill="#24201d" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/><path d="M36 8 L38 25" stroke="#fff" stroke-opacity=".28" stroke-width="3.4" stroke-linecap="round"/><path d="M32 24 Q50 29 68 24 L67 33.5 Q50 38.5 33 33.5Z" fill="#b8241b"/><path d="M20 33 Q50 42 80 33 Q82 38.5 76 40 Q50 46 24 40 Q18 38.5 20 33Z" fill="#24201d" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="58" cy="53" r="7" fill="#fff" fill-opacity=".3" stroke="#c9942a" stroke-width="2.4"/><path d="M65 55 Q71 66 66 80" stroke="#c9942a" stroke-width="1.5" fill="none"/>${stache('#e6e2d8', 12, 62.5)}<path d="M40 97 L50 86 L60 97" fill="#e3ae2a" stroke="${INK}" stroke-width="1.5"/>` }, '#efe1c0');
      default: return base('#e0ac82', '#a56f48', { over: cap('#1f1b16', '#0f0d0b') }, '#e8dcc0');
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
  const esc = s => UW.escHtml(s);
  const safeCol = c => UW.cleanColor(c, '#555555');
  ART.crest = (t, size) => {
    size = size || 40;
    const p = id('cr'), sec = SECOND[t.id] || '#f3ecd9', pat = PATTERN[t.id] || 'pin', col = safeCol(t.color);
    const patDef = {
      stripe: `<pattern id="${p}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${col}"/><rect width="4" height="10" fill="${sec}" opacity=".35"/></pattern>`,
      plaid: `<pattern id="${p}" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${col}"/><path d="M0 6 H12 M6 0 V12" stroke="${sec}" stroke-width="2" opacity=".5"/></pattern>`,
      pin: `<pattern id="${p}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${col}"/><path d="M4 0 V8" stroke="${sec}" stroke-width=".8" opacity=".6"/></pattern>`,
      wave: `<pattern id="${p}" width="14" height="8" patternUnits="userSpaceOnUse"><rect width="14" height="8" fill="${col}"/><path d="M0 4 Q3.5 0 7 4 T14 4" stroke="${sec}" fill="none" stroke-width="1.4" opacity=".55"/></pattern>`,
      sun: `<pattern id="${p}" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="${col}"/><circle cx="10" cy="10" r="3" fill="${sec}" opacity=".5"/></pattern>`,
      scale: `<pattern id="${p}" width="10" height="8" patternUnits="userSpaceOnUse"><rect width="10" height="8" fill="${col}"/><path d="M0 8 Q5 0 10 8" stroke="${sec}" fill="none" opacity=".5"/></pattern>`,
      plain: `<pattern id="${p}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${col}"/></pattern>`
    }[pat];
    const init = esc((t.name || '?').slice(0, 1).toUpperCase() + (t.city || '?').slice(0, 1).toUpperCase());
    return `<svg class="crest" viewBox="0 0 100 112" width="${size}" height="${size * 1.12}" aria-label="${esc(t.city)} ${esc(t.name)} crest"><defs>${patDef}</defs>
      <path d="M50 4 L92 16 V58 Q92 92 50 108 Q8 92 8 58 V16 Z" fill="url(#${p})" stroke="#1f1b16" stroke-width="5"/>
      <path d="M50 14 L82 23 V57 Q82 84 50 97 Q18 84 18 57 V23 Z" fill="none" stroke="${sec}" stroke-width="3"/>
      <text x="50" y="70" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="36" fill="#f8f1df" stroke="#1f1b16" stroke-width="1.5" paint-order="stroke">${init}</text></svg>`;
  };
  // Tonight's banner: their town around first pitch. Far roofs, nearer blocks with some lights on, the
  // one landmark the town is known for, and the ballpark. Colors come from CSS (.sk-*), so night mode
  // is a real night. Deterministic per team.
  const rnd01 = (seed, i) => { let h = Math.imul(seed ^ (i + 0x9e37), 2654435761) >>> 0; h ^= h >>> 15; return ((Math.imul(h, 2246822519) >>> 0) % 10000) / 10000; };
  const tri = (x, y, w, h) => `M${x} ${y} l${w / 2} ${h} h${-w}Z`;
  const LANDMARK = {
    pilgrims: [.75, '<path class="sk-mark" d="M560 90 V52 L590 38 L620 52 V90Z M620 90 V30 H646 V90Z M616 30 H650 L633 -4Z"/><path class="sk-lit" d="M628 38 h10 v12 h-10Z M584 58 h12 v16 h-12Z"/><path class="sk-line" d="M633 -4 V-12 M628 -8 H639"/>'],
    lumberjacks: [.3, `<path class="sk-mark" d="${Array.from({ length: 17 }, (_, i) => { const x = 440 + i * 21, h = 34 + (i * 29) % 26; return tri(x, 90 - h, 20, h * .5) + tri(x, 90 - h * .72, 27, h * .5) + tri(x, 90 - h * .42, 32, h * .42); }).join('')}"/>`],
    senators: [.6, `<path class="sk-mark" d="M500 90 V60 H700 V90Z M532 60 L600 42 L668 60Z M566 44 V32 H634 V44Z M570 32 Q572 6 600 4 Q628 6 630 32Z M596 4 V-6 H604 V4Z"/><path class="sk-slit" d="${Array.from({ length: 13 }, (_, i) => `M${508 + i * 15} 65 V90`).join('')}"/>`],
    crabs: [.6, '<path class="sk-mark" d="M588 90 L593 28 H609 L614 90Z M588 28 H614 V23 H588Z M593 23 V13 H609 V23Z M591 13 L601 4 L611 13Z"/><path class="sk-beam" d="M609 18 L800 2 V34Z"/><path class="sk-lit" d="M595 14.500 h12 v7 h-12Z"/><path class="sk-slit" d="M591 48 H611 M590 64 H613"/><path class="sk-mark" d="M470 82 h46 l-7 8 h-32Z M492 80 V46 L518 78Z M489 80 V52 L472 78Z"/>'],
    mirage: [.25, '<path class="sk-mark" d="M330 90 L372 44 H470 L520 90Z M640 90 L676 34 H752 L812 90Z M566 90 V44 q0 -7 6 -7 q6 0 6 7 V60 h7 V50 q0 -4 4 -4 q4 0 4 4 V68 h-15 V90Z M566 72 h-14 V56 q0 -4 4 -4 q4 0 4 4 V64 h6Z"/><path class="sk-slit" d="M362 56 H482 M346 72 H500 M668 48 H766 M654 66 H788"/>'],
    gators: [.35, `<g class="sk-mark">${[[520, 20], [566, 34], [640, 12], [690, 30]].map(([x, y]) => `<path d="M${x - 2} 90 Q${x + 4} ${y + 30} ${x} ${y} h4 Q${x + 9} ${y + 30} ${x + 4} 90Z"/>${[-160, -125, -55, -20, 15, 195].map(a => `<path transform="translate(${x + 2} ${y}) rotate(${a})" d="M0 0 Q14 -8 28 5 Q13 0 0 3Z"/>`).join('')}`).join('')}</g>`],
    monks: [.5, '<path class="sk-mark" d="M556 90 V46 H576 V90Z M552 46 H580 L566 24Z M576 90 V58 H640 V90Z M640 90 V22 H668 V90Z M634 22 H674 L654 -6Z"/><path class="sk-lit" d="M647 32 q7 -9 14 0 v12 h-14Z M561 54 q5 -6 10 0 v8 h-10Z"/><path class="sk-slit" d="M586 68 q5 -7 10 0 V90 M604 68 q5 -7 10 0 V90 M622 68 q5 -7 10 0 V90"/>'],
    home: [.7, `<g class="sk-mark">${[[540, 1], [660, .86]].map(([x, k]) => `<path transform="translate(${x} 90) scale(${k})" d="M0 0 L10 -70 H16 L26 0 H20 L17 -22 H9 L6 0Z M-34 -70 H72 V-64 H-34Z M10 -70 L13 -90 L16 -70Z M-34 -70 V-52 H-28 V-70Z"/><path class="sk-line" transform="translate(${x} 90) scale(${k})" d="M13 -89 L-30 -69 M13 -89 L68 -69 M58 -64 V-34"/>`).join('')}</g>`]
  };
  ART.skyline = t => {
    const tid = t.id || 'x', seed = [...tid].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), [dense, mark] = LANDMARK[tid] || LANDMARK.home;
    const g = id('sk'), flat = tid === 'mirage' || tid === 'gators' || tid === 'lumberjacks';
    let far = 'M0 90', near = '', lit = '', x = 0, i = 0;
    while (x < 1200) { const w = 26 + rnd01(seed, i) * 46, h = 16 + rnd01(seed, i + 500) * (flat ? 14 : 38); far += ` V${(90 - h).toFixed(1)} h${w.toFixed(1)}`; x += w; i++; }
    far += ' V90Z'; x = -8; i = 0;
    while (x < 1200) {
      const w = 24 + rnd01(seed, i + 60) * 34, mid = x > 420 && x < 800, park = x > 850 && x < 1110;
      const h = (mid || flat ? 10 : 18) + rnd01(seed, i + 90) * (mid ? 12 : flat ? 12 : 36);
      if (!park && rnd01(seed, i + 7) < dense) {
        near += `M${x.toFixed(1)} 90 v${-h.toFixed(1)} h${w.toFixed(1)} V90Z`;
        const roof = rnd01(seed, i + 33);
        if (roof > .8) near += `M${(x + w * .6).toFixed(1)} ${(90 - h).toFixed(1)} v-9 h2 v9Z`; else if (roof > .6 && h > 24) near += `M${(x + 5).toFixed(1)} ${(90 - h).toFixed(1)} v-5 h10 v5Z`;
        for (let r = 0; r < Math.floor((h - 6) / 7); r++) for (let k = 0; k < Math.floor((w - 6) / 6.5); k++) if (rnd01(seed, i * 97 + r * 13 + k) > .62) lit += `M${(x + 5 + k * 6.5).toFixed(1)} ${(90 - h + 6 + r * 7).toFixed(1)}h2.600v3.400h-2.600Z`;
      }
      x += w + 2 + rnd01(seed, i + 41) * 16; i++;
    }
    const rack = (px, py) => `<circle class="sk-halo" cx="${px}" cy="${py}" r="26" fill="url(#${g}h)"/><path class="sk-mark" d="M${px - 1.5} ${py} h3 V90 h-3Z M${px - 13} ${py - 6} h26 v11 h-26Z"/>${[0, 1, 2, 3, 4].map(k => `<circle class="sk-bulb" cx="${px - 9.6 + k * 4.8}" cy="${py - 2.8}" r="1.500"/><circle class="sk-bulb" cx="${px - 9.6 + k * 4.8}" cy="${py + 1.8}" r="1.500"/>`).join('')}`;
    return `<svg viewBox="0 0 1200 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sk-top"/><stop offset="1" class="sk-low"/></linearGradient><radialGradient id="${g}h"><stop offset="0" stop-color="#fff3c4" stop-opacity=".8"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient></defs>
      <rect y="-60" width="1200" height="150" fill="url(#${g})"/><rect y="-60" width="1200" height="150" fill="${safeCol(t.color)}" opacity=".13"/>
      <path class="sk-far" d="${far}"/><path class="sk-near" d="${near}"/><path class="sk-lit" d="${lit}"/>${mark}
      ${rack(884, 26)}${rack(1076, 26)}<path class="sk-mark" d="M848 90 V66 Q980 44 1112 66 V90Z"/><path class="sk-line" d="M848 72 Q980 50 1112 72"/><path class="sk-lit" d="${Array.from({ length: 21 }, (_, k) => { const q = (k + .5) / 21, bx = 848 + q * 264; return `M${bx.toFixed(1)} ${(79 - Math.sin(q * Math.PI) * 9).toFixed(1)}h4v5h-4Z`; }).join('')}"/>
    </svg>`;
  };

  // ---------------------------------------------------------------------------
  // Title hero: an empty field under the lights, seen from behind home plate at dusk.
  // The field is laid out in feet and projected, like the broadcast cameras.
  // ---------------------------------------------------------------------------
  ART.titleHero = () => {
    const g = id('th'), W = 1200, H = 380, u = v => v.toFixed(1);
    const P = (a, b) => [600 + 640 * a / (150 + b), 247.5 + 19200 / (150 + b)];
    const poly = pts => 'M' + pts.map(([a, b]) => P(a, b).map(u).join(' ')).join(' L') + 'Z';
    const ring = (a, b, r) => Array.from({ length: 28 }, (_, i) => [a + Math.cos(i / 28 * 6.2832) * r, b + Math.sin(i / 28 * 6.2832) * r]);
    // the outfield wall, and the stands that rise behind it (taller toward the ends, which are nearer)
    const wall = x => 288 + Math.pow((x - 600) / 600, 2) * 26, roof = x => 214 - Math.pow((x - 600) / 600, 2) * 78;
    const curve = (f, from, to) => Array.from({ length: 25 }, (_, i) => { const x = from + (to - from) * i / 24; return `${u(x)} ${u(f(x))}`; }).join(' L');
    // the crowd: ten rows of heads and shoulders, one path per color
    const SHIRTS = ['#d8c9a6', '#b0362c', '#c99a35', '#5d4d70', '#8b7fa0', '#e9dfc6'], crowd = SHIRTS.map(() => '');
    for (let r = 0; r < 11; r++) for (let x = 4 + (r % 2) * 4, i = 0; x < W; i++) {
      const s = 1 + Math.pow((x - 600) / 600, 2) * .45, top = roof(x) + 9, y = top + (wall(x) - 14 - top) * (r + .5) / 11, k = rnd01(r * 131 + 5, i);
      if (k > .16 && r !== 5) crowd[Math.floor(k * 997) % 6] += `M${u(x)} ${u(y)}h${u(2.8 * s)}v${u(2.2 * s)}h${u(-2.8 * s)}ZM${u(x + .7 * s)} ${u(y - 1.7 * s)}h${u(1.4 * s)}v${u(1.7 * s)}h${u(-1.4 * s)}Z`;
      x += 5.4 * s;
    }
    const tower = (x, y, k) => `<circle cx="${x}" cy="${y}" r="${150 * k}" fill="url(#${g}g)"/><path d="M${x - 3 * k} ${y} L${x - 5 * k} 300 H${x + 5 * k} L${x + 3 * k} ${y}Z" fill="#15101f"/><path d="M${x - 34 * k} ${y - 17 * k} h${68 * k} v${34 * k} h${-68 * k}Z" fill="#15101f"/>${Array.from({ length: 15 }, (_, i) => `<circle cx="${u(x + ((i % 5) - 2) * 12.5 * k)}" cy="${u(y + (Math.floor(i / 5) - 1) * 10.4 * k)}" r="${u(4.1 * k)}" fill="#fff8dc"/>`).join('')}`;
    let mow = ''; for (let i = -9; i < 9; i += 2) mow += poly([[i * 30, 20], [i * 30 + 30, 20], [i * 30 + 30, 400], [i * 30, 400]]);
    let mow2 = ''; for (let i = 0; i < 12; i += 2) mow2 += poly([[-420, 130 + i * 26], [420, 130 + i * 26], [420, 156 + i * 26], [-420, 156 + i * 26]]);
    const arc = [[0, -4]].concat(Array.from({ length: 33 }, (_, i) => { const a = 1.253 - 2.506 * i / 32; return [95 * Math.sin(a), 60.5 + 95 * Math.cos(a)]; }));
    const line = s => { const [x0, y0] = P(0, 0), [x1, y1] = P(s * 236, 236); return `M${u(x0 - 2.2)} ${u(y0)} L${u(x1 - .6)} ${u(y1)} h1.200 L${u(x0 + 2.2)} ${u(y0)}Z`; };
    const bag = (a, b) => `<path d="${poly([[a - 2.4, b], [a, b + 2.4], [a + 2.4, b], [a, b - 2.4]])}" fill="#fdf6e0"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="${g}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#171430"/><stop offset=".45" stop-color="#4a2a4e"/><stop offset=".8" stop-color="#a84f45"/><stop offset="1" stop-color="#e39a52"/></linearGradient>
        <radialGradient id="${g}g"><stop offset="0" stop-color="#fff3c4" stop-opacity=".6"/><stop offset=".3" stop-color="#ffe9b0" stop-opacity=".2"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></radialGradient>
        <linearGradient id="${g}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e7a49"/><stop offset="1" stop-color="#1c5231"/></linearGradient>
        <linearGradient id="${g}v" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0b0812" stop-opacity=".55"/><stop offset=".22" stop-color="#0b0812" stop-opacity="0"/><stop offset=".78" stop-color="#0b0812" stop-opacity="0"/><stop offset="1" stop-color="#0b0812" stop-opacity=".55"/></linearGradient>
        <clipPath id="${g}c"><path d="M0 ${H} L${curve(wall, 0, W)} V${H}Z"/></clipPath></defs>
      <rect width="${W}" height="${H}" fill="#171430"/><rect width="${W}" height="250" fill="url(#${g}s)"/>
      ${Array.from({ length: 46 }, (_, i) => `<circle cx="${u(rnd01(3, i) * W)}" cy="${u(rnd01(9, i) * 95)}" r="${i % 5 ? .8 : 1.3}" fill="#fff" opacity="${u(.35 + rnd01(1, i) * .5)}"/>`).join('')}
      <g fill="#f0a25e" opacity=".22">${[[180, 168, 170, 5], [330, 180, 120, 3.5], [905, 160, 190, 5], [760, 184, 110, 3], [1090, 178, 120, 4]].map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/>`).join('')}</g>
      <path d="M300 260 V206 h34 v-14 h26 v20 h30 v-32 h22 v26 h44 v-16 h30 v24 h36 v-38 l12 -16 l12 16 v30 h46 v-20 h34 v28 h40 v-36 h26 v24 h38 v-14 h32 v22 h40 v-26 h28 v34 h34 V260Z" fill="#2a1c3a" opacity=".85"/>
      ${tower(238, 138, .52)}${tower(962, 138, .52)}
      <path d="M0 330 L${curve(roof, 0, W)} V330Z" fill="#241a30"/><path d="M${curve(roof, 0, W)}" fill="none" stroke="#4b3a5c" stroke-width="5"/>
      ${crowd.map((d, i) => `<path d="${d}" fill="${SHIRTS[i]}" opacity=".82"/>`).join('')}
      <path d="M${curve(x => roof(x) + 9 + (wall(x) - 23 - roof(x)) * .5, 0, W)}" fill="none" stroke="#1a1224" stroke-width="7"/><path d="M${curve(x => roof(x) + 6 + (wall(x) - 23 - roof(x)) * .5, 0, W)}" fill="none" stroke="#6d5a80" stroke-width="1.500"/>
      <g clip-path="url(#${g}c)"><rect y="260" width="${W}" height="${H - 260}" fill="url(#${g}f)"/><path d="${mow}" fill="#fff" opacity=".05"/><path d="${mow2}" fill="#04140a" opacity=".1"/>
        <path d="M${curve(x => wall(x) + 4, 0, W)}" fill="none" stroke="#a9744a" stroke-width="9"/>
        <path d="${poly(arc)}" fill="#b5814f"/><path d="${poly([[0, 9], [57.6, 63.6], [0, 121.3], [-57.6, 63.6]])}" fill="#27693f"/>
        <path d="${poly(ring(0, 0, 13))}${poly(ring(0, 60, 9))}${poly(ring(61, 63.6, 9))}${poly(ring(-61, 63.6, 9))}" fill="#b5814f"/><path d="${poly(ring(0, 61.5, 6))}" fill="#c8935f"/>
        <path d="${line(1)}${line(-1)}" fill="#fdf6e0" opacity=".9"/>${bag(63.6, 63.6)}${bag(-63.6, 63.6)}${bag(0, 127.3)}<path d="${poly([[-2, 60.2], [2, 60.2], [2, 61.4], [-2, 61.4]])}" fill="#fdf6e0"/></g>
      <path d="M${curve(x => wall(x) - 6, 0, W)}" fill="none" stroke="#143a25" stroke-width="13"/><path d="M${curve(x => wall(x) - 12.5, 0, W)}" fill="none" stroke="#e3ae2a" stroke-width="2"/>
      ${tower(126, 113, .96)}${tower(1074, 113, .96)}
      <rect width="${W}" height="${H}" fill="url(#${g}v)"/>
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
    const shade = (x, y, w, h) => `<rect x="${x + 4}" y="${y + 6}" width="${w}" height="${h}" rx="4" fill="#000" opacity=".28"/>`; // everything lies flat on the desk, so it casts one short shadow
    return `<svg viewBox="0 0 1000 150" preserveAspectRatio="xMidYMid slice" aria-label="Your desk">
      <defs><linearGradient id="dk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#855d3a"/><stop offset=".5" stop-color="#6c4829"/><stop offset="1" stop-color="#4f341f"/></linearGradient>
        <radialGradient id="dk-lamp" cx=".5" cy="0" r=".75"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".28"/><stop offset="1" stop-color="#ffe2a8" stop-opacity="0"/></radialGradient>
        <pattern id="dk-cork" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#c1935f"/><circle cx="2" cy="3" r=".9" fill="#94683a"/><circle cx="6.500" cy="7" r=".8" fill="#dcb380"/><circle cx="7" cy="2" r=".6" fill="#94683a"/></pattern>
        <pattern id="dk-dot" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#d9d5ca"/><circle cx="1.500" cy="1.500" r=".95" fill="#5b564b"/></pattern></defs>
      <rect width="1000" height="150" fill="url(#dk)"/>
      ${Array.from({ length: 11 }, (_, i) => `<path d="M0 ${6 + i * 13.5} C240 ${1 + i * 13.5 + (i % 3) * 3} 520 ${12 + i * 13.5 - (i % 2) * 6} 1000 ${5 + i * 13.5}" stroke="#3a2412" stroke-width="${i % 3 ? .8 : 1.5}" opacity="${i % 3 ? .28 : .36}" fill="none"/>`).join('')}
      <rect width="1000" height="150" fill="url(#dk-lamp)"/><path d="M0 1.500 H1000" stroke="#c9986a" stroke-width="2" opacity=".45"/>
      ${hot('tab', 'data-tab="notebook"', 'Open the notebook', `<g transform="translate(40 24) rotate(-4)">${shade(0, 0, 152, 108)}<rect width="152" height="108" rx="5" fill="#2f2018"/><rect x="2.500" y="2.500" width="147" height="103" rx="4" fill="none" stroke="#7a5a3c" stroke-width="1" stroke-dasharray="3 2.500"/>
        <path d="M8 8 Q42 3 75 9 V101 Q42 95 8 100Z" fill="#f6eedb"/><path d="M144 8 Q110 3 77 9 V101 Q110 95 144 100Z" fill="#fbf5e6"/><path d="M75 9 Q68 6 62 6 V97 Q70 98 75 101Z" fill="#000" opacity=".1"/><path d="M77 9 Q84 6 90 6 V97 Q82 98 77 101Z" fill="#000" opacity=".08"/>
        ${Array.from({ length: 7 }, (_, i) => `<path d="M12 ${22 + i * 11} Q42 ${18 + i * 11} 71 ${23 + i * 11} M81 ${23 + i * 11} Q110 ${18 + i * 11} 140 ${22 + i * 11}" stroke="#a9c3da" stroke-width="1" fill="none"/>`).join('')}<path d="M20 7 V99 M89 7 V99" stroke="#d14b45" stroke-width="1" opacity=".7"/>
        <text x="94" y="28" font-family="Permanent Marker" font-size="13" fill="#b8241b">RULES</text><path d="M94 41 h34 M94 52 h40 M94 63 h26 M94 74 h36" stroke="#2f2a22" stroke-width="2" stroke-linecap="round" stroke-dasharray="7 3 12 3 5 3"/><path d="M92 63.500 h31" stroke="#b8241b" stroke-width="2.500" stroke-linecap="round"/>
        <path d="M25 32 h38 M25 43 h30 M25 54 h36" stroke="#23508e" stroke-width="2" stroke-linecap="round" stroke-dasharray="9 3 4 3"/><path d="M30 84 q8 -14 16 -2 t18 -6" stroke="#b8241b" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M136 1 v113 l4 -5 l4 5 V1Z" fill="#b8241b"/></g>
        <g transform="translate(196 132) rotate(-24)"><rect x="2" y="3" width="62" height="6" rx="1" fill="#000" opacity=".25"/><rect width="50" height="6" fill="#e3ae2a"/><path d="M0 2 H50" stroke="#fff" stroke-width="1" opacity=".45"/><path d="M50 0 L62 3 L50 6Z" fill="#f0d9b0"/><path d="M58.500 2.100 L62 3 L58.500 3.900Z" fill="#1f1b16"/><rect x="-5" width="5" height="6" fill="#b9bfc4"/><rect x="-11" width="6" height="6" rx="1.500" fill="#d98a86"/></g>`)}
      ${hot('briefing', '', st.events ? `The phone is ringing: ${st.events} item${st.events > 1 ? 's' : ''} waiting` : 'The phone (no messages)', `<g transform="translate(240 46)" class="${st.events ? 'ring' : ''}"><ellipse cx="53" cy="83" rx="56" ry="7" fill="#000" opacity=".3"/><path d="M14 80 Q6 80 8 71 L20 40 Q23 33 31 33 H69 Q77 33 80 40 L92 71 Q94 80 86 80Z" fill="#24201b"/><path d="M22 42 Q25 36 32 36 H68 Q75 36 78 42" stroke="#6a6258" stroke-width="2" fill="none" stroke-linecap="round"/>
        <path d="M32 33 V25 M68 33 V25" stroke="#24201b" stroke-width="7" stroke-linecap="round"/><path d="M4 25 Q4 9 22 9 H78 Q96 9 96 25 Q96 33 87 33 H80 Q73 33 73 25 Q73 21 68 21 H32 Q27 21 27 25 Q27 33 20 33 H13 Q4 33 4 25Z" fill="#b8241b" stroke="#6e120c" stroke-width="1.500"/><path d="M12 17 Q16 12.500 24 12.500 H76" stroke="#ff8f84" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>
        <circle cx="50" cy="58" r="17" fill="#e9e1cf"/><circle cx="50" cy="58" r="17" fill="none" stroke="#0f0d0a" stroke-width="1.500"/>${Array.from({ length: 9 }, (_, i) => `<circle cx="${(50 + 11.6 * Math.cos(i * .6 - 1)).toFixed(1)}" cy="${(58 + 11.6 * Math.sin(i * .6 - 1)).toFixed(1)}" r="2.500" fill="#24201b"/>`).join('')}<circle cx="50" cy="58" r="5.500" fill="#f6efdd" stroke="#8a7f6d" stroke-width="1"/>
        <path d="M6 30 q-13 6 -5 13 t-4 13 t6 12" stroke="#24201b" stroke-width="2.500" fill="none" stroke-linecap="round"/>${st.events ? `<circle cx="94" cy="12" r="11.500" fill="#e3ae2a" stroke="#1f1b16" stroke-width="2"/><text x="94" y="16.800" text-anchor="middle" font-family="IBM Plex Sans" font-weight="700" font-size="13" fill="#1f1b16">${st.events}</text>` : ''}</g>`)}
      ${hot('papers', '', 'Read the newspaper', `<g transform="translate(380 30) rotate(3)">${shade(0, 0, 152, 106)}<rect x="-3" y="4" width="152" height="104" fill="#d8d4c9" transform="rotate(-2.500 76 55)"/><rect width="152" height="106" fill="#f6f4ee"/><path d="M8 7 H144 M8 23.500 H144" stroke="#1f1b16" stroke-width="1"/><text x="76" y="19.500" text-anchor="middle" font-family="Playfair Display" font-weight="900" font-size="12.500" fill="#1f1b16">THE DAILY BOX SCORE</text>
        <path d="M8 31 H132 M8 38 H96" stroke="#1f1b16" stroke-width="4.500"/><rect x="8" y="46" width="62" height="42" fill="url(#dk-dot)"/><path d="M22 88 L34 66 L44 74 L56 58 L62 88Z" fill="#2a2620" opacity=".75"/>
        <path d="M76 48 H107 M76 54 H107 M76 60 H107 M76 66 H107 M76 72 H107 M76 78 H107 M76 84 H98 M113 48 H144 M113 54 H144 M113 60 H144 M113 66 H144 M113 72 H144 M113 78 H138 M8 94 H70 M8 100 H54 M76 94 H107 M76 100 H107 M113 94 H144 M113 100 H130" stroke="#a7a297" stroke-width="2"/><path d="M0 53 H152" stroke="#000" stroke-width="5" opacity=".05"/></g>`)}
      ${hot('tab', 'data-tab="league"', 'The corkboard: standings and rivals', `<g transform="translate(570 16)">${shade(0, 0, 172, 120)}<rect width="172" height="120" rx="2" fill="#5d3c22"/><path d="M0 0 H172 L165 7 H7Z" fill="#8a5f3a"/><path d="M0 120 H172 L165 113 H7Z" fill="#3f2715"/><rect x="7" y="7" width="158" height="106" fill="url(#dk-cork)"/><path d="M7 7 H165 V12 H12 V113 H7Z" fill="#000" opacity=".2"/>
        <g transform="translate(20 20) rotate(-4)"><rect x="2" y="3" width="50" height="38" fill="#000" opacity=".22"/><rect width="50" height="38" fill="#fbf8ef"/><rect x="4" y="4" width="42" height="22" fill="url(#dk-dot)"/><path d="M5 31 H36" stroke="#8a8578" stroke-width="2"/></g>
        <g transform="translate(92 26) rotate(5)"><rect x="2" y="3" width="54" height="42" fill="#000" opacity=".22"/><rect width="54" height="42" fill="#fff3a0"/><path d="M7 11 H44 M7 20 H38 M7 29 H46" stroke="#23508e" stroke-width="2.200" stroke-linecap="round" stroke-dasharray="8 3 5 3"/></g>
        <g transform="translate(34 72) rotate(3)"><rect x="2" y="3" width="60" height="32" fill="#000" opacity=".22"/><rect width="60" height="32" fill="#fbf8ef"/><path d="M6 8 H54 M6 15 H54 M6 22 H40" stroke="#8a8578" stroke-width="2"/></g>
        <path d="M45 23 Q82 38 119 32 Q92 58 64 76" stroke="#c0281e" stroke-width="1.800" fill="none"/>${[[45, 23, '#c0281e'], [119, 32, '#234e9c'], [64, 76, '#c0281e']].map(([x, y, col]) => `<circle cx="${x + 1.5}" cy="${y + 2.5}" r="4" fill="#000" opacity=".3"/><circle cx="${x}" cy="${y}" r="4.200" fill="${col}"/><circle cx="${x - 1.3}" cy="${y - 1.4}" r="1.300" fill="#fff" opacity=".7"/>`).join('')}</g>`)}
      ${hot('fax', '', st.notices ? `The fax machine: ${st.notices} league notice${st.notices > 1 ? 's' : ''}` : 'The fax machine (quiet)', `<g transform="translate(780 48)"><ellipse cx="58" cy="78" rx="62" ry="6" fill="#000" opacity=".3"/><path d="M18 ${st.notices ? -30 : -20} h76 v40 h-76Z" fill="#fdfcf7" stroke="#b9b3a4" stroke-width="1"/>${st.notices ? '<rect x="25" y="-24" width="34" height="4" fill="#b8241b"/><path d="M25 -14 H86 M25 -8 H80 M25 -2 H84" stroke="#6b665b" stroke-width="1.800"/>' : ''}
        <path d="M4 14 Q4 6 12 6 H102 Q110 6 111 14 L114 68 Q114 76 106 76 H8 Q0 76 0 68Z" fill="#d9d3c5"/><path d="M4 14 Q4 6 12 6 H102 Q110 6 111 14 L111.400 22 H3.500Z" fill="#efeadf"/><path d="M14 9 H98" stroke="#2a2620" stroke-width="4" stroke-linecap="round"/><path d="M0 66 Q0 76 8 76 H106 Q114 76 114 66" stroke="#9d9686" stroke-width="2" fill="none"/>
        <rect x="9" y="28" width="20" height="42" rx="6" fill="#3a362f"/><rect x="12" y="31" width="14" height="10" rx="4" fill="#24211c"/><rect x="12" y="57" width="14" height="10" rx="4" fill="#24211c"/><rect x="37" y="29" width="38" height="13" rx="1.500" fill="${st.notices ? '#c9d88a' : '#8d9a78'}"/><path d="M41 35.500 H${st.notices ? 68 : 52}" stroke="#2f3a1c" stroke-width="2.500" stroke-dasharray="3 2"/>
        ${Array.from({ length: 12 }, (_, i) => `<rect x="${37 + (i % 4) * 10}" y="${47 + Math.floor(i / 4) * 8}" width="7.500" height="5.500" rx="1" fill="#8d8777"/>`).join('')}<circle cx="94" cy="36" r="5" fill="${st.notices ? '#e03a2c' : '#76705f'}" stroke="#4a463c" stroke-width="1.200"/>${st.notices ? '<circle cx="94" cy="36" r="10" fill="#e03a2c" opacity=".22"/>' : ''}<rect x="84" y="50" width="21" height="17" rx="2" fill="#23508e"/></g>`)}
      ${hot('settings', '', 'Settings (coffee mug)', `<g transform="translate(910 70)"><ellipse cx="27" cy="59" rx="37" ry="8" fill="#000" opacity=".3"/><ellipse cx="24" cy="57" rx="32" ry="6.500" fill="#a9824f"/><path d="M43 17 Q66 13 65 31 Q63 46 42 44" fill="none" stroke="#cfc9bb" stroke-width="6.500"/><path d="M43 17 Q66 13 65 31 Q63 46 42 44" fill="none" stroke="#f7f4ec" stroke-width="3.500"/>
        <path d="M1 6 V48 Q1 58 23 58 Q45 58 45 48 V6Z" fill="#f7f4ec"/><path d="M34 8 H45 V48 Q45 56 31 57.500 Q35 40 34 8Z" fill="#000" opacity=".1"/><ellipse cx="23" cy="6" rx="22" ry="5.500" fill="#fffdf6" stroke="#cfc9bb" stroke-width="1"/><ellipse cx="23" cy="6.800" rx="18.500" ry="4" fill="#4a2e1a"/><text x="22" y="37" text-anchor="middle" font-family="Permanent Marker" font-size="11.500" fill="#b8241b">#1 GM</text></g>`)}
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
    const mark = v => `<path d="M31 ${116 - v} h6" stroke="currentColor" stroke-width="2"/><text x="40" y="${119.5 - v}" font-size="10" font-weight="600" font-family="IBM Plex Sans" fill="currentColor">${v}</text>`;
    return `<svg viewBox="8 0 52 140" width="42" height="113" role="img" aria-label="League heat ${Math.round(heat)}">
      <rect x="15" y="8" width="14" height="108" rx="7" fill="#fffaf0" stroke="#1f1b16" stroke-width="2.5"/>
      <rect x="19" y="${y + 4}" width="6" height="${112 - y}" fill="${heat >= 100 ? '#b8241b' : heat >= 60 ? '#d6451f' : '#e3ae2a'}"/>
      <circle cx="22" cy="124" r="12" fill="${heat >= 60 ? '#b8241b' : '#e3ae2a'}" stroke="#1f1b16" stroke-width="2.5"/>
      ${mark(60)}${mark(100)}<path d="M19 14 q-1 0 -1 4 v60" stroke="#fff" stroke-width="1.500" fill="none" opacity=".8"/><circle cx="18.500" cy="120.500" r="2.500" fill="#fff" opacity=".6"/></svg>`;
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
    s.innerHTML = `<b>NOTICE OF TERMINATION</b><br><br>To: General Manager, ${esc(team || '')}<br>Effective: immediately.<br>Reason: "the notebook."<br><br>— The Owner`;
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
